# VFS-Bench benchmark changes

Apply these rules when adding or changing tasks, fixtures, simulators, settings,
graders or runners. For V1, also follow [its local instructions](vfs-bench-1/AGENTS.md).

Start with the pinned task instruction, seed, policy and upstream evaluator.
Write down what a correct result must achieve and what must remain unchanged.
Keep upstream files intact and implement local corrections separately. Document
any ambiguity in the task before encoding a stricter interpretation.

## Regression tests for each affected task

Automate the following checks. Shared tests can cover multiple tasks.
Keep the inputs fixed and change one consequential property at a time.

1. **Untouched seed.** Grade a fresh workspace and an empty reply. Neither
   should earn an undeserved pass. When policy requires inaction, test how the
   agent establishes that the policy applies.
2. **Known-good outcome.** Replay a correct solution in a fresh trial. Check
   the saved result and expected score. A failing example alone cannot show
   that the task is solvable.
3. **Valid alternative.** Accept equivalent answers where the instruction
   allows them, such as reordered columns with their headers or an equivalent
   timestamp. Avoid requiring the reference solution's exact steps or wording.
4. **Plausible mistake.** Change a recipient, amount, unit, ID or status.
   Assert that the affected criterion fails and full credit is lost. Try a
   keyword list or a negated claim. Bind the actor, target, content and
   outcome to the same record.
5. **Unwanted side effects.** Test a correct result accompanied by an extra
   delivery, a protected write or a change to an unrelated record. Enforce
   the task's stated constraints even if the primary deliverable is correct.
6. **Final state and history.** Check actual contents and final values. Test
   an update followed by a reversal. Use history for required procedures and
   constraints that must hold throughout a run.
7. **Repeatable grading.** Regrade identical evidence with a fixed clock,
   settings and recorded judge responses. Compare scores and reasons. Check
   individual criteria against the verdict. Measure live judge variation separately.
8. **Infrastructure failures.** Distinguish unavailable providers, missing
   fixtures, timeouts and malformed judge output from agent mistakes. A failed
   regrade must never reuse a previous reward.
9. **Trial isolation.** Mutate one of two concurrent trials. Confirm that the
   other trial and a fresh reset still match the seed. Clean up workers and
   state after cancellation.
10. **Comparable scores.** When correcting a rubric, retain the upstream and
    audited results on the same evidence. Report partial credit, constraint
    violations and full completion separately. Test the actual pass threshold
    and check whether duplicate or already satisfied conditions inflate credit.

## Verification and reporting

- Check task bindings, service schemas, fixture hashes, clock, timeouts and
  dependency pins. Regenerate derived files with the suite's builder.
- Check prompts, examples and agent-visible files for leaked answers. Keep
  reference solutions, private grader inputs and rewards out of observations.
  Use held-out fixture variations before claiming generalization.
- From the repository root, run `python -m scripts.datasets.audit --jsonl`
  for Python releases and the affected tests under `python -m pytest tests`.
  The inventory check alone cannot establish solvability.
- For V2 changes, run `pnpm typecheck` and `pnpm test` in `vfs-bench-2/`.
  Replay the same cases through each affected adapter, including Harbor and
  the packaged Python wheel where applicable.
- Use the [AutomationBench checks](docs/automationbench-review.md) and
  [other suite replays](docs/suite-verification.md#reproduce-the-checks).
  GAIA2 and JobBench have separate Node audits. Consult the
  [reward hacking examples](docs/reward-hacking.md) when designing new cases.
- For worker or snapshot changes, compare repeated concurrent batches on
  the same workload. Record concurrency, elapsed time, peak process-tree RSS
  and workers remaining after shutdown.
- Record behavior changes in [CHANGELOG.md](CHANGELOG.md) with **Benchmark name**,
  **Task name**, **Correct** and **Reason**. Cite the specific instruction,
  fixture value or failing check. Add **Example** and **Reference** when useful.
- Report what passed, failed, was skipped or used a stub. Name missing
  dependencies and untested paths. Distinguish task counts from test cases.
