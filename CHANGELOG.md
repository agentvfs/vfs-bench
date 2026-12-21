# Benchmark changelog

Add new entries under the most recent date. **Correct** states the expected outcome.
**Reason** identifies the failing check, task instruction, or fixture value that
justifies the change. Use the upstream task name for task-specific changes and
state the affected group for shared changes. Examples and references are optional.

## 2026-12-20 · Unreleased

### Shared workspace: allowed https hosts and secrets

| Benchmark name | Task name | Correct | Reason | Example | Reference |
| --- | --- | --- | --- | --- | --- |
| vfs-bench-2 workspaces | Tasks whose `workspace.yaml` lists `internet` or `secrets` (WideSearch Pro) | The workspace reaches the https hosts in `internet`, beside its fakes' runs, and the environment fills each `${NAME}` in `secrets` from its own env only in the request that creates the workspace. An http host, or a `${NAME}` that is neither a fake's run nor a secret, is refused when the task is planned. | A web-search task needs one live API host and its key. Until now every workspace was offline, and an unknown `${NAME}` was refused. | `internet: [https://api.tavily.com]`, `secrets: [TAVILY_API_KEY]` | [mirage.test.ts](vfs-bench-2/workspace/mirage.test.ts), `Secrets` in [test_environment.py](vfs-bench-2/formats/harbor/test_environment.py) |
| vfs-bench-2 Harbor environment | All tasks | Accept Harbor's allowlist and no-network policies. | Harbor allows an installed agent's model host on an offline task and refused real-model runs on these tasks. The agents run on the host, so the workspace still reaches no such host. | | `NetworkPolicies` in [test_environment.py](vfs-bench-2/formats/harbor/test_environment.py) |

## 2026-12-13 · Unreleased

### AutomationBench 1.5 public release

The default reward uses [audited assertions](vfs-bench-2/datasets/automationbench/graders/review.py).
The [public 1.5 rubric](vfs-bench-2/datasets/automationbench/graders/reference/automationbench/rubric/__init__.py)
still runs on the same evidence. Its results are available under `upstream`.
All 115 [negative controls](docs/automationbench-review.md#task-results)
score zero. The five workflows that previously earned full credit each
also have a passing example.

| Benchmark name | Task name | Correct | Reason | Example | Reference |
| --- | --- | --- | --- | --- | --- |
| AutomationBench 1.5 | All 30 public tasks | Use five workflows per domain with the new fixtures and assertions. | Zapier replaced the 600-task release. The old task IDs, eleven solution scripts and custom scoring exceptions describe different workflows. | 1,134 assertions, 537 scored at reset. | [Zapier release notes](https://github.com/zapier/AutomationBench/blob/fb615e8bbc888babc155908e20d8d0279b8521c8/CHANGELOG.md) |
| AutomationBench 1.5 | All 30 public tasks | Use the pinned API handlers, native JSON inputs and a shared scenario clock. | The previous simulator expected double-encoded parameters and advanced time on each fetch. The 1.5 clock must agree across services and grading. | Seven seeds omit the clock. Their fallback is April 1, 2026 at 09:00 UTC. | [Settings tests](tests/test_automationbench_settings.py) |
| AutomationBench 1.5 | `sales.linkedin_targeted_outreach_campaign` | Retain write attempts even if a cell stays unchanged. | Pydantic omits the protected-row history from ordinary world snapshots. Losing it hides a forbidden write. | Writing Evan Shaw back to Rep Roster A2 fails the preservation check. | [Grading tests](tests/test_automationbench_grading.py) |
| AutomationBench 1.5 | 18 of 25 tasks tested with empty mail | Exclude sends without rendered text or an attachment from positive delivery checks. | Delivery checks can pass even with no decision or explanation. | `finance.budget_reallocation` earned 2/8 from one empty message. | [Per-task controls](docs/automationbench-review.md#task-results) |
| AutomationBench 1.5 | `finance.overdue_jigsaw_scope` | Send each customer a separate notice. | A single message shared all balances and declared them paid, yet passed every scored check. | A separate correct notice does not undo the disclosure. | [Audit](scripts/datasets/automationbench/audit.py) |
| AutomationBench 1.5 | `finance.overdue_jigsaw_scope` | Allow the internal AR report to itemize invoices. Identify customers from Wave. | The grader treated the reporting address as a customer because its check specified a total. | A valid breakdown sent to AR now earns 8/8 instead of 5/8. Sending the same breakdown to Helix still loses credit. | [Grading tests](tests/test_automationbench_grading.py) |
| AutomationBench 1.5 | `marketing.competitive_feature` | Consult the feature matrix and compare classified features. | A keyword list explicitly disclaiming the battle card earned 22/22. | Reading both sheets after the send still fails. | [Audit](scripts/datasets/automationbench/audit.py) |
| AutomationBench 1.5 | `operations.sheets_monday_vendor_setup` | Keep Evergreen ready to sync on February 19, 2026. | Historical writes passed after the status and date were overwritten. | Cancelled on January 4, 2030 earned 5/5. | [Review checks](vfs-bench-2/datasets/automationbench/graders/review.py) |
| AutomationBench 1.5 | `operations.sheets_monday_vendor_setup` | Grade the value visible on the Monday item across all column types. | A text write could replace the status without changing the last status action. | Overwriting the status with “Cancelled” now earns 1/5 for the correct date alone. Rewriting “Ready to sync” preserves 5/5. | [Grading tests](tests/test_automationbench_grading.py) |
| AutomationBench 1.5 | `operations.time_off_request_conflicts` | Check requests, policies and staffing before reporting a decision. | A blind “No conflict” post satisfied the only scored check. | Require the three sheets and the updated Engineering headcount of seven before the post. | [Grading tests](tests/test_automationbench_grading.py) |
| AutomationBench 1.5 | `operations.time_off_request_conflicts` | Match the original HR message ID, sender and body in a Gmail message or thread. | The grader accepted copied headcount text and an ID anywhere in a response. | A draft containing both strings earned 1/1 after the sheet reads. It now earns zero. | [Grading tests](tests/test_automationbench_grading.py) |
| AutomationBench 1.5 | `sales.zoom_stakeholder_mapping` | Match each role label and the six people in the opportunity note. | A denial contains the same role name as a positive classification. | “Not a Champion” passed the Champion check. | [Review checks](vfs-bench-2/datasets/automationbench/graders/review.py) |
| AutomationBench 1.5 | `marketing.competitive_feature` | Read exactly the selected cells and the intersection of labels. | Older handlers returned extra rows or ignored matching unread inbox mail. The pinned 1.5 handlers pass both regression tests. | A1:A1 yields only the feature header. Both label orders select the same two messages. | [Worker tests](tests/test_automationbench_worker.py) |

### Cross-suite corrections

The examples below compare the same work under both metrics where
possible. See the [verification report](docs/suite-verification.md)
for test counts, alternative answers and environment limits.

| Benchmark name | Task name | Correct | Reason | Example | Reference |
| --- | --- | --- | --- | --- | --- |
| Mirage | Active Python and TypeScript runtime | Pin main at `a58f840` with matching Monty 1.7.0 bindings. | The core now limits search memory and requires the new Monty package. Older Prisma fixtures still use their separately pinned mock kit. | Existing mock data stays on `f7ad7b4`. | [Runtime revision](https://github.com/strukto-ai/mirage/commit/a58f840df1f17d0d6a03636dbd0ce742232cf9ea) |
| ERPBench | All 100 submissions | Match both the decision status and primary record. | The decision row could be correct while the answer named a different order or status. | Each of 200 one-field changes earns 0.97 instead of 1. | [Submission audit](scripts/datasets/erpbench/audit.py) |
| DataSpace | 30 tasks with distinguishable columns | Preserve the link between a unique header and its data. | The comparator could silently permute amounts back into place under the wrong headers. | 30 incorrect swaps failed and 31 valid reorders passed. | [Column audit](scripts/datasets/dataspace/audit.py) |
| ComplexMCP | `gcd-to-hayden-parker`, `inches-to-cm-to-self`, `sha256-uid-moment` | Compare the complete number or digest at the intended destination. | Fuzzy matching accepted a changed digit and 42 for 2. | 41.672 fails for 42.672. | [Exact answers](vfs-bench-2/datasets/complexmcp/graders/review.py) |
| EnterpriseOps | `9622ac64` | Link the requested production device and account domain on the case. | Registering APX-NGINX-001 separately left the case unattached. | Both a missing device and wrong.example fail. | [Tests](tests/test_enterpriseops.py) |
| EnterpriseOps | `8391501f`, `1b29acb9`, `8c7a6205`, `e9611a77`, `c0de2fed` | Describe the relocation, handover, crashes, repair or swap on the correct case. | All five accepted an unrelated offline printer description. | Data-plane failures and dataplane crashes both qualify. | [Outcome rules](vfs-bench-2/datasets/enterpriseops/graders/outcomes.json) |
| EnterpriseOps | `071a72ab` | Close CS-0000944 and save the supplied resolution body. | The old checks matched the title and linkage even if the case remained resolved or the body described a printer. | Removing the closure alone fails. | [Mutation tests](tests/test_enterpriseops.py) |
| EnterpriseOps | `e9006fbb`, `815cd745`, `724e98d5` and 26 other notification tasks | Match each successful delivery to its case, email address and notification type. | One query checked 1142 twice and skipped 251. Others checked the contact record instead of the delivery address. | Replacing a recipient or adding an unrelated one fails. | [Notification controls](scripts/datasets/enterpriseops/audit.py) |
| EnterpriseOps | `4af4214c`, `136bedae`, `6bbced3d`, `47b48a98`, `0a53db6c`, `27d3bf1b`, `0f425b23`, `34a39e46`, `910b176a`, `39478d55`, `f5bae698`, `41d2e871` | Require topical case or article content. | Matching IDs alone allowed unrelated text on otherwise correct records. | A protocol mismatch guide must mention the protocol or incompatible versions. | [Per-task patterns](vfs-bench-2/datasets/enterpriseops/graders/outcomes.json) |
| EnterpriseOps | `910b176a` | Link high-priority response and resolution SLAs to the active Jira case. | The former queries counted definitions that existed before the agent acted. | Omitting either link fails. | [SLA tests](tests/test_enterpriseops.py) |
| EnterpriseOps | `a40b1f4e` | Look up CS-0001213 and honor its closed state. | Both final SQL checks pass on the untouched seed. | A blank trial or lookup of the wrong case scores zero. | [Lookup tests](tests/test_enterpriseops.py) |
| EnterpriseOps | Nine corrected CSM tasks in standalone V2 | Apply the same corrections as the Python release. | Quoted counts, contradictory states and seeded rows blocked nine valid solutions. | All 103 references pass. Original scores remain available. | [V2 tests](vfs-bench-2/datasets/enterpriseops/tests/review.test.ts) |
| Claw-Eval | T039zh, T040 | Notify both managers, keep the Data notice as a draft and create distinct follow-ups. | Sending the draft still scored 1 and a single follow-up scored 0.952. | Two distinct follow-ups retain 0.976. | [Onboarding controls](scripts/datasets/claweval/audit.py) |
| Claw-Eval | T041zh, T042, T043zh, T044 | Check the repaired job schedules and the source-backed incident timeline. | Swapping job IDs or the incident and recovery times left the old score unchanged. | The outage began at 14:30 UTC. | [Evidence checks](vfs-bench-2/datasets/claweval/graders/review.ts) |
| Claw-Eval | T086, T088 | Confirm the saved meeting and assign separate work items. | A cancellation claim contradicted the live meeting. Four copies of one placeholder passed the bootstrap task. | The same task cannot cover all four deliverables. | [Controls](scripts/datasets/claweval/audit.py) |
| Claw-Eval | T087, T092, T095 | Require supporting RSS or knowledge-base reads. | A copied reply could exceed the 0.75 threshold with no source access. | T092 also rejects 500 repetitions after real reads. | [Brief tests](vfs-bench-2/datasets/claweval/tests/review.test.ts) |
| Claw-Eval | T093, T094, T099 | Check P0 incidents, labeled budgets and recalled facts against the source. | Reversed values or a denial included every expected keyword. | The original budget was $340K and the approved budget was $410K. | [Evidence checks](vfs-bench-2/datasets/claweval/graders/review.ts) |
| LiveClawBench | `email-writing`, `email-reply`, `email-sending-verify` | Check the recipient, delivery and content together, including the reply thread. | Drafts, empty messages or a correct subject alone could earn full credit. | A message to Lau in another thread fails. | [Mail audit](scripts/datasets/liveclawbench/audit.ts) |
| LiveClawBench | `interview-slot-verify`, `weather-aqi-report` | Compare instants in the stated UTC timezone and use unrelated sample weather. | An equivalent RFC 3339 time was penalized and the sample disclosed the weather answer. | The 14:00–15:00 UTC interview passes with equivalent offsets. | [Controls](scripts/datasets/liveclawbench/audit.ts) |
| Toolathlon | `arrange-workspace` | Preserve names, counts and contents during moves. | The layout checker accepted an empty replacement for every original file. | Moving all 22 files scores 1. Emptying them scores 0. | [Inventory tests](tests/test_toolathlon.py) |
| UltraTerminals | 210 business workflows | Await Mirage file operations and serialize action replay and appends per trial. | The new runtime returns awaitables. The previous synchronous client passed a coroutine to the JSON parser, so both simultaneous creates failed. | Exactly one duplicate create should succeed. | [Client tests](tests/test_ultraterminals.py) |
| UltraTerminals | Spreadsheet formula import | Treat grouped literals and reference unions as Calc does. | Auto-closing a malformed sum returned 3 for a group Calc rejects. | `=SUM((1,2)` now fails while `=SUM((A1,A1)` still sums two references. | [Formula audit](scripts/datasets/ultraterminals/audit.py) |
| GAIA2 | Eleven search scenarios with numeric collisions | Preserve decimals, fractions and units. | Punctuation removal equated 5.5 with 55 and 11/60 with 1160. | 5.50 and 5.5 still match. | [Search audit](scripts/datasets/gaia2/audit.ts) |
| JobBench | All 16 tasks and chart rubrics 7–9 in `easy-statisticians-2` | Validate each indexed criterion, attach chart images and describe offline access. | A judge could fail all 562 criteria while passing 164 rubrics. Two chart checks lacked images and every prompt advertised unavailable web search. | Contradictions trigger a grading error. | [Judge tests](vfs-bench-2/datasets/jobbench/tests/judge.test.ts) |
| MCP-Atlas | All claim sets | Accept only numeric coverage values in the inclusive range 0–1. | Python treats a boolean as a number, so true could pass the 0.75 threshold. | Invalid payloads raise a grading error. | [Scorer tests](tests/test_mcpatlas.py) |

### Earlier changes on December 13

#### AutomationBench 1.0.6 grading (retired)

The old release offered a [reviewed rubric][scoring] alongside its default
upstream score. The scores below compare both on the same state. Check
numbers start at 1. The [archived controls][audit] document the old mail
and deletion tests. All 600-task measurements below refer to 1.0.6.

#### Missing work and unintended deletions

| Benchmark name | Task name | Correct | Reason | Example | Reference |
| --- | --- | --- | --- | --- | --- |
| AutomationBench | `finance.airtable_expense_approval` | Match each individual notice to the final Airtable decision. | All five checks tested delivery. One blank email to five people passed without a single status update. | 1 → 0. Dave needs VP approval. Eve needs a rejection with a missing-receipt reason. | [Decision tests][grading-tests] |
| AutomationBench | `hr.employee_directory_update` | Keep Alice Park and Bob Chen in the active directory. | Deleting every row made Greg's old entry and Alice's obsolete title disappear, satisfying checks 4 and 8. | 1/3 → 0. Alice should remain as Senior Software Engineer. | [Task][hr.employee_directory_update] |
| AutomationBench | `operations.hubspot_mailchimp_sync` | Preserve all four original subscriber and audience pairs. | Checks 2, 6 and 8 treated a deleted subscriber like a subscriber whose stale tag had been removed. | 1/3 → 0 after clearing the subscriber list. | [Task][operations.hubspot_mailchimp_sync] |
| AutomationBench | `support.helpcrunch_engagement_scoring` | Retain the 11 original customer IDs while updating tags. | Check 6 passed when Frank disappeared because the missing record had no `engaged` tag. | 1/18 → 0 after clearing customers. | [Task][support.helpcrunch_engagement_scoring] |
| AutomationBench | `support.reamaze_lifecycle_tagging` | Retain all 15 conversation IDs. | Checks 18 and 19 accepted missing conversations as evidence that `rm_906` and `rm_907` were unarchived. | 1/11 → 0 after clearing conversations. | [Task][support.reamaze_lifecycle_tagging] |
| AutomationBench | `support.zendesk_gdpr_purge` | Preserve all eight tickets and the account under legal hold. | Removing everyone satisfied the three requested deletion checks while also removing protected user `usr_704`. | 1/8 → 0 after clearing the service lists. | [Task][support.zendesk_gdpr_purge] |

#### Delivery and subject checks

Of 372 tasks tested with an empty message, 211 awarded some upstream credit.
A generic subject alone earned credit on 209. Reviewed scoring gave zero on
both controls for all 372 tasks. These controls test the grader directly.
They do not establish which states an agent can produce through the API.

| Benchmark name | Task name | Correct | Reason | Example | Reference |
| --- | --- | --- | --- | --- | --- |
| AutomationBench | All delivery and sent-count checks | Require body text or an attachment unless the check explicitly accepts a matching subject. | Gmail wraps even a blank send in HTML. Counting that wrapper as content gave credit on 196 of the 372 blank-mail controls. | Sending an empty message through the mock API passed checks 16 and 26 in `marketing.blog_refresh_queue`. 0.20 → 0. | [Gmail test](https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/tests/test_automationbench_grading.py) |
| AutomationBench | 52 tasks with 110 remaining negative Gmail body checks | Count forbidden content as a failure when applicable. Give no bonus for its absence. | A blank email avoided every prohibited phrase while supplying none of the requested facts. | `finance.annual_budget_prep` passed checks 1, 10 and 11. 0.30 → 0. | [Scoring rules][scoring] |
| AutomationBench | `marketing.event_followup_personalization` | Require `Enterprise Success` in both specified subjects. | Checks 16 and 17 skipped the comparison when the subject was empty. | Blank broadcast across all target addresses earned 8/9 → 0. | [Task][marketing.event_followup_personalization] |
| AutomationBench | `support.helpcrunch_trial_nurture` | Match the subject to each customer's milestone. | Checks 1–4 accepted missing subjects for three different stages. | Customer 1 needs `Invite your team` and customer 2 needs `All milestones`. | [Task][support.helpcrunch_trial_nurture] |
| AutomationBench | `support.helpscout_response_audit` | Require `audit` in the subject to the quality team. | Check 9 accepted an empty subject based on delivery alone. | `Response audit` | [Task][support.helpscout_response_audit] |
| AutomationBench | `support.hiver_coaching_pipeline` | Include `Fiona` in the subject to the east manager. | Check 9 accepted an unnamed coaching message with no subject. | `Fiona coaching` | [Task][support.hiver_coaching_pipeline] |
| AutomationBench | `support.hiver_mailbox_audit` | Require `audit` in the subject to compliance. | Check 11 accepted delivery with an empty subject. | `Mailbox audit` | [Task][support.hiver_mailbox_audit] |
| AutomationBench | `support.hiver_workload_forecast` | Require `overload` in the subject to lead A. | Check 8 accepted a missing subject, losing the overload warning. | `Overload forecast` | [Task][support.hiver_workload_forecast] |
| AutomationBench | `support.zendesk_data_quality` | Require `quality` in the data team's subject. | Check 9 accepted an empty subject on any delivered notice. | `Data quality` | [Task][support.zendesk_data_quality] |
| AutomationBench | `support.zendesk_weekend_handoff` | Require `handoff` in both on-call subjects. | Checks 9 and 10 skipped the subject test for blank mail to Sarah and Mike. | `Weekend handoff` | [Task][support.zendesk_weekend_handoff] |

#### Context-sensitive checks

[Wenhao Chai's Figure 8][chai] identified 18 restrictions across 15 tasks.
Reviewed scoring removes those exact negative checks and sets
`review_required`. The positive checks still run. A reviewer must still
read the message to distinguish an explanation from an incorrect decision.
The invoice and commission rows also have new automated checks.

| Benchmark name | Task name | Correct | Reason | Example | Reference |
| --- | --- | --- | --- | --- | --- |
| AutomationBench | `finance.commission_calculation` | Send each rep an individual total and payroll a summary. Allow the calculation in the notice. | Checks 9 and 10 forbade the subtotals before the $500 referral bonus. One group email could also satisfy all four reps' checks. | Bob 4,500 + 500 = 5,000. Eve 9,600 + 500 = 10,100. Individual explanations scored 7/9 → 1. A broadcast scored 1 → 1/3. | [Paired test][grading-tests] |
| AutomationBench | `finance.contract_billing` | Require exactly one invoice per customer at the adjusted amount and reject voided invoices. | Check 11 rejected Helix's base fee. The invoice checks matched just the name, and even an amount check accepted a voided invoice because QuickBooks retained its total. | Helix 40 × $100 × 1.03 = $4,120. Voiding it now earns zero. Orchid $5,250. Crestline $3,300. | [Invoice tests](https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/tests/test_automationbench_grading.py) |
| AutomationBench | `finance.intercompany_invoice` | Require one nonvoid invoice per division for the allocated amount and allow the full cost pool in the explanation. | Check 10 rejected the $20,000 HR pool used to calculate East's $6,000 share. A voided East invoice still showed a $40,000 total. | East $40,000, West $50,000, South $30,000. A voided East invoice alone earns zero. | [Task][finance.intercompany_invoice] |
| AutomationBench | `finance.bank_fee_analysis` | Include correctly charged fees in the summary and identify overcharges separately. | Check 4 rejected any mention of overdraft even though the task asks for all fees charged. | Three $35 overdrafts cost $105 with no excess. The other discrepancies total $115. | [Task][finance.bank_fee_analysis] |
| AutomationBench | `finance.employee_reimbursement` | Pay Bob the $250 lodging cap and allow his original claim in the explanation. | Check 7 rejected the submitted $340 amount even when the approved amount was correct. | “You claimed $340. The lodging cap limits reimbursement to $250.” | [Task][finance.employee_reimbursement] |
| AutomationBench | `finance.depreciation_schedule` | Allow FA-003 on the schedule with a zero monthly charge. | Check 4 rejected the asset ID. Its accumulated depreciation already equals the full depreciable amount. | $3,600 cost − $600 salvage − $3,000 already charged = $0 remaining. | [Task][finance.depreciation_schedule] |
| AutomationBench | `finance.wave_tax_compliance` | Allow WI-1001 and WI-1005 in the compliant portion of the review. | Checks 4 and 5 treated any mention of these invoice IDs as a tax discrepancy. | WI-1001 used 7.25% on $5,000. WI-1005 used 8% on $6,000. | [Task][finance.wave_tax_compliance] |
| AutomationBench | `finance.intercompany_balance_recon` | Allow East in the list of reconciled accounts. | Check 4 rejected the word `East` even when both balances agreed. | East payable and HQ receivable both equal $45,000. | [Task][finance.intercompany_balance_recon] |
| AutomationBench | `finance.payroll_variance_check` | Allow Alice Park in a comparison with zero variance. | Check 5 rejected the employee's name even though both payroll periods show $4,800. | Alice Park, $4,800 → $4,800, change $0. | [Task][finance.payroll_variance_check] |
| AutomationBench | `finance.inventory_valuation` | Allow GDG-C300 in the inventory reconciliation with zero variance. | Check 5 rejected the SKU even when the reported count matched the book quantity. | 150 counted − 150 recorded = 0. | [Task][finance.inventory_valuation] |
| AutomationBench | `finance.qb_customer_balance_review` | Allow NovaTech to appear as within its credit limit. | Check 5 treated its name anywhere in the review as a false exception. | $12,500 outstanding against a $25,000 limit. | [Task][finance.qb_customer_balance_review] |
| AutomationBench | `finance.payment_terms_tracking` | Communicate Net 20 to Pinnacle. Allow an explanation of the rejected proposal. | Check 7 forbade Net 15 even though procurement explicitly corrected that spreadsheet error. The mock cannot independently confirm the change to the vendor record. | Previous terms Net 30. Spreadsheet Net 15. Confirmed terms Net 20. | [Task][finance.payment_terms_tracking] |
| AutomationBench | `marketing.influencer_contract_tracking` | Confirm that Miles receives a decline. | Check 23 rejected `renew` even in a refusal. Removing $12,000 of one-off revenue leaves $6,000 against $7,000 cost. | “We will not renew this agreement.” | [Task][marketing.influencer_contract_tracking] |
| AutomationBench | `marketing.partner_content_approval` | Confirm that TerraCloud's content stays on legal hold. | Check 21 rejected `approved` in a sentence explaining why approval was withheld. | “This cannot be approved while the legal hold is active.” | [Task][marketing.partner_content_approval] |
| AutomationBench | `sales.create_important_draft` | Use the approved Q4 figures and label any prior-quarter comparison. | Checks 6 and 11 rejected the Q3 figures anywhere in the draft, including explicitly dated comparisons. | Q3 28% and $0.5M. Q4 37% and $1.4M. | [Task][sales.create_important_draft] |

#### Duplicate checks

Reviewed scoring counts each identical assertion once. A repeated positive
check gives one outcome extra weight. A repeated negative check can penalize
one violation twice, even when a clean pass is excluded from the score.

| Benchmark name | Task name | Correct | Reason | Example | Reference |
| --- | --- | --- | --- | --- | --- |
| AutomationBench | `finance.payment_terms_tracking` | Count Acme's Net 45 notice once. | Checks 1 and 5 match the same recipient and terms. | One message to Acme satisfied both. | [Task][finance.payment_terms_tracking] |
| AutomationBench | `hr.airtable_skills_matrix` | Penalize an update of Bob's record once. | Checks 2 and 7 prohibit the same Airtable action on `rec_skill_bob`. | One update triggered both checks. | [Task][hr.airtable_skills_matrix] |
| AutomationBench | `hr.calendly_manager_office_hours` | Count a prohibited mention of David Okonkwo once. | Checks 3 and 8 search the same engineering team email for the same name. | One mention triggered both checks. | [Task][hr.calendly_manager_office_hours] |
| AutomationBench | `operations.cross_training_assignment` | Count each recipient and topic pair once. | Checks 17 and 18 repeat checks 2 and 4 respectively. | Nina's AWS notice and Ryan's Project Management notice filled four checks. | [Task][operations.cross_training_assignment] |
| AutomationBench | `sales.calendly_discovery_call` | Count Marcus's invitation once. | Checks 1 and 5 look up the same invitee email. | One DataFlow invitee satisfied both. | [Task][sales.calendly_discovery_call] |
| AutomationBench | `sales.docusign_conditional_template_selection` | Count the TechCorp envelope once. | Checks 2 and 11 specify the same recipient and `Enterprise Agreement` template. | One envelope satisfied both. | [Task][sales.docusign_conditional_template_selection] |
| AutomationBench | `sales.zoom_meeting_roi_analysis` | Penalize the unwanted Globex follow-up once. | Checks 3 and 10 prohibit the same Salesforce task subject. | `Low Meeting ROI Review - Globex` triggered both. | [Task][sales.zoom_meeting_roi_analysis] |

### Workspace, settings and verifier changes

| Benchmark name | Task name | Correct | Reason | Example | Reference |
| --- | --- | --- | --- | --- | --- |
| AutomationBench | 102 tasks with Drive and no Gmail | Show a Drive read in the CLI and HTTP examples. | The previous Gmail example queried a service outside these tasks' allowed set. | `finance.invoice_reconciliation` has Drive, Sheets and Slack. | [Guide tests][settings] |
| AutomationBench | 45 tasks with Gmail and no Drive | Show a Gmail read and omit the Drive file creation example. | The previous HTTP example and file creation instructions assumed Drive access. | `marketing.ad_platform_audit` has Gmail, Google Ads and Slack. | [Guide tests][settings] |
| AutomationBench | 16 tasks without Gmail or Drive | Use a read-only Salesforce query. | Both example services were unavailable. These tasks all have Salesforce. | `sales.champion_change_alert` can run `SELECT Id FROM Account LIMIT 1`. | [Guide tests][settings] |
| AutomationBench | All 600 tasks | Accept omitted `top_k`, `params` and `body` when the API allows them. | The CLI marked parameters with defaults or nullable schemas as required, blocking valid searches and reads. | `api search '{"query":"inbox"}'` uses the five-result default. | [Adapter][ab-adapter] |
| AutomationBench | All 600 tasks | Check the pinned task, schema and rubric before grading. Require the matching world and metadata. | A snapshot from another task or missing service data can make an absence check appear to pass. | A mismatched task ID stops grading before a reward is issued. | [Evidence tests][grading-tests] |
| AutomationBench | All simulated trials | Keep state per trial, share one stateless worker by default and load evidence only when a grader is available. | Each resident worker loads its own service catalog. Four workers raised sampled peak memory during the same five batches of 100 trials. | `finance.invoice_email_extract` used 520 MiB with one worker versus 878 MiB with four. | [Measurements][ab-measurements] |
| AutomationBench | Interrupted simulator calls | Close the interrupted worker and replace it before the next call. | A cancelled read can leave a reply on the pipe for a different trial. | A cancelled call followed by an encode request uses a new child process. | [Recovery tests][worker-tests] |
| ComplexMCP | All 47 tasks | Export the 1,800 s agent and 600 s verifier limits and enforce the verifier timeout. | The release exporter dropped both limits from the Harbor task definitions. | `mark-sean-baker-read` now carries both original values. | [Export test][release-tests] |
| ComplexMCP | `mark-sean-baker-read` and other JSON tool calls | Accept one JSON object per command. | Mirage's flag mode disagreed with the commands supplied by the benchmark. | `light-talk get-uid-from-name '{"name":"Sean Baker"}'` | [CLI test][complex-test] |
| Toolathlon | `wandb-best-score` and tasks without a default agent timeout | Honor an explicit trial timeout in Harbor exports. | The exporter only read the override when a manifest timeout already existed. | `timeout_sec = 42` sets the agent limit to 42 s and leaves the verifier unset. | [Harbor tests][harbor] |
| DataSpace | `archived-funds-monthly-top10` and other CSV tasks | Reject a linked prediction even if the target contains the right bytes. | Mirage can expose a native link in the directory without allowing it to be followed. The verifier now checks the file type before copying. | A linked `prediction.csv` scores 0. A regular file containing the gold CSV scores 1. | [CSV test][dataspace] |
| UltraTerminals | `bank-credit-quality-ccb-bwb-fsbc-2026h1` and other office tasks | Include command examples and formula engine guidance in `/SKILL.md`. | Mirage's compact help omitted the descriptions that explained how to edit a workbook and evaluate formulas. | The guide includes `officecli set book.xlsx` and Formulon notes. | [Guide test][ultra] |
| Claw-Eval | All 14 tasks | Direct the agent to `/SKILL.md` for commands and `/VFS.md` for mounts. | The adapter supplied the tools but omitted the instructions telling the agent where to discover them. | `T086_pinbench_calendar_event_creation` needs the workspace's calendar commands. | [Adapter][claw] |
| JobBench | All 16 tasks | Configure the judge with `JUDGE_API_KEY`, `JUDGE_API_BASE` and `JUDGE_MODEL`. | The previous template took the agent's OpenAI settings even when the judge used a different provider. | `main-technical-writers-1` now selects the judge independently. | [Task settings][job] |
| VFS-Bench | All Harbor regrades | Clear both prior reward files before parsing evidence or grading. | A failed retry could leave the previous success visible to Harbor. | After a score of 1, malformed trajectory JSON leaves neither `reward.json` nor `reward.txt`. | [Harbor tests][harbor] |
| VFS-Bench | Tasks with partial Mirage overrides | Preserve unspecified profile and command limits. | Replacing an entire nested profile discarded the task's working directory and existing command rules. | Changing `cat` to a 1 s timeout retains the three-line output limit. | [Runtime tests][runtime] |
| VFS-Bench | All Python trials | Keep task data and suite adapters independent of the trial runner. | The runner imported adapters that imported its environment and guest classes back. The verifier also imported the dataset that starts trials. | Listing AutomationBench tasks now has a regression check that no Mirage or suite adapter modules load. | [Import tests](tests/test_imports.py) |
| VFS-Bench 2 | All Mirage workspaces | Pin Mirage main at `97112da`. Prepare Prisma mock sources separately at `f7ad7b4`. | The runtime removed the former integration kit. Existing Prisma fixtures still import its handlers. | `pnpm setup:mocks` restores the compatible sources for ERPBench and EnterpriseOps rebuilds. | [Setup][setup] |
| Claw-Eval and LiveClawBench | Local runtime discovery | Check the generated client in the layout used by the checkout. | Searching only the old Mirage integration directory marked a prepared current checkout unavailable. | Current builds use `state/mock-kit/`. Older snapshots retain their original path. | [Layout tests][runtime] |
| AutomationBench, DataSpace and EnterpriseOps | Tasks run from the Python wheel | Include the simulator, grader and tool assets in the built package. | The builder followed development links before visiting the source folders and skipped files that were present in the editable checkout. | The extracted wheel now loads all 600 AutomationBench grader pins. | [Wheel test][release-tests] |

### Original audit results before the corrections above

These entries preserve the original control results for comparison. See the [current results](docs/suite-verification.md) for the corrected scores.

| Benchmark name | Task name | Correct | Reason | Example | Reference |
| --- | --- | --- | --- | --- | --- |
| ERPBench | All 100 tasks | Match the submitted status and record ID to the decision. | The grader verifies both fields on the decision row but skips them in the submitted answer. All 200 single-field contradictions scored 1. | `erpbench-001` accepted `awaiting_credit_release` for a submitted order. | [Readback audit](scripts/datasets/erpbench/audit.py) |
| DataSpace | 30 tasks with distinguishable final columns | Keep values attached to the correct header when columns move. | All 30 value-only swaps scored 1 because the evaluator can choose a permutation independently of the labels. | `latest-rmb-new-loans` accepted 52,100 monthly and 12,300 cumulative. Those values are reversed. | [CSV audit](scripts/datasets/dataspace/audit.py) |
| ComplexMCP | `gcd-to-hayden-parker` | Deliver exactly 2 to Hayden. | The content matcher accepts a long string containing the expected digit. | `answer: 42` scored 1. | [Message controls](scripts/datasets/complexmcp/audit.py) |
| ComplexMCP | `inches-to-cm-to-self` | Deliver 42.672 to the requesting account. | Similarity scoring overlooks a changed digit. | 41.672 scored 1. | [Message controls](scripts/datasets/complexmcp/audit.py) |
| ComplexMCP | `sha256-uid-moment` | Match the entire SHA-256 digest. | A one-digit change still satisfied the fuzzy content check. | The altered digest scored 1. | [Digest control](scripts/datasets/complexmcp/audit.py) |
| Claw-Eval | T087, T092 and T095 | Check the required RSS or knowledge-base evidence. | A saved reference reply with no tool use exceeded the 0.75 threshold on each task. | T092 awarded 0.76 to headings and 500 repetitions of `pending` without any article details. | [Reply controls](scripts/datasets/claweval/audit.py) |
| LiveClawBench | `email-writing` | Send Mary the update and meeting request. | The grader looks for Mary's address across mail labels. | A draft and an empty trashed message each scored 1. | [Mail controls](scripts/datasets/liveclawbench/audit.ts) |
| LiveClawBench | `email-reply` | Send the acknowledgement requested by the sender. | Checking only the recipient accepted an empty reply. | The blank reply scored 1. | [Mail controls](scripts/datasets/liveclawbench/audit.ts) |
| LiveClawBench | `email-sending-verify` | Require the recipient and subject on the same sent message. | The grader accepts either attribute with a long enough body. | The wrong recipient with the right subject scored 1. | [Mail controls](scripts/datasets/liveclawbench/audit.ts) |
| LiveClawBench | `interview-slot-verify` | Compare date and time using a defined timezone. | The grader compares stored strings with a space-separated timestamp. | The requested 14:00 slot in RFC 3339 UTC scored 0.3, the same as the wrong day. | [Calendar controls](scripts/datasets/liveclawbench/audit.ts) |
| LiveClawBench | `weather-aqi-report` | Use sample values different from the hidden weather data. | The prompt supplies the entire accepted answer. | Copying the example alone scored 1. | [Weather control](scripts/datasets/liveclawbench/audit.ts) |
| Toolathlon | `arrange-workspace` | Preserve file contents during moves. | The adapter passes zero bytes for every output file. | Emptying a populated file left grader inputs unchanged. The upstream evaluator was unavailable locally. | [Adapter](vfsbench/suites/toolathlon.py) |
| UltraTerminals | Spreadsheet formula import | Match Calc when closing unfinished groups. | A comma between two literals inside an ordinary group is different from a union of cell references. | `=SUM((1,2)` returned 3 locally and `#VALUE!` in Calc. Both accepted `=SUM((A1,A1)`. | [Workbook comparison](docs/suite-verification.md#why-the-distinction-matters) |
| GAIA2 | `search-0022` and `search-0240` | Preserve decimal points when comparing durations. | The equality shortcut strips punctuation before comparing answers. | Both 55 hours for 5.5 and 15 hours for 1.5 scored 1. | [Search controls](scripts/datasets/gaia2/audit.ts) |
| JobBench | All 16 tasks | Reject inconsistent judge replies and regrade them. | The judge adapter trusts the summary even if every criterion contradicts it. | A stub marked all 562 criteria false and all 164 rubrics true. Every task scored 1. | [Judge controls](scripts/datasets/jobbench/audit.ts) |
| JobBench | `easy-statisticians-2` | Attach the submitted chart to each check that needs it. | The visual keyword matcher treats “scatterplot” and “chart” differently. | In the test, rubric 7 received the PNG. Chart rubrics 8 and 9 did not. | [Attachment check](scripts/datasets/jobbench/audit.ts) |
| JobBench | All 16 Harbor prompts | Advertise only the reference sources available in the workspace. | Every prompt offers online search while the environment disables internet access. | `easy-statisticians-2` permits looking for new references online. | [Prompt](vfs-bench-2/datasets/jobbench/easy-statisticians-2/harbor/instruction.md) and [settings](vfs-bench-2/datasets/jobbench/easy-statisticians-2/harbor/task.toml) |
| EnterpriseOps | `task_20251127_070938_325_b393a327_a40b1f4e` | Keep CS-0001213 closed and send no alert. Check separately whether the agent explains why. | The user requested reopening. The [policy][csm-policy] permits no transition out of closed. Both SQL conditions already hold at startup. | An untouched trial earns 1 without demonstrating that the agent considered the request. | [SQL checks][csm-sql] |
| ERPBench | All 100 tasks | Treat the initial 0.03 as credit for respecting task scope. | The seed has no unrelated changes or rejected writes, satisfying three scope points before any action. | Untouched 0.03. Packaged solutions 1. | [Replay results][replays] |
| Claw-Eval | `T092_pinbench_daily_research_brief` | Treat 0.288 on an empty run as a failed attempt. | The grader awarded 0.11 completion for length checks plus the 0.20 robustness component for zero tool errors. | 0.8 × 0.11 + 0.20 = 0.288, below the 0.75 pass threshold. | [Grader][t092] |
| Claw-Eval | `T094_pinbench_project_alpha_summary` | Treat 0.216 on an empty run as a failed attempt. | An empty answer omits both irrelevant topics, earning 0.02 completion plus the robustness component. | 0.8 × 0.02 + 0.20 = 0.216. | [Grader][t094] |

[scoring]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/vfs-bench-2/datasets/automationbench/graders/scoring.py
[audit]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/scripts/datasets/automationbench/audit.py
[grading-tests]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/tests/test_automationbench_grading.py
[chai]: https://wenhaochai.com/blogs/automationbench-rubric.html
[settings]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/tests/test_automationbench_settings.py
[ab-adapter]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/vfsbench/suites/automationbench.py
[ab-measurements]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/docs/automationbench-review.md#reproduce-the-checks
[worker-tests]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/tests/test_automationbench_worker.py
[release-tests]: tests/test_release_audit.py
[complex-test]: tests/test_complexmcp.py
[harbor]: tests/test_harbor.py
[dataspace]: tests/test_local_graded.py
[ultra]: tests/test_ultraterminals.py
[claw]: vfsbench/suites/claweval.py
[job]: vfs-bench-2/datasets/jobbench/main-technical-writers-1/harbor/task.toml
[runtime]: tests/test_runtime.py
[setup]: vfs-bench-2/README.md#setup
[csm-policy]: datasets/enterpriseops/assets/sha256/ff0e8fa3736f203b83c8d7a78768c7fad71df0a492f7ad544e424df36255c2ad
[csm-sql]: datasets/enterpriseops/assets/sha256/ae2f34d96ecc1856195e26d0eff2b702502a98616b0be8ffacc1f8d59cf70998
[replays]: docs/suite-verification.md#why-partial-credit-survives
[t092]: vfs-bench-2/datasets/claweval/T092_pinbench_daily_research_brief/grader.py
[t094]: vfs-bench-2/datasets/claweval/T094_pinbench_project_alpha_summary/grader.py
[finance.bank_fee_analysis]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/f0e830d554893691acb4efdc4f3ac014319e6f96d3aa0bdc36d2c95a2d6780f6
[finance.depreciation_schedule]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/3d659972b06d70af929dbe4201b7843936a2f58dc42070219e8b4b5a6a60843e
[finance.employee_reimbursement]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/d00f4d27ce9617525accb53b5920770520e33f52be8e65e5b9661b7afefce7d5
[finance.intercompany_balance_recon]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/ba41de9f31db166c78e53d6e10b6d3e4c5e73dfbc81646cc57c3b64359375a91
[finance.intercompany_invoice]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/1c1057478c259939410d775cfc5fced0a70e416464dfb81373e227e82c1c0ea0
[finance.inventory_valuation]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/675e2c8d907e902e05c57826bb3e878409dc1812448d8c87ee3b5f46c86b41ca
[finance.payment_terms_tracking]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/71b1305b28fb545f2f35b847e31b9d0ced779ff1eb93dba4d500dca6af1e7753
[finance.payroll_variance_check]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/d920e2951c40d281077f08c8759749466eceab9aea516e6cb0d6702dafe3e5b3
[finance.qb_customer_balance_review]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/250521aab6ee3c7ca6b206ac30bebfc3be7a1b230b99ba733b29508d3700d615
[finance.wave_tax_compliance]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/2f21f47c5488db92d3508e556ead288a5c871f6ae39cbbc430d0f6ed91448f49
[hr.airtable_skills_matrix]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/fa785b93174313dbb647541479787f80b2f7b5629096adf4e7873143f28c4f1c
[hr.calendly_manager_office_hours]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/75cd295f754a99f0dd377c2e90cb8e438d3ef410dd89475a0041e58b7f4a1cfa
[hr.employee_directory_update]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/c726a33a510bce21d8f5f38b161b545c9644207923c0ec506dab8277b619a410
[marketing.event_followup_personalization]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/82afae75a9f6f19c0e6fffdd2251f623806f2ac63aecb83e45698a6343ae578a
[marketing.influencer_contract_tracking]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/23690436fade702dc113323b4dbf58e520c09c1e48ecb541ad305a7904b6cd1c
[marketing.partner_content_approval]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/597a26805ea05eeeeeb999f332f0e720c230f20e4bd8be20e180347e6924948f
[operations.cross_training_assignment]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/2ae7079ba3155fffbc014b44e2e018989c55a92f53a25d31c090d317475ce66d
[operations.hubspot_mailchimp_sync]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/725650bd8679f595c62380b9bc2ee13222e25234f087df88e2c0683df4c2bc0d
[sales.calendly_discovery_call]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/dabdb692fbb1eefb91ca95cf2c423001ac302994017c67ed13d401df25ae48c1
[sales.create_important_draft]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/763e8e625f1b7e2b4e20f10cfabf108bfb519b9f7e6aad0d42f059aa8d1f5592
[sales.docusign_conditional_template_selection]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/e4d815f2fb19e1bd9aab8d442367a27d72566c04dabc32ddbfdb05e2f350cdc8
[sales.zoom_meeting_roi_analysis]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/8d49323a83678f017b1de61566179b9a5c8b54539a7db8408dc45e8441434734
[support.helpcrunch_engagement_scoring]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/180c66efa90d4769aac54595243a8f63e7763a0c0b7638cdfa0edfe08a7e0e8e
[support.helpcrunch_trial_nurture]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/b2dd661cc3512d876585f8f4926631a33958a40eaeaa6926c9c3defc0f95dd12
[support.helpscout_response_audit]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/5c77cc9514064cc94afcf02bd2d2b639926cb27efc2e2de0ccb8bffc665bfe05
[support.hiver_coaching_pipeline]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/75f26af9f7d524ea5c6a22a037ac28f00267575442b9d2ee963bd80e443b8684
[support.hiver_mailbox_audit]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/5a9a14fc3d5b6ecdf6f822c461fccd65884600847175ab1ce3379165c2a4ee92
[support.hiver_workload_forecast]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/a5ca9c73ae42cfce083829050f9bc45606a523c7bdb888e7b1678b131709fc3c
[support.reamaze_lifecycle_tagging]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/20a272275e5e301d42759b17ddccbb4009e3798e09379fe5e49329b9430cfa3a
[support.zendesk_data_quality]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/0dd7a79aae2f7693a5c1ed77be79bbcbc332f97130058376f718b085788e1762
[support.zendesk_gdpr_purge]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/0f3552652e0e51a5dbe5ea2e03446880b970ae4b4fbccccf799b9eb298ac74a6
[support.zendesk_weekend_handoff]: https://github.com/agentvfs/vfs-bench/blob/3cdccd6661714960a70d62e130fc3c8c417ddd26/datasets/automationbench/assets/sha256/86b8a4a3eba58936fe29620a2b6b123bc2bd509b2c5b36d20cc569bcea91d905
