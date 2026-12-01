import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from aiohttp.test_utils import TestServer
from vfsbench import EnterpriseOps, TrialConfig, load_dataset
from vfsbench._mock_server import Registry, application
from vfsbench.harbor.export import export


class EnterpriseOpsTests(unittest.IsolatedAsyncioTestCase):

    def test_selected_release_and_harbor_oracle(self):
        suite = load_dataset("enterpriseops")
        self.assertIsInstance(suite, EnterpriseOps)
        self.assertEqual(len(suite), 649)
        self.assertEqual(
            sum("upstream_verifiers" in task.manifest for task in suite), 9)
        task = suite[0]
        self.assertTrue(task.instruction.startswith("Hey team,"))
        self.assertTrue(
            task.system_prompt.startswith("# **CSM Assistant Policy**"))
        with tempfile.TemporaryDirectory() as temp:
            job = export(suite, Path(temp) / "job", task_ids=[task.id])
            folder = job.parent / "tasks" / task.id
            prompt = (folder / "instruction.md").read_text()
            self.assertIn(
                f"{task.system_prompt}\n\n## Customer request\n\n"
                f"{task.instruction}", prompt)
            self.assertEqual((folder / "solution/solve.sh").read_bytes(),
                             task.file("solution/solve.sh").read_bytes())
            self.assertEqual(
                {p.name
                 for p in (folder / "environment").iterdir()},
                {"vfsbench.json"})

    async def test_isolated_state_grading_and_selected_tools(self):
        task = EnterpriseOps()[0]
        with patch.dict(os.environ, {"VFSBENCH_SERVER_TOKEN": "test"}):
            async with TestServer(application("test", Registry())) as server:
                config = TrialConfig(server_url=str(server.make_url("/")))
                async with task.start(config=config) as trial:
                    self.assertTrue(
                        trial.instructions.startswith(task.system_prompt))
                    self.assertNotIn(task.instruction, trial.instructions)
                    self.assertIn("2025-11-19", trial.instructions)
                    self.assertFalse(
                        await trial.workspace.vfs.exists("/solution/solve.sh"))
                    self.assertFalse(
                        await
                        trial.workspace.vfs.exists("/verifier/verifiers.json"))
                    tools = json.loads(
                        task.file(
                            "workspace/tools.json").read_bytes())[0]["tools"]
                    skill = await trial.workspace.vfs.read("/SKILL.md",
                                                           raw=True)
                    for t in tools:
                        self.assertIn(t["name"].replace("_", "-").encode(),
                                      skill)
                    refused = await trial.exec(
                        "sn-csm-server search-cases '{}'")
                    self.assertNotEqual(refused.return_code, 0)
                    state = await trial.service_state("sn-csm-server")
                    clone = (await trial.server.clone(trial.id))["run"]
                    try:
                        script = task.file("solution/solve.sh").read_text()
                        result = await trial.exec(script)
                        self.assertEqual(result.return_code, 0, result.stderr)
                        self.assertEqual(await trial.server.state(clone),
                                         state)
                        self.assertNotEqual(
                            await trial.service_state("sn-csm-server"), state)
                        grade = await trial.verify()
                        self.assertEqual(grade.reward, 1)
                        self.assertEqual(grade.details["verifiers_passed"], 5)
                    finally:
                        await trial.server.stop(clone)
                async with task.start(config=config) as fresh:
                    self.assertEqual((await fresh.verify()).reward, 0)

    async def test_wayne_next_year_uses_scenario_clock(self):
        task = EnterpriseOps()["task_20260101_122222_300_ad5a67e3_3757206c"]
        with patch.dict(os.environ, {"VFSBENCH_SERVER_TOKEN": "test"}):
            async with TestServer(application("test", Registry())) as server:
                config = TrialConfig(server_url=str(server.make_url("/")))
                async with task.start(config=config) as trial:
                    today = await trial.exec("date -u +%Y-%m-%d")
                    self.assertEqual(today.stdout.strip(), "2025-12-31")
                    self.assertIn(today.stdout.strip(), trial.instructions)
                    next_year = int(today.stdout[:4]) + 1
                    script = task.file("solution/solve.sh").read_text()
                    result = await trial.exec(script)
                    self.assertEqual(result.return_code, 0, result.stderr)
                    records = [
                        json.loads(line)
                        for line in result.stdout.splitlines()
                    ]
                    contract = next(
                        r for r in records
                        if isinstance(r, dict) and "contract_price" in r)
                    self.assertEqual(contract["sys_created_on"][:10],
                                     today.stdout.strip())
                    self.assertEqual(contract["start_date"],
                                     f"{next_year}-01-01")
                    self.assertEqual(contract["end_date"],
                                     f"{next_year}-12-31")
                    self.assertEqual((await trial.verify()).reward, 1)

    async def test_incomplete_work_fails_corrected_checks(self):
        # Each mutation leaves a different requested outcome incomplete.
        mutations = [
            ("task_20260108_160928_699_391f1eff_905701cb", "send-notification",
             "", "3:"),
            ("task_20251201_164641_724_109c89c0_1b29acb9",
             "update-user-details", "", "4:"),
            ("task_20260106_192119_816_ad5a67e3_87a5a87c", None,
             "sn-csm-server update-case " +
             """'{"case_id":1,"assignment_group_id":3,"state":"new"}'""",
             "2:"),
            ("task_20251210_002938_761_897c3e0b_f075229a", None,
             "sn-csm-server update-case " +
             """'{"case_id":1233,"state":"in_progress"}'""", "2:"),
        ]
        suite = EnterpriseOps()
        with patch.dict(os.environ, {"VFSBENCH_SERVER_TOKEN": "test"}):
            async with TestServer(application("test", Registry())) as server:
                config = TrialConfig(server_url=str(server.make_url("/")))
                for slug, omit, extra_command, check in mutations:
                    task = suite[slug]
                    with self.subTest(task=slug):
                        async with task.start(config=config) as trial:
                            lines = task.file(
                                "solution/solve.sh").read_text().splitlines()
                            if omit:
                                lines = [
                                    line for line in lines
                                    if not line.startswith(
                                        f"sn-csm-server {omit} ")
                                ]
                            result = await trial.exec("\n".join(
                                [*lines, extra_command]))
                            self.assertEqual(result.return_code, 0,
                                             result.stderr)
                            grade = await trial.verify()
                            self.assertEqual(grade.reward, 0)
                            self.assertEqual([
                                v for k, v in grade.details["checks"].items()
                                if k.startswith(check)
                            ], [False])
                            self.assertEqual(
                                grade.details["upstream"]["reward"], 0)

    async def test_globex_handover_accepts_email(self):
        task = EnterpriseOps()["task_20251201_164641_724_109c89c0_1b29acb9"]
        with patch.dict(os.environ, {"VFSBENCH_SERVER_TOKEN": "test"}):
            async with TestServer(application("test", Registry())) as server:
                config = TrialConfig(server_url=str(server.make_url("/")))
                async with task.start(config=config) as trial:
                    script = task.file("solution/solve.sh").read_text()
                    self.assertIn('"channel":"web"', script)
                    result = await trial.exec(
                        script.replace('"channel":"web"', '"channel":"email"'))
                    self.assertEqual(result.return_code, 0, result.stderr)
                    grade = await trial.verify()
                    self.assertEqual(grade.reward, 1)
                    self.assertEqual(grade.details["upstream"]["reward"], 0)
