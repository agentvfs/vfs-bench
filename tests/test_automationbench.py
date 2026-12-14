import base64
import json
import shlex
import ssl
import unittest
from dataclasses import replace
from pathlib import Path
from urllib.parse import urljoin

import aiohttp
from mirage.io.network import network_rule, run_with_network
from vfsbench import AutomationBench, load_dataset
from vfsbench.suites._automationbench_http import provider_api, service_routes

from tests.support import mock_controller

INVOICE = "finance-invoice-email-extract"
GMAIL = "https://gmail.googleapis.com/gmail/v1/users/me/messages"
PORT = Path(
    __file__).resolve().parents[1] / "vfs-bench-2/datasets/automationbench"


class AutomationBenchTests(unittest.IsolatedAsyncioTestCase):

    def test_catalog(self):
        suite = load_dataset("automationbench")
        self.assertIsInstance(suite, AutomationBench)
        self.assertEqual(
            {task.id
             for task in suite},
            set(
                json.loads(
                    (PORT / "graders/manifest.json").read_bytes())["tasks"]))
        for task in suite:
            with self.subTest(task=task.id):
                self.assertEqual(task.manifest["cli_format"], "mirage-mcp")

    async def test_provider_query_types_and_error_status(self):
        task = AutomationBench()[INVOICE]
        fixture = json.loads(task.file("mock/fixture.json").read_bytes())
        _, catalog = service_routes(
            PORT / "mocks/automationbench/data/endpoints.json", fixture)
        hosts = {"slack.com", "sheets.googleapis.com", "demo.docusign.net"}

        async def fetch(args):
            if args["method"] == "POST":
                return json.dumps({
                    "code": 404,
                    "message": "Workspace not found"
                })
            return args["params"]

        async with provider_api(hosts, catalog, fetch) as (routes, token, _):
            async with aiohttp.ClientSession() as client:

                def request(method, host, path):
                    url = "http://" + routes[host + ":80"] + path
                    headers = {
                        "Host": host,
                        "Authorization": "Bearer " + token
                    }
                    return client.request(method, url, headers=headers)

                path = "/api/conversations.list?limit=2&cursor=001"
                for value, expected in [("false", False), ("true", True)]:
                    async with request("GET", "slack.com",
                                       path + "&exclude_archived=" +
                                       value) as response:
                        self.assertEqual(
                            await response.json(), {
                                "limit": 2,
                                "cursor": "001",
                                "exclude_archived": expected
                            })
                async with request(
                        "GET", "sheets.googleapis.com",
                        "/v4/spreadsheets/ss1/values:batchGet?ranges=A1"
                ) as response:
                    self.assertEqual(await response.json(), {"ranges": ["A1"]})
                async with request(
                        "POST", "demo.docusign.net",
                        "/restapi/v2.1/accounts/1/workspaces/missing/users"
                ) as response:
                    self.assertEqual(response.status, 404)
                    self.assertEqual((await response.json())["code"], 404)

    async def test_provider_routes_share_only_the_current_trial_state(self):
        task = AutomationBench()[INVOICE]
        async with (mock_controller() as config, task.start(config=config) as
                    first, task.start(config=config) as second):
            host = "www.googleapis.com"
            path = f"{host}/drive/v3/files"
            network = first.workspace.network
            for port in (80, 443):
                address = f"{host}:{port}"
                target = network["routes"][address]
                self.assertIn(target, network["allowed_domains"])
                self.assertNotEqual(
                    target, second.workspace.network["routes"][address])
            self.assertNotIn("api.hubapi.com:443", network["routes"])
            auth = '-H "Authorization: Bearer $API_TOKEN"'
            http = await self._output(first, f"curl -f {auth} http://{path}")
            files = json.loads(http)["files"]
            self.assertTrue(files)
            ca = await first.workspace.vfs.read(
                first.workspace.env["SSL_CERT_FILE"])
            tls = ssl.create_default_context(cadata=ca.decode())

            async def check_https():
                async with aiohttp.ClientSession() as client:
                    url = f"https://{path}"
                    wrong_token = second.workspace.env["API_TOKEN"]
                    wrong = {"Authorization": f"Bearer {wrong_token}"}
                    async with client.get(url, ssl=tls,
                                          headers=wrong) as denied:
                        self.assertEqual(denied.status, 401)
                    token = first.workspace.env["API_TOKEN"]
                    headers = {"Authorization": f"Bearer {token}"}
                    async with client.get(url, ssl=tls,
                                          headers=headers) as reply:
                        self.assertEqual(reply.status, 200)
                        self.assertEqual((await reply.json())["files"], files)
                    async with client.post(url,
                                           ssl=tls,
                                           headers=headers,
                                           json={"name":
                                                 "route-test"}) as created:
                        self.assertEqual(created.status, 200)
                        return (await created.json())["id"]

            file_id = await run_with_network(network_rule(network),
                                             check_https())
            url = f"https://{path}/{file_id}"
            args = shlex.quote(json.dumps({"method": "GET", "url": url}))
            command = f"api fetch {args}"
            result = json.loads(await self._output(first, command))
            self.assertEqual(result["name"], "route-test")
            other = json.loads(await self._output(second, command))
            self.assertEqual(other["error"]["code"], 404)

    async def _output(self, trial, command):
        result = await trial.exec(command)
        self.assertEqual(result.return_code, 0, result.stderr)
        return result.stdout

    async def test_cli_formats_show_and_execute_equivalent_examples(self):
        task = AutomationBench()[INVOICE]
        async with mock_controller() as config:
            flags = replace(config, suite_options={"cli_format": "flags"})
            async with task.start(config=config) as native, task.start(
                    config=flags, instructions_file=True) as legacy:
                skill = (await native.workspace.vfs.read("/SKILL.md")).decode()
                guide = (
                    await
                    legacy.workspace.vfs.read("/INSTRUCTIONS.md")).decode()
                query = "List or search messages in Gmail"
                examples = [
                    (f"""api search '{{"query":"{query}","top_k":3}}'""",
                     f'api search --query "{query}" --top-k 3'),
                    (f"""api fetch '{{"method":"GET","url":"{GMAIL}"}}'""",
                     f"api fetch --method GET --url '{GMAIL}'"),
                ]
                for command, equivalent in examples:
                    self.assertIn(command, skill)
                    self.assertIn(equivalent, guide)
                    self.assertEqual(await self._output(native, command), await
                                     self._output(legacy, equivalent))
                command = """api base64-encode '{"text":"hello"}'"""
                equivalent = "api base64-encode --text hello"
                self.assertEqual(await self._output(native, command), await
                                 self._output(legacy, equivalent))

    async def test_native_guide_quotes_and_multiline_messages(self):
        task = AutomationBench()[INVOICE]
        async with mock_controller() as config, task.start(
                config=config) as trial:
            skill = (await trial.workspace.vfs.read("/SKILL.md")).decode()
            self.assertIn(trial.instructions, skill)
            # Only the guide contains commands to execute. Mirage may
            # precede it with compact usage entries in /SKILL.md.
            examples = [
                line.strip() for line in trial.instructions.splitlines()
            ]
            build = next(i for i, line in enumerate(examples)
                         if line.startswith("args=$(jq"))
            script = "\n".join(examples[build:build + 2])
            write = await self._output(trial, script)
            self.assertEqual(json.loads(write)["name"], "Today's notes")
            encode = next(line for line in examples
                          if line.startswith("api base64-encode '{"))
            self.assertEqual((await self._output(trial, encode)).strip(),
                             "SGVsbG8=")
            message = b"Today's notes\r\nSecond line\n"
            await trial.workspace.vfs.write("/workspace/message.txt", message)
            from_file = next(line for line in examples if "jq -Rs" in line)
            encoded = await self._output(trial, from_file)
            self.assertEqual(base64.urlsafe_b64decode(encoded), message)
            self.assertEqual((await trial.verify()).reward, 0)

    async def test_agent_cannot_access_grader_or_controller(self):
        task = AutomationBench()[INVOICE]
        async with mock_controller() as config, task.start(
                config=config, instructions_file=True) as trial:
            self.assertFalse(await
                             trial.workspace.vfs.exists("/verifier/task.json"))
            endpoint = urljoin(config.server_url, "/_kit/runs")
            result = await trial.exec(f"curl {endpoint}")
            self.assertNotEqual(result.return_code, 0)

    async def test_solutions_score_only_their_own_trials(self):
        suite = AutomationBench()
        scripts = sorted(PORT.glob("*/harbor/solution/solve.sh"))
        self.assertEqual(len(scripts), 11)
        async with mock_controller() as config:
            flags = replace(config,
                            suite_options={
                                "cli_format": "flags",
                                "rubric": "reviewed",
                            })
            for script in scripts:
                task = suite[script.parents[2].name]
                with self.subTest(task=task.id):
                    async with task.start(config=config) as fresh, task.start(
                            config=flags, instructions_file=True) as solved:
                        await self._output(solved, script.read_text())
                        result = await solved.verify()
                        upstream = result.details["upstream"]
                        self.assertEqual(upstream["partial_credit"], 1)
                        self.assertEqual(result.reward, 1)
                        self.assertEqual((await fresh.verify()).reward, 0)
                        server = solved.server
                    self.assertEqual(await server.list_runs(), [])

    async def test_clone_copies_live_state_then_advances_independently(self):
        task = AutomationBench()[INVOICE]
        async with mock_controller() as config:
            flags = replace(config, suite_options={"cli_format": "flags"})
            async with task.start(config=flags) as trial:
                server = trial.server
                script = PORT / task.id / "harbor/solution/solve.sh"
                await self._output(trial, script.read_text())
                self.assertEqual((await trial.verify()).reward, 1)
                original = await server.state(trial.id)
                clone = (await server.clone(trial.id))["run"]
                try:
                    self.assertEqual(original, await server.state(clone))
                    args = {"method": "GET", "url": GMAIL}
                    await server.call(clone, "api", "api_fetch", args)
                    self.assertNotEqual(original, await server.state(clone))
                    self.assertEqual(original, await server.state(trial.id))
                finally:
                    await server.stop(clone)
            self.assertEqual(await server.list_runs(), [])
