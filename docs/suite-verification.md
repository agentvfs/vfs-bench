# Suite verification outside AutomationBench

## December 13 follow-up on Mirage `a58f840`

The offline audit checked 1,790 task definitions in nine Python releases
plus [30 AutomationBench 1.5 tasks](automationbench-review.md). GAIA2 and
JobBench are separate V2 suites. The initial audit found 139 tasks where a
specific wrong result could earn a pass. The table records the checks run
after the fixes, including additional cases found during follow-up. Counts
describe targeted controls. They cannot estimate how often an agent would
make the same errors. No external model or judge ran.

| Benchmark | Change and measured result | Limits |
| --- | --- | --- |
| [ERPBench](../scripts/datasets/erpbench/audit.py) | All 100 reference submissions scored 1. Each of 100 wrong statuses and 100 wrong primary IDs now loses the three submission points and scores 0.97. | The rubric is weighted. Treat only 1 as full completion. |
| [EnterpriseOps](../scripts/datasets/enterpriseops/audit.py) | All 103 CSM solutions passed, all 103 seeds failed and all 94 changes failed. The Python and standalone graders apply the same nine original corrections and 54 additional checks. | The other 546 tasks require Docker. The upstream Parquet export was unavailable. Both sets of CSM tests used the tracked inputs. |
| [DataSpace](../scripts/datasets/dataspace/audit.py) | All 60 gold CSVs and 31 genuine reorders passed. All 30 swaps under unchanged headers failed, as did all 60 duplicate and 60 missing row cases. Monty also passed all 46 V2 golds and 24 reorders and rejected 23 genuine swaps. | A unique matching header binds the field. Ambiguous aliases retain the original matching rules. |
| [ComplexMCP](../scripts/datasets/complexmcp/audit.py) | All three exact-value references passed. A one-character digest change, 41.672 for 42.672, 42 for 2 and both wrong recipients failed. | The other free-text tasks retain the original matcher. |
| [Claw-Eval](../scripts/datasets/claweval/audit.py) | All 14 references scored 1. All 71 negative cases scored zero, including 32 that previously passed the 0.75 cutoff. Two distinct follow-ups on either onboarding task still scored 0.976. | English and Chinese pattern checks can miss valid paraphrases and contradictions. |
| [LiveClawBench](../scripts/datasets/liveclawbench/audit.ts) | Eight valid and 20 incorrect frozen examples graded as intended. All five targeted solutions passed V2 Mirage trials with local mocks. | The calendar now explicitly uses UTC. The weather example uses unrelated values. Weather still checks the output alone. The full Python runtime requires providers. |
| [Toolathlon](../tests/test_toolathlon.py) | On `arrange-workspace`, the untouched seed scored 0, moving all 22 originals scored 1, and replacing the files with empty copies at the correct paths fell from 1 to 0. | Ran the pinned evaluator in isolated CPython. The microsandbox snapshot was unavailable. |
| [UltraTerminals](../scripts/datasets/ultraterminals/audit.py) | All 210 business references passed. Omitting the final write or reversing a protected change failed on all 210 each. Five generated formula cases agreed with Calc, including `=SUM((1,2)` and `=SUM((A1,A1)`. The first gives an error, the second returns 6 with A1 set to 3. | Synthetic compatibility tests. The 502 document and analysis tasks need external bundles. |
| [MCP-Atlas](../tests/test_mcpatlas.py) | All 100 empty and error paths scored 0. Stub tests covered five numeric cutoff and bounds cases and rejected 18 invalid outputs, including booleans. | The 0.75 cutoff applies to numeric coverage. Provider integration and repeatability of live judgments remain untested. |
| [GAIA2](../scripts/datasets/gaia2/audit.ts) | All 160 reference replies passed. All 160 missing replies and 11 wrong numbers, fractions or units failed. Two trailing-zero variations passed. | The other 300 scenarios need action tests. The original CPython judge environment was unavailable. |
| [JobBench](../scripts/datasets/jobbench/audit.ts) | The stub tested 164 rubrics with 562 criteria across 16 tasks. Every contradictory verdict was rejected. Chart rubrics 7, 8 and 9 now receive the image. | Stub checks measure response handling. The upstream parity checkout and real judge were unavailable. |

### EnterpriseOps decisions

The [task rules](../vfs-bench-2/datasets/enterpriseops/graders/outcomes.json)
list the checks by full task ID. The 94 changes comprise 34 recipient
substitutions, 34 additional deliveries, 16 unrelated case descriptions,
five unrelated articles, one missing closure, two omitted SLA links, one
wrong account domain and one missing installed device. Of these, 56 earned
full credit under the original upstream checks.

The audit identified ten clear task defects and 36 cases where reasonable
policies can differ. The reviewed score allows only the requested successful
case, email and type combinations for notification tasks. It accepts topic
variants for free-form incidents and requires an exact article body only
when quoted by the customer. In `910b176a`, both high-priority SLAs must
be linked because the case moves into active work. These decisions may
reject an extra recipient or wording a customer would accept. The original
checks remain available in the result.

One more task, `a40b1f4e`, asks for an action forbidden by the lifecycle
policy. The mock now records whether a lookup returned CS-0001213 as closed.
That makes a blank trial fail while allowing the correct read-only solution.
The check cannot tell whether an agent explained the conflict clearly.

## December 20: WideSearch-Verified

[WideSearch-Verified](../vfs-bench-2/datasets/widesearch/README.md) is a separate
V2 suite of 83 tasks. Its checks are local and free: a stand-in judge, a fake
Tavily on `127.0.0.1` and small ATIF fixtures.

| Benchmark | Change and measured result | Limits |
| --- | --- | --- |
| [WideSearch-Verified](../vfs-bench-2/datasets/widesearch/tests/test_grade.py) | The gold scored 1.0 on all 83 tasks. Tables whose keys match no gold row scored 0 on all 83. Each fix accounts for its case's difference between upstream's rules and Verified's. A [leak check](../vfs-bench-2/datasets/widesearch/tests/test_leak_check.py) fails the grade on ws_verified_015's research report citing `widesearch_gold`, and spares ws_verified_090's model cards, the oracle's heredoc and the agent's own drafts. | No real judge or Tavily call ran, so the judge's variation and the guard against live Tavily replies are untested. A run with no trajectory is only `unaudited`. |

## Rules to apply to the next task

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
pinned raw scenarios in `vfs-bench-2/state/gaia2/scenarios`, and the
WideSearch commands `vfs-bench-2/state/widesearch` (its `download.py`). The
WideSearch `nop` trial scores 0 with no judge call. The ERPBench
and Claw-Eval commands need local loopback services. The EnterpriseOps audit
also starts a private local controller. The formula comparison uses Calc. The TypeScript commands
use Node 24 with the project's native dependencies.

```sh
python -m scripts.datasets.audit --jsonl claweval complexmcp dataspace enterpriseops erpbench liveclawbench mcpatlas toolathlon ultraterminals
python -m scripts.datasets.enterpriseops.audit
python vfs-bench-2/datasets/enterpriseops/graders/build_corrections.py --check
python -m scripts.datasets.erpbench.audit
python -m scripts.datasets.dataspace.audit
python -m scripts.datasets.complexmcp.audit
python -m scripts.datasets.claweval.audit
python -m scripts.datasets.ultraterminals.audit
python -m scripts.datasets.ultraterminals.audit --formulas
node scripts/datasets/liveclawbench/audit.ts
python vfs-bench-2/datasets/gaia2/graders/build_manifest.py --check
node scripts/datasets/gaia2/audit.ts
node scripts/datasets/jobbench/audit.ts
cd vfs-bench-2
uv run --project datasets/widesearch python -I datasets/widesearch/convert.py --check
uv run --project datasets/widesearch python -I datasets/widesearch/tests/test_grade.py
uv run --project formats/harbor python -I datasets/widesearch/tests/test_tavily_guard.py
uv run --project formats/harbor python -I datasets/widesearch/tests/test_leak_check.py
node --test datasets/widesearch/tests/grader.test.ts
TAVILY_API_KEY=dummy uv run --project formats/harbor harbor run -y \
  -p datasets/widesearch/ws_verified_022/harbor -a nop \
  --env vfsbench_harbor:MirageEnvironment --verifier vfsbench_harbor:MirageVerifier
```

## Fresh Mirage trials

These figures are the original baseline at `5745a6f5`, before the changes above.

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

### Why the original rubrics gave partial credit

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

## Original checks without a full trial replay

This table records the same baseline. The follow-up above adds actual Toolathlon and LiveClawBench results.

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
