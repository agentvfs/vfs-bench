import asyncio
import base64
import json
import os
import unittest
from datetime import UTC, datetime
from email.message import EmailMessage
from types import SimpleNamespace
from unittest.mock import AsyncMock

from vfsbench import EnterpriseOps
from vfsbench.suites._enterpriseops_clock import scenario_clock
from vfsbench.suites._enterpriseops_gym import score
from vfsbench.suites._enterpriseops_mail import decode_raw
from vfsbench.suites._enterpriseops_reports import drive_report
from vfsbench.suites._enterpriseops_tools import teams_create, tool_result


class EnterpriseOpsGymTests(unittest.IsolatedAsyncioTestCase):

    def test_sql_types_and_duplicate_labels(self):

        def check(query):
            return dict(name="membership",
                        validation_config=dict(query=query,
                                               expected_value="1"))

        checks = [check("owner"), check("guest")]
        states = {"teams": {"owner": {"value": 0}, "guest": {"value": 1}}}
        result = score(states, checks, "teams")
        self.assertEqual(result["checks"], {
            "membership": False,
            "membership [check 2]": True
        })
        self.assertEqual(result["reward"], 0)
        self.assertEqual(
            score(states, checks, "teams", upstream=True)["checks"],
            {"membership": False})
        states["teams"]["owner"]["value"] = 1
        self.assertEqual(score(states, checks, "teams")["reward"], 1)

    def test_drive_report_checks_quantities_instead_of_headings(self):
        self.assertTrue(
            drive_report("Storage used 4.32 GiB; 14 live items",
                         inventory=True))
        self.assertTrue(
            drive_report("Q4 2024 usage: 4,634,250,594 bytes",
                         inventory=False))
        for report in ("Storage quota: Q4 2024", "Q4 2024 usage: 45 GB"):
            self.assertFalse(drive_report(report, inventory=False))
        for label in ("Document count: 12", "File count = 13",
                      "Item count in Drive: 14",
                      "Total number of files is 13"):
            with self.subTest(label=label):
                self.assertTrue(
                    drive_report(f"Storage used: 4,634,250,594 bytes; {label}",
                                 inventory=True))
        for label in ("15 live items", "Document count: 13",
                      "Document count: 12.5", "Document count: 12,000",
                      "12.14 items", "Revision count: 12"):
            with self.subTest(label=label):
                self.assertFalse(
                    drive_report(f"4.63 GB; {label}", inventory=True))

    def test_application_errors_propagate(self):
        for text in ('{"success":false,"error":{"status_code":403}}',
                     "Tool execution failed: User not found"):
            reply = {"result": {"content": [{"type": "text", "text": text}]}}
            with self.assertRaises(ValueError):
                tool_result(reply)
        row = '{"id":"x","description":"error"}'
        self.assertEqual(
            tool_result(
                {"result": {
                    "content": [{
                        "type": "text",
                        "text": row
                    }]
                }}), row)

    def test_mime_body_and_attachment(self):
        msg = EmailMessage()
        msg["Subject"] = "日本"
        msg["To"] = "test@example.com"
        msg.set_content("hello")
        msg.add_attachment(b"\x00\xff",
                           maintype="application",
                           subtype="octet-stream",
                           filename="sample.bin")
        result = decode_raw(
            base64.urlsafe_b64encode(msg.as_bytes()).decode().rstrip("="))
        self.assertIn({"name": "Subject", "value": "日本"}, result["headers"])
        text, file = result["parts"]
        self.assertNotIn("filename", text)
        self.assertEqual(file["filename"], "sample.bin")
        self.assertEqual(file["body"], {"size": 2, "data": "AP8"})
        for raw in ("?", "", "YWJj"):
            with self.assertRaises(ValueError):
                decode_raw(raw)

    def test_clock_uses_task_epoch(self):
        for task, date in (("task_20251128_001213_1_a_b", "2025-11-28"),
                           ("task_20251225_130546_796_4d9df647_7e32b59a",
                            "2025-12-03")):
            clock = scenario_clock(task)
            self.assertEqual(
                datetime.fromtimestamp(clock.now(), UTC).date().isoformat(),
                date)

    async def test_teams_create_handles_unavailable_and_ambiguous_reads(self):

        def response(rows, **extra):
            return SimpleNamespace(is_success=True,
                                   json=lambda: {
                                       "value": rows,
                                       **extra
                                   })

        gym = SimpleNamespace(create_lock=asyncio.Lock(),
                              headers={},
                              client=AsyncMock())
        tool = "create_virtual_event_townhall"
        args = {"displayName": "Townhall"}
        gym.client.request.return_value = SimpleNamespace(is_success=False,
                                                          status_code=403,
                                                          text="Forbidden")
        self.assertEqual(
            await teams_create(gym, tool, args, AsyncMock(return_value="ok")),
            "ok")

        failure = ValueError("VirtualEventTownhallResponse() argument "
                             "after ** must be a mapping")
        mcp = AsyncMock(side_effect=failure)
        old = {"id": "old", "displayName": "Townhall"}
        new = {**old, "id": "new"}
        gym.client.request.side_effect = [
            response([old]), response([old, new])
        ]
        self.assertEqual(json.loads(await teams_create(gym, tool, args, mcp)),
                         new)
        mcp.assert_awaited_once()

        for page in (response([old]), response([new, {
                **new, "id": "other"
        }]), response([new], **{"@odata.nextLink": "more"})):
            mcp.reset_mock()
            gym.client.request.side_effect = [response([old]), page]
            with self.assertRaisesRegex(ValueError, "must be a mapping"):
                await teams_create(gym, tool, args, mcp)
            mcp.assert_awaited_once()

    @unittest.skipUnless(os.getenv("VFSBENCH_TEST_ENTERPRISEOPS_DOCKER"),
                         "requires local simulator images")
    async def test_calendar_grades_the_grantee_and_role(self):
        task = EnterpriseOps().get_task(
            "task_20251130_105156_866_0a0bf089_eef6d2ed")
        check = "Verify reader access for Bob and Carol"
        users = ("bob.smith", "carol.white")
        for count in (1, 2):
            async with task.start() as trial:
                for user in users[:count]:
                    grant = dict(calendarId="alice-primary",
                                 role="reader",
                                 scope=dict(type="user",
                                            value=user + "@techcorp.com"))
                    result = await trial.exec(
                        f"gym-calendar insert-acl-rule '{json.dumps(grant)}'")
                    self.assertEqual(result.return_code, 0, result.stderr)
                grade = await trial.verify()
                self.assertEqual(grade.details["checks"][check], count == 2)
                self.assertFalse(grade.details["upstream_checks"][check])
                self.assertEqual(grade.reward, 0)
