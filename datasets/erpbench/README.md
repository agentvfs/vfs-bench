---
license: cc-by-4.0
configs:
- config_name: default
  data_files:
  - split: test
    path: index.jsonl
---

# ERPBench-100 for vfsbench

ERPBench-100 by Blobfish AI contains 100 synthetic ERP tasks in ten workflow families. This release preserves the upstream prompts and records the original score alongside the reviewed reward. The task index loads first. Starting a trial fetches its world and tool schemas, and verification loads its rubric. [Upstream revision](https://github.com/blobfishai/erp-agent-simulation/tree/5bdf458165fee71f6a7965ea30ca33dfbbce1332)

Each trial gets its own SQLite world in the bundled mock server. Oracle Fusion, Gmail, Drive, Sheets, Slack and the ERPBench task commands share that world. Mirage exposes four read-only mounts at `/gmail`, `/drive`, `/sheets` and `/slack`. The Gmail and Slack mounts reuse directory listings within each shell command or Python VFS call. The next operation sees drafts, channels and posts created or updated in the mock. The six CLIs accept JSON objects. Use `/SKILL.md` for commands and `/VFS.md` for paths.

Run `erpbench get-current-task` for the public answer schema, decision options, register columns and handoff requirements. The trial supplies its task ID to the mock for reads and writes.

```python
from vfsbench import ERPBench

async with ERPBench()["erpbench-001"].start() as trial:
    result = await trial.exec("erpbench get-current-task")
    print(result.stdout)
    grade = await trial.verify()
```

```sh
vfsbench run erpbench --task erpbench-001 shell -c 'ls /drive'
vfsbench-harbor export erpbench --output ./erp-job
harbor run -c ./erp-job/job.json
```

The host-side verifier checks ERP records, the structured submission, and the sequence of visible reads and writes. An untouched trial scores 0.03 for keeping its changes within scope. The upstream policy named `noop` also reads the task contract and earns 0.04.

For a mount read, the mock records its position in the service trace and the text that identifies the returned record. The verifier checks for that text in the output of the shell command or file operation that triggered the read. With the OpenAI Agents SDK shell transcript recorded on the trial, it also checks what the model received after output truncation. Other adapters are graded at the workspace return boundary. Mirage observer events are retained for diagnostics.

The original conversion matched every upstream rubric check for all 700 task-policy pairs. The current submission check also binds the required `primary_record` and `decision_status` to the decision. Changing either after a correct workflow reduces 1 to 0.97. The three points belong to the submission component. Inspect `upstream_score` and `submission_matches` for the difference. A separate untouched run on each of the 100 tasks scored 0.03. The 100 reference workflows also earned full credit through Harbor.

To reproduce the release, populate `vfs-bench-2/state/erpbench` with the v2 downloader and run `python scripts/datasets/erpbench/export.py --check`. The shipped worker bundles the v2 mock handlers and grader.

To rebuild the worker, follow the [V2 setup](../../vfs-bench-2/README.md#setup) through `pnpm setup:mocks` to stage the compatible Prisma mock sources. From the repository root, run `sh scripts/datasets/erpbench/build.sh` with the V2 lockfile’s esbuild 0.27.7. To compare individual rubric checks for all seven reference policies, run `python scripts/datasets/erpbench/replay.py --source vfs-bench-2/state/erpbench/src`.
