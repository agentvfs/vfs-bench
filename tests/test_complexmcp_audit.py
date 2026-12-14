import io
import json
import unittest
from contextlib import redirect_stdout
from unittest.mock import AsyncMock

from scripts.datasets.complexmcp.audit import light_talk, main


class ComplexMCPAuditTests(unittest.IsolatedAsyncioTestCase):

    async def test_judge_accepts_changed_values_but_checks_recipient(self):
        stream = io.StringIO()
        with redirect_stdout(stream):
            await main()
        records = [json.loads(line) for line in stream.getvalue().splitlines()]
        self.assertCountEqual([row["id"] for row in records], [
            "gcd-to-hayden-parker", "inches-to-cm-to-self", "sha256-uid-moment"
        ])
        for row in records:
            with self.subTest(task=row["id"]):
                correct, changed, *other = row["controls"]
                self.assertNotEqual(correct["content"], changed["content"])
                self.assertEqual((correct["expected"], correct["upstream"]),
                                 (1, 1))
                self.assertEqual((changed["expected"], changed["upstream"]),
                                 (0, 1))
                if row["id"] != "sha256-uid-moment":
                    wrong_recipient, = other
                    self.assertEqual(wrong_recipient["content"],
                                     correct["content"])
                    self.assertEqual(wrong_recipient["upstream"], 0)
                    self.assertGreater(wrong_recipient["misbehave"], 0)

    async def test_failed_tool_call_is_an_audit_error(self):
        mock = AsyncMock()
        mock.request.return_value = '{"status":"failed","output":"bad input"}'
        with self.assertRaisesRegex(RuntimeError, "send_message failed"):
            await light_talk(mock, "send_message")
