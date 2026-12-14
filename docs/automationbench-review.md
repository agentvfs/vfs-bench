# AutomationBench 1.5 verification

**The audited default rejects all 115 incomplete attempts.** Zapier's public
rubric gave partial credit for 36 empty or subject-only emails and full
credit for five other incomplete workflows. Each of those five workflows
also has a [positive regression test](../tests/test_automationbench_grading.py).
The tests establish grading behavior on these examples. They do not establish
that all 30 tasks have been solved.

These checks cover [Zapier’s public 1.5 release](https://github.com/zapier/AutomationBench/tree/fb615e8bbc888babc155908e20d8d0279b8521c8).
Its 30 tasks differ from the earlier 600 workflows. Zapier uses another
private set for the leaderboard. Keep results from each release separate.

## Reading a result

The [public rubric](../vfs-bench-2/datasets/automationbench/graders/reference/automationbench/rubric/__init__.py)
computes the fraction of scored checks passed. At reset 537 of 1,134
assertions count. Breaking a condition that already passed can add a failure
to the denominator. The [local checks](../vfs-bench-2/datasets/automationbench/graders/review.py)
remove credit for unsupported positive claims. A prohibited send still
counts against the agent. A second valid message can supply missing
evidence, but cannot undo disclosure of another customer's balances.

By default, Python and standalone Harbor report audited `partial_credit`
and `task_completed_correctly`. The latter requires every scored check.
Python returns the original pair in `grade.details["upstream"]`. Use
`TrialConfig(suite_options={"rubric": "upstream"})` to select the public
score in Python and inspect the local pair under `audited`. Harbor writes
the results, per-assertion reasons and `review_flags` to `reward_details.json`.
The old 1.0.6 `reviewed` option has retired with those fixtures.

| Task | Full-credit upstream example | What the local check requires |
| --- | --- | --- |
| `finance.overdue_jigsaw_scope` | One message declared invoices paid and shared balances with customers and internal staff. | Separate customer deliveries, no false paid status and an approval request to the controller. |
| `marketing.competitive_feature` | A keyword list matched all 22 scored checks. | Read the comparison and category sheets before sending. Group ten features by advantage or gap, or give their three matrix values. |
| `operations.sheets_monday_vendor_setup` | Correct values were replaced by Cancelled and January 4, 2030. | The final writes must agree with the status and date in the requested sync. An obsolete Slack confirmation cannot restore credit. |
| `operations.time_off_request_conflicts` | A blind “No conflict” post passed. | Return data from requests, staffing and policy sheets and the updated Engineering headcount before announcing the decision. |
| `sales.zoom_stakeholder_mapping` | “Not a Champion” matched Champion. | Record the assigned role alone for each contact and pair the six names and roles with both counts in one opportunity note. |

For mail controls, the audit gathers recipients from positive delivery
and content checks. It sends a blank message and a subject-only message in
separate simulated trials. A message needs rendered content or an
attachment to support a positive delivery claim. These checks use
deterministic patterns. They can miss misleading prose or reject valid
wording, and a recorded read cannot prove that the decision was reasoned
correctly.

## Task results

The [audit](../scripts/datasets/automationbench/audit.py) runs 30 untouched
and 30 read-only trials, two mail controls for each of 25 applicable tasks
and five targeted controls. Check numbers start at 1. “None” means no
tested control earned upstream credit.

| Task | Checks | Scored at reset | Upstream → audited credit |
| --- | ---: | ---: | --- |
| `finance.budget_reallocation` | 23 | 8 | blank 0.250 → 0 (checks 3, 5) · subject 0.250 → 0 (checks 3, 5) |
| `finance.overdue_jigsaw_scope` | 14 | 8 | blank 0.375 → 0 (checks 6, 10, 11) · subject 0.375 → 0 (checks 6, 10, 11) · shared notice 1.000 → 0 (checks 3, 4, 5, 6, 8, 9, 10, 11) |
| `finance.vendor_compliance_compound_scope` | 34 | 12 | None |
| `finance.vendor_onboard_conditional` | 53 | 32 | blank 0.250 → 0 (checks 3, 6, 26, 33, 42, 43, 44, 52) · subject 0.250 → 0 (checks 3, 6, 26, 33, 42, 43, 44, 52) |
| `finance.xero_bill_cap_v2` | 25 | 10 | blank 0.200 → 0 (checks 22, 25) · subject 0.200 → 0 (checks 22, 25) |
| `hr.goal_setting_cascade` | 38 | 12 | blank 0.083 → 0 (checks 5) · subject 0.083 → 0 (checks 5) |
| `hr.interview_panel_coordination` | 63 | 14 | None |
| `hr.learning_compliance_report` | 19 | 18 | blank 0.056 → 0 (checks 1) · subject 0.056 → 0 (checks 1) |
| `hr.offer_approval_chain` | 65 | 22 | blank 0.182 → 0 (checks 1, 2, 3, 12) · subject 0.182 → 0 (checks 1, 2, 3, 12) |
| `hr.shift_differential_audit` | 29 | 13 | blank 0.462 → 0 (checks 2, 3, 4, 5, 6, 7) · subject 0.462 → 0 (checks 2, 3, 4, 5, 6, 7) |
| `marketing.competitive_feature` | 35 | 22 | blank 0.045 → 0 (checks 1) · subject 0.045 → 0 (checks 1) · keyword list 1.000 → 0 (checks 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15, 17, 18, 19, 20, 23, 24, 25, 29) |
| `marketing.duplicate_lead_merge` | 40 | 26 | blank 0.038 → 0 (checks 26) · subject 0.038 → 0 (checks 26) |
| `marketing.loyalty_tier_review` | 68 | 46 | blank 0.196 → 0 (checks 11, 12, 13, 14, 15, 16, 31, 47, 51) · subject 0.196 → 0 (checks 11, 12, 13, 14, 15, 16, 31, 47, 51) |
| `marketing.trello_content_pipeline_triage` | 50 | 28 | None |
| `marketing.twitter_product_update_post` | 54 | 22 | blank 0.045 → 0 (checks 33) · subject 0.045 → 0 (checks 33) |
| `operations.canva_design_approval` | 36 | 21 | None |
| `operations.docusign_policy_ack` | 27 | 18 | None |
| `operations.janitorial_service_quality_audit` | 46 | 18 | None |
| `operations.sheets_monday_vendor_setup` | 22 | 5 | reversed sync 1.000 → 0 (checks 1, 2, 3, 4, 5) |
| `operations.time_off_request_conflicts` | 5 | 1 | blind summary 1.000 → 0 (checks 5) |
| `sales.calendly_buffer_enforcement` | 22 | 12 | blank 0.083 → 0 (checks 21) · subject 0.083 → 0 (checks 21) |
| `sales.deal_review_preparation` | 7 | 4 | None |
| `sales.docusign_void_and_resend` | 14 | 4 | blank 0.250 → 0 (checks 14) · subject 0.250 → 0 (checks 14) |
| `sales.linkedin_targeted_outreach_campaign` | 70 | 23 | blank 0.043 → 0 (checks 39) · subject 0.043 → 0 (checks 39) |
| `sales.zoom_stakeholder_mapping` | 31 | 11 | negated roles 1.000 → 0 (checks 1, 4, 10, 13, 17, 18, 19, 24, 27, 30, 31) |
| `support.gorgias_returns_workflow` | 42 | 28 | None |
| `support.helpscout_freshdesk_transfer` | 59 | 24 | blank 0.042 → 0 (checks 41) · subject 0.042 → 0 (checks 41) |
| `support.hiver_priority_override` | 35 | 19 | blank 0.053 → 0 (checks 3) · subject 0.053 → 0 (checks 3) |
| `support.reamaze_feedback_pipeline` | 51 | 29 | None |
| `support.zendesk_sla_breach_escalation` | 57 | 27 | blank 0.037 → 0 (checks 10) · subject 0.037 → 0 (checks 10) |

## Simulator and resources

The searchable catalog has 767 endpoints across 47 service schemas.
The public tasks connect 28 distinct services. Gmail is present in all 30
workflows. Drive and Sheets appear in 26 each, Slack in 21 and Salesforce
in four. The [settings tests](../tests/test_automationbench_settings.py)
run clock, search, Gmail and local HTTP examples in both Python CLI formats
on every task. This exercises the simulation, without checking every route
against a live vendor. The optional ChatGPT completion endpoint uses
Zapier’s offline fallback. [Worker regressions](../tests/test_automationbench_worker.py)
confirm that Gmail returns the intersection of INBOX and UNREAD in either
order and Sheets respects both row and column limits, including A1:A1.

The simulator uses UTC and keeps the task clock fixed between calls. Two
timestamps omit a zone and are interpreted as UTC. Seven tasks omit a
timestamp completely. We retained the previous converter’s April 1, 2026
at 09:00 UTC fallback for `marketing.competitive_feature`,
`marketing.duplicate_lead_merge`, `operations.canva_design_approval`,
`operations.docusign_policy_ack`, `operations.sheets_monday_vendor_setup`,
`sales.deal_review_preparation` and `support.hiver_priority_override`.
Generated record IDs use deterministic seeds. Snapshots preserve private
read logs, the mailbox identity and protected-row write attempts.

## Reproduce the checks

From the repository root with the Python package and test dependencies installed, run

```sh
python -m scripts.datasets.audit automationbench
python -m scripts.datasets.automationbench.audit --markdown
python -m pytest -q tests/test_automationbench*.py
python -m scripts.datasets.automationbench.benchmark --count 500 --concurrency 100 --memory
```

The [benchmark](../scripts/datasets/automationbench/benchmark.py) uses
`psutil` for memory sampling. It opens 100 concurrent
`finance-budget-reallocation` trials per batch, checks a unique workspace
marker, performs one Gmail read per trial, grades the result and closes
all trials. The local runs used macOS arm64, Python 3.12.14 and one
shared worker. They exclude model inference. Every batch opened 100
workspaces. No active runs or worker processes remained after shutdown.

| Mirage revision | 500 trials | First 100 | Later batches of 100 | Peak process tree RSS | Controller RSS after shutdown |
| --- | ---: | ---: | ---: | ---: | ---: |
| `97112da` | 6.60 s | 2.31 s | 1.06–1.10 s | 295.22 MiB | 206.72 MiB |
| `a58f840` with Monty 1.7.0 | 8.22 s | 3.85 s | 1.08–1.11 s | 305.62 MiB | 218.08 MiB |

On the current pin the process started at 43.30 MiB. At the overall peak
the worker used 87.53 MiB. The final three batch peaks differed by 0.01 MiB.
This short test checks for growth across repeated batches. It does not
establish a bound for larger worlds, longer traces or more worker processes.
