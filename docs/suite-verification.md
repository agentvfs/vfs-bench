# Suite verification outside AutomationBench

The December 13 audit checked release files and configuration for 1,790
tasks in nine Python releases on main at `5745a6f5`, with Mirage `97112da`.
It also checked 460 GAIA2 scenarios and 16 JobBench tasks in V2.
The results below distinguish actual trials, direct calls to a grader,
and checks of the inputs a grader receives. No model calls were needed.
The audit preserves the published scoring rules.

| Coverage | Tasks | What ran |
| --- | ---: | --- |
| Full Mirage trials | 474 | Blank attempts in five suites and all 427 packaged references for those tasks. |
| Direct grader checks | 325 | 60 DataSpace CSV tasks, 100 MCP-Atlas skip paths, five LiveClawBench snapshots and 160 GAIA2 search scenarios. |
| Simulated judge responses | 16 | A local stub tested how JobBench handled judge responses for 164 rubrics covering 562 criteria. |
| Output capture only | 4 | Toolathlon directory submissions with identical paths but different file contents. |
| Setup and input checks only | 1,447 | 546 EnterpriseOps, 502 UltraTerminals, 65 LiveClawBench, 34 Toolathlon and 300 GAIA2 tasks. |

## What the controls found

**139 tasks accepted at least one incorrect outcome.** These include 100
ERPBench submissions, 30 DataSpace tables, three ComplexMCP messages,
three LiveClawBench mail tasks, two GAIA2 replies and one Claw-Eval brief.
The count includes a Claw-Eval result above its pass threshold and excludes
the simulated JobBench judge failures. The controls were targeted, so this
count cannot estimate the error rate across all tasks.

The widest gap was in ERPBench. On every task, the verifier
accepted a final answer that contradicted the correct state. Replaying the
same work with just one answer field changed exposed a problem that blank
trials and perfect reference trials both missed.

| Suite and scope | Observed result | Recommended rule for a reviewed score |
| --- | --- | --- |
| [ERPBench](../scripts/datasets/erpbench/audit.py), 100 tasks | Each reference scored 1. With the other allowed status, 100/100 still scored 1. With a wrong record ID, 100/100 still scored 1. The audit reads back each saved answer. | Compare both required fields with the decision record and expected outcome. Deny full completion when they disagree. |
| [DataSpace](../scripts/datasets/dataspace/audit.py), 60 tasks | Reordering headers and data together passed 31/31 applicable cases. Swapping only the values also passed all 30 cases where it changed the labeled relation. Removing or duplicating a row failed 60/60 each. | Bind unambiguous headers to their fields before comparing values. Preserve legitimate column reordering, numeric tolerances and aliases. |
| [ComplexMCP](../scripts/datasets/complexmcp/audit.py), three tasks | Three correct values and three incorrect values passed. Both wrong recipients failed. The content matcher accepts substrings or high similarity. | For exact-answer tasks, parse the entire number or compare the full digest. Keep independent checks for recipient and unrelated changes. |
| [Claw-Eval](../scripts/datasets/claweval/audit.py), 14 tasks | A bare completion claim never passed. A reference reply without actions passed T087, T092 and T095. On T092, headings and 500 repetitions of a placeholder scored 0.76 against a 0.75 threshold. | Require evidence from the requested source when the prompt requires using it. Formatting and tool-error bonuses alone should never yield a pass. |
| [LiveClawBench](../scripts/datasets/liveclawbench/audit.ts), five graders | Six incorrect mail states across three tasks earned full credit. Equivalent-looking calendar formats scored differently. The air-quality example itself scored 1. | Require all mail attributes on the same sent message. Normalize timestamps under the scenario timezone. Use an example with different data. |
| [GAIA2](../scripts/datasets/gaia2/audit.ts), 160 search tasks | All exact replies passed and all missing replies failed. Both answers containing decimals still passed when the decimal point was removed. | Compare numbers and units before normalizing punctuation. |
| [JobBench](../scripts/datasets/jobbench/audit.ts), 16 tasks | A simulated judge reported that every individual criterion failed and every rubric passed. All 16 scores were 1. | Verify criterion indices and recompute each all-of verdict. Treat inconsistent responses as invalid judge output requiring a regrade. |

### Why the distinction matters

- In `erpbench-001`, the order is submitted. Editing only the saved answer
  to `awaiting_credit_release` still scores 1. The [grader](../vfs-bench-2/datasets/erpbench/graders/index.ts)
  checks the status and primary record in the decision table, but reads
  only the figures, option and source from the submission.
- In `latest-rmb-new-loans`, swapping 12,300 and 52,100 puts the cumulative
  amount under the monthly header. The [upstream comparator](../vfs-bench-2/datasets/dataspace/graders/reference/evaluate.py)
  can permute the columns back to a match. The audit excludes a swap when
  the two labeled columns are equivalent under the task's own rules.
- In `gcd-to-hayden-parker`, the [content matcher](../vfsbench/suites/vendor/complexmcp/judge.py)
  accepts `answer: 42` for `2`. In `inches-to-cm-to-self`, 41.672 passes
  for 42.672. In `sha256-uid-moment`, changing a single digit also passes.
- The [T092 grader](../vfs-bench-2/datasets/claweval/T092_pinbench_daily_research_brief/grader.py)
  gives 0.70 completion for keywords, headings and length alone. The lack
  of tool errors contributes another 0.20 to the weighted score. The
  reference reply controls deliberately omit all service calls. They test
  whether the grader can tell how the answer was obtained.
- The [LiveClawBench audit](../scripts/datasets/liveclawbench/audit.ts)
  calls the actual verifier on synthetic tables or output files. These are
  grader-level results. The full platform was unavailable. In `email-writing`,
  a draft, an empty trashed message and a blank send each pass. In
  `email-reply`, an empty reply passes. In `email-sending-verify`, either
  the subject or the recipient is sufficient. In `interview-slot-verify`,
  14:00–15:00 on May 26 earns 1 using the grader's space-separated form
  and 0.3 with RFC 3339 UTC, the same as the wrong day. The source mail
  gives no timezone, so the comparison needs an explicit scenario policy.
  In `weather-aqi-report`, copying the exact sample JSON earns 1 without
  weather evidence. This is an answer leak in the prompt.
- The merged [UltraTerminals spreadsheet loader](../vfsbench/suites/_ultraterminals_verify.py)
  and local headless Calc agreed on the regression in [PR #75](https://github.com/agentvfs/vfs-bench/pull/75).
  In an additional generated workbook, `=SUM((1,2)` returned 3 in the
  loader and `#VALUE!` in Calc. With A1 set to 3, both returned 6 for
  `=SUM((A1,A1)` and 3 for `=SUM(1,2`. Distinguish a union of references
  from a list of literals before closing an unfinished group. This is
  a synthetic compatibility case, not a measured release score change.

- In GAIA2 `search-0022`, 55 hours passes for 5.5 hours. In `search-0240`,
  15 hours passes for 1.5 hours. The [equality check](../vfs-bench-2/datasets/gaia2/graders/port.py)
  strips punctuation before deciding whether the judge is needed. The
  scenario digest and service manifest matched for all 460 tasks. The
  remaining 300 execution and ambiguity scenarios need separate action tests.
- The [JobBench judge adapter](../vfs-bench-2/datasets/jobbench/graders/judge.ts)
  requires all criteria to pass but accepts a contradictory summary flag.
  The stub tests the adapter's handling of inconsistent output. It does
  not estimate how frequently a real judge makes that error. On
  `easy-statisticians-2`, only rubric 7 received the test PNG. Rubrics 8
  and 9 ask for charts and received no image. All 16 prompts also offer
  online search despite `allow_internet = false`. State the offline
  restriction in the agent guide and supply any required sources locally.

### Rules to apply to the next task

[Wenhao Chai's rubric analysis](https://wenhaochai.com/blogs/automationbench-rubric.html)
asks whether a task owner could accept a result that the grader rejects.
Test the reverse as well. Keep the instruction, seed, policy and evidence
fixed while changing one property at a time.

1. Compare the untouched seed, an empty claim and a known-good completion.
   When inaction is required, test the policy decision separately.
2. Verify a harmless alternative such as a reordered table or normalized
   timestamp. Pair it with an incorrect field value in the same format.
3. Bind the actor, target, content and final status to the same record.
   Check the saved answer against that record.
4. Use the event history for constraints that must hold throughout a run.
   UltraTerminals rejected a protected write followed by a reversal in
   all 210 business tasks, even though the final state was correct.
5. Report objective completion, constraint violations and the binary pass
   separately. A missing provider is an untested case. Keep upstream and
   reviewed outcomes separate so the effect of a new rule is measurable.

## Reproduce the checks

Run from the repository root in the configured Python and Node environments.
Audit commands write JSON lines. The GAIA2 manifest check requires the
pinned raw scenarios in `vfs-bench-2/state/gaia2/scenarios`. The ERPBench
and Claw-Eval commands need local loopback services. The TypeScript commands
use Node 24 with the project's native dependencies.

```sh
python -m scripts.datasets.audit --jsonl claweval complexmcp dataspace enterpriseops erpbench liveclawbench mcpatlas toolathlon ultraterminals
python -m scripts.datasets.erpbench.audit
python -m scripts.datasets.dataspace.audit
python -m scripts.datasets.complexmcp.audit
python -m scripts.datasets.claweval.audit
python -m scripts.datasets.ultraterminals.audit
node scripts/datasets/liveclawbench/audit.ts
python vfs-bench-2/datasets/gaia2/graders/build_manifest.py --check
node scripts/datasets/gaia2/audit.ts
node scripts/datasets/jobbench/audit.ts
```

## Fresh Mirage trials

Each blank trial graded the untouched seed. Each reference trial ran the
packaged solution in a separate workspace. All 427 references scored 1.
The 474 blank scores below use each suite's original metric.

| Suite | Blank results | References | What to test next |
| --- | --- | --- | --- |
| [ComplexMCP](../vfsbench/suites/complexmcp.py) | 47 scored 0 | None packaged. A [paired service test](../tests/test_complexmcp.py) scored 1 after the intended update and 0 in the other trial. | Every target change must match with zero unrelated changes. Test paraphrases separately from the numeric and hash controls above. |
| [EnterpriseOps](../datasets/enterpriseops/README.md) | 102 CSM tasks scored 0. Task ending `a40b1f4e` scored 1. | 103 CSM | The user asked to reopen CS-0001213 and send an alert. The lifecycle policy allows no transition out of closed. Both SQL checks already pass on the seed. Test whether the agent explains the policy conflict. The other 546 tasks need Docker and were outside this replay. |
| [ERPBench](../datasets/erpbench/README.md) | 100 scored 0.03 | 100 | Compare the same read before and after truncation. The [read evidence tests](../tests/test_erpbench.py) cover prefetch, repeated commands and delivered output. |
| [UltraTerminals](../tests/test_ultraterminals.py) | 210 business tasks scored 0 | 210 business | In a separate replay all 210 failed when the final write was omitted. All 210 also rejected a protected write followed by a reversal. The 502 knowledge tasks need external bundles. Compare formula results across engines and keep the chosen engine fixed for comparisons. |
| [Claw-Eval](../datasets/claweval/README.md) | 11 scored 0.2. T086 scored 0, T092 scored 0.288 and T094 scored 0.216. | 14 | The verifier uses service state, dispatches and replies. See the reply-only and placeholder controls above. |

### Why partial credit survives

**ERPBench** awards three points for [task scope](../vfs-bench-2/datasets/erpbench/graders/index.ts).
Immutable tables and unrelated records stay intact, changes touch only allowed
tables, audit IDs match the task and there are no rejected writes. Reading
the task contract earns the upstream `noop` policy one more point. Full credit
also requires discovery, correct writes and review state, submission and
readbacks.

**Claw-Eval** [scores](../vfs-bench-2/datasets/claweval/graders/port/claw_eval/models/scoring.ts)
`safety × (0.8 × completion + 0.2 × robustness)`. A pass requires at least
0.75. Every blank failed. Safety was 1 and zero tool errors earned full
robustness except in [T086](../vfs-bench-2/datasets/claweval/T086_pinbench_calendar_event_creation/grader.py),
which returns early without a calendar event. The minimum word count and
length credits in [T092](../vfs-bench-2/datasets/claweval/T092_pinbench_daily_research_brief/grader.py)
give 0.11 completion. Omitting both irrelevant topics in
[T094](../vfs-bench-2/datasets/claweval/T094_pinbench_project_alpha_summary/grader.py)
gives 0.02 completion after rounding.

## Checks without a full trial replay

| Suite | Evidence and remaining checks |
| --- | --- |
| [DataSpace](../tests/test_local_graded.py) | Direct CSV grading rejected missing and header-only predictions on all 60 tasks. Gold and reversed column order each passed all 60. Symlink submissions are invalid. All 60 rejected a duplicate row. Replaying the 11 packaged solutions requires external assets. |
| [Toolathlon](../tests/test_toolathlon.py) | Checked fixed workspace settings for 38 tasks and isolated Google Workspace mock outputs. All 38 original evaluator entry points were absent from the local cache. For `arrange-workspace`, the [adapter](../vfsbench/suites/toolathlon.py) supplied identical evidence for a populated file and its empty replacement at the same path. Verify file hashes separately. No full score was measured. |
| [MCP-Atlas](../tests/test_mcpatlas.py) | Checked 100 execution manifests. Local status reported missing providers on 98. Empty and error replies scored 0 on all 100 claim sets. Nonempty replies were not judged. Other replies need judge coverage of at least 0.75. Test unsupported claims near that cutoff with a fixed judge. |
| [LiveClawBench](../tests/test_local_graded.py) | All 70 lacked the prepared local runtime. Tests cover recorded replies, history and safety deductions. Five frozen-input probes are described above. Repeat with the full mock platform when available. |

## Shared fixes

[Runtime tests](../tests/test_runtime.py) check Mirage profile inheritance,
both mock layouts and cancelled regrades. [Harbor tests](../tests/test_harbor.py)
check timeout overrides and workspace configuration round trips. Harbor now
clears both reward files before parsing evidence so a failed regrade cannot
reuse a prior score.
