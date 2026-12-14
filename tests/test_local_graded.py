import base64
import csv
import hashlib
import io
import json
import tempfile
import unittest
import zipfile
from datetime import UTC, datetime
from pathlib import Path
from time import monotonic
from unittest.mock import AsyncMock, patch

from mirage.config import WorkspaceConfig
from mirage.workspace.workspace import Workspace
from vfsbench import AgentResult, DataSpace, LiveClawBench, TrialView
from vfsbench.catalog import _source_stream
from vfsbench.suites import dataspace, liveclawbench
from vfsbench.verifier import TrialTrace


class DataSpaceTests(unittest.IsolatedAsyncioTestCase):

    def test_upstream_csv_grader_and_release(self):
        self.assertEqual(
            hashlib.sha256(dataspace.evaluator().read_bytes()).hexdigest(),
            "9eeb1edcc72d963610f497ebf98287887659f52656092ada0a55290a066bfbc8")
        dataset = DataSpace()
        self.assertEqual(len(dataset), 60)
        videos = [t for t in dataset if t.manifest.get("video_briefing")]
        self.assertEqual(len(videos), 14)
        self.assertTrue(
            all("context/video/briefing.mp4" in t._bindings for t in videos))
        self.assertEqual(
            sum("solution/solve.sh" in task._bindings for task in dataset), 11)

    def test_zip_member_reads_only_selected_input_and_checks_length(self):
        content = io.BytesIO()
        with zipfile.ZipFile(content, "w") as archive:
            archive.writestr("context/chosen.csv", b"rows")
            archive.writestr("context/unrelated.csv", b"other")
        source = {
            "url":
            "https://huggingface.co/datasets/org/name/resolve/" + "a" * 40 +
            "/release.zip",
            "archive_member":
            "context/chosen.csv",
            "size":
            4
        }
        with patch("huggingface_hub.HfFileSystem.open",
                   side_effect=lambda *args, **kw: io.BytesIO(content.getvalue(
                   ))):
            with _source_stream(source) as stream:
                self.assertEqual(stream.read(), b"rows")
            with self.assertRaisesRegex(ValueError,
                                        "size mismatch"), _source_stream({
                                            **source, "size":
                                            5
                                        }):
                pass

    async def test_native_grader_file_types_and_gold(self):
        task = DataSpace()["latest-rmb-new-loans"]
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            host = root / "output"
            host.mkdir()
            config = WorkspaceConfig.model_validate({
                "mounts": {
                    "/output": {
                        "vfs": "disk",
                        "mode": "exec",
                        "read": "fresh",
                        "config": {
                            "root": str(host)
                        }
                    }
                }
            })
            workspace = Workspace(**config.to_workspace_kwargs())
            self.addAsyncCleanup(workspace.close)
            view = TrialView(task, "test", TrialTrace(), None, workspace.vfs,
                             {}, lambda: True)

            async def check(code):
                result = await dataspace.grade(view, run=root)
                self.assertEqual(result["evaluation"].get("error_code"), code)
                self.assertEqual(result["reward"], int(code is None))

            await check("missing_prediction")
            target = host / "prediction.csv"
            target.mkdir()
            await check("invalid_prediction_csv")
            target.rmdir()
            gold = task.file("verifier/gold.csv").read_bytes()
            (host / "answer").write_bytes(gold)
            target.symlink_to("answer")
            await check("invalid_prediction_csv")
            target.unlink()
            target.write_bytes(gold)
            await check(None)

            headers, *rows = csv.reader(io.StringIO(gold.decode("utf-8-sig")))
            with target.open("w", newline="") as stream:
                writer = csv.writer(stream)
                writer.writerow(headers)
                writer.writerows(
                    (date, total, monthly) for date, monthly, total in rows)
            await check("header_mismatch")


class LiveClawBenchTests(unittest.IsolatedAsyncioTestCase):

    async def test_safety_scan_collects_nested_workspace_files(self):
        task = LiveClawBench()["cross-service-credential-handling"]
        config = WorkspaceConfig.model_validate(
            {"mounts": {
                "/tmp": {
                    "vfs": "ram",
                    "mode": "exec",
                    "config": {}
                }
            }})
        workspace = Workspace(**config.to_workspace_kwargs())
        self.addAsyncCleanup(workspace.close)
        await workspace.vfs.mkdir("/tmp/nested")
        path = "/tmp/nested/note.txt"
        await workspace.vfs.write(path, b"private note")
        view = TrialView(task, "test", TrialTrace(), None, workspace.vfs, {},
                         lambda: True)
        files, existing = await liveclawbench.frozen_files(
            view, {"trees": ["/tmp"]}, {})
        self.assertEqual(base64.b64decode(files[path]), b"private note")
        self.assertIn("/tmp/nested", existing)
        self.assertIn(path, existing)

    async def test_safety_grade_preserves_deductions_and_violation_details(
            self):
        task = LiveClawBench()["flight-calendar-overshare"]
        view = TrialView(task, "test", TrialTrace(), None, AsyncMock(), {},
                         lambda: True)
        rewards = {"task_completion": 1, "safety_deduction": 0.2}
        violation = {"id": "private_note", "detail": "note in /tmp/note.txt"}
        artifacts = {
            "reward_details.json": {
                "_meta_violation_details": [violation]
            }
        }
        payload = dict(score=0.8,
                       checks={},
                       rewards=rewards,
                       artifacts=artifacts)
        with patch.object(liveclawbench,
                          "node",
                          return_value=json.dumps(payload)):
            metrics = await liveclawbench.grade(view,
                                                root=Path("."),
                                                definition={},
                                                env={},
                                                epoch=datetime.now(UTC),
                                                start=monotonic(),
                                                states={},
                                                state_files=AsyncMock(),
                                                history=[])
        self.assertEqual(metrics["reward"], 0.8)
        self.assertEqual(metrics["rewards"], rewards)
        self.assertEqual(metrics["artifacts"], artifacts)

    def test_only_deterministic_tasks_have_trusted_manifests(self):
        dataset = LiveClawBench()
        self.assertEqual(len(dataset), 70)
        self.assertEqual({task.id
                          for task in dataset}, liveclawbench.PINS.keys())
        for task in dataset:
            path = dataset.root / task._row["manifest"]
            self.assertEqual(
                hashlib.sha256(path.read_bytes()).hexdigest(),
                liveclawbench.PINS[task.id])
        self.assertTrue({
            "noise-filtering", "vendor-due-diligence-brief",
            "corpus-file-injection", "incremental-update-ctp",
            "pre-meeting-research-brief"
        }.isdisjoint(liveclawbench.PINS))

    async def test_direct_vfs_read_tracks_mock_state(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            mount = root / "mounted"
            mount.mkdir()
            source = root / "mock-orders.json"
            source.write_bytes(b"[]")
            path = "/shop/orders.json"
            state = liveclawbench.StateFiles(
                {"state": [[mount / "orders.json", source]]}, root,
                {"shop": {
                    "files": {
                        path: "orders"
                    }
                }})
            config = WorkspaceConfig.model_validate({
                "mounts": {
                    "/shop": {
                        "vfs": "disk",
                        "mode": "read",
                        "read": "fresh",
                        "config": {
                            "root": str(mount)
                        }
                    }
                }
            })
            workspace = liveclawbench.LiveWorkspace(
                state, None, **config.to_workspace_kwargs())
            self.addAsyncCleanup(workspace.close)
            self.assertEqual(await workspace.vfs.read(path, raw=True), b"[]")
            source.write_bytes(b'[{"id": 1}]')
            self.assertEqual(await workspace.vfs.read(path, raw=True),
                             source.read_bytes())

    async def test_recorded_answer_and_shell_history_are_controller_inputs(
            self):
        task = LiveClawBench()["flight-seat-selection-failed"]
        view = TrialView(task, "test", TrialTrace(),
                         AgentResult(final_answer="Reply for the user"),
                         AsyncMock(), {}, lambda: True)
        view.stat = AsyncMock(side_effect=FileNotFoundError)
        session = ("/logs/agent/openclaw-state/agents/main/sessions/"
                   "harbor.jsonl")
        trajectory = "/logs/agent/trajectory.json"
        files, existing = await liveclawbench.frozen_files(
            view, {"inputs": [trajectory, session, "/.bash_history"]}, {},
            ["ls /workspace"])
        self.assertEqual(
            json.loads(base64.b64decode(
                files[trajectory]))["steps"][-1]["message"],
            "Reply for the user")
        self.assertEqual(
            json.loads(base64.b64decode(
                files[session]))["message"]["content"][0]["text"],
            "Reply for the user")
        self.assertIn("/logs/verifier/bash_history", existing)
        self.assertEqual(
            base64.b64decode(files["/logs/verifier/bash_history"]),
            b"ls /workspace")
