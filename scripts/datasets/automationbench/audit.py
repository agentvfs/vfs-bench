"""Replay deterministic controls on every pinned AutomationBench fixture.

Use python -m scripts.datasets.automationbench.audit --markdown for the ledger.
Only the repository's trusted grader is executed. Trial state is JSON data.
This fast CPython check complements the actual Monty integration tests.
"""
import argparse
import json
from collections import Counter
from functools import cache

from vfsbench import AutomationBench
from vfsbench.suites._automationbench_grading import (pinned_task,
                                                      resources_path,
                                                      rubric_inputs)


@cache
def replay():
    """Load the same adapter, schema and assertions as the isolated grader."""
    directory = resources_path() / "graders"
    _, models, _ = rubric_inputs()
    space = {}
    for name in ("model_runtime.py", "port.py", "scoring.py"):
        source = directory / name
        exec(compile(source.read_bytes(), str(source), "exec"), space)
        if name == "model_runtime.py":
            space["MODELS"] = json.loads(models)
    return space["grade_snapshot"]


def with_world(snapshot, world):
    return {
        "doc": [{
            **row, "doc": json.dumps(world)
        } if row["name"] == "world" else row for row in snapshot["doc"]]
    }


def controls(snapshot, assertions):
    yield "unchanged", snapshot
    data = json.loads(
        next(row["doc"] for row in snapshot["doc"] if row["name"] == "world"))
    for label, copies in (("cleared", 0), ("duplicated", 2)):
        changed = {
            service: {
                key: value * copies if isinstance(value, list) else value
                for key, value in fields.items()
            }
            for service, fields in data.items() if service != "meta"
        }
        yield label, with_world(snapshot, {**changed, "meta": data["meta"]})
    recipients = sorted({
        a["to"]
        for a in assertions
        if isinstance(a.get("to"), str) and a["type"].startswith((
            "gmail_message_sent", "gmail_email_sent", "gmail_message_body",
            "gmail_email_body", "gmail_email_subject"))
    })
    if recipients:
        data["gmail"]["messages"].append({
            "id": "control",
            "thread_id": "control",
            "from_": "self@company.example.com",
            "to": recipients,
            "subject": "",
            "body_plain": "",
            "label_ids": ["SENT"],
            "date": "2026-01-01T00:00:00Z",
        })
        yield "blank mail", with_world(snapshot, data)
        data["gmail"]["messages"][-1]["subject"] = "Review"
        yield "subject only", with_world(snapshot, data)


def follow_up(checks):
    """Suggest one additional outcome test based on an actual assertion."""
    for prefix, suggestion in [
        ("google_sheets_row", "compare row identity, cells and duplicates"),
        ("salesforce_", "verify the target record and unchanged neighbors"),
        ("docusign_", "check signer, document and final envelope status"),
        ("slack_", "check channel, sender, thread and actual decision"),
        ("google_calendar_",
         "verify attendees, time zone and duplicate events"),
        ("calendly_", "verify invitee, time slot and cancellations"),
        ("google_drive_", "check parent folder, contents and sharing"),
        ("quickbooks_", "check amount, currency and account"),
        ("gmail_draft_", "check draft contents and unintended sends"),
        ("gmail_", "check recipient, wording and unintended mail"),
    ]:
        for index, check in enumerate(checks, 1):
            if check["type"].startswith(prefix):
                return f"#{index} {suggestion}"
    for index, check in enumerate(checks, 1):
        if "_action_" in check["type"]:
            return f"#{index} compare `{check['type']}` with final state"
    return f"vary #1 `{checks[0]['type']}` and check unrelated changes"


def audit(task, summary):
    spec = json.loads(pinned_task(task))
    checks = spec["assertions"]
    snapshot = json.loads(task.file("mock/fixture.json").read_bytes())
    notes = []
    for label, state in controls(snapshot, checks):
        result = replay()(spec, state)
        review = result.get("reviewed", result)
        summary[label] += 1
        if review["partial_credit"] != 0:
            raise ValueError(f"{task.id} gives reviewed credit for {label}")
        if result["partial_credit"]:
            score = result["partial_credit"]
            notes.append(f"{label} earned {score:.3f} upstream")
            summary[label + " upstream credit"] += 1
        if label == "unchanged":
            for i, reason in review.get("skipped", {}).items():
                summary[reason] += 1
                notes.append(f"{reason} #{int(i)+1}")
    if any(a["type"] == "gmail_message_sent_to" for a in checks):
        notes.append("check notice content")
    if any(a["type"] == "quickbooks_invoice_exists" for a in checks):
        notes.append("check posted amounts and customer")
    if any("body_contains" in a for a in checks):
        notes.append("check for contradictory claims")
    notes.append(follow_up(checks))
    return len(checks), notes


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--markdown", action="store_true")
    args = parser.parse_args()
    summary = Counter()
    if args.markdown:
        print("# AutomationBench task review\n")
        print("Each task passed the reviewed controls for unchanged, "
              "cleared and duplicated lists. Mail controls apply to tasks "
              "with an explicit address in a mail delivery or content check. "
              "Assertion numbers start at 1. "
              "Follow-ups need a semantic review.\n")
        print("| Task | Checks | Script | Observations and follow-ups |")
        print("| --- | ---: | --- | --- |")
    for task in AutomationBench():
        count, notes = audit(task, summary)
        if args.markdown:
            message = " · ".join(notes)
            script = resources_path() / task.id / "harbor/solution/solve.sh"
            reference = "yes" if script.is_file() else "no"
            print(f"| `{task.upstream_id}` | {count} | {reference} | "
                  f"{message} |")
    if args.markdown:
        print("\n## Counts\n")
    for label, count in sorted(summary.items()):
        print(f"- {label} — {count}")


if __name__ == "__main__":
    main()
