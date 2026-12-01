import asyncio
import hashlib
import json
import os
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from scripts.datasets.release import Release
from vfsbench import UltraTerminals
from vfsbench.harbor.export import export
from vfsbench.suites import _ultraterminals_knowledge as knowledge

GRADER = b"""def main():
    output = OUT / "nested/answer.txt"
    expected = (TESTS / "expected.txt").read_bytes()
    passed = output.is_file() and output.read_bytes() == expected
    LOGS.mkdir()
    (LOGS / "reward.txt").write_text(str(int(passed)))
    (LOGS / "details.json").write_text('{"check":"answer"}')
"""


class Submission:

    def __init__(self, task, files=None, sizes=None):
        self.task = task
        self.files = files or {}
        self.sizes = sizes or {}
        self.opened = []
        self.closed = []

    async def stat(self, path, *, nofollow):
        assert nofollow
        if path not in self.files:
            raise FileNotFoundError(path)
        return SimpleNamespace(type="file", size=self.sizes.get(path))

    async def iter_file(self, path):
        self.opened.append(path)
        try:
            for chunk in self.files[path]:
                yield chunk
        finally:
            self.closed.append(path)


class KnowledgeVerifierTests(unittest.IsolatedAsyncioTestCase):

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.run = self.root / "run"
        self.run.mkdir()
        release = Release(self.root / "ultraterminals", check=False)
        self.answer = b"approved\n"
        self.script = (b"#!/bin/sh\n"
                       b"cp -R /solution/files/. /workspace/outputs/\n")
        assets = [
            release.asset("tests/expected.txt", "verifier", self.answer),
            release.asset("tests/grade.py", "verifier", GRADER),
            release.asset("solution/solve.sh", "oracle", self.script),
            release.asset("solution/files/nested/answer.txt", "oracle",
                          self.answer),
            release.asset("solution/files/report.txt", "oracle", b"ok"),
        ]
        release.task("sample",
                     "sample",
                     "Write the answer.",
                     assets=assets,
                     pool="knowledge_work",
                     verifier_timeout_sec=10)
        release.finish()
        self.dataset = UltraTerminals(release.root, local_files_only=True)
        self.task = self.dataset.get_task("sample")
        self.output = "/workspace/outputs/nested/answer.txt"
        self.report = "/workspace/outputs/report.txt"
        entries = [[a["target"], a["sha256"]] for a in assets
                   if a["role"] == "verifier"]
        pin = hashlib.sha256(json.dumps(entries).encode()).hexdigest()
        self.enterContext(
            patch.object(knowledge,
                         "grader_pins",
                         return_value={"sample": pin}))

    async def verify(self, view):
        result = await knowledge.grade(view,
                                       run=self.run,
                                       manifest=self.task.manifest)
        self.assertEqual(list(self.run.iterdir()), [])
        return result

    async def test_empty_and_reference_through_grader_and_harbor_export(self):
        job = export(self.dataset, self.root / "job", task_ids=[self.task.id])
        folder = job.parent / "tasks" / self.task.id
        prompt = (folder / "instruction.md").read_text()
        self.assertTrue(prompt.startswith(self.task.instruction))
        self.assertIn("Read /INSTRUCTIONS.md", prompt)
        direct = export(self.dataset,
                        self.root / "direct",
                        task_ids=[self.task.id],
                        instructions_file=False)
        self.assertIn("Read /SKILL.md",
                      (direct.parent /
                       "tasks/sample/instruction.md").read_text())
        script = folder / "solution/solve.sh"
        self.assertEqual(script.read_bytes(), self.script)
        self.assertTrue(os.access(script, os.X_OK))
        self.assertEqual((folder / "solution/files/report.txt").read_bytes(),
                         b"ok")
        reference = (folder / "solution/files/nested/answer.txt").read_bytes()
        self.assertEqual(reference, self.answer)
        for chunks, reward in (({}, 0), ({self.output: [reference]}, 1)):
            with self.subTest(reward=reward):
                result = await self.verify(Submission(self.task, chunks))
                self.assertEqual(result, {
                    "reward": reward,
                    "evaluation": {
                        "check": "answer"
                    }
                })

    async def test_preflight_and_stream_limits(self):
        self.enterContext(patch.object(knowledge, "MAX_OUTPUT_FILE_BYTES", 5))
        self.enterContext(patch.object(knowledge, "MAX_OUTPUT_TOTAL_BYTES", 8))
        outputs = {self.output: [b"abc", b"de"], self.report: [b"ok", b"!!"]}
        cases = [
            ({
                self.output: 6
            }, outputs, [], "file limit"),
            ({
                self.output: 5,
                self.report: 4
            }, outputs, [], "total limit"),
            ({
                self.output: 1
            }, {
                self.output: [b"ab", b"cdef"]
            }, [self.output], "file limit"),
            ({}, outputs, [self.output, self.report], "total limit"),
        ]
        with patch.object(knowledge, "run_grader") as grader:
            for sizes, files, opened, error in cases:
                with self.subTest(sizes=sizes, files=files):
                    view = Submission(self.task, files, sizes)
                    result = await self.verify(view)
                    self.assertEqual(result["reward"], 0)
                    self.assertIn(error, result["evaluation"]["error"])
                    self.assertEqual(view.opened, opened)
                    self.assertEqual(view.closed, opened)
            grader.assert_not_called()

        self.enterContext(
            patch.object(knowledge, "MAX_OUTPUT_FILE_BYTES", len(self.answer)))
        self.enterContext(
            patch.object(knowledge, "MAX_OUTPUT_TOTAL_BYTES",
                         len(self.answer) + 2))
        view = Submission(self.task, {
            self.output: [self.answer],
            self.report: [b"ok"]
        })
        self.assertEqual((await self.verify(view))["reward"], 1)

    async def test_stalled_output_obeys_verifier_deadline(self):
        started, closed = asyncio.Event(), asyncio.Event()

        async def stalled(path):
            try:
                started.set()
                await asyncio.Event().wait()
                yield b"unreachable"
            finally:
                closed.set()

        view = Submission(self.task, {self.output: []})
        view.iter_file = stalled
        with patch.object(knowledge, "run_grader") as grader:
            with self.assertRaises(TimeoutError):
                await knowledge.grade(view,
                                      run=self.run,
                                      manifest={"verifier_timeout_sec": 0.5})
            self.assertTrue(started.is_set())
            self.assertTrue(closed.is_set())
            self.assertEqual(list(self.run.iterdir()), [])
            grader.assert_not_called()

    @unittest.skipUnless(os.name == "posix", "requires POSIX process groups")
    async def test_cancellation_and_deadline_stop_grader_and_child(self):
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
                for mode in ("cancel", "timeout"):
                    (root / "ready").unlink(missing_ok=True)
                    timer = asyncio.get_running_loop().create_future()

                    async def run():
                        async with asyncio.timeout(None) as deadline:
                            timer.set_result(deadline)
                            await knowledge.run_grader(root)

                    job = asyncio.create_task(run())
                    try:
                        async with asyncio.timeout(5):
                            while not (root / "ready").exists():
                                await asyncio.sleep(.01)
                        if mode == "timeout":
                            timer.result().reschedule(
                                asyncio.get_running_loop().time())
                        else:
                            job.cancel()
                        with self.assertRaises(
                                TimeoutError if mode ==
                                "timeout" else asyncio.CancelledError):
                            await job
                    finally:
                        job.cancel()
                        await asyncio.gather(job, return_exceptions=True)
                    with (root / "child.lock").open() as lock:
                        async with asyncio.timeout(5):
                            while True:
                                try:
                                    fcntl.flock(lock,
                                                fcntl.LOCK_EX | fcntl.LOCK_NB)
                                    break
                                except BlockingIOError:
                                    await asyncio.sleep(.02)

    def test_all_catalog_entries_have_families(self):
        rows = [t.metadata for t in UltraTerminals(local_files_only=True)]
        self.assertTrue(all(row["family"] for row in rows))
        for source, family in (("czyssrs/ConvFinQA", "convfinqa"),
                               ("theatticusproject/maud",
                                "maud"), ("Spreadsheet-RL/Spreadsheet-RL",
                                          "spreadsheet-rl")):
            self.assertIn(
                family,
                {row["family"]
                 for row in rows if row["source"] == source})
