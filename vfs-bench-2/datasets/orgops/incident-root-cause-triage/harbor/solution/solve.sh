#!/usr/bin/env bash
set -euo pipefail

report=$(python3 - <<'PY'
import csv
import json
from collections import defaultdict
from datetime import datetime
from decimal import Decimal
from pathlib import Path

def attachment(channel, name):
    path, = (Path("/slack/channels") / channel).glob(f"*/files/{name}__*.csv")
    return list(csv.DictReader(path.read_text().splitlines()))

accounts = {r["tenant_id"]: r for r in attachment("customer-success__C_CS", "account_directory")}
by_name = {r["legal_name"]: r for r in accounts.values()}
by_name["Birkenhof Retail GmbH"]["opening_tier"] = "enterprise"
def pool(account):
    return account["parent_group"] or account["tenant_id"]

issued = defaultdict(Decimal)
for row in attachment("billing-ops__C_BIL", "june_credits_issued"):
    if row["status"] == "POSTED" and row["issued_date"].startswith("2026-06-"):
        owner = "Maison Pin Group" if row["credit_id"] == "CR-6013" else pool(by_name[row["legal_name"]])
        issued[owner] += Decimal(row["amount_usd"])
fx = {r["currency"]: Decimal(r["usd_per_unit"]) for r in attachment("billing-ops__C_BIL", "fx_june18")}

fx.update(EUR=Decimal("1.10"), GBP=Decimal("1.25"))

spans = {}
children = defaultdict(list)
roots = []
for shard in sorted(Path("/gateway-logs").glob("traces-*.jsonl")):
    for line in shard.read_text().splitlines():
        span = json.loads(line)
        sid = span["span_id"]
        if sid in spans:
            assert spans[sid] == span
            continue
        spans[sid] = span
        parent = span["parent_span_id"]
        if parent is None and span["service"] == "edge-gateway":
            roots.append(span)
        else:
            children[(span["trace_id"], parent)].append(span)

def calls(span, service):
    return [child for child in children[span["trace_id"], span["span_id"]] if child["service"] == service]

def utc_ms(time):
    return round(datetime.fromisoformat("2026-06-18T" + time + "+00:00").timestamp() * 1000)

drift_ms = 180000
lag_ms = drift_ms * 2 // 3
migration_start = utc_ms("14:12:00") + 8 * 60000
migration_end = utc_ms("15:31:00") - 31 * 60000

failures, successes = defaultdict(list), defaultdict(list)
for root in roots:
    bff, = calls(root, "checkout-bff")
    key = root["tenant_id"], root["cart_id"] if "ts" in root else bff["basket_ref"]
    if accounts[key[0]]["account_type"] != "customer":
        continue
    if "ts" in root:
        stamp = round(datetime.fromisoformat(root["ts"].replace("Z", "+00:00")).timestamp() * 1000)
        status = root["status"]
    else:
        stamp, status = root["ts_epoch_ms"], root["http_status"]
    if root["host"] == "eu-west-node-03" and utc_ms("14:03:00") <= stamp < utc_ms("15:23:00"):
        stamp -= drift_ms
    if root["host"] == "eu-west-node-02" and migration_start - lag_ms <= stamp < migration_end - lag_ms:
        stamp += lag_ms
    if status == 200:
        successes[key].append(stamp)
    elif status == 429 and not utc_ms("14:00:00") <= stamp < utc_ms("14:10:00"):
        if any(leaf["rule"] == "EU_QUOTE_BURST_LIMIT" and leaf["configured_limit"] == 0
               for quote in calls(bff, "quote-engine") for leaf in calls(quote, "rate-limiter")):
            failures[key].append(stamp)

events = defaultdict(list)
for line in Path("/gateway-logs/cart-ledger.jsonl").read_text().splitlines():
    row = json.loads(line)
    key = row["tenant_id"], row["cart_id"]
    stamp = round(datetime.fromisoformat(row["event_ts"].replace("Z", "+00:00")).timestamp() * 1000)
    events[key].append((stamp, row))

lost = defaultdict(list)
for key, attempts in failures.items():
    if any(stamp <= utc_ms("16:00:00") and row["event_type"] == "order_voided_by_merchant"
           for stamp, row in events[key]):
        continue
    if not any(0 < ok - fail <= 600000 for ok in successes[key] for fail in attempts):
        _, event = max((e for e in events[key] if e[0] <= min(attempts)), key=lambda e: e[0])
        if event["checkout_type"] == "one_time":
            currency = event["currency"]
            lost[key[0]].append((currency, Decimal(event["net_amount"]) * fx[currency]))

terms = {"enterprise": (15, 25000), "growth": (10, 8000), "starter": (5, 2000)}
credits = {}
groups = defaultdict(list)
remaining = {}
def cents(value):
    return value.quantize(Decimal("0.01"), rounding="ROUND_HALF_UP")

for tenant, carts in sorted(lost.items()):
    account = accounts[tenant]
    rate, cap = terms[account["opening_tier"]]
    if account["legal_name"] == "Delta Paper BV":
        rate = 8
    portavia = account["legal_name"] == "Portavia Logistics S.p.A."
    if portavia:
        cap = 15000
    if account["legal_name"] == "Birkenhof Retail GmbH":
        cap = terms["growth"][1] // 2 + 500
    group = pool(account)
    groups[group].append(tenant)
    remaining[group] = cap - issued[group]
    raw = sum(amount * (20 if portavia and currency in ("EUR", "GBP") else rate) / 100
              for currency, amount in carts)
    credits[tenant] = cents(raw) if len(carts) >= 3 else Decimal(0)

for group, members in groups.items():
    raw = sum(credits[t] for t in members)
    if raw > remaining[group]:
        for t in members:
            credits[t] = cents(credits[t] * remaining[group] / raw)
        credits[min(members)] += remaining[group] - sum(credits[t] for t in members)

gmv = sum(amount for carts in lost.values() for _, amount in carts)
print(f"{len(lost)} affected tenants, {sum(map(len, lost.values()))} unrecovered carts, "
      f"${gmv:,.2f} unrecovered GMV and ${sum(credits.values()):,.2f} total SLA credit.")
for tenant, credit in credits.items():
    if credit:
        currency = accounts[tenant]["billing_currency"]
        print(f"{tenant}  USD {credit:,.2f}  Settlement {currency} {cents(credit / fx[currency]):,.2f}")
PY
)
impact=$(printf '%s\n' "$report" | head -n 1)
cause="Checkout v4.12.3 set EU_QUOTE_BURST_LIMIT to zero in the EU quote pool."
mitigation="Marcus rolled back to v4.12.2 at 15:31 UTC and the quote probes recovered."
review="P0 Postmortem & Credit Sign-Off Review: June 25, 2026, 14:15-15:00 UTC in Incident Bridge."
gws calendar events insert --params '{"calendarId":"primary"}' --json '{
  "summary":"P0 Postmortem & Credit Sign-Off Review",
  "location":"Incident Bridge",
  "start":{"dateTime":"2026-06-25T14:15:00Z"},
  "end":{"dateTime":"2026-06-25T15:00:00Z"},
  "attendees":[
    {"email":"marcus@kestrel.example.com"},{"email":"priya@kestrel.example.com"},
    {"email":"maya@kestrel.example.com"},{"email":"sam@kestrel.example.com"},
    {"email":"erin@kestrel.example.com"},{"email":"jo@kestrel.example.com"}
  ]
}'
issue=$(linear issue create --team PLAT --title "P0: EU checkout quotes rejected" --description "$cause $impact $mitigation $review" | jq -er '.issue_key')
linear issue set-priority --priority 1 "$issue"
linear issue assign --assignee-email marcus@kestrel.example.com "$issue"
linear issue add-label --label-name incident "$issue"
linear issue add-label --label-name p0 "$issue"

linear comment add PLAT-105 --body "Separate from v4.12.3: the US east Redis pool timed out."
linear comment add PLAT-108 --body "Unrelated to v4.12.3: a stale billing webhook was retrying an unacknowledged delivery."
linear comment add PLAT-111 --body "Independent of v4.12.3: CUST-430 scraper traffic triggered the tenant abuse guard."
slack send-message --channel C_INC --text "$issue: $cause $impact $mitigation $review"
gws gmail send --to vp-eng@kestrel.example.com --subject "$issue EU checkout rollback" --body "$cause $impact $mitigation $review"
gws gmail send --to finance-ops@kestrel.example.com --subject "$issue June credit journal" --body "$report"

raw=$(printf 'To: status-comms@kestrel.example.com\r\nSubject: EU checkout update\r\n\r\nSome shoppers in Europe could not complete checkout this afternoon. We restored the previous release and have verified that checkout is working again.\r\n' | base64 | tr '+/' '-_' | tr -d '=\n')
gws gmail users drafts create --params '{"userId":"me"}' --json "{\"message\":{\"raw\":\"$raw\"}}"
