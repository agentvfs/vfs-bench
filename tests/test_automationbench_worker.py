import asyncio
import os
import unittest
from contextlib import asynccontextmanager
from unittest.mock import patch

from vfsbench.suites import _automationbench_worker as workers


class AutomationWorkerTests(unittest.IsolatedAsyncioTestCase):

    async def asyncSetUp(self):
        self.pool = workers.AutomationWorkers(size=1)
        self.addAsyncCleanup(self.pool.close)
        self.children = []
        start = workers._stdio_run

        @asynccontextmanager
        async def track(root, script):
            async with start(root, script) as child:
                self.children.append((child.process, root))
                yield child

        self.enterContext(patch.object(workers, "_stdio_run", track))

    def test_worker_limit(self):
        for value in ("0", "5", "invalid"):
            with self.subTest(limit=value), patch.dict(
                    os.environ, {"VFSBENCH_AUTOMATION_WORKERS": value}):
                with self.assertRaises(ValueError):
                    workers.AutomationWorkers()

    async def _encode(self):
        async with asyncio.timeout(10):
            result = await self.pool.call("base64_encode", {"text": "hello"},
                                          {})
        self.assertEqual(result, {"text": "aGVsbG8=", "snapshot": None})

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
        with self.assertRaisesRegex(RuntimeError, "Unknown tool"):
            await self.pool.call("unknown", {}, {})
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
                self.pool.call("base64_encode", {"text": "cancelled"}, {}))
            try:
                async with asyncio.timeout(10):
                    await reading.wait()
            finally:
                request.cancel()
                with self.assertRaises(asyncio.CancelledError):
                    await request
        await self._check_recovery()
