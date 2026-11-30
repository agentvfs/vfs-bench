import asyncio
import hashlib
import json
import os
import shutil
import sys
from functools import cache, partial
from importlib.util import find_spec
from pathlib import Path
from tempfile import TemporaryDirectory

from ..runtime import TrialEnvironment
from ..verifier import SuiteVerifier

ROOT = Path(__file__).parent
TEST_PINS = ROOT / "vendor/ultraterminals/knowledge-graders.json"


@cache
def grader_pins():
    return json.loads(TEST_PINS.read_bytes())


def missing_tools(manifest):
    missing = []
    tools = manifest.get("verifier_tools", [])
    if "soffice" in tools and not shutil.which("soffice"):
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
            data = task.file(name).read_bytes()
            entries.append([name, hashlib.sha256(data).hexdigest()])
            dest = root / name
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(data)
    digest = hashlib.sha256(json.dumps(entries).encode()).hexdigest()
    if digest != grader_pins().get(task.id):
        raise ValueError(f"Unrecognized upstream verifier for {task.id}")


async def grade(view, *, run, manifest):
    missing = missing_tools(manifest)
    if missing:
        raise RuntimeError("Missing UltraTerminals verifier tools: " +
                           ", ".join(missing))
    with TemporaryDirectory(dir=run) as tmp:
        root = Path(tmp)
        await asyncio.to_thread(stage_tests, view.task, root)
        outputs = root / "outputs"
        outputs.mkdir()
        for name in view.task._bindings:
            if not name.startswith("solution/files/"):
                continue
            filename = name.removeprefix("solution/files/")
            path = "/workspace/outputs/" + filename
            try:
                entry = await view.stat(path, nofollow=True)
            except (FileNotFoundError, NotADirectoryError):
                continue
            if entry.type == "file":
                dest = outputs / filename
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_bytes(await view.read_file(path))
        proc = await asyncio.create_subprocess_exec(
            sys.executable,
            "-I",
            "-B",
            str(ROOT / "_ultraterminals_verify.py"),
            cwd=root,
            env={
                "PATH": os.environ.get("PATH", os.defpath),
                "HOME": tmp,
                "TMPDIR": tmp,
                "TZ": "UTC"
            },
            stdout=asyncio.subprocess.DEVNULL,
            stderr=asyncio.subprocess.PIPE)
        try:
            async with asyncio.timeout(manifest["verifier_timeout_sec"]):
                _, error = await proc.communicate()
        finally:
            if proc.returncode is None:
                proc.kill()
                await proc.wait()
        if proc.returncode:
            raise RuntimeError(error.decode(errors="replace"))
        logs = root / "logs"
        return dict(reward=int((logs / "reward.txt").read_text()),
                    evaluation=json.loads(
                        (logs / "details.json").read_bytes()))


async def environment(task, run, manifest):
    await asyncio.to_thread(stage_inputs, task, run / "workspace")
    return TrialEnvironment(
        python=False,
        workspace={
            "machines": {
                "python": {
                    "provider": "in_process",
                    "runtime": "monty",
                    "captures": ["@python"]
                }
            },
            "clis": {
                name: {
                    "cli": name,
                    "machine": "in_process"
                }
                for name in ("office", "pdfinfo", "pdftotext")
            }
        },
        verifier=SuiteVerifier(partial(grade, run=run, manifest=manifest)))
