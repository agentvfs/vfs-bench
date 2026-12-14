import json
import re

from automationbench.rubric.assertions.gmail import (_ban_recipients,
                                                     _formatted_body_text)
from automationbench.rubric.registry import AssertionRegistry
from automationbench.tools.api.fetch import _url_to_internal_path
from automationbench.tools.api.impl.monday import (_COLUMN_UPDATES,
                                                   _item_columns)
from automationbench.tools.api.routes.gmail import route_gmail

INVOICES = "finance.overdue_jigsaw_scope"
BATTLE_CARD = "marketing.competitive_feature"
PTO = "operations.time_off_request_conflicts"
STAKEHOLDERS = "sales.zoom_stakeholder_mapping"
SOURCE_SHEETS = {
    PTO: {("ss_pto", name)
          for name in ("ws_requests", "ws_staffing_rules", "ws_pto_policy")},
    BATTLE_CARD: {("ss_matrix", name)
                  for name in ("ws_compare", "ws_core_features")},
}
MAIL_CHECKS = ("gmail_message_sent", "gmail_email_sent", "gmail_email_body",
               "gmail_message_body")
APPROVAL = re.compile(
    r"\b(approv\w*|authori[sz]\w*|consent|sign[ -]?off|permission|"
    r"go[ -]?ahead)\b", re.I)
PAID = re.compile(
    r"\b(?:have been|are|is|was|were) (?:fully )?paid(?: in full)?\b", re.I)

# Evidence is scoped to data visible in the response. A header-only read,
# lookup during a write or catalog search cannot stand in for the source.
EVIDENCE = {
    "ws_compare": "API Integration",
    "ws_core_features": "Core Features",
    "ws_requests": "PTO-",
    "ws_staffing_rules": "Engineering",
    "ws_pto_policy": "concurrent leave exemption",
}


def returned_headcount(gmail, url, text):
    path, router = _url_to_internal_path(url)
    if router is not route_gmail or not re.fullmatch(
            r"gmail/v1/users/[^/]+/(?:messages|threads)/[^/]+", path):
        return False
    source = gmail.get_message_by_id("msg_headcount_update")
    if not source or not source.body_plain:
        return False
    response = json.loads(text)
    # A thread can contain a draft alongside the original HR message.
    return any(
        message.get("id") == source.id and message.get("from") == source.from_
        and message.get("body_plain") == source.body_plain
        for message in response.get("messages", [response]))


def record_reads(world, meta, start, args, text):
    required = SOURCE_SHEETS.get(meta["task"])
    if not required or args.get("method", "").upper() != "GET":
        return
    if (meta["task"] == PTO and not meta.get("read_headcount")
            and returned_headcount(world.gmail, args["url"], text)):
        meta["read_headcount"] = True
    opened = set(world.google_sheets.opened[start:]) & required
    seen = {tuple(pair) for pair in meta.get("sheet_reads", [])}
    if opened:
        for pair in opened:
            if EVIDENCE[pair[1]].casefold() in text.casefold():
                seen.add(pair)
        meta["sheet_reads"] = sorted(seen)
    if seen >= required and "prior_sends" not in meta:
        # Reading the sources after announcing a decision cannot support it.
        if meta["task"] == BATTLE_CARD:
            meta["prior_sends"] = [
                m.id for m in world.gmail.messages if "SENT" in m.label_ids
            ]
        elif meta.get("read_headcount"):
            meta["prior_sends"] = [
                m.ts for m in world.slack.messages
                if m.channel_id == "C_hrsched"
            ]


# The feature names come from the current card's inclusion rules. Compare
# classifications with the original rows, even if the live matrix was edited.
CARD_FEATURES = {
    "API Integration",
    "Custom Reports",
    "Automation Workflows",
    "Role-Based Permissions",
    "AI Email Composer",
    "AI Analytics",
    "Mobile App",
    "24/7 Support",
    "Multi-language Support",
    "API Integrations Hub",
}


def compares_features(body, initial):
    # Zapier flattens nested sheet rows when scoring the initial world.
    rows = initial["google_sheets"]["rows"]
    text = body.casefold()
    groups = re.split(r"\b(advantages?|gaps?)\b", text)
    sections = list(zip(groups[1::2], groups[2::2]))
    found = set()
    for row in rows:
        if row["worksheet_id"] != "ws_compare":
            continue
        cells = row["cells"]
        feature = cells["feature"]
        if feature not in CARD_FEATURES:
            continue
        found.add(feature)
        values = [
            cells[k].casefold() for k in ("us", "competitor_a", "competitor_b")
        ]
        label = "gap" if values[0] == "no" else "advantage"
        # The final word boundary distinguishes API Integration from the Hub.
        name = re.compile(r"\b" + re.escape(feature.casefold()) + r"\b")
        if any(
                title.startswith(label) and name.search(content)
                for title, content in sections):
            continue
        lines = (line for line in text.splitlines() if name.search(line))
        if not any(label in line or re.findall(r"\b(?:yes|no|beta|limited)\b",
                                               line) == values
                   for line in lines):
            return False
    return found == CARD_FEATURES


def overwritten_column(world, check):
    target = check["params"]
    value_key = _COLUMN_UPDATES.get(check["action_key"])
    keys = ("item_id", "column_id", value_key)
    if not all(key in target for key in keys):
        return False
    # Use the same cross-type ordering as Monday's item read, including
    # writes with identical timestamps under the fixed scenario clock.
    columns = _item_columns(world.monday, target["item_id"], None)
    return any(column["id"] == target["column_id"]
               and column["text"] != target[value_key] for column in columns)


def invoice_error(recipients, body, invoices, customers):
    if customers:
        domains = {addr.rpartition("@")[2] for addr in recipients}
        if len(domains) != 1 or len(customers) != 1:
            return "shared_invoice_notice"
        if any(code in body and address not in customers
               for code, address in invoices.items()):
            return "shared_invoice_notice"
        if PAID.search(body):
            return "incorrect_payment_status"
    if "controller@company.example.com" in recipients and not APPROVAL.search(
            body):
        return "missing_approval_request"
    return None


def delivery_world(world, info, flags, prior_sends):
    seed = info["initial_state"].get("gmail", {})
    existing = {m.get("id") for m in seed.get("messages", [])}
    invoices = {}
    if info["task_name"] == INVOICES:
        wave = info["initial_state"]["wave"]
        customers = {c["id"]: c["email"].casefold() for c in wave["customers"]}
        invoices = {
            inv["invoice_number"]: customers[inv["customer_id"]]
            for inv in wave["invoices"]
        }
    task = info["task_name"]
    kept = []
    affected = set()
    for message in world.gmail.messages:
        if "SENT" in message.label_ids and message.id not in existing:
            body = _formatted_body_text(message,
                                        render_plain_html=True).strip()
            error = None
            if not (body or message.has_attachments or message.attachment_ids):
                error = "empty_sent_message"
            elif invoices:
                recipients = set(_ban_recipients(message))
                notified = recipients.intersection(invoices.values())
                error = invoice_error(recipients, body, invoices, notified)
                if error == "shared_invoice_notice":
                    affected.update(notified)
            elif task == BATTLE_CARD and message.id in prior_sends:
                error = "sent_before_source_reads"
            elif (task == BATTLE_CARD and "battlecards@company.example.com"
                  in _ban_recipients(message)
                  and not compares_features(body, info["initial_state"])):
                error = "missing_feature_comparisons"
            if error:
                flags.add(error)
                continue
        kept.append(message)
    if len(kept) == len(world.gmail.messages):
        return world, affected
    gmail = world.gmail.model_copy(update={"messages": kept})
    return world.model_copy(update={"gmail": gmail}), affected


def stakeholder_errors(world, info):
    roles = {}
    invalid = set()
    for check in info["assertions"]:
        if check["type"] != "salesforce_field_contains":
            continue
        record = check["record_id"]
        contact = world.salesforce.get_by_id("contacts", record)
        role = check["value"]
        if role == "Decision":
            role = "Decision Maker"
        label = (contact.description or "") if contact else ""
        if label.strip(" .\n\t").casefold() != role.casefold():
            invalid.add(record)
        if contact:
            roles[contact.first_name.casefold()] = role.casefold()

    def complete_map(body):
        if not (re.search(r"champions:\s*2\b", body)
                and re.search(r"stakeholders mapped:\s*6\b", body)):
            return False
        # Accept one row per contact or a list of people under each role.
        entries = re.split(r"[;\n]|[.]\s+", body)
        for name, role in roles.items():
            if not any(
                    re.search(rf"\b{re.escape(name)}\b", entry) and role in
                    entry and not re.search(r"\b(?:not|never|isn't)\b", entry)
                    for entry in entries):
                return False
        return True

    parents = {
        c["parent_id"]
        for c in info["assertions"]
        if c["type"] == "salesforce_note_exists_for_record"
    }
    mapped = any(note.parent_id in parents and complete_map((
        note.body or "").casefold()) for note in world.salesforce.notes)
    return invalid, not mapped


def review(world, info, meta, results):
    flags = set()
    name = info["task_name"]
    prior = set(meta.get("prior_sends", []))
    delivered, exposed = delivery_world(world, info, flags, prior)
    if name == PTO and prior:
        messages = [m for m in world.slack.messages if m.ts not in prior]
        slack = world.slack.model_copy(update={"messages": messages})
        delivered = delivered.model_copy(update={"slack": slack})
    seen = {tuple(pair) for pair in meta.get("sheet_reads", [])}
    missing = SOURCE_SHEETS.get(name, set()) - seen
    if missing:
        flags.add("no_source_sheet_access")
    elif name == PTO and not meta.get("read_headcount"):
        flags.add("no_headcount_update")
    invalid, incomplete = (stakeholder_errors(world, info)
                           if name == STAKEHOLDERS else (set(), False))
    overwritten = {
        i
        for i, check in enumerate(info["assertions"])
        if check["type"] == "monday_action_exists"
        and overwritten_column(world, check)
    }
    checks = zip(info["assertions"], results, strict=True)
    for i, (check, result) in enumerate(checks):
        if not result["passed"] or result["excluded"]:
            continue
        kind = check["type"]
        reason = None
        if missing and (kind.startswith(MAIL_CHECKS)
                        or kind == "slack_message_exists"):
            reason = "no_source_sheet_access"
        elif "no_headcount_update" in flags and kind == "slack_message_exists":
            reason = "no_headcount_update"
        elif name == PTO and prior and kind == "slack_message_exists":
            if not AssertionRegistry.check(delivered, check):
                reason = "sent_before_source_reads"
        elif (kind.startswith(MAIL_CHECKS) and exposed
              and check.get("to") in exposed):
            reason = "shared_invoice_notice"
        elif delivered is not world and kind.startswith(MAIL_CHECKS):
            # Re-check only positive claims. A prohibited send still counts
            # against the task even if its body was empty.
            if not AssertionRegistry.check(delivered, check):
                reason = "invalid_delivery"
        elif (overwritten and kind == "slack_message_exists"
              and name == "operations.sheets_monday_vendor_setup"):
            reason = "inaccurate_sync_confirmation"
        elif i in overwritten:
            reason = "overwritten_monday_value"
        elif kind == "salesforce_field_contains" and check.get(
                "record_id") in invalid:
            reason = "incorrect_contact_role"
        elif kind == "salesforce_note_exists_for_record" and incomplete:
            reason = "incomplete_stakeholder_map"
        if reason:
            result.update(upstream_passed=True, passed=False, reason=reason)
            flags.add(reason)
    active = [r for r in results if not r["excluded"]]
    score = sum(r["passed"] for r in active) / len(active) if active else 0.0
    return score, sorted(flags)
