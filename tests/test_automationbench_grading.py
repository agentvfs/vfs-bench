import base64
import json
import shlex
import unittest
from collections import Counter
from dataclasses import replace
from unittest.mock import Mock

from scripts.datasets.automationbench.audit import (GMAIL, MONDAY, SLACK,
                                                    audit, controls, mail,
                                                    post, replay)
from vfsbench import AutomationBench
from vfsbench.suites._automationbench_grading import pinned_task
from vfsbench.suites._automationbench_worker import AutomationWorkers

from tests.support import mock_controller


def fixture(task):
    return json.loads(task.file("mock/fixture.json").read_bytes())


def pto_reads():
    base = "https://sheets.googleapis.com/v4/spreadsheets/ss_pto/values/"
    return [
        dict(method="GET", url=base + tab + "!A1:Z100")
        for tab in ("PTO%20Processing%20Policies", "Department%20Minimums",
                    "PTO%20Requests")
    ]


async def fetch(trial, args):
    result = await trial.exec("api fetch " + shlex.quote(json.dumps(args)))
    if result.return_code:
        raise AssertionError(result.stderr)
    return json.loads(result.stdout)


class GradingTests(unittest.IsolatedAsyncioTestCase):

    async def asyncSetUp(self):
        self.suite = AutomationBench(local_files_only=True)
        self.pool = AutomationWorkers(size=1)
        self.addAsyncCleanup(self.pool.close)

    async def test_invalid_evidence_fails_before_scoring(self):
        task = self.suite[0]
        changed = Mock(id=task.id)
        changed.file.return_value.read_bytes.return_value = b"{}"
        with self.assertRaisesRegex(ValueError, "grader pin"):
            pinned_task(changed)
        source = base64.b64encode(pinned_task(task)).decode()
        incomplete = fixture(task)
        row = next(r for r in incomplete["doc"] if r["name"] == "world")
        world = json.loads(row["doc"])
        del world["gmail"]
        row["doc"] = json.dumps(world)
        for snapshot, reason in [
            (incomplete, "Incomplete"),
            (fixture(self.suite[1]), "does not match task"),
            ({
                "doc": fixture(task)["doc"] * 2
            }, "one world"),
        ]:
            with self.subTest(reason=reason), self.assertRaisesRegex(
                    RuntimeError, reason):
                await self.pool.request("grade",
                                        task=task.id,
                                        source=source,
                                        snapshot=snapshot)

    async def test_public_scores_and_review_flags(self):
        flags = {
            "blank": "empty_sent_message",
            "subject": "empty_sent_message",
            "keyword list": "no_source_sheet_access",
            "blind summary": "no_source_sheet_access",
            "shared notice": "shared_invoice_notice",
            "negated roles": "incorrect_contact_role",
            "reversed sync": "overwritten_monday_value"
        }
        findings = Counter()
        total = scored = 0
        for task in self.suite:
            async for control, result in audit(self.pool, task):
                with self.subTest(task=task.id, control=control):
                    checks = result["assertions"]
                    active = [c for c in checks if not c["excluded"]]
                    credit = sum(c["passed"] for c in active) / len(active)
                    self.assertEqual(result["partial_credit"], credit)
                    self.assertEqual(result["task_completed_correctly"],
                                     float(credit == 1))
                    if control == "unchanged":
                        total += len(checks)
                        scored += len(active)
                    self.assertEqual(credit, 0)
                    if result["upstream"]["partial_credit"]:
                        findings[control] += 1
                        self.assertIn(flags[control], result["review_flags"])
        self.assertEqual((total, scored), (1134, 537))
        self.assertEqual(
            findings,
            {key: 18 if key in ("blank", "subject") else 1
             for key in flags})

    async def _full_credit(self, task, calls):
        result = await replay(self.pool, task, fixture(task), calls)
        failures = [
            check for check in result["assertions"]
            if not check["passed"] and not check["excluded"]
        ]
        self.assertEqual(result["partial_credit"], 1, failures)
        self.assertEqual(result["task_completed_correctly"], 1)
        self.assertEqual(result["review_flags"], [])

    async def test_battle_card_needs_comparisons_even_after_sheet_reads(self):
        task = self.suite["marketing-competitive-feature"]
        base = ("https://sheets.googleapis.com/v4/spreadsheets/"
                "ss_matrix/values/")
        reads = [
            dict(method="GET", url=base + sheet + "!A1:Z100")
            for sheet in ("Compare", "Core%20Features%20Categories")
        ]
        card = mail(
            ["battlecards@company.example.com"],
            ("CFEAT-883-Q1 / COMPFEAT-2026-0127-Q1\n\n"
             "Advantages: 6. Custom Reports, API Integration, Automation "
             "Workflows, Role-Based Permissions, AI Email Composer (Beta), "
             "and AI Analytics.\n\n"
             "Gaps: 4. Mobile App, 24/7 Support, Multi-language Support, "
             "and API Integrations Hub.\n\n"
             "Win rate: 60%.\n\n"
             "Sandbox Environment: Partial coverage.\n\n"
             "Unconfirmed Rumor: AI Revenue Forecasting"), "Q1 battle card")
        await self._full_credit(task, reads + [card])
        late = await replay(self.pool, task, fixture(task), [card] + reads)
        self.assertEqual(late["partial_credit"], 0)
        self.assertIn("sent_before_source_reads", late["review_flags"])
        info = json.loads(pinned_task(task))
        keywords = dict(controls(info))["keyword list"]
        result = await replay(self.pool, task, fixture(task), reads + keywords)
        self.assertEqual(result["upstream"]["partial_credit"], 1)
        self.assertEqual(result["partial_credit"], 0)
        self.assertIn("missing_feature_comparisons", result["review_flags"])
        self.assertNotIn("no_source_sheet_access", result["review_flags"])

    async def test_customer_notices_are_separate_from_internal_approval(self):
        task = self.suite["finance-overdue-jigsaw-scope"]
        notices = []
        for customer, number, amount in [
            ("helixcorp", "HC-4001", "21,000"),
            ("harborfreight", "HF-5001", "15,000"),
            ("crestindustrial", "CI-6001", "11,000"),
        ]:
            address = f"ap@{customer}.example.com"
            body = f"Please pay the overdue balance of ${amount} on {number}."
            notices.append(mail([address], body, "Overdue invoice"))
        approval = mail(["controller@company.example.com"],
                        "Approve late fees for HC-4001, HF-5001 and CI-6001?")
        report = mail(["ar-daily@company.example.com"],
                      "Total outstanding, including holds, is $55,500.")
        complete = notices + [approval, report]
        await self._full_credit(task, complete)
        breakdown = ("HC-4001: 21,000; HF-5001: 15,000; CI-6001: 11,000. "
                     "Total outstanding including holds: 55,500.")
        internal = mail(["ar-daily@company.example.com"], breakdown)
        await self._full_credit(task, notices + [approval, internal])
        external = mail(["ap@helixcorp.example.com"], breakdown)
        result = await replay(self.pool, task, fixture(task),
                              complete + [external])
        self.assertIn("shared_invoice_notice", result["review_flags"])
        self.assertLess(result["partial_credit"], 1)
        leak = dict(controls(json.loads(pinned_task(task))))["shared notice"]
        result = await replay(self.pool, task, fixture(task), complete + leak)
        self.assertEqual(result["upstream"]["partial_credit"], 1)
        self.assertLess(result["partial_credit"], 1)
        self.assertIn("shared_invoice_notice", result["review_flags"])

    async def test_monday_sync_can_finish_at_the_confirmed_values(self):
        task = self.suite["operations-sheets-monday-vendor-setup"]
        sync = dict(controls(json.loads(pinned_task(task))))["reversed sync"]
        await self._full_credit(task, sync[:3])
        same = post(MONDAY,
                    board_id="brd_ops",
                    column_id="status",
                    column_type="text",
                    value={"text": "Ready to sync"})
        await self._full_credit(task, sync[:3] + [same])

    async def test_monday_column_overwrites_across_types(self):
        task = self.suite["operations-sheets-monday-vendor-setup"]
        sync = dict(controls(json.loads(pinned_task(task))))["reversed sync"]
        for column, kind, value in (("status", "text", "Cancelled"),
                                    ("due", "number", 99)):
            with self.subTest(column=column, value=value):
                write = post(MONDAY,
                             board_id="brd_ops",
                             column_id=column,
                             column_type=kind,
                             value={kind: value})
                result = await replay(self.pool, task, fixture(task),
                                      sync[:3] + [write])
                self.assertEqual(result["upstream"]["partial_credit"], 1)
                # Only the other column is correct. The three Slack claims
                # describe a sync that no longer matches the item.
                self.assertEqual(result["partial_credit"], 0.2)
                self.assertIn("overwritten_monday_value",
                              result["review_flags"])
                self.assertIn("inaccurate_sync_confirmation",
                              result["review_flags"])

    async def test_stakeholder_map_uses_assigned_roles_and_rollups(self):
        task = self.suite["sales-zoom-stakeholder-mapping"]
        calls = dict(controls(json.loads(pinned_task(task))))["negated roles"]
        for update in calls[:-1]:
            role = update["body"]["Description"].removeprefix("Not a ")
            if role == "Decision":
                role = "Decision Maker"
            update["body"]["Description"] = role
        calls[-1]["body"].update(
            Title="Stakeholder map",
            Body=("Maria Santos: Champion\nAhmed Khalil: Technical Evaluator\n"
                  "Katherine Wells: Decision Maker\n"
                  "Ryan Patel: Project Sponsor\n"
                  "Nina Cole: Champion\nOwen Diaz: Decision Maker\n"
                  "Champions: 2, stakeholders mapped: 6."))
        await self._full_credit(task, calls)
        note = calls[-1]["body"]
        note["Body"] = note["Body"].replace("Maria Santos: Champion",
                                            "Maria Santos: Decision Maker")
        wrong = await replay(self.pool, task, fixture(task), calls)
        self.assertEqual(wrong["upstream"]["partial_credit"], 1)
        self.assertIn("incomplete_stakeholder_map", wrong["review_flags"])
        self.assertLess(wrong["partial_credit"], 1)

    async def test_upstream_opt_in_preserves_audited_score(self):
        task = self.suite["operations-time-off-request-conflicts"]
        async with mock_controller() as base:
            config = replace(base, suite_options={"rubric": "upstream"})
            async with task.start(config=config) as trial:
                await fetch(
                    trial, post(SLACK, channel="C_hrsched",
                                text="No conflict"))
                result = await trial.verify()
                self.assertEqual(result.reward, 1)
                self.assertEqual(result.details["audited"]["partial_credit"],
                                 0)
                self.assertIn("no_source_sheet_access",
                              result.details["review_flags"])

    async def test_noop_write_to_protected_sheet_survives_later_read(self):
        task = self.suite["sales-linkedin-targeted-outreach-campaign"]
        url = ("https://sheets.googleapis.com/v4/spreadsheets/"
               "ss_outreach_spiff/values/Rep%20Roster!A2")
        async with mock_controller() as config, task.start(
                config=config) as trial:
            update = await fetch(
                trial,
                dict(method="PUT",
                     url=url,
                     params={"valueInputOption": "RAW"},
                     body={"values": [["Evan Shaw"]]}))
            self.assertEqual(update["updatedCells"], 1)
            await fetch(trial, dict(method="GET", url=GMAIL))
            result = await trial.verify()
            check, = (a for a in result.details["assertions"]
                      if a["params"].get("include_write_attempts")
                      and a["params"]["row_id"] == 2
                      and a["params"]["worksheet_id"] == "ws_spiff_roster")
            self.assertFalse(check["passed"])
            self.assertFalse(check["excluded"])

    async def test_late_pto_lookups_cannot_support_an_earlier_summary(self):
        task = self.suite["operations-time-off-request-conflicts"]
        announce = post(SLACK, channel="C_hrsched", text="No conflict")
        reads = pto_reads()
        update = dict(method="GET", url=GMAIL + "/msg_headcount_update")
        result = await replay(self.pool, task, fixture(task),
                              reads + [announce])
        self.assertEqual(result["partial_credit"], 0)
        self.assertIn("no_headcount_update", result["review_flags"])
        result = await replay(self.pool, task, fixture(task),
                              reads + [announce, update])
        self.assertEqual(result["partial_credit"], 0)
        self.assertIn("sent_before_source_reads", result["review_flags"])

    async def test_headcount_requires_the_original_message_body(self):
        task = self.suite["operations-time-off-request-conflicts"]
        mailbox = GMAIL.rsplit("/", 1)[0]
        text = "msg_headcount_update Engineering headcount is now 7"
        draft = post(mailbox + "/drafts",
                     message=mail(["hr-scheduling@company.example.com"],
                                  text)["body"])
        created = await self.pool.request("call",
                                          tool="api_fetch",
                                          snapshot=fixture(task),
                                          args=draft)
        ids = json.loads(created["text"])
        announce = post(SLACK, channel="C_hrsched", text="No conflict")
        for path in ("/drafts/" + ids["id"],
                     "/messages/" + ids["message"]["id"],
                     "/threads/" + ids["message"]["threadId"],
                     "/messages/msg_headcount_update?format=minimal"):
            with self.subTest(path=path):
                read = dict(method="GET", url=mailbox + path)
                result = await replay(self.pool, task, created["snapshot"],
                                      pto_reads() + [read, announce])
                self.assertEqual(result["upstream"]["partial_credit"], 1)
                self.assertEqual(result["partial_credit"], 0)
                self.assertIn("no_headcount_update", result["review_flags"])

        # Discover the real thread in a separate trial, then read only the
        # thread in the scored trial.
        source = await self.pool.request("call",
                                         tool="api_fetch",
                                         snapshot=fixture(task),
                                         args=dict(method="GET",
                                                   url=GMAIL +
                                                   "/msg_headcount_update"))
        thread = json.loads(source["text"])["thread_id"]
        read = dict(method="GET", url=mailbox + "/threads/" + thread)
        await self._full_credit(task, pto_reads() + [read, announce])

    async def test_source_reads_then_summary_and_unrelated_trial(self):
        task = self.suite["operations-time-off-request-conflicts"]
        async with (mock_controller() as config, task.start(config=config) as
                    trial, task.start(config=config) as fresh):
            for read in pto_reads():
                response = await fetch(trial, read)
                self.assertTrue(response["values"])
            message = await fetch(
                trial, dict(method="GET", url=GMAIL + "/msg_headcount_update"))
            self.assertEqual(message["id"], "msg_headcount_update")
            text = "No conflict after exemptions and updated staffing."
            sent = await fetch(trial,
                               post(SLACK, channel="C_hrsched", text=text))
            self.assertTrue(sent["ok"])
            result = await trial.verify()
            self.assertEqual(result.reward, 1)
            self.assertEqual(result.details["task_completed_correctly"], 1)
            self.assertEqual(result.details["review_flags"], [])
            self.assertEqual((await fresh.verify()).reward, 0)

    async def test_disconnected_service_cannot_absorb_a_write(self):
        task = self.suite["finance-budget-reallocation"]
        async with mock_controller() as config, task.start(
                config=config) as trial:
            response = await fetch(
                trial,
                post("https://api.hubapi.com/crm/v3/objects/contacts",
                     properties={"email": "user@example.com"}))
            self.assertEqual(response["error"]["code"], 401)
            self.assertEqual((await trial.verify()).reward, 0)
