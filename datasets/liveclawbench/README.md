---
license: mit
configs:
- config_name: default
  data_files:
  - split: test
    path: index.jsonl
---

# LiveClawBench for vfsbench

This release includes the 70 vfs-bench-2 LiveClawBench tasks with deterministic graders. The five tasks that use a model judge are `corpus-file-injection`, `noise-filtering`, `incremental-update-ctp`, `vendor-due-diligence-brief` and `pre-meeting-research-brief`. Each released task has a reference script and a per-task Mirage workspace. [Upstream tasks](https://github.com/Mosi-AI/LiveClawBench/tree/303dc77ea8d8b6c5b6fc561348b24d13f0c4e448/tasks)

Starting a task seeds a private run for each simulated service it needs. Mirage routes the service addresses to that run. Trials in a process share service processes and keep separate fixtures, state and ports. Closing a trial drops its runs. The verifier grades the resulting records, files and, for tasks that require them, the agent's messages. Python callers can supply the final reply with `trial.record_result(AgentResult(final_answer=reply))`. Harbor supplies its agent trajectory when available.

```python
from vfsbench import LiveClawBench

task = LiveClawBench()["weather-aqi-report"]
async with task.start() as trial:
    print(task.instruction)
    print((await trial.exec("cat /VFS.md")).stdout)
```

```sh
vfsbench run liveclawbench --task weather-aqi-report shell -c 'cat /VFS.md'
vfsbench-harbor export liveclawbench --output ./liveclaw-job
harbor run -c ./liveclaw-job/job.json -a oracle
```

Install Microsandbox for the Python guest. The first start uses a prepared v2 checkout if one is available alongside the installed source. Otherwise it uses Git, pnpm, Bun and the Rust toolchain to install the pinned mock runtime in the vfsbench cache. Later starts reuse the installation. An operator can supply a prepared v2 directory using `VFSBENCH_LIVECLAW_ROOT` or `[suite_options].liveclaw_root` in a trial configuration. Grading runs locally without model credentials.

All 70 Harbor reference scores and all 70 untouched scores matched v2. The reference for `interview-slot-verify` earns 0.3, and the other 69 earn 1. Six untouched tasks receive partial credit from the seeded state. One flight reference transfers its final trajectory from the Python guest using the Mirage shell so Harbor can collect it. Regenerate the manifests, content-addressed assets and trusted task hashes with `python scripts/datasets/liveclawbench/export.py`. Pass `--check` to verify them. [Reference scores per task](../../vfs-bench-2/datasets/liveclawbench/README.md)
