import asyncio
import os
import tempfile
import unittest
from contextlib import asynccontextmanager
from pathlib import Path
from unittest.mock import AsyncMock, patch

from vfsbench.dataset import MCPAtlas
from vfsbench.runtime import TrialConfig, TrialEnvironment, VerifierGuest
from vfsbench.verifier import (AgentResult, SuiteVerifier, VerificationResult,
                               grader_slots)


class LifecycleTests(unittest.IsolatedAsyncioTestCase):

    def test_public_imports_retain_the_original_types_and_helpers(self):
        import vfsbench
        from vfsbench import (config, dataset, environment, guest, runtime,
                              types)

        self.assertIs(vfsbench.Task, dataset.Task)
        self.assertIs(runtime.Task, dataset.Task)
        self.assertIsInstance(MCPAtlas()[0], vfsbench.Task)
        self.assertIs(vfsbench.TrialEnvironment, environment.TrialEnvironment)
        self.assertIs(TrialEnvironment, environment.TrialEnvironment)
        self.assertIs(VerifierGuest, guest.VerifierGuest)
        self.assertIs(runtime.CommandResult, types.CommandResult)
        self.assertIs(vfsbench.TrialConfig, config.TrialConfig)
        self.assertIs(TrialConfig, config.TrialConfig)
        self.assertIs(runtime.resolve_config, config.resolve_config)
        self.assertIs(runtime.workspace_settings, config.workspace_settings)

    def test_claw_runtime_uses_kit_layout_of_selected_checkout(self):
        from vfsbench.suites._liveclaw_runtime import REQUIRED, ready

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)

            def provision(*paths):
                for relative in paths:
                    path = root / relative
                    path.parent.mkdir(parents=True, exist_ok=True)
                    path.touch()

            provision(*REQUIRED, "node_modules/croner",
                      "datasets/claweval/graders/port/registry.ts",
                      "state/liveclawbench/src/mock-platform/node_modules",
                      "submodule/mirage/integ/node_modules/.bin/tsx",
                      "submodule/mirage/integ/generated/gws/index.js")
            self.assertTrue(ready(root, "claweval"))
            self.assertTrue(ready(root))
            provision("workspace/mock-kit.py", "node_modules/.bin/tsx",
                      "state/mock-kit/integ/server/kit/typescript/index.ts")
            self.assertFalse(ready(root, "claweval"))
            self.assertFalse(ready(root))
            provision("state/mock-kit/integ/generated/gws/index.js")
            self.assertTrue(ready(root, "claweval"))
            self.assertTrue(ready(root))

    async def test_await_task_start_and_legacy_open(self):
        task = MCPAtlas()[0]

        @asynccontextmanager
        async def environment(task, config, run_dir):
            yield TrialEnvironment({}, verifier=AsyncMock(), python=False)

        trial = await task.start(environment=environment)
        try:
            result = await trial.exec("echo ready")
            self.assertEqual(result.stdout.strip(), "ready")
        finally:
            await trial.close()
        self.assertIsNotNone(trial.report.closed_at)

        async with task.open(environment=environment) as other:
            self.assertNotEqual(other.id, trial.id)

    def test_partial_mirage_command_limit_inherits_task_fields(self):
        from mirage.config import WorkspaceConfig
        from vfsbench.runtime import _workspace_config

        task = TrialEnvironment({
            "command_limits": {
                "cat": {
                    "max_lines": 3,
                    "timeout_seconds": 5
                }
            }
        })
        workspace = WorkspaceConfig(
            mounts={}, command_limits={"cat": {
                "timeout_seconds": 1
            }})
        with tempfile.TemporaryDirectory() as directory:
            spec = _workspace_config(task, Path(directory), "test", workspace)
            self.assertEqual(spec["command_limits"]["cat"], {
                "max_lines": 3,
                "timeout_seconds": 1
            })

    def test_partial_mirage_profile_inherits_task_defaults(self):
        from mirage.config import WorkspaceConfig
        from vfsbench.runtime import _workspace_config

        profile = {"cwd": "/workspace", "commands": {"curl": "deny"}}
        task = TrialEnvironment({"profiles": {"default": profile}})
        workspace = WorkspaceConfig(mounts={},
                                    profiles={
                                        "default": {
                                            "env": {
                                                "LANG": "C"
                                            },
                                            "commands": {
                                                "wget": "deny"
                                            }
                                        }
                                    })
        with tempfile.TemporaryDirectory() as directory:
            spec = _workspace_config(task, Path(directory), "test", workspace)
            merged = spec["profiles"]["default"]
            self.assertEqual(merged["cwd"], "/workspace")
            self.assertEqual(merged["env"], {"LANG": "C"})
            self.assertEqual(merged["commands"], {
                "curl": "deny",
                "wget": "deny"
            })
            self.assertEqual(profile["commands"], {"curl": "deny"})
            WorkspaceConfig.model_validate(spec)

    async def test_mirage_tool_clis_keep_json_arguments(self):
        from vfsbench.cli.complexmcp import service_cli
        from vfsbench.cli.tools import json_cli

        shape = {
            "type": "object",
            "properties": {
                "id": {
                    "type": "string"
                }
            },
            "required": ["id"]
        }
        service = {
            "name":
            "service",
            "description":
            "A service",
            "tools": [{
                "name": "get_item",
                "description": "Get",
                "parameters": shape
            }]
        }
        invoke = AsyncMock(return_value="ok")
        call = AsyncMock(return_value=("ok", 0))
        tools = {"get_item": {"inputSchema": shape}}

        @asynccontextmanager
        async def environment(task, config, run):
            yield TrialEnvironment({},
                                   verifier=AsyncMock(),
                                   python=False,
                                   clis={
                                       "service":
                                       service_cli(service, invoke),
                                       "store":
                                       json_cli("store", call, tools, tools),
                                   })

        async with MCPAtlas()[0].start(environment=environment) as trial:
            for name in ("service", "store"):
                cmd = name + """ get-item '{"id":"two words"}'"""
                result = await trial.exec(cmd)
                self.assertEqual(result.return_code, 0, result.stderr)
                self.assertEqual(result.stdout.strip(), "ok")
            invoke.assert_awaited_once_with("service", "get_item",
                                            {"id": "two words"})
            call.assert_awaited_once_with("get_item", {"id": "two words"})

    async def test_cancelled_recheck_clears_previous_reward(self):
        verifier = AsyncMock()
        verifier.verify.side_effect = [
            VerificationResult(1),
            asyncio.CancelledError()
        ]

        @asynccontextmanager
        async def environment(task, config, run):
            yield TrialEnvironment({}, verifier=verifier, python=False)

        async with MCPAtlas()[0].start(environment=environment) as trial:
            self.assertEqual((await trial.verify()).reward, 1)
            with self.assertRaises(asyncio.CancelledError):
                await trial.verify()
            self.assertIsNone(trial.report.verification)
            self.assertIn("CancelledError", trial.report.verification_error)

    def test_config_paths_and_sections(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "trial.toml"
            path.write_text(
                '[trial]\nsnapshot="vfsbench:python"\nwork_dir="runs"\n'
                '[suite_options]\nvalue="native"\n')
            config = TrialConfig.from_toml(path)
            self.assertEqual(config.work_dir, path.resolve().parent / "runs")
            self.assertEqual(config.suite_options["value"], "native")
            path.write_text('[typo]\nsnapshot="bad"\n')
            with self.assertRaisesRegex(ValueError,
                                        "Unknown trial configuration"):
                TrialConfig.from_toml(path)

    async def test_close_waits_for_verifier_reading_mock_state(self):
        reading, release, stopped = asyncio.Event(), asyncio.Event(
        ), asyncio.Event()

        async def snapshot():
            reading.set()
            await release.wait()
            self.assertFalse(stopped.is_set())
            return {"count": 3}

        async def evaluate(view):
            self.assertIsNone(view.result)
            state = await view.service_state("orders")
            return {"reward": float(state["count"] == 3)}

        @asynccontextmanager
        async def environment(task, config, run_dir):
            try:
                yield TrialEnvironment({},
                                       SuiteVerifier(evaluate),
                                       python=False,
                                       state_readers={"orders": snapshot})
            finally:
                stopped.set()

        async with MCPAtlas()[0].start(environment=environment) as trial:
            verification = asyncio.create_task(trial.verify())
            await asyncio.wait_for(reading.wait(), 5)
            closing = asyncio.create_task(trial.close())
            await asyncio.sleep(0)
            self.assertFalse(closing.done())
            release.set()
            self.assertEqual((await verification).reward, 1)
            await closing
        self.assertTrue(stopped.is_set())
        self.assertIsNotNone(trial.report.closed_at)

    async def test_queued_guest_cancellation_and_failed_restore_release(self):
        slots = grader_slots()
        while not slots.locked():
            await slots.acquire()

        async def enter():
            async with VerifierGuest(TrialConfig()):
                pass

        with patch("vfsbench.guest.restore_guest",
                   side_effect=RuntimeError("setup")) as restore, patch(
                       "vfsbench.guest.remove_guest") as remove:
            queued = asyncio.create_task(enter())
            await asyncio.sleep(0)
            restore.assert_not_awaited()
            queued.cancel()
            with self.assertRaises(asyncio.CancelledError):
                await queued
            remove.assert_not_awaited()
            slots.release()
            with self.assertRaisesRegex(RuntimeError, "setup"):
                await asyncio.wait_for(enter(), 2)
            async with asyncio.timeout(2), slots:
                remove.assert_awaited_once()

    async def test_failed_restore_unwinds_resources(self):
        closed = []

        @asynccontextmanager
        async def prepare(task, config, run):
            try:
                yield TrialEnvironment(workspace={}, verifier=AsyncMock())
            finally:
                closed.append(run)

        with tempfile.TemporaryDirectory() as directory:
            trial = MCPAtlas()[0].start(config=TrialConfig(
                snapshot="missing", work_dir=Path(directory)))
            with (patch("vfsbench.runtime._prepare", return_value=prepare),
                  patch("vfsbench.guest.restore_guest",
                        side_effect=RuntimeError("missing snapshot")),
                  patch("vfsbench.guest.remove_guest") as remove):
                with self.assertRaisesRegex(RuntimeError, "missing snapshot"):
                    await trial.start()
                remove.assert_awaited_once()
            self.assertEqual(len(closed), 1)
            self.assertFalse(closed[0].exists())
            await trial.close()
            await trial.close()

    @unittest.skipUnless(os.getenv("VFSBENCH_TEST_SNAPSHOT"),
                         "requires a local microsandbox snapshot")
    async def test_real_mirage_guest_and_separate_verifier(self):
        config = TrialConfig(snapshot=os.environ["VFSBENCH_TEST_SNAPSHOT"])

        async def evaluate(trial):
            async with VerifierGuest(config) as verifier:
                check = await verifier.run(
                    {"answer.txt": trial.result.final_answer.encode()}, [
                        "python3",
                        "-c",
                        "from pathlib import Path; "
                        "print(Path('answer.txt').read_text()); "
                        "assert not Path('/workspace/result.txt').exists()",
                    ])
            self.assertEqual(check.return_code, 0, check.stderr)
            return {"reward": float(check.stdout.strip() == "verified")}

        @asynccontextmanager
        async def prepare(task, config, run):
            yield TrialEnvironment(workspace={},
                                   instructions="Use the workspace",
                                   verifier=SuiteVerifier(evaluate))

        with patch("vfsbench.runtime._prepare", return_value=prepare):
            async with MCPAtlas()[0].start(config=config) as trial:
                run = trial.run_dir
                result = await trial.exec(
                    "python3 -c 'import pathlib, sys; "
                    "pathlib.Path(\"/workspace/result.txt\").write_"
                    "text(sys.platform)'")
                self.assertEqual(result.return_code, 0, result.stderr)
                for path in ("/grading", "/tests", "/solution",
                             "/workspace/solve.py"):
                    self.assertFalse(await trial.workspace.vfs.exists(path),
                                     path)
                result = await trial.exec("cat /workspace/result.txt")
                self.assertEqual(result.stdout.strip(), "linux")
                trial.record_result(AgentResult(final_answer="verified"))
                self.assertEqual((await trial.verify()).reward, 1.0)
                self.assertFalse(
                    await trial.workspace.vfs.exists("/grading/answer.txt"))
                self.assertEqual(trial.instructions, "Use the workspace")
            self.assertFalse(run.exists())
            self.assertEqual(trial.report.verification.reward, 1.0)
            await trial.close()

    async def test_custom_verifier_sees_live_run_trace_and_result(self):
        state = {"rows": ["fixture"]}
        retained = []
        active = []

        async def read_state():
            self.assertTrue(active)
            return state

        class SheetVerifier:

            async def verify(self, trial):
                retained.append(trial)
                snapshot = await trial.service_state("gws")
                snapshot["rows"].clear()
                rows = (await trial.service_state("gws"))["rows"]
                file = await trial.read_file("/workspace/output")
                assert trial.trace.commands[
                    -1].command == "echo done > /workspace/output"
                assert trial.trace.agent == {"steps": [1, 2]}
                assert any(
                    event.get("type") == "command"
                    for event in trial.trace.workspace_events)
                assert trial.result.metadata == {"steps": 2}
                assert trial.result.output == {"written": 1}
                assert trial.result.final_answer is None
                return VerificationResult(
                    float(rows == ["fixture"] and file == b"done\n"),
                    {"rows": len(rows)})

        @asynccontextmanager
        async def prepare(task, config, run):
            active.append(True)
            try:
                yield TrialEnvironment(workspace={},
                                       verifier=None,
                                       python=False,
                                       state_readers={"gws": read_state})
            finally:
                active.clear()

        async with MCPAtlas()[0].start(environment=prepare,
                                       verifier=SheetVerifier()) as trial:
            await trial.exec("echo done > /workspace/output")
            trial.record_agent_trace({"steps": [1, 2]})
            trial.record_result(
                AgentResult(output={"written": 1}, metadata={"steps": 2}))
            self.assertEqual((await trial.verify()).reward, 1.0)
            self.assertEqual(await trial.service_state("gws"),
                             {"rows": ["fixture"]})
            with self.assertRaisesRegex(RuntimeError, "verification"):
                await trial.exec("echo late")
            self.assertTrue(active)
        self.assertFalse(active)
        self.assertEqual(trial.report.to_dict()["verification"]["details"],
                         {"rows": 1})
        self.assertEqual(trial.report.to_dict()["result"]["output"],
                         {"written": 1})
        with self.assertRaisesRegex(RuntimeError, "no longer available"):
            await retained[0].service_state("gws")


class SnapshotTests(unittest.IsolatedAsyncioTestCase):

    async def test_only_default_snapshot_is_automatically_provisioned(self):
        from vfsbench.guest import restore_guest

        with patch("vfsbench.guest.build") as build, patch(
                "vfsbench.guest._msb") as restore:
            await restore_guest(TrialConfig(), "first")
            await restore_guest(TrialConfig(snapshot="custom:disk"), "second")
            cache_only = MCPAtlas(local_files_only=True)[0].start()
            await restore_guest(cache_only.config, "third")
            build.assert_called_once()
            self.assertEqual(restore.await_count, 3)

    def test_snapshot_cli_uses_both_sets_of_guest_packages(self):
        from vfsbench.cli import main
        from vfsbench.suites.dataspace import VIDEO_PACKAGES

        pins = ["opencv-python-headless==4.13.0.92"]
        flags = ["--package", pins[0]]
        for package in VIDEO_PACKAGES:
            flags.extend(["--system-package", package])
        config = TrialConfig(python_packages=pins,
                             system_packages=VIDEO_PACKAGES)
        with patch("builtins.print") as output:
            main(["snapshot", "name", *flags])
            output.assert_called_once_with(config.guest_snapshot)
        with patch("vfsbench.snapshot.build",
                   return_value=config.guest_snapshot) as build, patch(
                       "builtins.print") as output:
            main(["snapshot", "build", *flags])
            build.assert_called_once_with(pins, list(VIDEO_PACKAGES))
            output.assert_called_once_with(config.guest_snapshot)

    async def test_concurrent_first_use_builds_one_disk(self):
        import threading

        from vfsbench.snapshot import SNAPSHOT, build

        ready = threading.Event()
        with (tempfile.TemporaryDirectory() as
              cache, patch.dict(os.environ, XDG_CACHE_HOME=cache),
              patch("vfsbench.snapshot._installed",
                    side_effect=lambda name: ready.is_set()),
              patch("vfsbench.snapshot._build_guest",
                    side_effect=lambda name, packages, apt: ready.set()) as
              create):
            disks = await asyncio.gather(*(asyncio.to_thread(build)
                                           for _ in range(4)))
            self.assertEqual(disks, [SNAPSHOT] * 4)
            create.assert_called_once()

    async def test_guest_packages_select_the_same_disk_for_build_and_restore(
            self):
        from vfsbench.guest import restore_guest
        from vfsbench.snapshot import SNAPSHOT, snapshot_name

        pins = ("tabulate==0.9.0", "openpyxl==3.1.5")
        config = TrialConfig(python_packages=pins)
        self.assertEqual(SNAPSHOT, snapshot_name(["OpenPyXL==3.1.5"]))
        self.assertNotEqual(config.guest_snapshot, SNAPSHOT)
        self.assertEqual(config.guest_snapshot, snapshot_name(reversed(pins)))
        with patch("vfsbench.guest.build") as build, patch(
                "vfsbench.guest._msb") as msb:
            await restore_guest(config, "trial")
            build.assert_called_once_with(pins, ())
            self.assertEqual(msb.await_args.args[-1], config.guest_snapshot)
        for invalid in (["tabulate>=0.9"], ["tabulate==1.*"],
                        ["tabulate==0.9", "Tabulate==0.8"]):
            with self.assertRaises(ValueError):
                TrialConfig(python_packages=invalid)
