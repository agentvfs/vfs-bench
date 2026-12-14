# AutomationBench 1.5

The [pinned Zapier release](https://github.com/zapier/AutomationBench/tree/fb615e8bbc888babc155908e20d8d0279b8521c8) supplies 30 public workflows, five per domain. The 600 tasks and eleven example solutions from 1.0.6 have been retired. The public set excludes the simple exercises and the private leaderboard tasks.

## Prepare and run

After [Mirage setup](../../README.md#setup), run from `vfs-bench-2/`. The locked environment supplies Python, Pydantic and time-machine to the local simulator.

```sh
ab=datasets/automationbench
uv sync --locked --project "$ab"
uv run --locked --project "$ab" python -I "$ab/download.py"
uv run --locked --project "$ab" python -I "$ab/convert.py" --check
uv run --locked --project "$ab" python -I "$ab/graders/build_manifest.py" --check
uv run --project formats/harbor harbor run -c "$ab/harbor/job.yaml" -a nop -n 4
```

`download.py` builds the local fixtures and private inputs from the included source. It accepts individual task slugs. The no-op job checks startup and grading. A fresh world should earn zero on every task.

Harbor exposes Zapier’s four API tools through a flag-based shell command.

```sh
api get-current-time
api search --query "inbox messages" --top-k 3
api fetch --method GET --url https://gmail.googleapis.com/gmail/v1/users/me/messages --params '{"maxResults":3}'
api base64-encode --text Hello
```

The [root Python adapter](../../../datasets/automationbench/README.md) also offers a single JSON argument per command and per-trial HTTP routes. Standalone Harbor uses the CLI and disables public network access.

## What runs

- [convert.py](convert.py) reads the 30 literal public task builders. It preserves both prompts and derives schemas from Zapier’s API tool signatures. The first build requires no Hugging Face dataset or model client.
- [engine.py](graders/engine.py) initializes the connected services and protected rows, binds the scenario clock and seeds generated record IDs. The simulator stores the connected world and private evidence separately. A write to a protected row is still visible after the original value is restored.
- The [Mirage fake](mocks/automationbench/fake.ts) stores both documents in each run’s database. A reused Python worker receives a snapshot per call. The worker environment excludes model credentials. Zapier’s optional ChatGPT service returns its offline fallback.
- The [verifier](graders/verifier.py) checks the task hash and freezes the two documents. The [grader](graders/index.ts) sends that state to the same Python engine and writes `reward_details.json`. Audited partial credit is the reward. The artifact includes the binary pass, changed assertions, review flags and both original Zapier metrics under `upstream`.

## Source and checks

[graders/reference](graders/reference/) contains 485 unchanged files from Zapier, including the [license and API schema notice](graders/reference/LICENSE). The selection consists of `LICENSE`, the package initializer, runner, task contract, tool wrapper, utilities, schema, tools, rubric and domains except `simple`. The source digest in [build_manifest.py](graders/build_manifest.py) covers the sorted path-to-SHA-256 mapping.

Run `python datasets/automationbench/graders/build_manifest.py --check-release` to compare the tracked root release with these pins before building local inputs. Run `node --test datasets/automationbench/tests/worker.test.ts` for the worker and grading tests. See the [review](../../../docs/automationbench-review.md) for the task-by-task results and measured concurrency.
