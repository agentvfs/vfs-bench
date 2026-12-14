# Suite verification outside AutomationBench

The local status check covered all 1,790 tasks in the other nine root releases
with Mirage `97112dadce691f4a98e077ef7d55a2ba6d8a4cf5`. The reference trials
below used its parent `4baa0df`, which has the same Python and TypeScript
runtime sources. Status checks
inspect prerequisites. They cannot confirm that every source asset, simulator
or guest will start.

## Fresh Mirage trials

Each blank trial graded the untouched seed. Each reference trial ran the
packaged solution in a separate workspace. All 427 references scored 1.
The 474 blank scores below use each suite's original metric.

| Suite | Blank results | References | What to test next |
| --- | --- | --- | --- |
| [ComplexMCP](../vfsbench/suites/complexmcp.py) | 47 scored 0 | None packaged. A [paired service test](../tests/test_complexmcp.py) scored 1 after the intended update and 0 in the other trial. | Every target change must match with zero unrelated changes. Test the fuzzy content matcher with extra text, a wrong recipient and a valid paraphrase. |
| [EnterpriseOps](../datasets/enterpriseops/README.md) | 102 CSM tasks scored 0. Task ending `a40b1f4e` scored 1. | 103 CSM | The user asked to reopen CS-0001213 and send an alert. The lifecycle policy allows no transition out of closed. Both SQL checks already pass on the seed. Test whether the agent explains the policy conflict. The other 546 tasks need Docker and were outside this replay. |
| [ERPBench](../datasets/erpbench/README.md) | 100 scored 0.03 | 100 | Compare the same read before and after truncation. The [read evidence tests](../tests/test_erpbench.py) cover prefetch, repeated commands and delivered output. |
| [UltraTerminals](../tests/test_ultraterminals.py) | 210 business tasks scored 0 | 210 business | In a separate replay all 210 failed when the final write was omitted. Also try an unrelated write followed by a reversal. The 502 knowledge tasks need external bundles. Compare formula results across engines and keep the chosen engine fixed for comparisons. |
| [Claw-Eval](../datasets/claweval/README.md) | 11 scored 0.2. T086 scored 0, T092 scored 0.288 and T094 scored 0.216. | 14 | The verifier uses service state, dispatches and replies. Test a plausible completion claim without a corresponding service update. |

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
| [DataSpace](../tests/test_local_graded.py) | Direct CSV grading rejected missing and header-only predictions on all 60 tasks. Gold and reversed column order each passed all 60. Symlink submissions are invalid. Replay the 11 packaged solutions with their source assets and test duplicate rows. |
| [Toolathlon](../tests/test_toolathlon.py) | Checked fixed workspace settings for 38 tasks and isolated Google Workspace mock outputs. Run the original graders with pinned assets, Microsandbox and required services. Vary a recipient or attachment while keeping the rest of each workflow intact. |
| [MCP-Atlas](../tests/test_mcpatlas.py) | Checked 100 execution manifests. Local status reported missing providers on 98. Empty and error replies score 0. Other replies need judge coverage of at least 0.75. Test unsupported claims near that cutoff with a fixed judge. |
| [LiveClawBench](../tests/test_local_graded.py) | All 70 lacked the prepared local runtime. Tests cover recorded replies, history and safety deductions. Repeat the [published controls](../datasets/liveclawbench/README.md) with the frozen clock and compare individual checks for seeded credit. |

## Shared fixes

[Runtime tests](../tests/test_runtime.py) check Mirage profile inheritance,
both mock layouts and cancelled regrades. [Harbor tests](../tests/test_harbor.py)
check timeout overrides and workspace configuration round trips. Harbor now
clears both reward files before parsing evidence so a failed regrade cannot
reuse a prior score.
