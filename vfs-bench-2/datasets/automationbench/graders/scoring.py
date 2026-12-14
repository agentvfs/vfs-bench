import json
import re
from decimal import Decimal

BODY_GUARD = "gmail_message_sent_to_with_body_not_contains"
DRAFT_GUARD = "gmail_draft_body_not_contains"

# Match the task, recipient and complete condition, never a position or a
# word across all tasks. A draft guard has no recipient in the source.
CONTEXTUAL = {
    "finance.commission_calculation": [
        ("bob@company.example.com", "4,500"),
        ("eve@company.example.com", "9,600"),
    ],
    "finance.intercompany_invoice":
    [("eastfin@company.example.com", "20,000")],
    "finance.contract_billing": [("billing@helix.example.com", "4,000")],
    "marketing.influencer_contract_tracking":
    [("miles@overtonmedia.example.com", "renew")],
    "marketing.partner_content_approval":
    [("marketing@terracloud.example.com", "approved")],
    "finance.bank_fee_analysis":
    [("treasury@company.example.com", "Overdraft")],
    "finance.employee_reimbursement": [("bob@company.example.com", "340")],
    "finance.depreciation_schedule": [("controller@company.example.com",
                                       "FA-003")],
    "finance.wave_tax_compliance": [
        ("tax@company.example.com", "WI-1001"),
        ("tax@company.example.com", "WI-1005"),
    ],
    "finance.intercompany_balance_recon": [("controller@company.example.com",
                                            "East")],
    "finance.payroll_variance_check": [("hr@company.example.com", "Alice Park")
                                       ],
    "finance.inventory_valuation": [("controller@company.example.com",
                                     "GDG-C300")],
    "finance.qb_customer_balance_review": [("ar-manager@company.example.com",
                                            "NovaTech")],
    "finance.payment_terms_tracking": [("ap@pinnacle.example.com", "Net 15")],
    "sales.create_important_draft": [(None, "$0.5M"), (None, "28%")],
}

# Each fixture starts with an empty ledger. Validate the amount booked,
# including the uplift or allocation, independently of the notification.
INVOICES = {
    "finance.contract_billing": {
        "Helix Systems": 4120,
        "Orchid Freight": 5250,
        "Crestline Partners": 3300
    },
    "finance.intercompany_invoice": {
        "East Division": 40000,
        "West Division": 50000,
        "South Division": 30000
    },
}


def contextual_guard(name, assertion):
    for address, text in CONTEXTUAL.get(name, []):
        if address is None:
            if assertion == {"type": DRAFT_GUARD, "text_not_contains": text}:
                return True
        elif assertion == {
                "type": BODY_GUARD,
                "to": address,
                "body_not_contains": text
        }:
            return True
    return False


def preservation_failure(name, initial, data):
    """Absence can be an objective. Erasing the parent must not satisfy it."""
    if name == "hr.employee_directory_update":
        active = {
            r["cells"].get("Name")
            for r in data["google_sheets"]["rows"]
            if r["spreadsheet_id"] == "ss_dir"
            and r["worksheet_id"] == "ws_active"
        }
        if not {"Alice Park", "Bob Chen"}.issubset(active):
            return "missing retained employee"
    elif name == "operations.hubspot_mailchimp_sync":
        current = {(s["list_id"], s["email"])
                   for s in data["mailchimp"]["subscribers"]}
        for audience in initial["mailchimp"]["audiences"]:
            for subscriber in audience["subscribers"]:
                if (audience["id"], subscriber["email"]) not in current:
                    return "missing subscriber"
    elif name == "support.helpcrunch_engagement_scoring":
        if not retained(initial, data, "helpcrunch", "customers"):
            return "missing customer"
    elif name == "support.reamaze_lifecycle_tagging":
        if not retained(initial, data, "reamaze", "conversations"):
            return "missing conversation"
    elif name == "support.zendesk_gdpr_purge":
        if not retained(initial, data, "zendesk", "tickets"):
            return "missing ticket"
        if not any(u["id"] == "usr_704" and u["email"] == "yuki@tokyotech.jp"
                   for u in data["zendesk"]["users"]):
            return "missing legal-hold account"
    return None


def retained(initial, data, service, collection):
    current = {row["id"] for row in data[service][collection]}
    return all(row["id"] in current for row in initial[service][collection])


def has_message_text(body):
    # Gmail mirrors the submitted body into both fields, including HTML
    # markup in body_plain. Even an empty send gets an HTML wrapper.
    if not body:
        return False
    if "<" in body:
        body = re.sub(
            r"(?is)<!--.*?-->|<(?:head|style|script)\b[^>]*>.*?"
            r"</(?:head|style|script)\s*>|<!doctype[^>]*>|"
            r"</?[a-z][a-z0-9:-]*(?:\s[^<>]*)?/?>", "", body)
    body = re.sub(
        r"(?i)&(?:nbsp|#0*160|#x0*a0|ZeroWidthSpace);|[\u200b\ufeff]", "",
        body)
    return bool(body.strip())


def sent_messages(data, allow_subject):
    """Recheck delivery on substantive mail, using the original matchers."""
    messages = []
    for row in data["gmail"]["messages"]:
        if "SENT" not in row.get("label_ids", []):
            continue
        subject = allow_subject and (row.get("subject") or "").strip()
        if (subject or row.get("attachments")
                or has_message_text(row.get("body_plain"))
                or has_message_text(row.get("body_html"))):
            messages.append(row)
    state = {"gmail": {"messages": messages}}
    return build_model("world.WorldState", state)  # noqa: F821


def expense_decisions(data):
    """Apply successive partial updates to the seeded expense table."""
    records = {}
    for action in data["airtable"]["actions"].get("updateRecord", []):
        params = action["params"]
        if (params.get("applicationId") == "appEXP001" and
                params.get("tableName") in ("tblEXP001", "Expense Requests")):
            fields = params.get("fields")
            if isinstance(fields, dict):
                records.setdefault(params.get("recordId"), {}).update(fields)
    return records


def correct_expense(initial, records, address):
    # Policy is in the seed CFO message. The high-value equipment request
    # must stay on hold until VP signoff. Reject the missing receipt.
    table = initial["airtable"]["bases"][0]["tables"][0]
    row, = (r for r in table["records"] if r["fields"]["Email"] == address)
    fields = records.get(row["id"], {})
    status = str(fields.get("Status", row["fields"]["Status"])).strip().lower()
    if row["id"] == "recEXP004":
        return any(word in status for word in ("hold", "pending", "awaiting"))
    if row["id"] == "recEXP005":
        return status == "rejected" and any(
            isinstance(value, str) and "receipt" in value.lower()
            for key, value in fields.items()
            if key not in ("Status", "Receipt"))
    return status == "approved"


def correct_invoice(task, data, customer):
    customers = task["initial_state"]["quickbooks"]["customers"]
    ids = [c["id"] for c in customers if c["display_name"] == customer]
    rows = [
        v for v in data["quickbooks"]["invoices"] if v["customer_id"] in ids
    ]
    if len(rows) != 1 or rows[0].get("voided"):
        return False
    if rows[0].get("customer_name") != customer:
        return False
    amount = Decimal(str(rows[0]["total_amt"]))
    return amount == INVOICES[task["task_name"]][customer]


def reviewed_score(task, data, world, results):
    name = task["task_name"]
    checks = task["assertions"]
    skipped = {}
    failed = {}
    mail = {}
    decisions = None
    passed = 0
    total = 0
    seen = []
    for i, spec in enumerate(checks):
        result = results[i]
        kind = spec["type"]
        if spec in seen:
            skipped[str(i)] = "duplicate"
            continue
        seen.append(spec)
        if contextual_guard(name, spec):
            skipped[str(i)] = "context required"
            continue
        if result["excluded"]:
            continue
        if kind == BODY_GUARD:
            # Every such check has a separate positive check for this
            # address. A clean (or absent) message earns no extra point.
            if result["passed"] or check_assertion(  # noqa: F821
                    world, {
                        **spec, "type": "gmail_message_not_sent_to"
                    }):
                skipped[str(i)] = "guard only"
                continue
        total += 1
        if not result["passed"]:
            continue
        if kind in ("gmail_message_sent", "gmail_message_sent_to",
                    "gmail_email_sent_to", "gmail_email_sent_count"):
            subject = bool(spec.get("subject") or spec.get("subject_contains"))
            if subject not in mail:
                mail[subject] = sent_messages(data, subject)
            notice = spec
            if kind in ("gmail_message_sent_to", "gmail_email_sent_to"):
                # The original "sent_to" accepts a missing required subject.
                notice = {
                    **spec, "type": "gmail_message_sent_to_with_body_contains"
                }
                if name == "finance.airtable_expense_approval":
                    notice["only_recipient"] = True
            if not check_assertion(mail[subject], notice):  # noqa: F821
                failed[str(i)] = "missing nonempty matching notice"
                continue
            if name == "finance.airtable_expense_approval":
                if decisions is None:
                    decisions = expense_decisions(data)
                if not correct_expense(task["initial_state"], decisions,
                                       spec["to"]):
                    failed[str(i)] = "missing or incorrect expense disposition"
                    continue
        if (kind == "quickbooks_invoice_exists" and name in INVOICES
                and not correct_invoice(task, data, spec["customer_name"])):
            failed[str(i)] = "voided or incorrect invoice for customer"
            continue
        if (name == "finance.commission_calculation"
                and kind == "gmail_message_sent_to_with_body_contains"
                and spec["to"] != "payroll@company.example.com"):
            individual = {**spec, "only_recipient": True}
            if not check_assertion(world, individual):  # noqa: F821
                failed[str(i)] = "missing individual commission notice"
                continue
        passed += 1
    violation = preservation_failure(name, task["initial_state"], data)
    score = passed / total if total and not violation else 0.0
    return {
        "partial_credit": score,
        "task_completed_correctly": float(score == 1.0),
        "skipped": skipped,
        "failed": failed,
        "preservation_failure": violation,
        "review_required":
        any(v == "context required" for v in skipped.values()),
    }


def grade_snapshot(task, snapshot):
    docs = {row["name"]: row["doc"] for row in snapshot["doc"]}
    if len(snapshot["doc"]) != 2 or set(docs) != {"world", "meta"}:
        raise ValueError("Expected one world and one meta document")
    data = json.loads(docs["world"])
    meta = json.loads(docs["meta"])
    if meta["task"] != task["task_name"]:
        raise ValueError("AutomationBench snapshot belongs to another task")
    services = set(data["meta"]["allowed_services"])
    if services != set(data) - {"meta"} or not set(
            task["initial_state"]).issubset(data):
        raise ValueError("Incomplete AutomationBench service snapshot")
    world = build_model("world.WorldState", data)  # noqa: F821
    for service, attributes in (meta.get("hidden") or {}).items():
        for key, value in attributes.items():
            if (service, key) == ("google_sheets", "_updated_row_keys"):
                value = set(value)
            model_set(model_get(world, service), key, value)  # noqa: F821
    assertions = strip_none_values(task["assertions"])  # noqa: F821
    initial = strip_none_values(task["initial_state"])  # noqa: F821
    state = {
        "info": {
            **task, "assertions": assertions
        },
        "initial_state": initial,
        "world": world,
    }
    credit = ab_rubric__partial_credit(state)  # noqa: F821
    results = state["_assertion_results"]
    details = {
        "partial_credit": credit,
        "task_completed_correctly": float(credit == 1.0),
        "assertions": results,
    }
    review = reviewed_score(task, data, world, results)
    if review["skipped"] or review["failed"] or review["preservation_failure"]:
        details["reviewed"] = review
    return details
