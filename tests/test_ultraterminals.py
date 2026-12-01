import asyncio
import json
import os
import shlex
import subprocess
import sys
import tempfile
import unittest
import zipfile
from collections import Counter
from contextlib import ExitStack
from importlib.util import find_spec
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from vfsbench import UltraTerminals, load_dataset
from vfsbench.harbor.export import export
from vfsbench.suites import _ultraterminals_knowledge as knowledge
from vfsbench.suites._ultraterminals_knowledge import stage_tests
from vfsbench.suites.ultraterminals import CLIENT, OUTPUTS, SOURCE
from vfsbench.verifier import MAX_GRADERS, TrialView


class UltraTerminalsTests(unittest.IsolatedAsyncioTestCase):

    def test_catalog_and_harbor_prompt(self):
        dataset = load_dataset("ultraterminals")
        self.assertEqual(len(dataset), 712)
        task = dataset["autom-commission-reconciliation-001"]
        with tempfile.TemporaryDirectory() as directory:
            out = Path(directory) / "job"
            export(dataset, out, task_ids=[task.id])
            prompt, = out.rglob("instruction.md")
            self.assertEqual(prompt.read_text(), task.instruction)
            self.assertIn(CLIENT, task.instruction)
            self.assertEqual(
                (prompt.parent / "solution/solve.sh").read_bytes(),
                task.file("solution/solve.sh").read_bytes())

    def test_knowledge_catalog_is_lazy_and_attributed(self):
        with tempfile.TemporaryDirectory() as directory:
            dataset = UltraTerminals(cache_dir=directory,
                                     local_files_only=True)
            counts = Counter(t.metadata["pool"] for t in dataset.get_tasks())
            self.assertEqual(counts, {
                "knowledge_work": 502,
                "business_automation": 210
            })
            task = dataset.get_task("bank-credit-quality-ccb-bwb-fsbc-2026h1")
            self.assertEqual(task.metadata["upstream_split"], "train")
            self.assertIn("CC-BY", task.metadata["source_license"])
            self.assertEqual(list(Path(directory).iterdir()), [])
            with self.assertRaises(FileNotFoundError):
                _ = task.instruction

    def test_spreadsheet_engine_is_explicit_and_lazy(self):
        from vfsbench import TrialConfig
        from vfsbench.suites import execution_status
        task = UltraTerminals().get_task("srl-formulas-05bd2a1f3f72bb4d")
        with patch.object(knowledge.shutil, "which",
                          return_value=None) as binary:
            with patch.object(knowledge, "find_spec", return_value=True):
                self.assertEqual(
                    execution_status(task, TrialConfig())[0], "available")
            binary.assert_not_called()
            config = TrialConfig(
                suite_options={"spreadsheet_engine": "libreoffice"})
            self.assertEqual(
                execution_status(task, config)[0], "needs verifier")
            binary.assert_called_once_with("soffice")

    @unittest.skipUnless(find_spec("formulon"),
                         "requires the ultraterminals extra")
    def test_calculation_ignores_a_stale_cache_and_propagates_an_input_edit(
            self):
        from openpyxl import Workbook
        from vfsbench.suites._ultraterminals_verify import load_workbook
        with tempfile.TemporaryDirectory() as directory, ExitStack(
        ) as resources:
            root = Path(directory)
            for input_value in (17, 23):
                wb = Workbook()
                sheet = wb.active
                sheet["A1"] = input_value
                sheet["A2"] = "=2*A1"
                wb.save(root / "source.xlsx")
                with zipfile.ZipFile(root /
                                     "source.xlsx") as src, zipfile.ZipFile(
                                         root / "stale.xlsx", "w") as output:
                    for part in src.infolist():
                        data = src.read(part)
                        if part.filename == "xl/worksheets/sheet1.xml":
                            data = data.replace(b"</f><v></v>",
                                                b"</f><v>999</v>")
                            self.assertIn(b"<v>999</v>", data)
                        output.writestr(part, data)
                calculated = load_workbook(root / "stale.xlsx",
                                           root,
                                           resources=resources)
                self.assertEqual(calculated["Sheet"]["A2"].value,
                                 2 * input_value)
                calculated.close()

    @unittest.skipUnless(find_spec("formulon"),
                         "requires the ultraterminals extra")
    def test_fractional_formula_matches_saved_xlsx_precision(self):
        from openpyxl import Workbook
        from vfsbench.suites._ultraterminals_verify import load_workbook
        with tempfile.TemporaryDirectory() as directory, ExitStack(
        ) as resources:
            path = Path(directory) / "precision.xlsx"
            source = Workbook()
            source.active["A1"] = 20287.7
            source.active["A2"] = "=A1+0.025"
            source.active["A3"] = "=A1+0.0251"
            source.active["A4"] = "=-A2"
            source.save(path)
            sheet = load_workbook(path, directory,
                                  resources=resources)["Sheet"]
            self.assertEqual(sheet["A2"].value, 20287.725)
            self.assertEqual(round(sheet["A2"].value, 2), 20287.72)
            self.assertEqual(round(sheet["A3"].value, 2), 20287.73)
            self.assertEqual(sheet["A4"].value, -20287.725)

    def test_literal_only_workbook_uses_no_formula_runtime(self):
        from openpyxl import Workbook
        from vfsbench.suites._ultraterminals_verify import load_workbook
        with tempfile.TemporaryDirectory() as directory, ExitStack(
        ) as resources:
            path = Path(directory) / "answer.xlsx"
            source = Workbook()
            source.active["B4"] = 42
            source.save(path)
            with patch.dict(sys.modules, {"formulon": None}):
                result = load_workbook(path, directory, resources=resources)
                self.assertEqual(result.active["B4"].value, 42)

    @unittest.skipUnless(find_spec("formulon"),
                         "requires the ultraterminals extra")
    def test_recover_completed_cells_and_recalculate_other_sheets(self):
        from openpyxl import Workbook
        from vfsbench.suites import _ultraterminals_verify as verifier
        with tempfile.TemporaryDirectory() as directory, ExitStack(
        ) as resources:
            root = Path(directory)
            source = Workbook()
            source.active.title = "Input"
            source.create_sheet("Totals")["A1"] = "=Input!A2+5"
            source.save(root / "base.xlsx")
            source.close()
            sheet = (
                b'<worksheet xmlns='
                b'"http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
                b'<sheetData><row r="1"><c r="A1" t="n"><v>custno</v></c>'
                b'<c r="B1"><v>12x</v></c></row>'
                b'<row r="2"><c r="A2"><v>42</v></c><c r="B2"><v>3</v>'
                b'<c r="C2"><v>7</v></c></row>'
                b'<row r="3"><c r="A3"><v>8</v></c></row>'
                b'</sheetData></worksheet>')
            path = root / "submission.xlsx"
            with zipfile.ZipFile(root / "base.xlsx") as src, zipfile.ZipFile(
                    path, "w") as out:
                for member in src.infolist():
                    out.writestr(
                        member, sheet if member.filename
                        == "xl/worksheets/sheet1.xml" else src.read(member))
            original = path.read_bytes()
            book = verifier.load_workbook(path, root, resources=resources)
            self.assertEqual([
                book["Input"][k].value
                for k in ("A1", "B1", "A2", "B2", "C2", "A3")
            ], [0, 12, 42, None, None, None])
            self.assertEqual(book["Totals"]["A1"].value, 47)
            self.assertEqual(path.read_bytes(), original)
            with patch.object(verifier, "MAX_RECOVERY_BYTES", 1):
                with self.assertRaises((ValueError, SyntaxError)):
                    verifier.load_workbook(path, root, resources=resources)

    def test_authenticate_downloaded_grader_and_expected_data(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            expected = root / "expected.json"
            expected.write_text("{}")
            task = SimpleNamespace(id="unknown",
                                   _bindings=["tests/expected.json"],
                                   file=lambda _: expected)
            with self.assertRaisesRegex(ValueError, "Unrecognized upstream"):
                stage_tests(task, root)

    async def test_csv2json_reports_a_bad_row_after_flushing_output(self):
        from mirage import Workspace
        from mirage.vfs.ram import RAMVFS

        from vfsbench.cli.csv2json import CSV2JSON

        workspace = Workspace({"/data": RAMVFS()}, mode="WRITE")
        self.addAsyncCleanup(workspace.close)
        workspace.register_cli("csv2json", CSV2JSON)
        row = b"x" * 1024 + b"\n"
        await workspace.vfs.write("/data/input.csv",
                                  b"id\n" + row * 80 + b"bad,extra\n")
        for command in ("csv2json", "csv2json -n"):
            with self.subTest(command=command):
                result = await workspace.shell(f"{command} /data/input.csv")
                self.assertGreater(len(await result.stdout_str()), 64 * 1024)
                self.assertEqual(result.exit_code, 1)
                self.assertEqual(await result.stderr_str(),
                                 "csv2json: extra fields at line 82\n")

    async def test_knowledge_workspace_stages_only_public_inputs(self):
        from vfsbench import TrialConfig
        dataset = UltraTerminals()
        task = dataset.get_task("bank-credit-quality-ccb-bwb-fsbc-2026h1")
        with tempfile.TemporaryDirectory() as directory:
            source = Path(directory) / "sample"
            source.write_text("public input")

            def resolve(asset):
                self.assertEqual(asset["role"], "input")
                return source

            with patch.object(dataset, "_source_file", side_effect=resolve):
                async with task.start() as trial:
                    listed = await trial.exec("ls /workspace/inputs")
                    self.assertIn("request.eml", listed.stdout)
                    skill = await trial.exec("cat /SKILL.md")
                    self.assertIn("## `officecli`", skill.stdout)
                    self.assertIn("## `csv2json`", skill.stdout)
                    for guide in (trial.instructions, skill.stdout):
                        self.assertIn("csv2json -n", guide)
                        self.assertIn("officecli set book.xlsx", guide)
                        self.assertIn("Formulon", guide)
                    for command in ("python", "python3"):
                        result = await trial.exec(command + " -c 'print(1)'")
                        self.assertNotEqual(result.return_code, 0)
                    await trial.workspace.vfs.write(
                        "/workspace/data.csv",
                        b'name,n\n"a,b",2\n"multi\nline",3\n')
                    records = await trial.exec(
                        "csv2json -n data.csv | jq -sc "
                        "'[map(.name), (map(.n | tonumber) | add)]'")
                    self.assertEqual(records.return_code, 0, records.stderr)
                    self.assertEqual(json.loads(records.stdout),
                                     [["a,b", "multi\nline"], 5])
                    piped = await trial.exec("printf 'id\\nx\\n' | csv2json -")
                    self.assertEqual(piped.return_code, 0, piped.stderr)
                    self.assertEqual(json.loads(piped.stdout), [{"id": "x"}])
                    invalid = await trial.exec(
                        "printf 'id,id\\n1,2\\n' | csv2json")
                    self.assertNotEqual(invalid.return_code, 0)
                    self.assertIn("duplicate column", invalid.stderr)
                    sheet = await trial.exec(
                        "officecli create book.xlsx && "
                        "officecli set book.xlsx /Sheet1/A1 --prop value=42"
                        " && officecli get book.xlsx /Sheet1/A1")
                    self.assertEqual(sheet.return_code, 0, sheet.stderr)
                    self.assertIn("42", sheet.stdout)
                    doc = await trial.exec(
                        "officecli create report.docx && "
                        "officecli add report.docx /body --type paragraph "
                        "--prop 'text=Example' && "
                        "officecli query report.docx paragraph")
                    self.assertEqual(doc.return_code, 0, doc.stderr)
                    self.assertIn("Example", doc.stdout)
                    schema = await trial.exec("officecli help docx query")
                    self.assertEqual(schema.return_code, 0, schema.stderr)
                    self.assertIn("paragraph", schema.stdout)
                    legacy = await trial.exec("office --help")
                    self.assertEqual(legacy.return_code, 0, legacy.stderr)
                    for path in ("/tests", "/solution",
                                 "/workspace/outputs/answer.json"):
                        self.assertFalse(await
                                         trial.workspace.vfs.exists(path))
                config = TrialConfig(
                    suite_options={"spreadsheet_engine": "libreoffice"})
                async with task.start(config=config,
                                      instructions_file=True) as trial:
                    self.assertIn("LibreOffice Calc", trial.instructions)
                    for path in ("/INSTRUCTIONS.md", "/SKILL.md"):
                        self.assertIn("LibreOffice Calc",
                                      (await trial.exec("cat " + path)).stdout)

    async def test_queued_verification_waits_before_staging(self):
        running = 0
        peak = 0
        limit = MAX_GRADERS
        full, release = asyncio.Event(), asyncio.Event()

        async def hold(root, engine):
            nonlocal running, peak
            running += 1
            peak = max(peak, running)
            if running == limit:
                full.set()
            try:
                await release.wait()
            finally:
                running -= 1

        with tempfile.TemporaryDirectory() as run, patch.object(
                knowledge, "prepare_grader",
                return_value=[]) as stage, patch.object(knowledge,
                                                        "run_grader",
                                                        new=hold):
            jobs = [
                asyncio.create_task(
                    knowledge.grade(SimpleNamespace(task=None),
                                    run=run,
                                    manifest={"verifier_timeout_sec": 10}))
                for _ in range(9)
            ]
            try:
                await asyncio.wait_for(full.wait(), 5)
                self.assertEqual(stage.call_count, limit)
                jobs[-1].cancel()
            finally:
                release.set()
                await asyncio.gather(*jobs, return_exceptions=True)
            self.assertTrue(jobs[-1].cancelled())
            self.assertEqual(stage.call_count, 8)
            self.assertEqual(peak, limit)
            self.assertEqual(list(Path(run).iterdir()), [])

    async def test_spreadsheet_compilation_does_not_reserve_other_graders(
            self):
        if MAX_GRADERS < 2:
            self.skipTest("requires two grader slots")
        from vfsbench.verifier import grader_slots
        async with grader_slots("spreadsheet", 1):
            with patch.object(knowledge, "prepare_grader",
                              return_value=[]) as stage, patch.object(
                                  knowledge, "run_grader", return_value={}):
                with tempfile.TemporaryDirectory() as run:
                    args = dict(run=run, manifest={"verifier_timeout_sec": 10})
                    view = SimpleNamespace(task=None)
                    waiting = asyncio.create_task(
                        knowledge.grade(view, engine="formulon", **args))
                    try:
                        await asyncio.sleep(0)
                        await asyncio.wait_for(knowledge.grade(view, **args),
                                               2)
                        self.assertFalse(waiting.done())
                        stage.assert_called_once()
                    finally:
                        waiting.cancel()
                        await asyncio.gather(waiting, return_exceptions=True)

    async def test_output_stream_expires_with_verification(self):
        active, closed = True, False

        async def chunks():
            nonlocal closed
            try:
                yield b"first"
                yield b"second"
            finally:
                closed = True

        async def read(path, *, raw, stream):
            self.assertTrue(raw and stream)
            return chunks()

        view = TrialView(None, "test", None, None, SimpleNamespace(read=read),
                         {}, lambda: active)
        stream = view.iter_file("/workspace/outputs/result")
        self.assertEqual(await anext(stream), b"first")
        active = False
        with self.assertRaises(RuntimeError):
            await anext(stream)
        self.assertTrue(closed)

    async def test_original_command_and_cli_errors(self):
        task = UltraTerminals()["autom-commission-reconciliation-001"]
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            script = root / "apps.py"
            script.write_bytes(SOURCE.read_bytes())
            (root / "world.json").write_bytes(
                task.file("inputs/world.json").read_bytes())
            env = dict(os.environ, WORKFLOW_OUTPUT_DIR=str(root / "out"))
            async with task.start() as trial:
                skill = (await trial.exec("cat /SKILL.md")).stdout
                self.assertIn("apps get APP ID", skill)
                self.assertIn("cat > file <<'EOF'", trial.instructions)
                listing = await trial.exec("apps")
                self.assertEqual(listing.return_code, 0, listing.stderr)
                world = json.loads((root / "world.json").read_bytes())
                self.assertEqual(json.loads(listing.stdout), sorted(world))
                app = next(k for k, records in world.items() if records)
                key = next(iter(world[app]))
                calls = [
                    ["--help"],
                    [],
                    ["unknown"],
                    ["apps"],
                    ["list", app],
                    ["get", app, key],
                    ["update", app, key, "{bad"],
                    ["create", app, "quoted id", '{"note":"two words"}'],
                    ["get", app, "quoted id"],
                ]
                for args in calls:
                    native = subprocess.run(
                        [sys.executable, str(script), *args],
                        env=env,
                        capture_output=True,
                        text=True)
                    result = await trial.exec(
                        shlex.join(["python3", CLIENT, *args]))
                    self.assertEqual(
                        (result.return_code, result.stdout, result.stderr),
                        (native.returncode, native.stdout, native.stderr),
                        args)
                self.assertEqual(
                    await trial.workspace.vfs.read(OUTPUTS + "/actions.jsonl"),
                    (root / "out/actions.jsonl").read_bytes())
                result = await trial.exec(
                    shlex.join(["apps", "get", app, "quoted id"]))
                self.assertEqual(json.loads(result.stdout),
                                 {"note": "two words"})
                result = await trial.exec(
                    shlex.join([
                        "apps", "update", app, "quoted id",
                        '{"note":"changed"}'
                    ]))
                self.assertEqual(result.return_code, 0, result.stderr)
                result = await trial.exec(
                    shlex.join(["python3", CLIENT, "get", app, "quoted id"]))
                self.assertEqual(json.loads(result.stdout),
                                 {"note": "changed"})
                result = await trial.exec(
                    "WORKFLOW_OUTPUT_DIR=other python3 inputs/apps.py apps")
                self.assertEqual(result.return_code, 0)
                self.assertTrue(await trial.workspace.vfs.exists(
                    "/workspace/other/.actions.lock"))
                result = await trial.exec("python3 -c 'print(7 * 6)'")
                self.assertEqual(result.stdout, "42\n")
                self.assertFalse(await trial.workspace.vfs.exists(
                    "/workspace/inputs/target.json"))

                await trial.workspace.vfs.write(CLIENT, b"print(123)\n")
                result = await trial.exec(f"python3 {CLIENT}")
                self.assertEqual(result.stdout, "123\n")

    async def test_concurrency_isolation_and_verification(self):
        task = UltraTerminals()["autom-commission-reconciliation-001"]
        async with task.start() as first, task.start() as second:
            self.assertEqual((await second.verify()).reward, 0)
            # The upstream file lock serializes simultaneous creates.
            create = f"python3 {CLIENT} create crm audit-record '{{\"v\":1}}'"
            duplicate = await asyncio.gather(
                first.workspace.shell(create),
                first.workspace.shell(
                    create.replace(f"python3 {CLIENT}", "apps", 1)))
            self.assertEqual(sorted(x.exit_code for x in duplicate), [0, 1])
            log = OUTPUTS + "/actions.jsonl"
            self.assertEqual(
                len((await first.workspace.vfs.read(log)).splitlines()), 1)
            self.assertFalse(await second.workspace.vfs.exists(log))
            denied = await first.verify()
            self.assertEqual(denied.reward, 0)
            self.assertIn("protected field or record write", str(denied))
        async with task.start() as trial:
            result = await trial.exec(
                task.file("solution/solve.sh").read_text())
            self.assertEqual(result.return_code, 0, result.stderr)
            self.assertEqual((await trial.verify()).reward, 1)
        async with task.start() as trial:
            await trial.exec(f"mkdir -p {OUTPUTS}; ln -s {CLIENT} {log}")
            self.assertEqual((await trial.verify()).reward, 0)
