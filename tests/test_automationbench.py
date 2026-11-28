import json
import os
import unittest
from pathlib import Path
from unittest.mock import patch

from aiohttp.test_utils import TestServer
from vfsbench import AutomationBench, TrialConfig, load_dataset
from vfsbench._mock_server import Registry, application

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

    async def test_reference_solution_and_clone(self):
        task = AutomationBench()["finance-invoice-email-extract"]
        script = (PORT / task.id / "harbor/solution/solve.sh").read_text()
        with patch.dict(os.environ, {"VFSBENCH_SERVER_TOKEN": "test"}):
            async with TestServer(application("test",
                                              Registry())) as controller:
                config = TrialConfig(server_url=str(controller.make_url("/")))
                async with task.start(config=config) as fresh, task.start(
                        config=config) as trial:
                    self.assertEqual((await fresh.verify()).reward, 0)
                    self.assertFalse(
                        await
                        trial.workspace.vfs.exists("/verifier/task.json"))
                    search = await trial.exec(
                        'api search --query "inbox messages" --top-k 1')
                    self.assertEqual(search.return_code, 0, search.stderr)
                    self.assertEqual(json.loads(search.stdout)["count"], 1)
                    self.assertNotEqual(
                        (await
                         trial.exec(f"curl {controller.make_url('/_kit/runs')}"
                                    )).return_code, 0)
                    result = await trial.exec(script)
                    self.assertEqual(result.return_code, 0, result.stderr)
                    self.assertEqual((await trial.verify()).reward, 1)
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
