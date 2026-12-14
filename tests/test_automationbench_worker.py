import asyncio
import json
import os
import unittest
from contextlib import asynccontextmanager
from unittest.mock import patch

from vfsbench import AutomationBench
from vfsbench.suites import _automationbench_worker as workers


class AutomationWorkerTests(unittest.IsolatedAsyncioTestCase):

    async def asyncSetUp(self):
        self.pool = workers.AutomationWorkers(size=1)
        self.addAsyncCleanup(self.pool.close)
        self.children = []
        task = AutomationBench()["marketing-competitive-feature"]
        self.snapshot = json.loads(task.file("mock/fixture.json").read_bytes())
        start = workers.stdio_process

        @asynccontextmanager
        async def track(root, *args, **kwargs):
            async with start(root, *args, **kwargs) as child:
                self.children.append((child.process, root))
                yield child

        self.enterContext(patch.object(workers, "stdio_process", track))

    def test_worker_limit(self):
        for value in ("0", "5", "invalid"):
            with self.subTest(limit=value), patch.dict(
                    os.environ, {"VFSBENCH_AUTOMATION_WORKERS": value}):
                with self.assertRaises(ValueError):
                    workers.AutomationWorkers()

    async def _call(self, tool, **args):
        return await self.pool.request("call",
                                       tool=tool,
                                       args=args,
                                       snapshot=self.snapshot)

    async def test_gmail_label_ids_require_every_label_in_either_order(self):
        url = "https://gmail.googleapis.com/gmail/v1/users/me/messages"
        # Archive one unread message so each single-label query returns
        # messages that should be absent from the intersection.
        archived = "msg_mkt_noise_010"
        changed = await self._call("api_fetch",
                                   method="POST",
                                   url=f"{url}/{archived}/modify",
                                   body={"removeLabelIds": ["INBOX"]})
        self.assertEqual(json.loads(changed["text"])["labelIds"], ["UNREAD"])
        self.snapshot = changed["snapshot"]

        async def message_ids(labels):
            reply = await self._call("api_fetch",
                                     method="GET",
                                     url=url,
                                     params={"labelIds": labels})
            page = json.loads(reply["text"])
            ids = {message["id"] for message in page["messages"]}
            self.assertEqual(page["resultSizeEstimate"], len(ids))
            return ids

        both = {"msg_mkt_noise_034", "msg_battlecard_route_final"}
        for labels in (["INBOX", "UNREAD"], ["UNREAD", "INBOX"]):
            with self.subTest(labels=labels):
                self.assertEqual(await message_ids(labels), both)
        self.assertEqual(await message_ids(["UNREAD"]), both | {archived})
        self.assertEqual(await message_ids("UNREAD"), both | {archived})
        inbox = await message_ids(["INBOX"])
        self.assertEqual(len(inbox), 19)
        self.assertNotIn(archived, inbox)
        self.assertTrue(both <= inbox)

    async def test_sheets_ranges_include_only_requested_cells(self):
        url = "https://sheets.googleapis.com/v4/spreadsheets/ss_matrix/values/"
        ranges = {
            "Compare!A1:A1": [["feature"]],
            "Compare!A2:A2": [["API Integration"]],
            "Compare!A1:B2": [["feature", "us"], ["API Integration", "Yes"]],
        }
        for name, expected in ranges.items():
            with self.subTest(sheet_range=name):
                reply = await self._call("api_fetch",
                                         method="GET",
                                         url=url + name)
                cells = json.loads(reply["text"])
                self.assertEqual(cells["range"], name)
                self.assertEqual(cells["values"], expected)

    async def _encode(self):
        async with asyncio.timeout(10):
            result = await self._call("base64_encode", text="hello")
        self.assertEqual(result["text"], "aGVsbG8=")
        meta = next(row for row in result["snapshot"]["doc"]
                    if row["name"] == "meta")
        self.assertEqual(
            json.loads(meta["doc"])["evidence"]["meta"]["_encoded"], ["hello"])

    async def _check_recovery(self):
        (failed, root), = self.children
        self.assertIsNotNone(failed.returncode)
        self.assertFalse(root.exists())
        await self._encode()
        self.assertEqual(len(self.children), 2)
        replacement, root = self.children[1]
        self.assertIsNone(replacement.returncode)
        await self.pool.close()
        self.assertIsNotNone(replacement.returncode)
        self.assertFalse(root.exists())

    async def test_application_error_discards_worker_and_releases_slot(self):
        # A valid error reply leaves the pipe open until the pool closes it.
        with self.assertRaisesRegex(RuntimeError, "unknown"):
            await self._call("unknown")
        await self._check_recovery()

    async def test_cancelled_read_cannot_deliver_a_stale_reply(self):
        await self._encode()
        process, _ = self.children[0]
        reading = asyncio.Event()

        async def hold_reply():
            reading.set()
            await asyncio.Event().wait()

        # Pause exactly after writing to the real worker, before consuming
        # its reply. A later request must use a fresh pipe.
        with patch.object(process.stdout, "readline", hold_reply):
            request = asyncio.create_task(
                self._call("base64_encode", text="cancelled"))
            try:
                async with asyncio.timeout(10):
                    await reading.wait()
            finally:
                request.cancel()
                with self.assertRaises(asyncio.CancelledError):
                    await request
        await self._check_recovery()
