import json
import shlex
import unittest
from dataclasses import replace
from pathlib import Path
from urllib.parse import urlsplit

import yaml
from vfsbench import AutomationBench
from vfsbench.suites._automationbench_http import service_routes
from vfsbench.suites.automationbench import api_guide

from tests.support import mock_controller

PORT = Path(
    __file__).resolve().parents[1] / "vfs-bench-2/datasets/automationbench"
CATALOG = PORT / "mocks/automationbench/data/endpoints.json"


class AutomationBenchSettingsTests(unittest.IsolatedAsyncioTestCase):

    def test_release_matches_each_mirage_workspace(self):
        for task in AutomationBench():
            with self.subTest(task=task.id):
                workspace = PORT / task.id / "workspace"
                settings = yaml.safe_load(
                    (workspace / "workspace.yaml").read_bytes())
                files = task.files([
                    "mock/fixture.json", "workspace/tools.json",
                    "verifier/task.json"
                ])
                fixture = json.loads(files["mock/fixture.json"].read_bytes())
                rubric = json.loads(files["verifier/task.json"].read_bytes())
                docs = {
                    row["name"]: json.loads(row["doc"])
                    for row in fixture["doc"]
                }
                meta = docs["meta"]
                self.assertEqual(meta["task"], task.upstream_id)
                self.assertEqual(meta["task"], rubric["task_name"])
                self.assertEqual(meta["epoch"], task.manifest["system_time"])
                self.assertEqual(meta["epoch"],
                                 settings["fakes"]["automationbench"]["epoch"])
                self.assertEqual(meta["calls"], 0)
                tools = workspace / settings["tools"]["file"]
                self.assertEqual(files["workspace/tools.json"].read_bytes(),
                                 tools.read_bytes())

                connected, routes = service_routes(CATALOG, fixture)
                services = docs["world"].keys() - {"meta"}
                self.assertEqual(set(connected), services)
                self.assertTrue(
                    rubric["initial_state"].keys() <= docs["world"].keys())
                # The Facebook Pages assertion names use the singular.
                prefixes = tuple(
                    ("facebook_page" if name == "facebook_pages" else name) +
                    "_" for name in services)
                for assertion in rubric["assertions"]:
                    self.assertTrue(assertion["type"].startswith(prefixes),
                                    assertion["type"])
                for name, hosts in connected.items():
                    self.assertTrue(hosts)
                    self.assertTrue(
                        (CATALOG.parents[1] / f"app_{name}.ts").is_file())

                guide = api_guide(task.manifest["cli_format"], connected)
                command = next(line for line in guide.splitlines()
                               if line.strip().startswith("api fetch "))
                args = json.loads(shlex.split(command)[2])
                url = urlsplit(args["url"])
                self.assertIn(url.hostname, set().union(*connected.values()))
                self.assertIn((url.hostname, args["method"]), routes)
                # Calendar shares the Drive host but cannot use its API.
                if "google_drive" not in connected:
                    self.assertNotIn("/drive/v3/", guide)
                if "gmail" not in connected:
                    self.assertNotIn("gmail.googleapis.com", guide)

    async def test_guide_reads_connected_services_in_both_cli_formats(self):
        suite = AutomationBench()
        async with mock_controller() as base:
            for task_id in ("finance-invoice-reconciliation",
                            "marketing-ad-platform-audit",
                            "sales-calendly-multi-stakeholder-scheduling"):
                for style in ("mirage-mcp", "flags"):
                    with self.subTest(task=task_id, style=style):
                        config = replace(base,
                                         suite_options={"cli_format": style})
                        async with suite[task_id].start(
                                config=config,
                                instructions_file=True) as trial:
                            await self._check_examples(trial, style)

    async def _check_examples(self, trial, style):
        if style == "mirage-mcp":
            help_text = (await trial.exec("api search --help")).stdout
            schema = json.loads(help_text.strip().splitlines()[-1])
            self.assertEqual(schema["required"], ["query"])
            self.assertEqual(schema["properties"]["top_k"]["default"], 5)
        guide = (await trial.workspace.vfs.read("/INSTRUCTIONS.md")).decode()
        skill = (await trial.workspace.vfs.read("/SKILL.md")).decode()
        self.assertIn(guide, skill)
        outputs = []
        for prefix in ("api search ", "api fetch ", "curl "):
            command = next(line.strip() for line in guide.splitlines()
                           if line.strip().startswith(prefix))
            result = await trial.exec(command)
            self.assertEqual(result.return_code, 0, result.stderr)
            outputs.append(json.loads(result.stdout))
        search, fetched, direct = outputs
        self.assertGreater(search["count"], 0)
        self.assertNotIn("error", fetched)
        self.assertEqual(fetched, direct)
