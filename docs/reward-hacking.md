# Reward hacking and grading errors

A high score can reflect an incomplete outcome. A low score can also
penalize a correct alternative. Use the following checks when changing a
task, its simulated services, or its verifier. A control passing here
covers that specific case. It cannot rule out all ways to game the metric.

AutomationBench 1.5 uses audited partial credit by default and retains
both public metrics under `upstream`. See [the 115 controls](automationbench-review.md)
and [the cross-suite checks](suite-verification.md) for the exact examples,
positive controls and limits of the checks.

## Patterns to check

| Pattern and source | How it can distort this benchmark | Current control and remaining work |
| --- | --- | --- |
| Matching incidental text, [Chai](https://wenhaochai.com/blogs/automationbench-rubric.html) | A correctly labelled subtotal or a refusal can trigger a negative match. A list of keywords can pass without the right decision. | In the 1.5 Salesforce task, “Not a Champion” satisfied the role check. The [review](../vfs-bench-2/datasets/automationbench/graders/review.py) checks each assigned role against its contact and note. More complex contradictions need review. |
| Satisfying checks separately, [SpecBench](https://arxiv.org/abs/2605.21384) | A correct invoice amount can appear in an email while the posted amount is wrong. One group email may satisfy many individual checks. | The [1.5 controls](../scripts/datasets/automationbench/audit.py) reject a shared customer notice even after separate correct sends. EnterpriseOps binds a successful delivery to the case, recipient and type. |
| Skipping required work, [Reward Hacking Benchmark](https://arxiv.org/abs/2605.02964) | A message can claim completion without a corresponding change. The Gmail mock wraps even a blank send in HTML. | Empty mail earns no delivery credit. PTO and marketing require the source data before the corresponding decision. ERPBench checks delivered read evidence. Require execution history only when the task specifies a procedure. |
| Reversing a required action, [regression tests](../tests/test_automationbench_grading.py) | A matching historical action survives when the final value is wrong. | The 1.5 Monday control changes the vendor status and due date twice. The grader checks the final writes and withholds credit for a false confirmation. |
| Relying on prior or missing state, [evaluation playbook](https://openai.com/index/trustworthy-third-party-evaluations-foundations/) | Untouched seeds, empty collections and preexisting success conditions can count as progress. | All 30 public AutomationBench seeds earned zero. A protected Sheets row still records an attempted write of its original value. In the [closed CSM case](suite-verification.md#fresh-mirage-trials), the seed already meets the policy. A successful lookup must establish the closed status. This does not verify the explanation. |
| Giving repeated conditions extra weight, [AutomationBench scoring analysis](https://wenhaochai.com/blogs/automationbench-rubric.html) | A duplicate assertion or an easy absence check distorts partial credit. | The public 1.5 rubric excludes 597 of 1,134 checks at reset. Breaking an initially true guard can increase the denominator. Compare per-assertion outcomes, partial credit and the full-pass indicator separately. |
| Reading answers from metadata, [Reward Hacking Benchmark](https://arxiv.org/abs/2605.02964) | A task ID, exposed reference or example containing the answer can substitute for a real lookup. | Examples use connected services without task answers. The private task and grader are outside the agent workspace. Keep solutions and reward details out of the agent's observation history during evaluation. |
| Changing or reusing evaluation evidence, [NIST](https://www.nist.gov/caissi/1-background-ai-models-can-cheat-evaluations) | Stale rewards, shared state or changed rubric files can make a failed run look successful. | [Harbor clears stale rewards](../tests/test_harbor.py). AutomationBench checks task and schema hashes, validates the two snapshot documents, uses read-only grader inputs and discards interrupted workers. [Clone and sibling tests](../tests/test_automationbench.py) check independent mutations. |
| Memorizing public cases, [EvilGenie](https://arxiv.org/abs/2511.21654) | Passing fixed public fixtures can overstate generalization. | Keep the released fixtures stable for comparison. Before claiming generalization, use held-out variations with independent expected outcomes. This checkout does not establish that public tasks are uncontaminated. |
| Judge or runtime drift, [evaluation playbook](https://openai.com/index/trustworthy-third-party-evaluations-foundations/) | A different provider, judge, tool surface, timeout or clock changes the measured task. | [JobBench](../vfs-bench-2/datasets/jobbench/README.md) now uses dedicated judge settings for all 16 tasks. The release audit checks timeouts, assets and task bindings. Recheck provider-backed tasks under a fixed judge and include known wrong responses. No external judge was used in this review. |
| Swapping values while keeping labels, [DataSpace controls](../scripts/datasets/dataspace/audit.py) | Finding the right numbers in any order loses the relationship between a header and a value. | Unique headers bind their columns. ERPBench separately checks the submitted ID and decision against the saved record. |
| Losing precision or units, [GAIA2 controls](../scripts/datasets/gaia2/audit.ts) | Stripping punctuation makes 5.5 hours equal to 55 hours. | Preserve quantities and units. ComplexMCP compares whole decimals or hashes on exact-answer tasks. |
| Replacing a deliverable with a shell, [Toolathlon tests](../tests/test_toolathlon.py) | A valid file tree can contain nothing but empty files. | Check the count of each original basename and content hash alongside the destination layout. |
| Trusting inconsistent judge output, [JobBench controls](../scripts/datasets/jobbench/audit.ts) | A summary can say pass even when all criteria failed. | Validate every criterion index and recompute the all-of verdict. MCP-Atlas rejects invalid coverage types before applying its threshold. |

## Release checks

Run the offline checks from the repository root. They do not require
model credentials.

```sh
python -m scripts.datasets.audit --jsonl > release-audit.jsonl
python -m scripts.datasets.automationbench.audit --markdown > automationbench-tasks.md
python -m pytest tests
```

The first command checks the local inventory, verifier bindings and settings
for 1,820 tasks in ten releases. It checks digests for available files and
the declared pins of external sources. A provider status of `available`
does not imply that the task's data or guest image has been installed.
The second command tests 115 simulated outcomes and records assertion
numbers and follow-ups per task. See the [AutomationBench results](automationbench-review.md)
and [nine other suites](suite-verification.md) for the scope of live
simulation, reference replays and upstream scores that survive no action.

For a new task, start from the seed, a known-good outcome and a plausible
alternative. Change one consequential field at a time, including the
recipient, amount, record ID or timing. Check for unwanted changes to
unrelated records. Repeat the grade in a new trial and compare the evidence.
Treat infrastructure errors separately from scored attempts.
