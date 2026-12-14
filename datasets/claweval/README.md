---
license: mit
configs:
  - config_name: default
    data_files:
      - split: test
        path: index.jsonl
---

# Claw-Eval

The release contains 14 Claw-Eval tasks with deterministic upstream graders and [task-specific evidence checks](../../vfs-bench-2/datasets/claweval/graders/review.ts), including eight Pinbench workflows. Each trial starts the local Mirage services declared by its task. The upstream command descriptions and fixture data come from the pinned [Claw-Eval source](https://github.com/claw-eval/claw-eval/tree/5680b8b11ff2ee5dd2b07b89086a29a5c5c984d7).

Use `from vfsbench import ClawEval` and select tasks with `ClawEval().get_tasks()`. The Python and Harbor runners use the same verifier. Agents see the public task workspace and its CLIs. The controller grades observed tool calls, final replies and mock state. Untouched trials can earn partial credit under the original rubric. When a job is enabled, disabled or rescheduled, the local scheduler updates its stored next run using its cron expression, the seeded timezone and the Mirage Kit clock.

All 14 packaged reference agents earned 1 through the Python API and through Harbor. The original no-op scores range from 0 to 0.288. These controls use local services and the recorded shell observations.

```sh
vfsbench run claweval --task T042_scheduled_task_management shell -c 'scheduler list-jobs'
vfsbench-harbor export claweval --output claw-job
cd claw-job
harbor run -c job.json -a oracle
```

The first start can build the pinned runtime with Git, pnpm and Cargo. A prepared v2 runtime can be selected with `VFSBENCH_CLAWEVAL_ROOT`.

Rebuild with `python scripts/datasets/claweval/export.py`. The reference scripts and the prior Harbor scores are documented in the [v2 release](../../vfs-bench-2/datasets/claweval/README.md#oracles-and-results).
