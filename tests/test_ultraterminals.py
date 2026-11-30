import asyncio
import json
import os
import shlex
import subprocess
import sys
import tempfile
import unittest
from collections import Counter
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from vfsbench import UltraTerminals, load_dataset
from vfsbench.harbor.export import export
from vfsbench.suites import _ultraterminals_knowledge as knowledge
from vfsbench.suites._ultraterminals_knowledge import stage_tests
from vfsbench.suites.ultraterminals import CLIENT, OUTPUTS, SOURCE
from vfsbench.verifier import TrialView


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

    async def test_knowledge_workspace_stages_only_public_inputs(self):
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
                    commands = await trial.exec("office --help")
                    self.assertEqual(commands.return_code, 0)
                    for path in ("/tests", "/solution",
                                 "/workspace/outputs/answer.json"):
                        self.assertFalse(await
                                         trial.workspace.vfs.exists(path))

    async def test_queued_verification_waits_before_staging(self):
        running = 0
        peak = 0
        limit = knowledge.MAX_GRADERS
        full, release = asyncio.Event(), asyncio.Event()

        async def hold(root, timeout):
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

    @unittest.skipUnless(os.name == "posix", "requires POSIX process groups")
    async def test_cancel_stops_grader_and_child(self):
        import fcntl

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "child.py").write_text(
                "import fcntl, time\n"
                "from pathlib import Path\n"
                "with open('child.lock', 'w') as handle:\n"
                "    fcntl.flock(handle, fcntl.LOCK_EX)\n"
                "    Path('ready').touch()\n"
                "    time.sleep(30)\n")
            (root / "_ultraterminals_verify.py").write_text(
                "import subprocess, sys\n"
                "subprocess.run([sys.executable, 'child.py'], check=True)\n")
            with patch.object(knowledge, "ROOT", root):
                job = asyncio.create_task(knowledge.run_grader(root, 30))
                try:
                    async with asyncio.timeout(5):
                        while not (root / "ready").exists():
                            await asyncio.sleep(.01)
                finally:
                    job.cancel()
                    with self.assertRaises(asyncio.CancelledError):
                        await job
                with (root / "child.lock").open() as lock:
                    async with asyncio.timeout(5):
                        while True:
                            try:
                                fcntl.flock(lock,
                                            fcntl.LOCK_EX | fcntl.LOCK_NB)
                                break
                            except BlockingIOError:
                                await asyncio.sleep(.02)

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
                world = json.loads((root / "world.json").read_bytes())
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
            duplicate = await asyncio.gather(first.workspace.shell(create),
                                             first.workspace.shell(create))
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
