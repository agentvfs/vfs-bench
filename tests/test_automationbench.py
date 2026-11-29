import base64
import json
import os
import shlex
import ssl
import unittest
from pathlib import Path
from unittest.mock import patch

import aiohttp
from aiohttp.test_utils import TestServer
from mirage.io.network import network_rule, run_with_network
from vfsbench import AutomationBench, TrialConfig, load_dataset
from vfsbench._mock_server import Registry, application
from vfsbench.suites._automationbench_http import provider_api, service_routes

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
        task = AutomationBench()["finance-invoice-email-extract"]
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
        task = AutomationBench()["finance-invoice-email-extract"]
        with patch.dict(os.environ, {"VFSBENCH_SERVER_TOKEN": "test"}):
            async with TestServer(application("test",
                                              Registry())) as controller:
                config = TrialConfig(server_url=str(controller.make_url("/")))
                async with task.start(config=config) as first, task.start(
                        config=config) as second:
                    host = "www.googleapis.com"
                    path = f"{host}/drive/v3/files"
                    network = first.workspace.network
                    for port in (80, 443):
                        address = f"{host}:{port}"
                        target = network["routes"][address]
                        self.assertIn(target, network["allowed_domains"])
                        self.assertNotEqual(
                            target,
                            second.workspace.network["routes"][address])
                    self.assertNotIn("api.hubapi.com:443", network["routes"])
                    auth = '-H "Authorization: Bearer $API_TOKEN"'
                    http = await first.exec(f"curl -f {auth} http://{path}")
                    self.assertEqual(http.return_code, 0, http.stderr)
                    files = json.loads(http.stdout)["files"]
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
                            async with client.get(url,
                                                  ssl=tls,
                                                  headers=headers) as reply:
                                self.assertEqual(reply.status, 200)
                                self.assertEqual((await reply.json())["files"],
                                                 files)
                            async with client.post(url,
                                                   ssl=tls,
                                                   headers=headers,
                                                   json={"name": "route-test"
                                                         }) as created:
                                self.assertEqual(created.status, 200)
                                return (await created.json())["id"]

                    file_id = await run_with_network(network_rule(network),
                                                     check_https())
                    url = f"https://{path}/{file_id}"
                    args = shlex.quote(
                        json.dumps({
                            "method": "GET",
                            "url": url
                        }))
                    command = f"api fetch {args}"
                    result = json.loads((await first.exec(command)).stdout)
                    self.assertEqual(result["name"], "route-test")
                    other = json.loads((await second.exec(command)).stdout)
                    self.assertEqual(other["error"]["code"], 404)

    async def test_reference_solution_and_clone(self):
        task = AutomationBench()["finance-invoice-email-extract"]
        script = (PORT / task.id / "harbor/solution/solve.sh").read_text()
        with patch.dict(os.environ, {"VFSBENCH_SERVER_TOKEN": "test"}):
            async with TestServer(application("test",
                                              Registry())) as controller:
                config = TrialConfig(server_url=str(controller.make_url("/")))
                legacy = TrialConfig(server_url=config.server_url,
                                     suite_options={"cli_format": "flags"})
                async with task.start(config=config) as fresh, task.start(
                        config=legacy, instructions_file=True) as trial:
                    self.assertFalse(
                        await
                        trial.workspace.vfs.exists("/verifier/task.json"))
                    search_cmd = (
                        'api search --query "List or search messages '
                        'in Gmail" --top-k 3')
                    fetch_cmd = ("api fetch --method GET --url "
                                 "'https://gmail.googleapis.com/gmail/v1/"
                                 "users/me/messages'")
                    guide = (
                        await
                        trial.workspace.vfs.read("/INSTRUCTIONS.md")).decode()
                    self.assertIn(search_cmd, guide)
                    self.assertIn(fetch_cmd, guide)
                    query = "List or search messages in Gmail"
                    url = ("https://gmail.googleapis.com/gmail/v1/"
                           "users/me/messages")
                    search_args = f'{{"query":"{query}","top_k":3}}'
                    fetch_args = f'{{"method":"GET","url":"{url}"}}'
                    native_search = f"api search '{search_args}'"
                    native_fetch = f"api fetch '{fetch_args}'"
                    skill = (await
                             fresh.workspace.vfs.read("/SKILL.md")).decode()
                    self.assertIn(native_search, skill)
                    self.assertIn(native_fetch, skill)
                    examples = [line.strip() for line in skill.splitlines()]
                    build = next(i for i, line in enumerate(examples)
                                 if line.startswith("args=$(jq"))
                    script_lines = examples[build:build + 2]
                    write = await fresh.exec("\n".join(script_lines))
                    self.assertEqual(write.return_code, 0, write.stderr)
                    self.assertEqual(
                        json.loads(write.stdout)["name"], "Today's notes")
                    encode = next(line for line in examples
                                  if line.startswith("api base64-encode "))
                    encoded = await fresh.exec(encode)
                    self.assertEqual(encoded.stdout.strip(), "SGVsbG8=")
                    message = b"Today's notes\r\nSecond line\n"
                    await fresh.workspace.vfs.write("/workspace/message.txt",
                                                    message)
                    from_file = next(line for line in examples
                                     if "jq -Rs" in line)
                    encoded = await fresh.exec(from_file)
                    self.assertEqual(encoded.return_code, 0, encoded.stderr)
                    self.assertEqual(base64.urlsafe_b64decode(encoded.stdout),
                                     message)
                    native_encode = """api base64-encode '{"text":"hello"}'"""
                    for native, flags in [(native_search, search_cmd),
                                          (native_fetch, fetch_cmd),
                                          (native_encode,
                                           "api base64-encode --text hello")]:
                        observed = await fresh.exec(native)
                        reference = await trial.exec(flags)
                        self.assertEqual(observed.return_code, 0,
                                         observed.stderr)
                        self.assertEqual(reference.return_code, 0,
                                         reference.stderr)
                        self.assertEqual(observed.stdout, reference.stdout)
                    self.assertNotEqual(
                        (await
                         trial.exec(f"curl {controller.make_url('/_kit/runs')}"
                                    )).return_code, 0)
                    result = await trial.exec(script)
                    self.assertEqual(result.return_code, 0, result.stderr)
                    self.assertEqual((await trial.verify()).reward, 1)
                    self.assertEqual((await fresh.verify()).reward, 0)
                    server = trial.server
                    clone = (await server.clone(trial.id))["run"]
                    try:
                        self.assertEqual(await server.state(trial.id), await
                                         server.state(clone))
                        url = ("https://gmail.googleapis.com"
                               "/gmail/v1/users/me/messages")
                        await server.call(clone, "api", "api_fetch", {
                            "method": "GET",
                            "url": url
                        })
                        self.assertNotEqual(await server.state(trial.id), await
                                            server.state(clone))
                    finally:
                        await server.stop(clone)
                self.assertEqual(await server.list_runs(), [])
