import json
import os
import tempfile
import unittest
from pathlib import Path

from vfsbench import ClawEval, EnterpriseOps, load_dataset
from vfsbench.harbor.export import export
from vfsbench.suites._enterpriseops_gym import (corrected_checks, extracted,
                                                score)


class ExpansionTests(unittest.IsolatedAsyncioTestCase):

    def test_claw_export_preserves_agent_and_grader_boundary(self):
        suite = load_dataset("claweval")
        self.assertIsInstance(suite, ClawEval)
        self.assertEqual(len(suite), 14)
        task = suite.get_task("T042_scheduled_task_management")
        with tempfile.TemporaryDirectory() as directory:
            job = export(suite, Path(directory) / "job", task_ids=[task.id])
            folder = job.parent / "tasks" / task.id
            self.assertIn("scheduler", (folder / "instruction.md").read_text())
            self.assertTrue((folder / "solution/trajectory.sh").is_file())
            self.assertEqual(
                [p.name for p in (folder / "environment").iterdir()],
                ["vfsbench.json"])
            self.assertFalse((folder / "workspace/verifier").exists())

    def test_sql_result_shapes_and_corrections(self):
        self.assertEqual(extracted({"rows": [[1]]}), 1)
        self.assertEqual(extracted({"data": [{"count": 1}]}), 1)
        self.assertEqual(extracted({"rows": []}), [])
        original = [
            dict(gym_name="gym-email-mcp",
                 name="incident",
                 validation_config={
                     "query": "example",
                     "expected_value": 1,
                     "comparison_type": "equals"
                 })
        ]
        corrected = corrected_checks(
            "task_20251222_120551_813_1628b966_8e21a82f", original)
        states = {
            "gym-itsm-mcp": {
                "example": {
                    "value": 1
                }
            },
            "gym-email-mcp": {
                "example": {
                    "error": "no such table"
                }
            }
        }
        self.assertEqual(
            score(states, corrected, "gym-email-mcp")["reward"], 1)
        self.assertEqual(
            score(states, original, "gym-email-mcp", upstream=True)["reward"],
            0)
        with self.assertRaisesRegex(RuntimeError, "no such table"):
            score(states, original, "gym-email-mcp")
        states["gym-itsm-mcp"]["example"]["value"] = "1"
        self.assertEqual(
            score(states, corrected, "gym-email-mcp")["reward"], 0)

    @unittest.skipUnless(os.getenv("VFSBENCH_TEST_ENTERPRISEOPS_DOCKER"),
                         "requires local simulator images")
    async def test_private_mail_settings_round_trip(self):
        task = EnterpriseOps().get_task(
            "task_20251128_154607_365_1628b966_a730b5cf")
        async with task.start() as trial, task.start() as blank:
            for command, args in [
                ("update-pop-settings",
                 dict(userId="me",
                      accessWindow="allMail",
                      disposition="leaveInInbox")),
                ("update-imap-settings",
                 dict(userId="me",
                      enabled=True,
                      autoExpunge=False,
                      expungeBehavior="trash",
                      maxFolderSize="0")),
            ]:
                result = await trial.exec(
                    f"gym-email-mcp {command} '{json.dumps(args)}'")
                self.assertEqual(result.return_code, 0, result.stderr)
            self.assertEqual((await trial.verify()).reward, 1)
            self.assertEqual((await blank.verify()).reward, 0)
