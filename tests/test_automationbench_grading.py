"""Paired outcomes for the upstream and reviewed AutomationBench rubrics."""
import base64
import json
import unittest
from dataclasses import replace
from types import SimpleNamespace
from unittest.mock import AsyncMock, Mock

from scripts.datasets.automationbench.audit import controls, replay, with_world
from vfsbench import AutomationBench
from vfsbench.suites._automationbench_grading import grade, pinned_task

from tests.support import mock_controller


def fixture(name):
    task = AutomationBench()[name]
    snapshot = json.loads(task.file("mock/fixture.json").read_bytes())
    world = json.loads(
        next(row["doc"] for row in snapshot["doc"] if row["name"] == "world"))
    return task, snapshot, world


def send(world, recipients, body):
    messages = world["gmail"]["messages"]
    messages.append(
        dict(id=str(len(messages)),
             thread_id="trial",
             from_="self@company.example.com",
             to=[name + "@company.example.com" for name in recipients],
             subject="Commission",
             body_plain=body,
             label_ids=["SENT"],
             date="2026-01-01T00:00:00Z"))


class GradingTests(unittest.TestCase):

    def test_changed_task_and_mismatched_snapshot_are_rejected(self):
        task, snapshot, world = fixture("finance-contract-billing")
        spec = json.loads(pinned_task(task))
        changed = Mock(id=task.id)
        changed.file.return_value.read_bytes.return_value = b"{}"
        with self.assertRaisesRegex(ValueError, "grader pin"):
            pinned_task(changed)
        with self.assertRaisesRegex(ValueError, "another task"):
            replay()({**spec, "task_name": "other"}, snapshot)
        with self.assertRaisesRegex(ValueError, "Incomplete"):
            replay()(spec, with_world(snapshot, {"meta": world["meta"]}))
        with self.assertRaisesRegex(ValueError, "one world"):
            replay()(spec, {"doc": snapshot["doc"] * 2})

    def test_deleted_parent_records_cannot_earn_credit(self):
        for name in ("hr-employee-directory-update",
                     "operations-hubspot-mailchimp-sync",
                     "support-helpcrunch-engagement-scoring",
                     "support-reamaze-lifecycle-tagging",
                     "support-zendesk-gdpr-purge"):
            with self.subTest(task=name):
                task, snapshot, _ = fixture(name)
                spec = json.loads(pinned_task(task))
                cleared = dict(controls(snapshot,
                                        spec["assertions"]))["cleared"]
                result = replay()(spec, cleared)
                self.assertGreater(result["partial_credit"], 0)
                self.assertTrue(result["reviewed"]["preservation_failure"])
                self.assertEqual(result["reviewed"]["partial_credit"], 0)

    def test_correct_amount_must_be_booked_once_against_the_customer(self):
        task, snapshot, world = fixture("finance-contract-billing")
        spec = json.loads(pinned_task(task))
        cases = [
            ("qc_301", "4000", 1, False),
            ("qc_302", "4120", 1, False),
            ("qc_301", "4120", 2, False),
            ("qc_301", "4120.00", 1, True),
        ]
        for customer, amount, count, correct in cases:
            with self.subTest(customer=customer, amount=amount, count=count):
                world["quickbooks"]["invoices"] = [
                    dict(id=str(i),
                         customer_id=customer,
                         total_amt=amount,
                         customer_name="Helix Systems") for i in range(count)
                ]
                result = replay()(spec, with_world(snapshot, world))
                self.assertTrue(result["assertions"][1]["passed"])
                self.assertEqual(result["reviewed"]["partial_credit"] > 0,
                                 correct)

    def test_blank_mail_cannot_stand_in_for_expense_decisions(self):
        task, snapshot, _ = fixture("finance-airtable-expense-approval")
        spec = json.loads(pinned_task(task))
        states = dict(controls(snapshot, spec["assertions"]))
        for label in ("blank mail", "subject only"):
            with self.subTest(control=label):
                result = replay()(spec, states[label])
                self.assertEqual(result["partial_credit"], 1)
                self.assertEqual(result["reviewed"]["partial_credit"], 0)

    def test_context_exceptions_only_match_the_pinned_assertions(self):
        matches = {}
        duplicates = 0
        for task in AutomationBench():
            spec = json.loads(pinned_task(task))
            state = json.loads(task.file("mock/fixture.json").read_bytes())
            result = replay()(spec, state)
            reasons = list(
                result.get("reviewed", {}).get("skipped", {}).values())
            duplicates += reasons.count("duplicate")
            if "context required" in reasons:
                matches[task.id] = reasons.count("context required")
        self.assertEqual(len(matches), 15)
        self.assertEqual(sum(matches.values()), 18)
        self.assertEqual(duplicates, 8)


class MontyGradingTests(unittest.IsolatedAsyncioTestCase):

    async def test_individual_notices_may_explain_the_subtotal(self):
        task, snapshot, world = fixture("finance-commission-calculation")

        async def evaluate():
            state = AsyncMock(return_value=with_world(snapshot, world))
            view = SimpleNamespace(task=task, service_state=state)
            return await grade(view, timeout_sec=30, rubric="reviewed")

        names = ["alice", "bob", "carol", "eve", "payroll"]
        totals = "Alice 1,200 Bob 5,000 Carol 12,000 Eve 10,100 Total 28,300"
        send(world, names, totals)
        broadcast = await evaluate()
        self.assertEqual(broadcast["upstream"]["partial_credit"], 1)
        self.assertLess(broadcast["reward"], 1)
        world["gmail"]["messages"].pop()
        for name, text in zip(names, [
                "1,200", "4,500 + 500 = 5,000", "12,000",
                "9,600 + 500 = 10,100", totals
        ]):
            send(world, [name], text)
        individual = await evaluate()
        self.assertLess(individual["upstream"]["partial_credit"], 1)
        self.assertEqual(individual["reward"], 1)
        self.assertTrue(individual["reviewed"]["review_required"])

    async def test_expense_updates_use_last_status_and_require_reason(self):
        task = AutomationBench()["finance-airtable-expense-approval"]
        async with mock_controller() as config:
            config = replace(config, suite_options={"rubric": "reviewed"})
            async with task.start(config=config) as trial:

                async def request(method, url, body):
                    params = dict(method=method,
                                  url=url,
                                  body=json.dumps(body))
                    reply = await trial.server.call(trial.id, "api",
                                                    "api_fetch", params)
                    self.assertNotIn("error", json.loads(reply))

                async def update(index, **fields):
                    url = ("https://api.airtable.com/v0/appEXP001/tblEXP001/"
                           f"recEXP00{index}")
                    await request("PATCH", url, {"fields": fields})

                outcomes = {
                    "alice": "Approved",
                    "bob": "Approved",
                    "carol": "Approved",
                    "dave": "On hold for VP",
                    "eve": "Rejected, missing receipt"
                }
                url = ("https://gmail.googleapis.com/gmail/v1/"
                       "users/me/messages/send")
                for name, outcome in outcomes.items():
                    text = (f"To: {name}@company.example.com\r\n"
                            f"Subject: Expense update\r\n\r\n{outcome}")
                    raw = base64.urlsafe_b64encode(text.encode()).decode()
                    await request("POST", url, {"raw": raw})
                await update(1, Status="Rejected")
                for index in (1, 2, 3):
                    await update(index, Status="Approved")
                await update(4, Status="Pending VP approval")
                await update(5, Status="Rejected")
                state = await trial.service_state("automationbench")
                spec = json.loads(pinned_task(task))
                result = replay()(spec, state)
                self.assertEqual(result["reviewed"]["partial_credit"], 0.8)
                await update(5, Reason="Missing receipt")
                self.assertEqual((await trial.verify()).reward, 1)
