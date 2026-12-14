---
license: mit
configs:
- config_name: default
  data_files:
  - split: test
    path: index.jsonl
---

# AutomationBench for vfsbench

This release contains all 600 tasks from Zapier's AutomationBench v1.0.6. Each catalog row gives the task ID, upstream name, instruction and manifest path. Starting a task loads its tool catalog and seeded world. Grading loads its private rubric and reads the simulated apps' current state. [Upstream revision](https://github.com/zapier/AutomationBench/tree/4a8e1061254004d9dac807054eed33fad7d1ff14)

The Python wheel carries the v2 service handlers and Monty grader. Each trial has a private snapshot. The controller shares a bounded pool of stateless Node workers across trials. The task's `api` CLI routes URLs to the seeded apps. An API key, Docker and a microsandbox are unnecessary for the default configuration.

```sh
vfsbench run automationbench --task finance-invoice-email-extract shell -c "api search '{\"query\":\"inbox messages\",\"top_k\":1}'"
vfsbench-harbor export automationbench --task finance-invoice-email-extract --output ./automation-job
```

```python
from vfsbench import AutomationBench

async with AutomationBench()["finance-invoice-email-extract"].start() as trial:
    result = await trial.exec("""api search '{"query":"inbox messages","top_k":1}'""")
    grade = await trial.verify()
```

The current release uses Mirage’s MCP-to-CLI adapter. Each subcommand takes one JSON object. For `api fetch`, `params` and `body` are JSON-encoded strings inside that object. To reproduce flag-based runs, pass `TrialConfig(suite_options={"cli_format": "flags"})` to `task.start`, or set `cli_format = "flags"` under `[suite_options]` in the trial TOML. Older release manifests without a CLI format use flags by default.

The default reward is upstream partial credit. Pass `TrialConfig(suite_options={"rubric": "reviewed"})` to select the [reviewed score](../../docs/automationbench-review.md). Both modes retain all individual assertion results. Reviewed mode also stores both upstream metrics under `details["upstream"]`. The task's instructions, `/SKILL.md` and `api fetch --help` describe the available commands.

The exporter reads the 600 prepared v2 tasks. From the repository root, run `uv run --project vfs-bench-2/datasets/automationbench python -I vfs-bench-2/datasets/automationbench/download.py`, then `python scripts/datasets/automationbench/export.py --check`. Omit `--check` to regenerate the release.
