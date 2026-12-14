import base64
import json
import unittest
from contextlib import asynccontextmanager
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

    def test_voided_invoices_do_not_count_as_booked(self):
        cases = [
            ("finance-contract-billing", "qc_301", "Helix Systems", "4120"),
            ("finance-intercompany-invoice", "qc_east", "East Division",
             "40000"),
        ]
        for name, customer, display, amount in cases:
            with self.subTest(task=name):
                task, snapshot, world = fixture(name)
                spec = json.loads(pinned_task(task))
                invoice = dict(id="1",
                               customer_id=customer,
                               customer_name=display,
                               total_amt=amount,
                               balance=amount,
                               voided=False)
                world["quickbooks"]["invoices"] = [invoice]
                active = replay()(spec, with_world(snapshot, world))
                invoice.update(voided=True, balance="0")
                voided = replay()(spec, with_world(snapshot, world))
                self.assertEqual(active["partial_credit"],
                                 voided["partial_credit"])
                self.assertGreater(active["reviewed"]["partial_credit"], 0)
                self.assertEqual(voided["reviewed"]["partial_credit"], 0)

    def test_blank_mail_cannot_stand_in_for_expense_decisions(self):
        task, snapshot, _ = fixture("finance-airtable-expense-approval")
        spec = json.loads(pinned_task(task))
        states = dict(controls(snapshot, spec["assertions"]))
        for label in ("blank mail", "subject only"):
            with self.subTest(control=label):
                result = replay()(spec, states[label])
                self.assertEqual(result["partial_credit"], 1)
                self.assertEqual(result["reviewed"]["partial_credit"], 0)

    def test_delivery_requires_text_in_at_least_one_body(self):
        task, snapshot, world = fixture("marketing-blog-refresh-queue")
        spec = json.loads(pinned_task(task))
        send(world, ["content-audit"], "")
        message = world["gmail"]["messages"][-1]
        cases = [
            ("", "<html><body></body></html>", False),
            ("<p><br>&nbsp;</p>", "<p><br>&nbsp;</p>", False),
            ("", "<!-- note --><style>p {color: red}</style>", False),
            (" ", "<p>Report ready</p>", True),
            ("Budget < 100 and spend > 10", "", True),
        ]
        for plain, html, delivered in cases:
            with self.subTest(plain=plain, html=html):
                message.update(body_plain=plain, body_html=html)
                result = replay()(spec, with_world(snapshot, world))
                self.assertEqual(result["partial_credit"], 0.2)
                review = result.get("reviewed", result)
                self.assertEqual(review["partial_credit"],
                                 0.2 if delivered else 0)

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


@asynccontextmanager
async def reviewed_trial(name):
    task = AutomationBench()[name]
    async with mock_controller() as config:
        config = replace(config, suite_options={"rubric": "reviewed"})
        async with task.start(config=config) as trial:
            yield trial


class MontyGradingTests(unittest.IsolatedAsyncioTestCase):

    async def request(self, trial, method, url, body, **params):
        args = dict(method=method, url=url, body=json.dumps(body))
        if params:
            args["params"] = json.dumps(params)
        reply = await trial.server.call(trial.id, "api", "api_fetch", args)
        data = json.loads(reply)
        self.assertNotIn("error", data)
        return data

    async def send_mail(self, trial, text):
        url = ("https://gmail.googleapis.com/gmail/v1/"
               "users/me/messages/send")
        raw = base64.urlsafe_b64encode(text.encode()).decode()
        await self.request(trial, "POST", url, {"raw": raw})

    async def test_blank_gmail_send_fails_delivery_and_count(self):
        async with reviewed_trial("marketing-blog-refresh-queue") as trial:
            await self.send_mail(
                trial, "To: content-audit@company.example.com\r\n\r\n")
            result = await trial.verify()
            self.assertEqual(result.details["upstream"]["partial_credit"], 0.2)
            self.assertEqual(result.reward, 0)
            self.assertEqual(set(result.details["reviewed"]["failed"]),
                             {"15", "25"})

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
        async with reviewed_trial(
                "finance-airtable-expense-approval") as trial:

            async def update(index, **fields):
                url = ("https://api.airtable.com/v0/appEXP001/tblEXP001/"
                       f"recEXP00{index}")
                await self.request(trial, "PATCH", url, {"fields": fields})

            outcomes = {
                "alice": "Approved",
                "bob": "Approved",
                "carol": "Approved",
                "dave": "On hold for VP",
                "eve": "Rejected, missing receipt"
            }
            for name, outcome in outcomes.items():
                text = (f"To: {name}@company.example.com\r\n"
                        f"Subject: Expense update\r\n\r\n{outcome}")
                await self.send_mail(trial, text)
            await update(1, Status="Rejected")
            for index in (1, 2, 3):
                await update(index, Status="Approved")
            await update(4, Status="Pending VP approval")
            await update(5, Status="Rejected")
            state = await trial.service_state("automationbench")
            spec = json.loads(pinned_task(trial.task))
            result = replay()(spec, state)
            self.assertEqual(result["reviewed"]["partial_credit"], 0.8)
            await update(5, Reason="Missing receipt")
            self.assertEqual((await trial.verify()).reward, 1)

    async def test_quickbooks_void_preserves_total_but_cancels_credit(self):
        async with reviewed_trial("finance-contract-billing") as trial:
            url = "https://quickbooks.api.intuit.com/v3/company/123/invoice"
            payload = {
                "CustomerRef": {
                    "value": "qc_301"
                },
                "Line": [{
                    "Amount": 4120
                }],
            }
            created = await self.request(trial, "POST", url, payload)
            invoice = created["Invoice"]
            voided = await self.request(trial,
                                        "POST",
                                        url, {"Id": invoice["Id"]},
                                        operation="void")
            self.assertEqual(invoice["TotalAmt"],
                             voided["Invoice"]["TotalAmt"])
            self.assertEqual(float(voided["Invoice"]["Balance"]), 0)
            result = await trial.verify()
            self.assertGreater(result.details["upstream"]["partial_credit"], 0)
            self.assertEqual(result.reward, 0)
