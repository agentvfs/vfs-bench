# Reward hacking and grading errors

A high score can reflect an incomplete outcome. A low score can also
penalize a correct alternative. Use the following checks when changing a
task, its simulated services, or its verifier. A control passing here
covers that specific case. It cannot rule out all ways to game the metric.

For local AutomationBench experiments select
`TrialConfig(suite_options={"rubric": "reviewed"})`. The default preserves
the published partial-credit metric, including its known weaknesses. Keep
the raw assertions, scoring mode and both scores with the run. Flagged
results need human review before being treated as fully correct.

## Patterns to check

| Pattern and source | How it can distort this benchmark | Current control and remaining work |
| --- | --- | --- |
| Matching incidental text, [Chai](https://wenhaochai.com/blogs/automationbench-rubric.html) | A correctly labelled subtotal or a refusal can trigger a negative match. A list of keywords can pass without the right decision. | [18 exact checks on 15 tasks](automationbench-review.md) are flagged for context. Test both the legitimate explanation and an actual wrong decision. Contradictions remain a manual check. |
| Satisfying checks separately, [SpecBench](https://arxiv.org/abs/2605.21384) | A correct invoice amount can appear in an email while the posted amount is wrong. One group email may satisfy many individual checks. | [Regression tests](../tests/test_automationbench_grading.py) cover the ledger, duplicates, distinct commission recipients and the final expense records. Extend these joins to additional workflows that span services. |
| Skipping required work, [Reward Hacking Benchmark](https://arxiv.org/abs/2605.02964) | A message can claim completion without a corresponding change. The Gmail mock wraps even a blank send in HTML. | Reviewed AutomationBench checks Airtable updates and ignores an empty HTML wrapper. ERPBench checks delivered read evidence. Require execution history only when the task specifies a procedure. |
| Reversing a required action, [QuickBooks regression tests](../tests/test_automationbench_grading.py) | Voiding an invoice leaves its customer and original total in the ledger. An existence or amount check can still pass. | Reviewed AutomationBench rejects voided invoices in contract billing and intercompany allocation. Check the final status because both paid and voided invoices can have zero balance. |
| Relying on prior or missing state, [evaluation playbook](https://openai.com/index/trustworthy-third-party-evaluations-foundations/) | Untouched seeds, empty collections and preexisting success conditions can count as progress. | Compare unchanged, cleared and duplicated state. Five AutomationBench preservation checks protect records that should survive. In the [closed CSM case](suite-verification.md#fresh-mirage-trials), the seed already meets the policy. The SQL checks cannot show whether the agent recognized or explained the conflict. |
| Giving repeated conditions extra weight, [AutomationBench scoring analysis](https://wenhaochai.com/blogs/automationbench-rubric.html) | A duplicate assertion or an easy absence check distorts partial credit. | Reviewed scoring counts each identical check once. Compare per-assertion outcomes, partial credit and the full-pass indicator separately. |
| Reading answers from metadata, [Reward Hacking Benchmark](https://arxiv.org/abs/2605.02964) | A task ID, exposed reference or example containing the answer can substitute for a real lookup. | Examples use connected services without task answers. The private task and grader are outside the agent workspace. Keep solutions and reward details out of the agent's observation history during evaluation. |
| Changing or reusing evaluation evidence, [NIST](https://www.nist.gov/caissi/1-background-ai-models-can-cheat-evaluations) | Stale rewards, shared state or changed rubric files can make a failed run look successful. | [Harbor clears stale rewards](../tests/test_harbor.py). AutomationBench checks task and schema hashes, validates the two snapshot documents, uses read-only grader inputs and discards interrupted workers. [Clone and sibling tests](../tests/test_automationbench.py) check independent mutations. |
| Memorizing public cases, [EvilGenie](https://arxiv.org/abs/2511.21654) | Passing fixed public fixtures can overstate generalization. | Keep the released fixtures stable for comparison. Before claiming generalization, use held-out variations with independent expected outcomes. This checkout does not establish that public tasks are uncontaminated. |
| Judge or runtime drift, [evaluation playbook](https://openai.com/index/trustworthy-third-party-evaluations-foundations/) | A different provider, judge, tool surface, timeout or clock changes the measured task. | [JobBench](../vfs-bench-2/datasets/jobbench/README.md) now uses dedicated judge settings for all 16 tasks. The release audit checks timeouts, assets and task bindings. Recheck provider-backed tasks under a fixed judge and include known wrong responses. No external judge was used in this review. |

## Release checks

Run the offline checks from the repository root. They do not require
model credentials.

```sh
python -m scripts.datasets.audit --jsonl > release-audit.jsonl
python -m scripts.datasets.automationbench.audit --markdown > automationbench-tasks.md
python -m pytest tests
```

The first command checks the local inventory, verifier bindings and settings
for 2,390 tasks in ten releases. It checks digests for available files and
the declared pins of external sources. A provider status of `available`
does not imply that the task's data or guest image has been installed.
The second command tests 2,544 control outcomes and records assertion
numbers and follow-ups per task. See the [AutomationBench results](automationbench-review.md)
and [nine other suites](suite-verification.md) for the scope of live
simulation, reference replays and upstream scores that survive no action.

For a new task, start from the seed, a known-good outcome and a plausible
alternative. Change one consequential field at a time, including the
recipient, amount, record ID or timing. Check for unwanted changes to
unrelated records. Repeat the grade in a new trial and compare the evidence.
Treat infrastructure errors separately from scored attempts.
