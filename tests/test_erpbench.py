import asyncio
import json
import os
import shlex
import tempfile
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, patch
from urllib.parse import urlsplit

from aiohttp.test_utils import TestServer
from vfsbench import ERPBench, TrialConfig, load_dataset
from vfsbench._mock_server import Registry, application
from vfsbench.harbor.export import export
from vfsbench.server import MockServer


class ERPBenchTests(unittest.IsolatedAsyncioTestCase):

    async def test_gmail_walk_reuses_listings_and_reads_new_drafts(self):
        task = ERPBench()[0]
        with patch.dict(os.environ, {"VFSBENCH_SERVER_TOKEN": "test"}):
            async with TestServer(application("test", Registry())) as server:
                config = TrialConfig(server_url=str(server.make_url("/")))
                async with task.start(config=config) as trial:
                    requests = []
                    original = MockServer.call

                    async def count(client, run, service, tool, args):
                        if service == "mount":
                            requests.append(urlsplit(args["path"]).path)
                        return await original(client, run, service, tool, args)

                    with patch.object(MockServer, "call", count):
                        listing = await trial.exec("rg --files /gmail")
                    self.assertEqual(listing.return_code, 0, listing.stderr)
                    files = listing.stdout.splitlines()
                    self.assertEqual(len(files), 10)
                    # One label list, one message list per label and at most
                    # one GET per message, including the walk's stat calls.
                    self.assertGreater(len(requests), 0)
                    self.assertLessEqual(len(requests), 1 + 2 + len(files))
                    request_path = next(p for p in files
                                        if f"MSG-{task.id}-REQUEST" in p)
                    await trial.exec("cat " + shlex.quote(request_path))

                    # A separate mock client can write while the workspace is
                    # live. Its updates do not go through a workspace CLI hook.
                    draft = dict(task_id=task.id,
                                 to="review@example.com",
                                 subject="Review",
                                 body="First revision")
                    await trial.server.call(trial.id, "gmail",
                                            "gmail.drafts.create", draft)
                    current = await trial.exec("rg --files /gmail/DRAFT")
                    self.assertEqual(current.return_code, 0, current.stderr)
                    path, = current.stdout.splitlines()
                    self.assertIn(f"DRAFT-{task.id}", path)
                    self.assertIn("First revision",
                                  (await trial.exec("cat " +
                                                    shlex.quote(path))).stdout)

                    draft.update(subject="Revised subject",
                                 body="Second revision")
                    await trial.server.call(trial.id, "gmail",
                                            "gmail.drafts.create", draft)
                    folder = path.rsplit("/", 1)[0]
                    paths = await trial.workspace.vfs.readdir(folder)
                    self.assertNotIn(path, paths)
                    new_path, = paths
                    updated = await trial.workspace.vfs.read(new_path,
                                                             raw=True)
                    self.assertEqual(
                        json.loads(updated)["body_text"], "Second revision")
                    self.assertFalse(await trial.workspace.vfs.exists(path))
                    draft["body"] = "Third revision"
                    await trial.server.call(trial.id, "gmail",
                                            "gmail.drafts.create", draft)
                    updated = await trial.workspace.vfs.read(new_path,
                                                             raw=True)
                    self.assertEqual(
                        json.loads(updated)["body_text"], "Third revision")
                    checks = (await trial.verify()).details["checks"]
                    self.assertTrue(checks["discovery:request_mail"])
                    self.assertFalse(checks["discovery:authority_memo"])

    async def test_slack_walk_and_post_freshness(self):
        task = ERPBench()[0]
        with patch.dict(os.environ, {"VFSBENCH_SERVER_TOKEN": "test"}):
            async with TestServer(application("test", Registry())) as server:
                config = TrialConfig(server_url=str(server.make_url("/")))
                async with task.start(config=config) as trial:
                    with patch.object(MockServer,
                                      "call",
                                      autospec=True,
                                      side_effect=MockServer.call) as calls:
                        listing = await trial.exec("rg --files /slack")
                    self.assertEqual(listing.return_code, 0, listing.stderr)
                    files = listing.stdout.splitlines()
                    self.assertEqual(len(files), 13)
                    requests = sum(c.args[2] == "mount"
                                   for c in calls.call_args_list)
                    self.assertGreater(requests, 0)
                    self.assertLessEqual(requests, 2 * len(files))
                    ops = next(p for p in files if "/ops-nbr__" in p
                               and p.endswith("/2026-02-09/chat.jsonl"))
                    vfs = trial.workspace.vfs
                    channel = "/slack/channels/audit-review__CAUDITREVIEW"
                    self.assertNotIn(channel, await
                                     vfs.readdir("/slack/channels"))

                    async def post(channel, text):
                        await trial.server.call(
                            trial.id, "slack-tools", "slack.chat_postMessage",
                            {
                                "task_id": task.id,
                                "channel": channel,
                                "text": text,
                                "review_status": "draft_for_review",
                            })

                    await post("#audit-review", "First handoff")
                    current = await trial.exec("rg --files " + channel)
                    self.assertEqual(current.return_code, 0, current.stderr)
                    path, = (p for p in current.stdout.splitlines()
                             if p.endswith("/chat.jsonl"))
                    first = json.loads(await vfs.read(path, raw=True))
                    self.assertEqual(first["text"], "First handoff")

                    await post("#audit-review", "Final handoff")
                    read = await trial.exec("cat " + path)
                    self.assertEqual(read.return_code, 0, read.stderr)
                    updated = json.loads(read.stdout)
                    self.assertEqual(updated["ts"], first["ts"])
                    self.assertEqual(updated["text"], "Final handoff")

                    await post("#ops-nbr", "Moved handoff")
                    self.assertNotIn(channel, await
                                     vfs.readdir("/slack/channels"))
                    self.assertFalse(await vfs.exists(path))
                    history = await vfs.read(ops, raw=True)
                    self.assertIn("Moved handoff", [
                        json.loads(line)["text"]
                        for line in history.splitlines()
                    ])
                    await trial.server.call(
                        trial.id, "gmail", "gmail.drafts.create", {
                            "task_id": task.id,
                            "to": "review@example.com",
                            "subject": "Review",
                            "body": "Draft",
                        })
                    await trial.exec("cat /gmail/DRAFT/*/*.gmail.json")
                    checks = (await trial.verify()).details["checks"]
                    self.assertTrue(checks["readback:communications"])
                    self.assertFalse(checks["discovery:control_thread"])

    def test_release_and_harbor(self):
        dataset = load_dataset("erpbench")
        self.assertIsInstance(dataset, ERPBench)
        self.assertEqual([task.id for task in dataset],
                         [f"erpbench-{i:03}" for i in range(1, 101)])
        with tempfile.TemporaryDirectory() as temp:
            job = Path(temp) / "job"
            export(dataset, job, available=True)
            self.assertEqual(len(list((job / "tasks").iterdir())), 100)
            self.assertIn("vfsbench.harbor:MirageVerifier",
                          (job / "job.json").read_text())

    async def test_mount_readback_and_clone(self):
        with patch.dict(os.environ, {"VFSBENCH_SERVER_TOKEN": "test"}):
            async with TestServer(application("test",
                                              Registry())) as controller:
                config = TrialConfig(server_url=str(controller.make_url("/")))
                task = ERPBench()[0]
                async with task.start(config=config) as trial:
                    await trial.workspace.vfs.read(
                        "/drive/01-consolidated-order-batch.xlsx", raw=True)
                    draft = next(s for s in json.loads(
                        task.file("verifier/task.json").read_bytes())
                                 ["oracle_steps"]
                                 if s["tool"] == "gmail.drafts.create")
                    del draft["arguments"]["task_id"]
                    cmd = "gmail drafts.create " + shlex.quote(
                        json.dumps(draft["arguments"]))
                    sent = await trial.exec(cmd)
                    self.assertEqual(sent.return_code, 0, sent.stderr)
                    clone = (await trial.server.clone(trial.id))["run"]
                    try:
                        state = await trial.server.state(clone)
                        self.assertEqual(len(state["snapshot"]["mail_drafts"]),
                                         1)
                    finally:
                        await trial.server.stop(clone)
                    read = await trial.workspace.shell(
                        "cat /gmail/DRAFT/*/*.gmail.json")
                    self.assertEqual(read.exit_code, 0, await
                                     read.stderr_str())
                    grade = await trial.verify()
                    self.assertTrue(
                        grade.details["checks"]["discovery:batch_file"])
                    self.assertFalse(grade.details["checks"]
                                     ["discovery:prior_partial_import"])

    async def test_commands_use_current_task(self):
        task = ERPBench()["erpbench-018"]
        with patch.dict(os.environ, {"VFSBENCH_SERVER_TOKEN": "test"}):
            async with TestServer(application("test", Registry())) as server:
                config = TrialConfig(server_url=str(server.make_url("/")))
                async with task.start(config=config) as trial:
                    contract = await trial.exec("erpbench get-current-task")
                    self.assertEqual(
                        json.loads(contract.stdout)["task_id"], task.id)
                    help_text = await trial.exec(
                        "oracle-fusion sales-orders.create --help")
                    self.assertNotIn("task_id", help_text.stdout)
                    steps = json.loads(
                        task.file(
                            "verifier/task.json").read_bytes())["oracle_steps"]
                    args = next(
                        s["arguments"] for s in steps
                        if s["tool"] == "oracle_fusion.sales_orders.create")
                    del args["task_id"]
                    cmd = "oracle-fusion sales-orders.create "
                    wrong = await trial.exec(cmd + shlex.quote(
                        json.dumps(dict(args, task_id="erpbench-001"))))
                    self.assertNotEqual(wrong.return_code, 0)
                    sale = await trial.exec(cmd +
                                            shlex.quote(json.dumps(args)))
                    self.assertEqual(
                        json.loads(sale.stdout)["StatusCode"], "Booked")
                    state = await trial.service_state("erpbench")
                    self.assertEqual(
                        [(c["tool"], c["arguments"]["task_id"])
                         for c in state["trace"]],
                        [("erpbench.get_task", task.id),
                         ("oracle_fusion.sales_orders.create", task.id)])
                    grade = await trial.verify()
                    self.assertTrue(
                        grade.details["checks"]["discovery:task_contract"])

    async def test_shell_prefetch_does_not_count(self):
        with patch.dict(os.environ, {"VFSBENCH_SERVER_TOKEN": "test"}):
            async with TestServer(application("test",
                                              Registry())) as controller:
                task = ERPBench()[0]
                async with task.start(config=TrialConfig(
                        server_url=str(controller.make_url("/")))) as trial:
                    cmd = "cat /drive/01-consolidated-order-batch.xlsx"
                    await trial.workspace.shell(cmd + " | head -c 1")
                    grade = await trial.verify()
                    self.assertFalse(
                        grade.details["checks"]["discovery:batch_file"])

    async def test_concurrent_commands_only_credit_their_own_reads(self):
        task = ERPBench()["erpbench-018"]
        cmd = "cat /drive/18-channel-export.json"
        fixture = json.loads(task.file("mock/fixture.json").read_bytes())
        marker = fixture["witnesses"]["FILE-HBL-CHANNEL-EXPORT-0209"]["all"][0]
        original = MockServer.call
        with patch.dict(os.environ, {"VFSBENCH_SERVER_TOKEN": "test"}):
            async with TestServer(application("test", Registry())) as server:
                config = TrialConfig(server_url=str(server.make_url("/")))
                for visible in (True, False):
                    async with task.start(config=config) as trial:
                        arrived, release = asyncio.Event(), asyncio.Event()

                        async def delayed(client, run, service, tool, args):
                            if service == "mount":
                                arrived.set()
                                await release.wait()
                            return await original(client, run, service, tool,
                                                  args)

                        with patch.object(MockServer, "call", delayed):
                            reader = asyncio.create_task(
                                trial.workspace.shell(cmd if visible else cmd +
                                                      " > /dev/null",
                                                      cwd="/workspace"))
                            try:
                                await asyncio.wait_for(arrived.wait(), 10)
                                other = shlex.join(
                                    ["echo", "done" if visible else marker])
                                await trial.workspace.shell(other,
                                                            cwd="/workspace")
                            finally:
                                release.set()
                                await reader
                        grade = await trial.verify()
                        self.assertEqual(
                            grade.details["checks"]
                            ["discovery:channel_export"], visible)

    async def test_long_result_uses_delivered_sdk_output(self):
        task = ERPBench()["erpbench-018"]
        cmd = "printf '%05000d\\n' 0 && cat /drive/18-channel-export.json"
        with patch.dict(os.environ, {"VFSBENCH_SERVER_TOKEN": "test"}):
            async with TestServer(application("test", Registry())) as server:
                config = TrialConfig(server_url=str(server.make_url("/")))
                for truncated in (False, True):
                    async with task.start(config=config) as trial:
                        result = await trial.workspace.shell(cmd,
                                                             cwd="/workspace")
                        output = await result.stdout_str()
                        self.assertGreater(output.index("exported_at"), 4096)
                        shown = output[:500] if truncated else output
                        trial.record_agent_trace({
                            "messages": [{
                                "type": "function_call",
                                "name": "exec_command",
                                "call_id": "first",
                                "arguments": json.dumps({"cmd": cmd})
                            }, {
                                "type":
                                "function_call_output",
                                "call_id":
                                "first",
                                "output":
                                "Process running with session ID 42\nOutput:\n"
                            }, {
                                "type": "function_call",
                                "name": "write_stdin",
                                "call_id": "poll",
                                "arguments": '{"session_id":42}'
                            }, {
                                "type":
                                "function_call_output",
                                "call_id":
                                "poll",
                                "output":
                                "Process exited with code 0\nOutput:\n" + shown
                            }]
                        })
                        grade = await trial.verify()
                        self.assertEqual(
                            grade.details["checks"]
                            ["discovery:channel_export"], not truncated)

    async def test_file_stream_consumption_without_observer_events(self):
        task = ERPBench()[0]
        with patch.dict(os.environ, {"VFSBENCH_SERVER_TOKEN": "test"}):
            async with TestServer(application("test", Registry())) as server:
                config = TrialConfig(server_url=str(server.make_url("/")))
                async with task.start(config=config) as trial:
                    files = (await trial.workspace.session("reader")).vfs
                    unread = await files.read(
                        "/drive/02-prior-partial-import.xlsx",
                        raw=True,
                        stream=True)
                    await unread.aclose()
                    stream = await files.read(
                        "/drive/01-consolidated-order-batch.xlsx",
                        raw=True,
                        stream=True)
                    self.assertGreater(
                        sum([len(chunk) async for chunk in stream]), 0)
                    with patch.object(
                            trial.workspace.observer, "events",
                            AsyncMock(side_effect=RuntimeError(
                                "diagnostics unavailable"))), self.assertLogs(
                                    "vfsbench.runtime", level="WARNING"):
                        grade = await trial.verify()
                    self.assertTrue(
                        grade.details["checks"]["discovery:batch_file"])
                    self.assertFalse(grade.details["checks"]
                                     ["discovery:prior_partial_import"])

    async def test_sdk_workdir_reads_use_the_reply_from_that_directory(self):
        task = ERPBench()[0]
        with patch.dict(os.environ, {"VFSBENCH_SERVER_TOKEN": "test"}):
            async with TestServer(application("test", Registry())) as server:
                config = TrialConfig(server_url=str(server.make_url("/")))
                async with task.start(config=config) as trial:
                    await trial.exec("mkdir -p '/workspace/second dir'")
                    cmd = 'cat "$FILE"'
                    messages = []
                    for ident, workdir, resolved, name in (
                        ("one", "/workspace", "/workspace",
                         "01-consolidated-order-batch.xlsx"),
                        ("two", "second dir", "/workspace/second dir",
                         "02-prior-partial-import.xlsx"),
                    ):
                        result = await trial.workspace.shell(
                            f"cd {shlex.quote(resolved)} || exit\n{cmd}",
                            cwd="/workspace",
                            env={"FILE": "/drive/" + name})
                        self.assertEqual(result.exit_code, 0)
                        shown = await result.stdout_str(
                        ) if ident == "one" else ""
                        messages.extend([{
                            "type":
                            "function_call",
                            "name":
                            "exec_command",
                            "call_id":
                            ident,
                            "arguments":
                            json.dumps({
                                "cmd": cmd,
                                "workdir": workdir
                            }),
                        }, {
                            "type": "function_call_output",
                            "call_id": ident,
                            "output": "Final output:\n" + shown,
                        }])
                    trial.record_agent_trace({"messages": messages})
                    grade = await trial.verify()
                    self.assertTrue(
                        grade.details["checks"]["discovery:batch_file"])
                    self.assertFalse(grade.details["checks"]
                                     ["discovery:prior_partial_import"])

    async def test_repeated_sdk_command_uses_its_own_reply(self):
        task = ERPBench()[0]
        cmd = 'cat "$FILE"'
        with patch.dict(os.environ, {"VFSBENCH_SERVER_TOKEN": "test"}):
            async with TestServer(application("test", Registry())) as server:
                config = TrialConfig(server_url=str(server.make_url("/")))
                async with task.start(config=config) as trial:
                    messages = []
                    for ident, name in (("first",
                                         "01-consolidated-order-batch.xlsx"),
                                        ("second",
                                         "02-prior-partial-import.xlsx")):
                        result = await trial.workspace.shell(
                            cmd, env={"FILE": "/drive/" + name})
                        text = await result.stdout_str(
                        ) if ident == "first" else ""
                        messages.extend([{
                            "type": "function_call",
                            "name": "exec_command",
                            "call_id": ident,
                            "arguments": json.dumps({"cmd": cmd})
                        }, {
                            "type": "function_call_output",
                            "call_id": ident,
                            "output": "Output:\n" + text
                        }])
                    trial.record_agent_trace({"messages": messages})
                    grade = await trial.verify()
                    self.assertTrue(
                        grade.details["checks"]["discovery:batch_file"])
                    self.assertFalse(grade.details["checks"]
                                     ["discovery:prior_partial_import"])
