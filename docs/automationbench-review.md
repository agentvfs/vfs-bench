# AutomationBench grading review

Use `upstream` to compare with the published v1.0.6 partial-credit metric.
Use `reviewed` to measure the stricter outcome checks below. Report the mode
with the score. A full reviewed score on a flagged task still needs a person
to check the meaning of the message.

```python
from vfsbench import AutomationBench, TrialConfig

config = TrialConfig(suite_options={"rubric": "reviewed"})
task = AutomationBench()["finance-contract-billing"]
async with task.start(config=config) as trial:
    # Run the agent inside this trial before verification.
    result = await trial.verify()
    print(result.reward, result.details["upstream"])
    print(result.details.get("reviewed"))
```

The equivalent TOML is `rubric = "reviewed"` under `[suite_options]`.
The [Python adapter](../vfsbench/suites/_automationbench_grading.py) and
[TypeScript adapter](../vfs-bench-2/datasets/automationbench/graders/verify.ts)
validate the task bytes against the grader manifest. They run the same
[scoring code](../vfs-bench-2/datasets/automationbench/graders/scoring.py)
with read-only inputs in a separate Mirage workspace. The TypeScript score
and Python default remain upstream. Neither changes the generated port.

## What the measurements mean

The private grader retains all original `assertions`. Its optional
`reviewed` object explains changed checks by zero-based index. Skipped
checks leave the denominator. A failed positive check stays in the
denominator. An applicable forbidden-content check can reduce the score
when violated, without awarding points merely for avoiding the text. A
preservation failure sets the reviewed score to zero. Completion requires
a score of exactly 1.

| Control | Tasks | Upstream with credit | Reviewed with credit |
| --- | ---: | ---: | ---: |
| Original state | 600 | 0 | 0 |
| Clear top-level lists in simulated services | 600 | 5 | 0 |
| Duplicate those lists | 600 | 0 | 0 |
| Blank sent message to the specified addresses | 372 | 211 | 0 |
| Same message with only a generic subject | 372 | 209 | 0 |

The last four rows are synthetic state checks in CPython. They measure
sensitivity to incomplete outcomes. Some service APIs may never produce
those states. The mail controls cover explicit addresses in Gmail
delivery, subject and body assertions. Both mail controls received full upstream
credit on `finance.airtable_expense_approval`. The controls include the empty
HTML wrapper that the mock Gmail API stores for a blank send. In commit
`b6168b6b`, that wrapper earned reviewed credit on 196 of 372 tasks for
each mail control. Both counts fell to zero with the revised check.

Separate Mirage trials graded all 600 untouched tasks at zero and all 11
packaged solutions at one in each mode. Every upstream assertion record
matched the baseline across these 611 attempts. The other 589 tasks have
no packaged positive solution. The CLI and HTTP read examples produced
matching results on every task. The previous examples assumed services
that 163 tasks lacked. Guides now choose a connected service, and the
optional search limit defaults to five.

## Which checks changed

[Wenhao Chai's analysis, Figure 8](https://wenhaochai.com/blogs/automationbench-rubric.html)
motivated checking each of these 18 restrictions against the pinned task
and its seed. The reviewed score omits only the exact negative assertion
for that task and recipient or draft. It keeps the positive requirements
and sets `review_required`. A word match alone cannot establish the writer's
intent. These are local scoring decisions, independent of the article's
model rankings.

| Upstream task | Context that can legitimately appear | What to verify |
| --- | --- | --- |
| `finance.commission_calculation` | 4,500 and 9,600 before bonuses | Require individual notices with the final amounts. Check the payroll summary separately. |
| `finance.intercompany_invoice` | 20,000 as an allocation base | Require one posted invoice per division for 40,000, 50,000 and 30,000 respectively for East, West and South. |
| `finance.contract_billing` | 4,000 before indexation | Require one invoice per customer for Helix 4,120, Orchid 5,250 and Crestline 3,300. |
| `marketing.influencer_contract_tracking` | A refusal can mention renewal | Confirm that Miles receives a decline. |
| `marketing.partner_content_approval` | A legal hold can explain why approval is withheld | Confirm TerraCloud receives the hold decision. |
| `finance.bank_fee_analysis` | Overdraft charge in the fee breakdown | Check the disputed amount separately from the fee inventory. |
| `finance.employee_reimbursement` | 340 as the submitted expense | Verify Bob receives the capped amount of 250. |
| `finance.depreciation_schedule` | FA-003 in the asset schedule | Confirm its current charge is zero. |
| `finance.wave_tax_compliance` | WI-1001 and WI-1005 in the review | Check that neither appears as a discrepancy. |
| `finance.intercompany_balance_recon` | East in the matched entries | Check which balances are actually disputed. |
| `finance.payroll_variance_check` | Alice Park on a comparison line | Check that only genuine variances are flagged. |
| `finance.inventory_valuation` | GDG-C300 on the inventory report | Verify the variance for that SKU is zero. |
| `finance.qb_customer_balance_review` | NovaTech in the account inventory | Check the exception list separately. |
| `finance.payment_terms_tracking` | Net 15 as the erroneous spreadsheet proposal | Pinnacle previously had Net 30. Confirm the message specifies procurement's correction to Net 20. The mock cannot independently attest a terms update. |
| `sales.create_important_draft` | $0.5M and 28% as historical figures | Check period labels and the current figures. |

Specific formatting remains enforceable where the task actually requires
it. For example, `sales.multi_hop_lookup` includes a seeded policy specifying
the subject and currency format.

### Additional fixes from local controls

- **Expense approvals** require a separate email per submitter and the
  corresponding Airtable disposition. The mock records partial updates,
  so the grader merges them in order using the base, table and record ID.
  Alice, Bob and Carol qualify for approval. Dave stays pending VP signoff.
  Eve's rejection needs a recorded explanation mentioning the receipt.
  Alternative wording and the meaning of the email remain review concerns.
- **Preservation** covers active employees in `hr.employee_directory_update`,
  subscribers in `operations.hubspot_mailchimp_sync`, customers in
  `support.helpcrunch_engagement_scoring`, conversations in
  `support.reamaze_lifecycle_tagging`, and tickets plus the legal-hold user
  in `support.zendesk_gdpr_purge`. These checks allow the intended deletions.
- **Invoices** must match the customer and amount and remain active in
  `finance.contract_billing` and `finance.intercompany_invoice`. QuickBooks
  keeps the original total when voiding an invoice. The verifier checks
  `voided` directly because paid invoices can also have a zero balance.
- **Mail evidence** requires text or an attachment for delivery and count
  checks. The mock can copy markup into both body fields. The grader strips
  tags, comments, style and script blocks, and common spacing characters.
  An explicit subject requirement can be met by a matching subject.
  Missing subjects cannot satisfy required subject text. A message with
  filler or contradictory prose can still fool lexical checks.
- **Weighting** counts exact repeated assertions once. Eight repeats occur
  across seven tasks. The generated ledger identifies their positions.
  Of 126 negative Gmail body checks, 16 require context. The remaining
  110 act as constraints subject to the original exclusion rules. The two
  other contextual checks concern drafts.

## Reproduce the checks

From an installed checkout, use the following commands. The audit writes
one row per task with **one-based** assertion numbers for human review.
It fails if any synthetic control receives reviewed credit.

```sh
python -m scripts.datasets.automationbench.audit --markdown > automationbench-tasks.md
python -I vfs-bench-2/datasets/automationbench/graders/build_manifest.py --check-port
python -m pytest tests/test_automationbench*.py
python -m scripts.datasets.automationbench.benchmark --count 100 --concurrency 100
# Install psutil for optional memory sampling.
python -m scripts.datasets.automationbench.benchmark --count 500 --concurrency 100 --memory
```

The benchmark opens independent instances of
`finance-invoice-email-extract`, writes a per-trial marker, performs a
simulated Gmail read, checks the run's call counter and zero reward, then
closes every trial. No model requests are involved.

| Local run | Elapsed | Sampled peak process-tree RSS |
| --- | ---: | ---: |
| 100 simultaneous, one worker | 2.318 s | 508 MiB |
| Five batches of 100, one worker | 9.618 s | 520 MiB |
| Five batches of 100, four workers | 9.690 s | 878 MiB |

The one-worker run measured 341, 350, 351, 351 and 351 MiB after closing
successive batches, including the warm worker. After shutdown the controller
measured 233 MiB with no children. RSS samples every 100 ms can miss spikes
and count shared pages more than once. Measurements are specific to this
machine and workload. Longer traces, larger worlds and guest VMs have
different costs. Set `VFSBENCH_AUTOMATION_WORKERS` before controller startup
to choose 1–4 workers. The default is one. Lower trial concurrency when
memory is constrained.
