import asyncio
import hashlib
import json
import os
import shutil
import signal
import sys
from contextlib import nullcontext, suppress
from dataclasses import replace
from functools import cache, partial
from importlib.util import find_spec
from pathlib import Path
from tempfile import TemporaryDirectory

from ..runtime import TrialEnvironment
from ..verifier import (SuiteVerifier, _copy_verifier_file, _verifier_io,
                        grader_slots)
from ._workspace_clis import in_process_cli

ROOT = Path(__file__).parent
TEST_PINS = ROOT / "vendor/ultraterminals/knowledge-graders.json"
MAX_OUTPUT_FILE_BYTES = 20 * 1024 * 1024
MAX_OUTPUT_TOTAL_BYTES = 64 * 1024 * 1024


@cache
def grader_pins():
    return json.loads(TEST_PINS.read_bytes())


def spreadsheet_engine(manifest, config):
    if not {"xlsx", "soffice"}.intersection(manifest.get("verifier_tools",
                                                         [])):
        return None
    engine = config.suite_options.get("spreadsheet_engine", "formulon")
    if engine not in ("formulon", "libreoffice"):
        raise ValueError("spreadsheet_engine must be formulon or libreoffice")
    return engine


def missing_tools(manifest, engine):
    missing = []
    tools = manifest.get("verifier_tools", [])
    if engine == "formulon":
        for package in ("formulon", "defusedxml"):
            if not find_spec(package):
                missing.append(
                    f"{package} (pip install 'vfsbench[ultraterminals]')")
    if engine == "libreoffice" and not shutil.which("soffice"):
        missing.append("LibreOffice Calc (soffice on PATH)")
    if "python-docx" in tools and not find_spec("docx"):
        missing.append("python-docx (pip install 'vfsbench[ultraterminals]')")
    return missing


def stage_inputs(task, workspace):
    (workspace / "outputs").mkdir(parents=True)
    for name in task._bindings:
        if name.startswith("inputs/"):
            dest = workspace / name
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(task.file(name), dest)


def stage_tests(task, root):
    # Authenticate every verifier file, including the data used by custom
    # checks, before importing any code from the downloaded release.
    entries = []
    for name in sorted(task._bindings):
        if name.startswith("tests/"):
            dest = root / name
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(task.file(name), dest)
            with dest.open("rb") as src:
                digest = hashlib.file_digest(src, "sha256").hexdigest()
            entries.append([name, digest])
    digest = hashlib.sha256(json.dumps(entries).encode()).hexdigest()
    if digest != grader_pins().get(task.id):
        raise ValueError(f"Unrecognized upstream verifier for {task.id}")


def prepare_grader(task, manifest, root, engine):
    missing = missing_tools(manifest, engine)
    if missing:
        raise RuntimeError("Missing UltraTerminals verifier tools: " +
                           ", ".join(missing))
    stage_tests(task, root)
    if engine == "formulon":
        # Two scenario checks reimport this file under their own module names.
        # Bind the reader in every import of the authenticated copy.
        with (root / "tests/grade.py").open("a", encoding="utf-8") as grader:
            grader.write("\nfrom _vfsbench_spreadsheet import load\n")
    outputs = root / "outputs"
    outputs.mkdir()
    names = [
        name.removeprefix("solution/files/") for name in task._bindings
        if name.startswith("solution/files/")
    ]
    for name in names:
        (outputs / name).parent.mkdir(parents=True, exist_ok=True)
    return names


def output_limit_error(name, size, remaining):
    if size > MAX_OUTPUT_FILE_BYTES:
        return f"{name} exceeds the {MAX_OUTPUT_FILE_BYTES}-byte file limit"
    if size > remaining:
        return f"Outputs exceed the {MAX_OUTPUT_TOTAL_BYTES}-byte total limit"


async def copy_outputs(view, root, names):
    files = []
    declared = 0
    for name in names:
        path = "/workspace/outputs/" + name
        try:
            entry = await view.stat(path, nofollow=True)
        except (FileNotFoundError, NotADirectoryError):
            continue
        if entry.type != "file":
            continue
        size = entry.size or 0
        if error := output_limit_error(name, size,
                                       MAX_OUTPUT_TOTAL_BYTES - declared):
            return error
        declared += size
        files.append((name, path))

    remaining = MAX_OUTPUT_TOTAL_BYTES
    for name, path in files:
        size = await _copy_verifier_file(view,
                                         path,
                                         root / "outputs" / name,
                                         limit=min(MAX_OUTPUT_FILE_BYTES,
                                                   remaining))
        if error := output_limit_error(name, size, remaining):
            return error
        remaining -= size


def read_result(root):
    logs = root / "logs"
    return dict(reward=int((logs / "reward.txt").read_text()),
                evaluation=json.loads((logs / "details.json").read_bytes()))


async def run_grader(root, engine=None):
    env = dict(PATH=os.environ.get("PATH", os.defpath),
               HOME=str(root),
               TMPDIR=str(root),
               TZ="UTC")
    if engine == "formulon":
        env["RAYON_NUM_THREADS"] = "1"
    spawn = asyncio.create_task(
        asyncio.create_subprocess_exec(sys.executable,
                                       "-I",
                                       "-B",
                                       str(ROOT / "_ultraterminals_verify.py"),
                                       *([engine] if engine else []),
                                       cwd=root,
                                       env=env,
                                       stdout=asyncio.subprocess.DEVNULL,
                                       stderr=asyncio.subprocess.PIPE,
                                       start_new_session=os.name == "posix"))
    try:
        proc = await asyncio.shield(spawn)
        _, error = await proc.communicate()
    except BaseException:
        # The process can be starting when a trial is cancelled.
        proc = await spawn
        # Calc runs as a child of the Python grader. Stop both on cancellation.
        with suppress(ProcessLookupError):
            if os.name == "posix":
                os.killpg(proc.pid, signal.SIGKILL)
            elif proc.returncode is None:
                proc.kill()
        await proc.communicate()
        raise
    if proc.returncode:
        raise RuntimeError(error.decode(errors="replace"))
    return await _verifier_io(read_result, root)


async def grade(view, *, run, manifest, engine=None):
    # Wasmtime compiles the spreadsheet engine in each private process.
    compiler = grader_slots("spreadsheet",
                            1) if engine == "formulon" else nullcontext()
    async with compiler, grader_slots():
        private = await _verifier_io(TemporaryDirectory, dir=run)
        root = Path(private.name)
        try:
            async with asyncio.timeout(manifest["verifier_timeout_sec"]):
                names = await _verifier_io(prepare_grader, view.task, manifest,
                                           root, engine)
                error = await copy_outputs(view, root, names)
                if error:
                    return dict(reward=0, evaluation={"error": error})
                result = await run_grader(root, engine)
            if engine:
                result["spreadsheet_engine"] = engine
            return result
        finally:
            await _verifier_io(private.cleanup)


async def environment(task, run, manifest, config, instructions):
    from mirage.commands.cli.builtin.office import OFFICE

    engine = spreadsheet_engine(manifest, config)
    guide = (
        "Python in this workspace runs on Monty. Use `officecli` to work with "
        "XLSX and DOCX files. Python imports such as openpyxl, python-docx "
        "(`docx`) and zipfile are unavailable.\n\n"
        "Inspect a workbook with `officecli get book.xlsx / --depth 2` and "
        "write a cell with "
        "`officecli set book.xlsx /Sheet1/A1 --prop value=42`. "
        "Read paragraphs with `officecli query report.docx paragraph` and "
        "append one with `officecli add report.docx /body --type paragraph "
        "--prop 'text=Example'`. "
        "Use `officecli --help` for installed commands and `unzip -l` or "
        "`unzip -p` for the underlying document parts.")
    if engine:
        grader = "Formulon" if engine == "formulon" else "LibreOffice Calc"
        guide += (
            f"\n\nThe built-in spreadsheet verifier uses {grader} to "
            "recalculate formulas. A cell displayed as "
            "`#OCLI_NOTEVAL!` has no value available in the OfficeCLI preview."
        )
    epilog = "\n\n".join(filter(None, (OFFICE.spec.epilog, guide)))
    office = replace(OFFICE, spec=replace(OFFICE.spec, epilog=epilog))
    await asyncio.to_thread(stage_inputs, task, run / "workspace")
    return TrialEnvironment(python=False,
                            instructions=instructions + "\n\n" + guide,
                            clis={"officecli": office},
                            workspace={
                                "machines": {
                                    "python": {
                                        "provider": "in_process",
                                        "runtime": "monty",
                                        "captures": ["@python"]
                                    }
                                },
                                "clis": {
                                    name: in_process_cli(name)
                                    for name in ("office", "pdfinfo",
                                                 "pdftotext")
                                }
                            },
                            verifier=SuiteVerifier(
                                partial(grade,
                                        run=run,
                                        manifest=manifest,
                                        engine=engine)))
