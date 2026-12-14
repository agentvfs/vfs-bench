---
license: mit
configs:
- config_name: default
  data_files:
  - split: test
    path: index.jsonl
---

# AutomationBench 1.5 for vfsbench

This release contains [Zapier’s 30 public tasks](https://github.com/zapier/AutomationBench/tree/fb615e8bbc888babc155908e20d8d0279b8521c8), five each in finance, HR, marketing, operations, sales and support. They replace the earlier 600 tasks. Scores are specific to this public set. Zapier uses a separate private set for its leaderboard and excludes the 200 simple exercises from the benchmark.

Each row in `index.jsonl` links an instruction and task ID to a manifest. The manifest pins a simulated world, tool definitions and private grading inputs. The Python wheel includes Zapier’s API handlers and rubric. Trials run locally without a model key or Docker. Use a checkout or dataset snapshot containing this release with the matching package.

```sh
vfsbench run automationbench --task finance-budget-reallocation shell -c "api get-current-time '{}'"
vfsbench-harbor export automationbench --task finance-budget-reallocation --output ./automation-job
```

```python
from vfsbench import AutomationBench

async with AutomationBench()["finance-budget-reallocation"].start() as trial:
    result = await trial.exec("""api search '{"query":"inbox messages","top_k":1}'""")
    grade = await trial.verify()
    print(grade.reward, grade.details["review_flags"])
```

The default Mirage CLI takes one JSON object. Supply native objects for `params` and `body`, or an array for endpoints that request one. To use separate flags, pass `TrialConfig(suite_options={"cli_format": "flags"})`. The agent can read `/SKILL.md` for examples.

```sh
api fetch '{"method":"GET","url":"https://gmail.googleapis.com/gmail/v1/users/me/messages","params":{"maxResults":3}}'
api base64-encode '{"text":"Hello"}'
```

The default reward is audited `partial_credit`. Every scored assertion must pass for `task_completed_correctly`. See [the per-task results](../../docs/automationbench-review.md) for evidence rules and controls. `grade.details["upstream"]` preserves Zapier’s two original metrics. To reproduce the public rubric in Python, pass `TrialConfig(suite_options={"rubric": "upstream"})`. The former 1.0.6 `reviewed` option has been removed.

## Rebuild

Run these commands at the repository root. The pinned source and the public tasks are included. The first command prepares local Harbor inputs. Omit the final `--check` to rewrite the release.

```sh
ab=vfs-bench-2/datasets/automationbench
uv run --locked --project "$ab" python -I "$ab/download.py"
uv run --locked --project "$ab" python -I "$ab/graders/build_manifest.py" --check
python scripts/datasets/automationbench/export.py --check
```
