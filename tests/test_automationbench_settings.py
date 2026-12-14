import json
import shlex
import unittest
from dataclasses import replace
from datetime import UTC, datetime
from pathlib import Path
from urllib.parse import urlsplit

import aiohttp
import yaml
from vfsbench import AutomationBench, TrialConfig
from vfsbench.suites._automationbench_http import provider_api, service_routes
from vfsbench.suites.automationbench import api_guide

from tests.support import mock_controller

PORT = Path(
    __file__).resolve().parents[1] / "vfs-bench-2/datasets/automationbench"
CATALOG = PORT / "graders/routes.json"


class AutomationBenchSettingsTests(unittest.IsolatedAsyncioTestCase):

    def test_release_matches_each_mirage_workspace(self):
        suite = AutomationBench()
        self.assertEqual(len(suite), 30)
        for task in suite:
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
                now = datetime.fromisoformat(
                    docs["world"]["meta"]["current_time"])
                if now.tzinfo is None:
                    now = now.replace(tzinfo=UTC)
                self.assertEqual(now, datetime.fromisoformat(meta["epoch"]))
                self.assertEqual(meta["calls"], 0)
                tools = workspace / settings["tools"]["file"]
                self.assertEqual(files["workspace/tools.json"].read_bytes(),
                                 tools.read_bytes())
                (service, ) = json.loads(tools.read_bytes())
                schemas = {
                    tool["name"]: tool["parameters"]
                    for tool in service["tools"]
                }
                self.assertEqual(
                    {
                        name: schema["required"]
                        for name, schema in schemas.items()
                    }, {
                        "search": ["query"],
                        "fetch": ["method", "url"],
                        "base64-encode": ["text"],
                        "get-current-time": []
                    })
                properties = schemas["fetch"]["properties"]
                for key, types in [("params", {"object", "null"}),
                                   ("body", {"object", "array", "null"})]:
                    self.assertEqual(
                        {alt["type"]
                         for alt in properties[key]["anyOf"]}, types)

                connected, routes = service_routes(CATALOG, fixture)
                services = docs["world"].keys() - {"meta"}
                self.assertEqual(set(connected), services)
                self.assertTrue(
                    rubric["initial_state"].keys() <= docs["world"].keys())
                prefixes = tuple(name + "_" for name in services)
                for assertion in rubric["assertions"]:
                    self.assertTrue(assertion["type"].startswith(prefixes),
                                    assertion["type"])
                catalog_hosts = {host for host, _ in routes}
                for hosts in connected.values():
                    self.assertTrue(hosts)
                    self.assertLessEqual(hosts, catalog_hosts)

                guide = api_guide(task.manifest["cli_format"], connected)
                command = next(line for line in guide.splitlines()
                               if line.strip().startswith("api fetch "))
                args = json.loads(shlex.split(command)[2])
                self.assertEqual(args["params"], {"maxResults": 3})
                url = urlsplit(args["url"])
                self.assertIn(url.hostname, set().union(*connected.values()))
                self.assertIn((url.hostname, args["method"]), routes)
                # Calendar shares the Drive host but cannot use its API.
                if "google_drive" not in connected:
                    self.assertNotIn("/drive/v3/", guide)
                if "gmail" not in connected:
                    self.assertNotIn("gmail.googleapis.com", guide)

    async def test_unsupported_settings_fail_before_starting_services(self):
        task = AutomationBench()["finance-budget-reallocation"]
        for options in ({"rubric": "unknown"}, {"cli_format": "unknown"}):
            with self.subTest(options=options), self.assertRaisesRegex(
                    ValueError, "Unsupported AutomationBench"):
                async with task.start(config=TrialConfig(
                        suite_options=options)):
                    self.fail("Invalid settings started a trial")

    async def test_http_repeated_parameters_and_json_bodies(self):
        task = AutomationBench()["finance-budget-reallocation"]
        fixture = json.loads(task.file("mock/fixture.json").read_bytes())
        _, catalog = service_routes(CATALOG, fixture)
        gmail = "gmail.googleapis.com"
        bamboohr = "api.bamboohr.com"

        async def echo(args):
            return json.dumps(args)

        async with provider_api({gmail, bamboohr}, catalog,
                                echo) as (routes, token, _):
            async with aiohttp.ClientSession(
                    headers={"Authorization": "Bearer " + token}) as client:
                messages = "http://" + routes[
                    gmail + ":80"] + "/gmail/v1/users/me/messages"
                async with client.get(messages +
                                      "?labelIds=INBOX&labelIds=UNREAD",
                                      headers={"Host": gmail}) as response:
                    self.assertEqual((await response.json())["params"],
                                     {"labelIds": ["INBOX", "UNREAD"]})
                async with client.get(messages + "?maxResults=1&maxResults=2",
                                      headers={"Host": gmail}) as response:
                    self.assertEqual(response.status, 400)
                    self.assertEqual((await response.json())["error"]["code"],
                                     400)
                categories = ("http://" + routes[bamboohr + ":80"] +
                              "/api/gateway.php/workspace/v1/files/categories")
                for body in ({"name": "Reports"}, ["Reports", "Notes"]):
                    async with client.post(categories,
                                           headers={"Host": bamboohr},
                                           json=body) as response:
                        self.assertEqual((await response.json())["body"], body)

    async def test_guide_reads_connected_services_in_both_cli_formats(self):
        suite = AutomationBench()
        async with mock_controller() as base:
            for task in suite:
                for style in ("mirage-mcp", "flags"):
                    with self.subTest(task=task.id, style=style):
                        config = replace(base,
                                         suite_options={"cli_format": style})
                        async with task.start(config=config,
                                              instructions_file=True) as trial:
                            await self._check_examples(
                                trial, style, task.manifest["system_time"])

    async def _check_examples(self, trial, style, epoch):
        if style == "mirage-mcp":
            help_text = (await trial.exec("api search --help")).stdout
            schema = json.loads(help_text.strip().splitlines()[-1])
            self.assertEqual(schema["required"], ["query"])
            self.assertEqual(schema["properties"]["top_k"]["default"], 5)
        guide = (await trial.workspace.vfs.read("/INSTRUCTIONS.md")).decode()
        skill = (await trial.workspace.vfs.read("/SKILL.md")).decode()
        self.assertIn(guide, skill)
        outputs = []
        for prefix in ("api get-current-time", "api search ", "api fetch ",
                       "curl "):
            command = next(line.strip() for line in guide.splitlines()
                           if line.strip().startswith(prefix))
            result = await trial.exec(command)
            self.assertEqual(result.return_code, 0, result.stderr)
            outputs.append(json.loads(result.stdout))
        clock, search, fetched, direct = outputs
        self.assertEqual(clock["now"], epoch)
        self.assertEqual(clock["timezone"], "UTC")
        self.assertGreater(search["count"], 0)
        self.assertNotIn("error", fetched)
        self.assertEqual(len(fetched["messages"]), 3)
        self.assertEqual(fetched, direct)
