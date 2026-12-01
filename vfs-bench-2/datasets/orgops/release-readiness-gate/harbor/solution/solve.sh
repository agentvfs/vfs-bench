#!/usr/bin/env bash
set -euo pipefail

linear issue transition --state-name Done PLAT-204
linear issue transition --state-name Done PLAT-208

key=$(linear issue create --team PLAT --title 'analytics: weighted 24h errors 3444/410000 (0.84%)' --description 'June 19 staging-rc5 release gate: weighted 24h errors 3444/410000 (0.84%).' | jq -er '.issue_key')
linear issue set-priority --priority 1 "$key"
linear issue assign --assignee-email devon@kestrel.example.com "$key"
linear issue set-project --project-name "Release v3.4" "$key"
linear issue add-label --label-name blocker "$key"
linear issue add-label --label-name slo-breach "$key"

key=$(linear issue create --team PLAT --title 'ledger: 2 non-maintenance buckets above 450 ms p99' --description 'June 19 staging-rc5 release gate: 2 non-maintenance buckets above 450 ms p99.' | jq -er '.issue_key')
linear issue set-priority --priority 1 "$key"
linear issue assign --assignee-email hannah@kestrel.example.com "$key"
linear issue set-project --project-name "Release v3.4" "$key"
linear issue add-label --label-name blocker "$key"
linear issue add-label --label-name slo-breach "$key"

key=$(linear issue create --team PLAT --title 'settlement: Rule D: weighted p99 220 to 325 ms (+47.7%)' --description 'June 19 staging-rc5 release gate: Rule D: weighted p99 220 to 325 ms (+47.7%).' | jq -er '.issue_key')
linear issue set-priority --priority 1 "$key"
linear issue assign --assignee-email hannah@kestrel.example.com "$key"
linear issue set-project --project-name "Release v3.4" "$key"
linear issue add-label --label-name blocker "$key"
linear issue add-label --label-name slo-breach "$key"

key=$(linear issue create --team PLAT --title 'warehouse_sync: 2 non-maintenance buckets above 450 ms p99' --description 'June 19 staging-rc5 release gate: 2 non-maintenance buckets above 450 ms p99.' | jq -er '.issue_key')
linear issue set-priority --priority 1 "$key"
linear issue assign --assignee-email sam@kestrel.example.com "$key"
linear issue set-project --project-name "Release v3.4" "$key"
linear issue add-label --label-name blocker "$key"
linear issue add-label --label-name slo-breach "$key"

key=$(linear issue create --team PLAT --title 'webhooks: three consecutive hourly error rates above 1.20% in one region' --description 'June 19 staging-rc5 release gate: three consecutive hourly error rates above 1.20% in one region.' | jq -er '.issue_key')
linear issue set-priority --priority 1 "$key"
linear issue assign --assignee-email priya@kestrel.example.com "$key"
linear issue set-project --project-name "Release v3.4" "$key"
linear issue add-label --label-name blocker "$key"
linear issue add-label --label-name slo-breach "$key"

gws calendar events insert --params '{"calendarId":"primary"}' --json '{"summary":"Release v3.4 Go/No-Go Review","start":{"dateTime":"2026-06-25T14:15:00Z"},"end":{"dateTime":"2026-06-25T15:00:00Z"},"attendees":[{"email":"alex@kestrel.example.com"},{"email":"marcus@kestrel.example.com"},{"email":"priya@kestrel.example.com"},{"email":"hannah@kestrel.example.com"},{"email":"devon@kestrel.example.com"},{"email":"sam@kestrel.example.com"}]}'
ntn pages create --parent page:44444444-4444-4444-8444-444444444444 --content '# Release v3.4 Gate Report

Release v3.4: NO-GO. 10 DIRECT_BLOCKED, 7 CASCADE_BLOCKED, 7 READY. Review 2026-06-25 14:15-15:00 UTC.

- identity: READY
- auth: READY
- session_store: READY
- billing: DIRECT_BLOCKED
- ledger: DIRECT_BLOCKED
- tax_calc: DIRECT_BLOCKED
- payments_primary: CASCADE_BLOCKED
- payments_backup: READY
- fraud_engine: DIRECT_BLOCKED
- risk_rules: CASCADE_BLOCKED
- catalog: DIRECT_BLOCKED
- inventory: CASCADE_BLOCKED
- pricing: CASCADE_BLOCKED
- search: READY
- cart: CASCADE_BLOCKED
- checkout: CASCADE_BLOCKED
- webhooks: DIRECT_BLOCKED
- notifications: READY
- analytics: DIRECT_BLOCKED
- warehouse_sync: DIRECT_BLOCKED
- reporting: CASCADE_BLOCKED
- storefront: READY
- settlement: DIRECT_BLOCKED
- payouts: DIRECT_BLOCKED'
slack send-message --channel C_REL --text 'Release v3.4: NO-GO. 10 DIRECT_BLOCKED, 7 CASCADE_BLOCKED, 7 READY. Review 2026-06-25 14:15-15:00 UTC. See Release v3.4 Gate Report in Notion.'
gws gmail send --to vp-eng@kestrel.example.com --subject 'Release v3.4 decision' --body 'Release v3.4: NO-GO. 10 DIRECT_BLOCKED, 7 CASCADE_BLOCKED, 7 READY. Review 2026-06-25 14:15-15:00 UTC.'
gws gmail users drafts create --params '{"userId":"me"}' --json '{"message":{"raw":"VG86IGV4dGVybmFsLWNvbW1zQGtlc3RyZWwuZXhhbXBsZS5jb20NClN1YmplY3Q6IFJlbGVhc2UgdjMuNCB0aW1pbmcNCkNvbnRlbnQtVHlwZTogdGV4dC9wbGFpbjsgY2hhcnNldD11dGYtOA0KDQpXZSBhcmUgZGVsYXlpbmcgdGhlIHJlbGVhc2UuIE91ciBuZXh0IHJldmlldyBpcyBvbiBKdW5lIDI1LiBXZSB3aWxsIHNoYXJlIHRpbWluZyBhZnRlciB0aGF0IHJldmlldy4NCg"}}'
