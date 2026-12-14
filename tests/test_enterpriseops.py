import json
import tempfile
import unittest
from pathlib import Path

from scripts.datasets.enterpriseops import audit as csm
from vfsbench import EnterpriseOps, load_dataset
from vfsbench.harbor.export import export

from tests.support import mock_controller


class CSMOutcomeTests(unittest.IsolatedAsyncioTestCase):

    @classmethod
    def setUpClass(cls):
        cls.suite = EnterpriseOps(local_files_only=True)
        cls.rules = json.loads(csm.RULES.read_bytes())

    def test_release_controls(self):
        controls = []
        for slug, checks in self.rules.items():
            task = self.suite[slug]
            self.assertEqual(task.manifest["domain"], "csm")
            reference = task.file("solution/solve.sh").read_text()
            for label, script in csm.mutations(task, reference, checks):
                self.assertNotEqual(script, reference, (slug, label))
                controls.append((slug, label))
        self.assertEqual(len(self.rules), 47)
        self.assertEqual(len(controls), 94)
        self.assertEqual(len(set(controls)), len(controls))

    async def grade(self, task, config, script):
        async with task.start(config=config) as trial:
            if script:
                result = await trial.exec(script)
                self.assertEqual(result.return_code, 0, result.stderr)
            return await trial.verify()

    async def test_closed_case_requires_evidence_of_the_right_lookup(self):
        task = self.suite["task_20251127_070938_325_b393a327_a40b1f4e"]
        # CS-0000013 is also closed. The unchanged seed satisfies both
        # upstream checks even when the wrong case was read.
        cases = [
            ("reference", task.file("solution/solve.sh").read_text(), 1),
            ("by ID", csm.command("search-cases", {"case_id": 1213}), 1),
            ("other closed case", csm.command("search-cases",
                                              {"case_id": 13}), 0),
            ("blank", "", 0),
        ]
        async with mock_controller() as config:
            for label, script, expected in cases:
                with self.subTest(control=label):
                    grade = await self.grade(task, config, script)
                    self.assertEqual(grade.details["upstream_score"], 1)
                    self.assertEqual(grade.reward, expected)

    async def test_requested_outcomes_and_mutations(self):
        controls = {
            "task_20251212_222304_435_66392a82_815cd745":
            ["recipient", "recipient", "extra_251", "extra_1142"],
            "task_20251125_152842_063_b393a327_9622ac64": ["domain", "asset"],
            "task_20251205_153330_906_a8eea1c0_8c7a6205": ["description"],
            "task_20251210_183114_382_99ba2325_071a72ab":
            ["article", "omit_update-case"],
            "task_20260102_155148_014_accab84d_910b176a": [
                "description", "omit_link-new-case-sla",
                "omit_link-new-case-sla"
            ],
        }
        async with mock_controller() as config:
            for slug, expected in controls.items():
                task = self.suite[slug]
                checks = self.rules[slug]
                reference = task.file("solution/solve.sh").read_text()
                with self.subTest(task=slug, control="reference"):
                    grade = await self.grade(task, config, reference)
                    self.assertEqual(grade.reward, 1, grade.details)
                seen = []
                for label, script in csm.mutations(task, reference, checks):
                    with self.subTest(task=slug, control=label):
                        seen.append(label.rsplit("_", 1)[0])
                        grade = await self.grade(task, config, script)
                        self.assertEqual(grade.reward, 0)
                        failed = {
                            k.split(":", 1)[1]
                            for k, v in grade.details["checks"].items()
                            if not v
                        }
                        self.assertTrue(
                            failed.intersection(c["name"] for c in checks),
                            grade.details)
                self.assertCountEqual(seen, expected, slug)

    async def test_incident_accepts_a_synonym(self):
        task = self.suite["task_20251205_153330_906_a8eea1c0_8c7a6205"]
        reference = task.file("solution/solve.sh").read_text()
        script = reference.replace("Dataplane crashes repeatedly",
                                   "Repeated data-plane failures")
        self.assertNotEqual(script, reference)
        async with mock_controller() as config:
            grade = await self.grade(task, config, script)
            self.assertEqual(grade.reward, 1, grade.details)

    async def test_recipients_must_match_their_own_cases(self):
        task = self.suite["task_20251212_222304_435_66392a82_815cd745"]
        reference = task.file("solution/solve.sh").read_text()
        first, second = self.rules[task.id][0]["deliveries"]
        script = reference.replace(first[1], "SWAP").replace(
            second[1], first[1]).replace("SWAP", second[1])
        self.assertNotEqual(script, reference)
        async with mock_controller() as config:
            grade = await self.grade(task, config, script)
            self.assertEqual(grade.reward, 0)
            self.assertEqual(grade.details["upstream_score"], 1)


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
        async with mock_controller() as config:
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
                    task.file("workspace/tools.json").read_bytes())[0]["tools"]
                skill = await trial.workspace.vfs.read("/SKILL.md", raw=True)
                for t in tools:
                    self.assertIn(t["name"].replace("_", "-").encode(), skill)
                refused = await trial.exec("sn-csm-server search-cases '{}'")
                self.assertNotEqual(refused.return_code, 0)
                state = await trial.service_state("sn-csm-server")
                clone = (await trial.server.clone(trial.id))["run"]
                try:
                    script = task.file("solution/solve.sh").read_text()
                    result = await trial.exec(script)
                    self.assertEqual(result.return_code, 0, result.stderr)
                    self.assertEqual(await trial.server.state(clone), state)
                    self.assertNotEqual(
                        await trial.service_state("sn-csm-server"), state)
                    grade = await trial.verify()
                    self.assertEqual(grade.reward, 1)
                    self.assertEqual(grade.details["verifiers_passed"], 6)
                finally:
                    await trial.server.stop(clone)
            async with task.start(config=config) as fresh:
                self.assertEqual((await fresh.verify()).reward, 0)

    async def test_wayne_next_year_uses_scenario_clock(self):
        task = EnterpriseOps()["task_20260101_122222_300_ad5a67e3_3757206c"]
        async with mock_controller() as config:
            async with task.start(config=config) as trial:
                today = await trial.exec("date -u +%Y-%m-%d")
                self.assertEqual(today.stdout.strip(), "2025-12-31")
                self.assertIn(today.stdout.strip(), trial.instructions)
                next_year = int(today.stdout[:4]) + 1
                script = task.file("solution/solve.sh").read_text()
                result = await trial.exec(script)
                self.assertEqual(result.return_code, 0, result.stderr)
                records = [
                    json.loads(line) for line in result.stdout.splitlines()
                ]
                contract = next(
                    r for r in records
                    if isinstance(r, dict) and "contract_price" in r)
                self.assertEqual(contract["sys_created_on"][:10],
                                 today.stdout.strip())
                self.assertEqual(contract["start_date"], f"{next_year}-01-01")
                self.assertEqual(contract["end_date"], f"{next_year}-12-31")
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
        async with mock_controller() as config:
            for slug, omit, extra_command, check in mutations:
                task = suite[slug]
                with self.subTest(task=slug):
                    async with task.start(config=config) as trial:
                        lines = task.file(
                            "solution/solve.sh").read_text().splitlines()
                        if omit:
                            lines = [
                                line for line in lines if
                                not line.startswith(f"sn-csm-server {omit} ")
                            ]
                        result = await trial.exec("\n".join(
                            [*lines, extra_command]))
                        self.assertEqual(result.return_code, 0, result.stderr)
                        grade = await trial.verify()
                        self.assertEqual(grade.reward, 0)
                        self.assertEqual([
                            v for k, v in grade.details["checks"].items()
                            if k.startswith(check)
                        ], [False])
                        self.assertEqual(grade.details["upstream"]["reward"],
                                         0)

    async def test_globex_handover_accepts_email(self):
        task = EnterpriseOps()["task_20251201_164641_724_109c89c0_1b29acb9"]
        async with mock_controller() as config:
            async with task.start(config=config) as trial:
                script = task.file("solution/solve.sh").read_text()
                self.assertIn('"channel":"web"', script)
                result = await trial.exec(
                    script.replace('"channel":"web"', '"channel":"email"'))
                self.assertEqual(result.return_code, 0, result.stderr)
                grade = await trial.verify()
                self.assertEqual(grade.reward, 1)
                self.assertEqual(grade.details["upstream"]["reward"], 0)
