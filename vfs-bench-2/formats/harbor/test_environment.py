"""MirageEnvironment's refresh of the services' state copies.

    uv run --project harbor python -I harbor/test_environment.py

A refresh whose caller is canceled while it copies (a host agent's
refresh loop as its CLI exits, an exec's timeout) still holds the
refresh until its copy is done: the next refresh, the verifier's, starts
its copy only then, since the two would share each state file's
temporary copy.
"""
import asyncio
import json
import tempfile
import threading
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import PropertyMock, patch

import httpx
from harbor.models.task.config import NetworkMode, NetworkPolicy
from harbor.models.trial.paths import TrialPaths
from vfsbench_harbor import environment
from vfsbench_harbor.environment import MirageEnvironment


class AgentHistory(unittest.TestCase):

    def test_commands_run_while_an_agent_ran_are_its(self) -> None:

        def command(n, at):
            return {
                "type": "command",
                "session": "s",
                "timestamp": at,
                "id": f"exec_{n}",
                "command": f"cmd {n}"
            }

        def result(n, at):
            return {
                "type": "result",
                "session": "s",
                "timestamp": at,
                "parent": f"exec_{n}",
                "exit_code": 0,
                "stdout": "",
                "stderr": ""
            }

        events = [
            command(1, 100),
            result(1, 110),
            command(2, 200),
            result(2, 210),
            command(3, 300),
            result(3, 310),
            command(4, 400)
        ]
        # Harbor's command before the agent, the agent's two, one after.
        kept = environment.agent_commands(events, [[150, 350]])
        self.assertEqual([e.get("id") or e.get("parent") for e in kept],
                         ["exec_2", "exec_2", "exec_3", "exec_3"])
        # A block still open ends now: a command without a result counts.
        kept = environment.agent_commands(events, [[150, 250], [390, None]])
        self.assertEqual([e.get("id") or e.get("parent") for e in kept],
                         ["exec_2", "exec_2", "exec_4"])
        self.assertEqual(environment.agent_commands(events, []), [])

    def test_the_daemons_iso_timestamps_are_compared_as_times(self) -> None:
        # GET /logs?format=jsonl stamps each line with an ISO string.
        events = [{
            "type": "command",
            "timestamp": "2026-12-21T06:36:26.905Z",
            "id": "line_1",
            "command": "ls"
        }, {
            "type": "result",
            "timestamp": "2026-12-21T06:36:26.919Z",
            "parent": "line_1",
            "exit_code": "0",
            "stdout": "",
            "stderr": ""
        }]
        at = 1797834986905  # 2026-12-21T06:36:26.905Z in milliseconds
        self.assertEqual(
            len(environment.agent_commands(events, [[at - 1, at + 1]])), 2)
        self.assertEqual(environment.agent_commands(events, [[at + 1, None]]),
                         [])

    def test_agent_history_reads_the_workspaces_logs(self) -> None:
        env = MirageEnvironment.__new__(MirageEnvironment)
        env._workspace_id = "w"
        env._epoch = None
        env._agent_spans = [[0, None]]
        asked = []

        class Client:

            async def get(self, url, params=None):
                asked.append((url, params))
                return httpx.Response(
                    200,
                    text='{"type":"command","timestamp":'
                    '"2026-12-21T06:36:26.905Z","id":"a","command":"ls"}\n',
                    request=httpx.Request("GET", "http://d" + url))

        env._client = Client()
        kept = asyncio.run(env.agent_history())
        self.assertEqual(asked, [("/v1/workspaces/w/logs", {
            "format": "jsonl"
        })])
        self.assertEqual([e["id"] for e in kept], ["a"])

    def test_a_task_epoch_shifts_the_daemons_stamps(self) -> None:
        # clock.ts shifts the daemon's Date.now() to the task's epoch, so
        # /logs stamps commands on that clock, not the host's.
        env = MirageEnvironment.__new__(MirageEnvironment)
        env._workspace_id = "w"
        env._epoch = 1704067200000  # 2024-01-01T00:00:00Z
        env._started = 1797834986000  # the host's time at the trial's start
        env._agent_spans = [[1797834986500, 1797834987500]]

        class Client:

            async def get(self, url, params=None):
                return httpx.Response(
                    200,
                    text='{"type":"command","timestamp":'
                    '"2024-01-01T00:00:01.000Z","id":"a","command":"ls"}\n',
                    request=httpx.Request("GET", "http://d" + url))

        env._client = Client()
        self.assertEqual([e["id"] for e in asyncio.run(env.agent_history())],
                         ["a"])


class CanceledRefresh(unittest.TestCase):

    def setUp(self) -> None:
        self.started = threading.Semaphore(0)
        self.release = threading.Event()
        self.copies = 0
        self.active = 0
        self.peak = 0
        self.snapshot = environment._snapshot
        environment._snapshot = self._copy
        # The refresh's own state, without a trial to start.
        self.env = object.__new__(MirageEnvironment)
        self.env._state = [("view", "live")]
        self.env._refreshing = threading.Lock()
        self.env._stamps = {}
        self.root = tempfile.TemporaryDirectory()
        self.env.trial_paths = TrialPaths(Path(self.root.name))

    def tearDown(self) -> None:
        self.release.set()
        environment._snapshot = self.snapshot
        self.root.cleanup()

    def _copy(self, view, live) -> None:
        self.copies += 1
        self.active += 1
        self.peak = max(self.peak, self.active)
        self.started.release()
        self.release.wait(5)
        self.active -= 1

    async def _scenario(self) -> None:
        first = asyncio.create_task(self.env.refresh_state())
        await asyncio.to_thread(self.started.acquire, timeout=5)
        first.cancel()
        with self.assertRaises(asyncio.CancelledError):
            await first
        second = asyncio.create_task(self.env.refresh_state())
        # The first copy is still running: the second must not start.
        self.assertFalse(await asyncio.to_thread(self.started.acquire,
                                                 timeout=0.3))
        self.assertEqual(self.copies, 1)
        self.release.set()
        await second
        self.assertEqual(self.copies, 2)
        self.assertEqual(self.peak, 1)

    def test_next_refresh_waits_for_a_canceled_copy(self) -> None:
        asyncio.run(self._scenario())


class AgentTrajectory(unittest.TestCase):

    def setUp(self) -> None:
        self.root = tempfile.TemporaryDirectory()
        self.addCleanup(self.root.cleanup)
        root = Path(self.root.name)
        self.env = object.__new__(MirageEnvironment)
        self.env.trial_paths = TrialPaths(root)
        self.env._mounts = {
            "/logs": {
                "root": str(root / "mirage/logs"),
                "mode": "readwrite"
            }
        }
        self.env._state = []
        self.env._refreshing = threading.Lock()
        self.env._stamps = {}
        self.source = self.env.trial_paths.agent_dir / "trajectory.json"
        self.source.parent.mkdir(parents=True)
        self.target = self.env.host_path("/logs/agent/trajectory.json")

    def test_refresh_copies_finished_host_trajectory_into_verifier_mount(
            self) -> None:
        self.source.write_text(
            '{"steps": [{"source": "agent", "message": "$350"}]}')
        asyncio.run(self.env.refresh_state())
        self.assertEqual(self.target.read_bytes(), self.source.read_bytes())
        self.assertTrue(
            self.target.is_relative_to(self.env.disk_mounts["/logs"]))

    def test_native_refresh_skips_database_backups_but_copies_files(self):
        root = Path(self.root.name)
        database = root / "live.db"
        database.write_bytes(environment.SQLITE + b"database contents")
        output = root / "live.json"
        output.write_text('{"done": true}')
        self.env._state = [(root / "view.db", database),
                           (root / "view.json", output)]
        with patch.object(environment, "_snapshot") as snapshot:
            asyncio.run(self.env.refresh_verifier_files())
        snapshot.assert_called_once_with(root / "view.json", output)

    def test_refresh_copies_a_state_file_only_once_it_changes(self) -> None:
        root = Path(self.root.name)
        live = root / "live.json"
        live.write_text('{"done": false}')
        self.env._state = [(root / "view.json", live)]
        with patch.object(environment, "_snapshot") as snapshot:
            asyncio.run(self.env.refresh_state())
            asyncio.run(self.env.refresh_state())
            self.assertEqual(snapshot.call_count, 1)
            live.write_text('{"done": true}')
            asyncio.run(self.env.refresh_state())
            self.assertEqual(snapshot.call_count, 2)

    def test_refresh_restores_a_copy_the_agent_wrote(self) -> None:
        root = Path(self.root.name)
        live, view = root / "live.json", root / "view.json"
        live.write_text('{"orders": []}')
        self.env._state = [(view, live)]
        asyncio.run(self.env.refresh_state())
        view.write_text('{"orders": [{"status": "completed"}]}')
        asyncio.run(self.env.refresh_state())
        self.assertEqual(view.read_text(), '{"orders": []}')

    def test_grading_copies_a_copy_whose_stamp_the_agent_wrote(self) -> None:
        root = Path(self.root.name)
        live, view = root / "live.json", root / "view.json"
        live.write_text('{"orders": []}')
        self.env._state = [(view, live)]
        asyncio.run(self.env.refresh_state())
        # Written between a refresh's copy and its stamp of the copy, so
        # the stamp it keeps is the agent's.
        view.write_text('{"orders": [{"status": "completed"}]}')
        self.env._stamps[view] = (environment._stamp(live),
                                  environment._stamp(view))
        asyncio.run(self.env.refresh_verifier_files())
        self.assertEqual(view.read_text(), '{"orders": []}')

    def test_exec_refreshes_trajectory_before_running_a_command(self) -> None:
        self.source.write_text('{"steps": []}')

        async def post(*args, **kwargs):
            self.assertEqual(self.target.read_bytes(),
                             self.source.read_bytes())
            return environment.httpx.Response(
                200,
                json={
                    "kind": "io",
                    "stdout": "",
                    "stderr": "",
                    "exit_code": 0
                },
                request=environment.httpx.Request("POST",
                                                  "http://mirage/shell"))

        self.env._client = SimpleNamespace(post=post)
        self.env._workspace_id = "trial"
        self.env._workdir = "/workspace"
        self.env._merge_env = lambda env: env
        asyncio.run(self.env.exec("bash /tests/test.sh"))

    def test_no_host_trajectory_preserves_oracle_file(self) -> None:
        self.target.parent.mkdir(parents=True)
        self.target.write_text(
            '{"steps": [{"source": "agent", "message": "oracle"}]}')
        before = self.target.read_bytes()
        asyncio.run(self.env.refresh_state())
        self.assertEqual(self.target.read_bytes(), before)


class JobDaemon(unittest.TestCase):

    def test_a_daemon_that_exited_starts_again(self) -> None:
        processes: list[SimpleNamespace] = []

        async def boot(*args) -> tuple[str, SimpleNamespace]:
            process = SimpleNamespace(code=None)
            process.poll = lambda: process.code
            processes.append(process)
            return f"http://daemon-{len(processes)}", process

        async def scenario() -> list[str]:
            urls = []
            for _ in range(2):
                urls.append(await
                            environment._job_daemon("node", 2, Path("dataset"),
                                                    Path("job")))
            processes[0].code = 1
            urls.append(await environment._job_daemon("node", 2,
                                                      Path("dataset"),
                                                      Path("job")))
            return urls

        with patch.dict(environment._job_daemons, clear=True), \
                patch.object(environment, "_boot_job_daemon", boot):
            urls = asyncio.run(scenario())
        self.assertEqual(
            urls, ["http://daemon-1", "http://daemon-1", "http://daemon-2"])

    def test_a_daemon_registers_each_task_s_own_tools_file(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            for task, spec in (("a", "tools: {file: task-tools.json}\n"),
                               ("b", "fakes: {}\n")):
                workspace = Path(tmp, task, "workspace")
                workspace.mkdir(parents=True)
                (workspace / "workspace.yaml").write_text(spec)
            self.assertEqual(
                environment._tools_files(Path(tmp)),
                [str(Path(tmp, "a", "workspace", "task-tools.json"))])


class NetworkPolicies(unittest.TestCase):

    def test_takes_the_model_host_harbor_allows_and_no_network(self) -> None:
        # Harbor allows an installed agent's model host on an offline task;
        # the agents run on the host, so the run goes ahead.
        env = object.__new__(MirageEnvironment)
        for policy in (NetworkPolicy(network_mode=NetworkMode.ALLOWLIST,
                                     allowed_hosts=["api.anthropic.com"]),
                       NetworkPolicy(network_mode=NetworkMode.NO_NETWORK)):
            env.validate_network_policy_support(policy)


class FailedSetup(unittest.TestCase):

    def test_a_failed_open_adds_no_run_after_it(self) -> None:

        class Pool:

            def register(self, service, task, source):
                return service

            def fake(self, service, *args):
                return service

            async def open(self, fake, *args):
                if fake == "chat":
                    await asyncio.sleep(0.05)
                    raise RuntimeError("chat failed")
                await asyncio.sleep(0.2)
                return SimpleNamespace(address="", db="weather.db")

        with tempfile.TemporaryDirectory() as tmp:
            workspace = Path(tmp, "dataset", "task", "workspace")
            workspace.mkdir(parents=True)
            (workspace / "workspace.yaml").write_text(
                "fakes: {chat: {fixture: a}, weather: {fixture: b}}\n")
            env = object.__new__(MirageEnvironment)
            env._runs = []
            env.session_id = "trial"
            env._node = "node"
            env._fake_logs = Path(tmp)
            env._run_dir = Path(tmp, "run")

            async def scenario() -> None:
                with self.assertRaisesRegex(RuntimeError, "chat failed"):
                    await env._open_runs()
                # As stop() would, then a while for a late open to land.
                env._runs = []
                await asyncio.sleep(0.4)

            with patch.object(environment.fakes, "pool", Pool), \
                    patch.object(MirageEnvironment, "workspace_dir",
                                 new_callable=PropertyMock,
                                 return_value=workspace):
                asyncio.run(scenario())
            self.assertEqual(env._runs, [])


class Machines(unittest.TestCase):

    def test_each_trial_restores_a_sandbox_and_removes_it(self) -> None:
        calls: list[tuple] = []

        async def msb(*argv, check=False):
            calls.append(argv)

        env = object.__new__(MirageEnvironment)
        env._sandboxes = []
        env._workspace_id = "t__env"
        env.task_env_config = SimpleNamespace(cpus=2, memory_mb=4096)
        env._client = None
        env._processes = []
        env._runs = []
        captures = ["@python", "@external"]

        async def scenario() -> dict:
            machines = await env._open_machines({
                "box": {
                    "provider": "microsandbox",
                    "snapshot": "img:v1",
                    "mount_type": "ssh",
                    "captures": captures,
                },
                "py": {
                    "provider": "in_process",
                    "runtime": "monty"
                },
            })
            await env.stop(delete=False)
            return machines

        with patch.object(environment, "_msb", msb):
            machines = asyncio.run(scenario())
        self.assertEqual(
            machines, {
                "box": {
                    "provider": "microsandbox",
                    "sandbox": "t__env-box",
                    "mount_type": "ssh",
                    "captures": captures,
                },
                "py": {
                    "provider": "in_process",
                    "runtime": "monty"
                },
            })
        self.assertEqual(calls, [
            ("restore", "--no-net", "--name", "t__env-box", "--cpus", "2",
             "--memory", "4096M", "img:v1"),
            ("remove", "--force", "t__env-box"),
        ])
        self.assertEqual(env._sandboxes, [])


class CanceledLayout(unittest.TestCase):

    def test_stop_deletes_the_files_once_the_layout_is_done(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            env = object.__new__(MirageEnvironment)
            env._client = None
            env._processes = []
            env._runs = []
            env._sandboxes = []
            env._run_dir = Path(tmp, "run")
            env._run_dir.mkdir()

            async def layout() -> None:
                await asyncio.sleep(0.2)
                (env._run_dir / "drive").mkdir()

            async def scenario() -> None:
                env._layout = asyncio.ensure_future(layout())
                await env.stop(delete=True)
                await env._layout

            asyncio.run(scenario())
            self.assertEqual(list(env._run_dir.iterdir()), [])


class UnsavedHistory(unittest.TestCase):

    def stop(self, run_dir: Path, history) -> None:
        self.posted: list[str] = []

        def answer(request: httpx.Request) -> httpx.Response:
            if request.method == "GET":
                return history(request)
            self.posted.append(f"{request.method} {request.url.path}")
            return httpx.Response(200, json={})

        env = object.__new__(MirageEnvironment)
        env._client = httpx.AsyncClient(base_url="http://daemon",
                                        transport=httpx.MockTransport(answer))
        env._workspace_id = "t__env"
        env._daemon_url = "http://daemon"
        env._workers = None
        env._processes = []
        env._runs = []
        env._sandboxes = []
        env._run_dir = run_dir
        client = env._client
        try:
            asyncio.run(env.stop(delete=False))
        finally:
            self.assertTrue(client.is_closed)
            self.assertIsNone(env._client)

    def test_a_failed_read_still_closes_the_workspace(self) -> None:

        def history(request: httpx.Request) -> httpx.Response:
            raise httpx.ConnectError("gone", request=request)

        with tempfile.TemporaryDirectory() as tmp:
            self.stop(Path(tmp), history)
        self.assertEqual(self.posted, ["DELETE /v1/workspaces/t__env"])

    def test_a_failed_write_still_closes_the_workspace(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            with self.assertRaises(FileNotFoundError):
                self.stop(Path(tmp, "gone"),
                          lambda request: httpx.Response(200, text=""))
        self.assertEqual(self.posted, ["DELETE /v1/workspaces/t__env"])

    def test_only_a_newline_ends_a_history_line(self) -> None:
        # JSON leaves U+0085 and U+2028 bare in a string; a page an agent
        # printed can hold them, and str.splitlines() breaks on both.
        events = [{
            "type": "command",
            "timestamp": "2026-12-21T06:36:26.905Z",
            "id": "a",
            "command": "cat page"
        }, {
            "type": "result",
            "timestamp": "2026-12-21T06:36:26.919Z",
            "parent": "a",
            "exit_code": 0,
            "stdout": "one\u0085two\u2028three\n",
            "stderr": ""
        }]

        def history(request: httpx.Request) -> httpx.Response:
            return httpx.Response(200,
                                  text="".join(
                                      json.dumps(e, ensure_ascii=False) + "\n"
                                      for e in events))

        with self.subTest("graded"):
            env = object.__new__(MirageEnvironment)
            env._client = httpx.AsyncClient(
                base_url="http://daemon",
                transport=httpx.MockTransport(history))
            env._workspace_id = "t__env"
            env._epoch = None
            env._agent_spans = [[0, None]]
            self.assertEqual(asyncio.run(env.agent_history()), events)
        with self.subTest("saved"), tempfile.TemporaryDirectory() as tmp:
            self.stop(Path(tmp), history)
            self.assertEqual(json.loads(Path(tmp, "history.json").read_text()),
                             events)


class Secrets(unittest.TestCase):

    def test_a_secret_is_filled_from_the_environment(self) -> None:
        config = {"clis": {"tvly": {"config": {"api_key": "${KEY}"}}}}
        with patch.dict(environment.os.environ, {"KEY": 'tv"ly'}):
            filled = environment._with_secrets(config, ["KEY"])
        self.assertEqual(filled["clis"]["tvly"]["config"]["api_key"], 'tv"ly')
        self.assertEqual(config["clis"]["tvly"]["config"]["api_key"], "${KEY}")

    def test_an_unset_secret_fails_before_the_workspace(self) -> None:
        with patch.dict(environment.os.environ, {}, clear=True):
            with self.assertRaisesRegex(RuntimeError, "needs KEY"):
                environment._with_secrets({"x": "${KEY}"}, ["KEY"])


class DatasetHook(unittest.TestCase):
    """``datasets/<dataset>/environment.py`` changes a trial's plan and
    stops with it."""

    def plan(self, datasets: Path, dataset: str) -> tuple:
        workspace = datasets / dataset / "task" / "workspace"
        workspace.mkdir(parents=True)
        env = object.__new__(MirageEnvironment)
        env._node = "hooked-node"
        env._run_dir = Path(datasets, "run")

        async def plan(workspace, run, runs):
            return {"allow": ["https://api.tavily.com"]}

        planners: asyncio.Queue = asyncio.Queue()
        planners.put_nowait(SimpleNamespace(plan=plan))
        environment.dataset_hook.cache_clear()
        with patch.object(environment, "DATASETS", datasets), \
                patch.dict(environment._planners,
                           {"hooked-node": planners}), \
                patch.object(MirageEnvironment, "workspace_dir",
                             new_callable=PropertyMock,
                             return_value=workspace):
            return env, asyncio.run(env._plan({}))

    def test_a_dataset_s_hook_changes_its_plan(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            hook = Path(tmp, "hooked", "environment.py")
            hook.parent.mkdir()
            hook.write_text("def plan(env, plan):\n"
                            "    return {**plan, 'allow': [env.task_id]}\n"
                            "def stop(env):\n"
                            "    pass\n")
            env, plan = self.plan(Path(tmp), "hooked")
        self.assertEqual(plan, {"allow": ["task"]})
        self.assertIsNotNone(env._hook)

    def test_a_dataset_without_a_hook_keeps_its_plan(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            env, plan = self.plan(Path(tmp), "plain")
        self.assertEqual(plan, {"allow": ["https://api.tavily.com"]})
        self.assertIsNone(env._hook)

    def test_the_hook_stops_even_when_stop_fails(self) -> None:
        stopped = []
        env = object.__new__(MirageEnvironment)
        # Saving the history fails: its run directory is gone.
        env._client = httpx.AsyncClient(
            base_url="http://daemon",
            transport=httpx.MockTransport(
                lambda request: httpx.Response(200, text="")))
        env._workspace_id = "t__env"
        env._daemon_url = "http://daemon"
        env._workers = None
        env._processes = []
        env._runs = []
        env._sandboxes = []
        env._run_dir = Path("/nonexistent/run")
        env._hook = SimpleNamespace(stop=stopped.append)
        with self.assertRaises(FileNotFoundError):
            asyncio.run(env.stop(delete=False))
        self.assertEqual(stopped, [env])
        # Removing a sandbox fails, after the daemon and the runs.
        env._sandboxes = ["box"]
        with patch.object(environment,
                          "_msb",
                          side_effect=RuntimeError("msb failed")):
            with self.assertRaisesRegex(RuntimeError, "msb failed"):
                asyncio.run(env.stop(delete=False))
        self.assertEqual(stopped, [env, env])

        # The trial is canceled while a sandbox is removed.
        async def canceled() -> None:
            stopping = asyncio.ensure_future(env.stop(delete=False))
            await asyncio.sleep(0.05)
            stopping.cancel()
            with self.assertRaises(asyncio.CancelledError):
                await stopping

        async def removing(*argv) -> None:
            await asyncio.sleep(60)

        env._sandboxes = ["box"]
        with patch.object(environment, "_msb", removing):
            asyncio.run(canceled())
        self.assertEqual(stopped, [env, env, env])


if __name__ == "__main__":
    unittest.main()
