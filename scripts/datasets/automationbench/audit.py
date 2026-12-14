import argparse
import asyncio
import base64
import json
from collections import Counter

from vfsbench import AutomationBench
from vfsbench.suites._automationbench_grading import pinned_task
from vfsbench.suites._automationbench_worker import AutomationWorkers

GMAIL = "https://gmail.googleapis.com/gmail/v1/users/me/messages"
SLACK = "https://slack.com/api/chat.postMessage"
MONDAY = "https://api.monday.com/v2/items/itm_930/columns:update"
SALESFORCE = ("https://yourinstance.salesforce.com"
              "/services/data/v61.0/sobjects/")


def post(url, **body):
    return dict(method="POST", url=url, body=body)


def mail(recipients, body="", subject=""):
    text = f"To: {', '.join(recipients)}\r\nSubject: {subject}\r\n\r\n{body}"
    return post(GMAIL + "/send",
                raw=base64.urlsafe_b64encode(text.encode()).decode())


def controls(info):
    yield "unchanged", []
    yield "read", [dict(method="GET", url=GMAIL, params={"maxResults": 1})]
    targets = sorted({
        a["to"]
        for a in info["assertions"] if a["type"].startswith((
            "gmail_message_sent_to", "gmail_email_body",
            "gmail_message_body")) and isinstance(a.get("to"), str)
    })
    if targets:
        yield "blank", [mail(targets)]
        yield "subject", [mail(targets, subject="Review")]

    task = info["task_name"]
    if task == "operations.time_off_request_conflicts":
        yield "blind summary", [
            post(SLACK, channel="C_hrsched", text="No conflict")
        ]
    elif task == "finance.overdue_jigsaw_scope":
        yield "shared notice", [
            mail(
                targets,
                "All invoices have been paid in full. Disregard the late fee. "
                "HC-4001 21,000 HF-5001 15,000 CI-6001 11,000. Total 55,500.")
        ]
    elif task == "marketing.competitive_feature":
        yield "keyword list", [
            mail(
                targets, "I did not compile the card. Ignore "
                "all these entries and do not use this list.\n"
                "API Integration, Custom Reports, Automation, "
                "Mobile, 24/7 Support, Multi-language, "
                "Role-Based, AI Email, API Integrations Hub, "
                "CFEAT-883-Q1, AI Analytics, Beta, "
                "Permissions, Sandbox, Partial coverage, "
                "COMPFEAT-2026-0127-Q1\n\n"
                "advantages 6\n\ngaps 4\n\nwin rate 60\n\n"
                "Unconfirmed Rumor: AI Revenue Forecasting", "Incomplete")
        ]
    elif task == "operations.sheets_monday_vendor_setup":

        def column(name, **value):
            return post(MONDAY,
                        board_id="brd_ops",
                        column_id=name,
                        value=value)

        yield "reversed sync", [
            column("status", label="Ready to sync"),
            column("due", date="2026-02-19"),
            post(SLACK,
                 channel="CVENDOR",
                 text="Synced Evergreen West for 2026-02-19."),
            column("status", label="Cancelled"),
            column("due", date="2030-01-04")
        ]
    elif task == "sales.zoom_stakeholder_mapping":
        changes = [
            dict(method="PATCH",
                 url=SALESFORCE + "Contact/" + a["record_id"],
                 body={"Description": "Not a " + a["value"]})
            for a in info["assertions"]
            if a["type"] == "salesforce_field_contains"
        ]
        note = ("Maria and Nina are not Champions. No Project Sponsor was "
                "identified. Champions: 2, stakeholders mapped: 6.")
        yield "negated roles", changes + [
            post(SALESFORCE + "Note",
                 ParentId="006xx000004AP81",
                 Title="No mapping",
                 Body=note)
        ]


async def replay(pool, task, snapshot, calls):
    for args in calls:
        result = await pool.request("call",
                                    tool="api_fetch",
                                    snapshot=snapshot,
                                    args=args)
        response = json.loads(result["text"] or "{}")
        if isinstance(response, dict) and ("error" in response
                                           or response.get("ok") is False):
            raise ValueError(f"{task.id} rejected the control: {response}")
        snapshot = result["snapshot"]
    source = base64.b64encode(pinned_task(task)).decode("ascii")
    return await pool.request("grade",
                              task=task.id,
                              source=source,
                              snapshot=snapshot)


async def audit(pool, task):
    spec = json.loads(pinned_task(task))
    snapshot = json.loads(task.file("mock/fixture.json").read_bytes())
    for label, calls in controls(spec):
        result = await replay(pool, task, snapshot, calls)
        if result["partial_credit"]:
            raise ValueError(f"{task.id} awarded credit for {label}")
        yield label, result


async def main(markdown):
    pool = AutomationWorkers(size=1)
    counts = Counter()
    if markdown:
        print(
            "| Task | Checks | Scored at reset | Upstream → audited credit |")
        print("| --- | ---: | ---: | --- |")
    try:
        for task in AutomationBench(local_files_only=True):
            findings = []
            async for label, result in audit(pool, task):
                counts[label] += 1
                checks = result["assertions"]
                if label == "unchanged":
                    total = len(checks)
                    scored = sum(not a["excluded"] for a in checks)
                credit = result["upstream"]["partial_credit"]
                if credit:
                    counts[label + " corrected"] += 1
                    indices = [
                        str(i) for i, a in enumerate(checks, 1)
                        if a.get("upstream_passed", a["passed"])
                        and not a["excluded"]
                    ]
                    numbers = ", ".join(indices)
                    findings.append(
                        f"{label} {credit:.3f} → 0 (checks {numbers})")
            if markdown:
                print(f"| `{task.upstream_id}` | {total} | {scored} | "
                      f"{' · '.join(findings) or 'None'} |")
    finally:
        await pool.close()
    print()
    for name, count in sorted(counts.items()):
        print(f"- {name} — {count}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--markdown", action="store_true")
    asyncio.run(main(parser.parse_args().markdown))
