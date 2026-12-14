# EnterpriseOps-Gym

[ServiceNow/EnterpriseOps-Gym](https://github.com/ServiceNow/EnterpriseOps-Gym)
@ `271f2c3`, Apache-2.0, with its tasks from the Hugging Face dataset
[ServiceNow-AI/EnterpriseOps-Gym](https://huggingface.co/datasets/ServiceNow-AI/EnterpriseOps-Gym)
@ `c8e538e`. There are 649 public tasks over 7 MCP servers (calendar, CSM,
drive, email, HR, ITSM, Teams; 88 "hybrid" tasks use two). Every task is
graded by SQL checks on the servers' end state (`database_state`
verifiers), so no model judges anything.

Upstream's servers ship only as Docker images
(`shivakrishnareddyma225/enterpriseops-gym-mcp-<domain>`): compiled Python
for five, Python source for email and drive. Here each server is a kit fake
on Mirage's integ kit (`mocks/enterpriseops_<domain>/`), its tools ported
from what the image runs, and checked against the image.

Ported so far: **CSM** (`sn-csm-server`, 89 tools, 103 tasks).

## Fetch and run

From `vfs-bench-2/`:

```sh
uv run --project datasets/enterpriseops python -I datasets/enterpriseops/download.py
uv run --project datasets/enterpriseops python -I datasets/enterpriseops/convert.py --check
uv run --project formats/harbor harbor run -c datasets/enterpriseops/harbor/job.yaml -a oracle -n 103
```

`download.py` clones upstream into `state/enterpriseops/src`, unzips its seed
databases (`gym_dbs.zip`) into `state/enterpriseops/dbs`, and downloads the
dataset's task files into `state/enterpriseops/hf/<mode>/<domain>.parquet`.
`convert.py` writes the tasks from them, and the oracle job grades all 103
solutions at once.

This takes about 60 s, with no errors. Every trial gets its own run of the
shared fake, so the results are the same at any concurrency: 16, 32, 64 and
103 gave the same reward and verifier count for every task. Each trial has
its own Mirage daemon, and at most one per core boots at a time
(`VFSBENCH_DAEMON_BOOTS` changes that), so many trials do not starve each
other's startup.

Grading is Mirage-native. When the grader was ported, it agreed with
upstream's logic (in Python, over HTTP) on all 103 tasks.

## How it maps

| Upstream | Here |
|---|---|
| One Docker image per domain, an MCP server over SQLite | One kit fake per domain, its tools SQL on the run's SQLite (`mocks/enterpriseops/`) |
| `/api/seed-database` makes a database from the task's seed | The fake's `afterSeed` makes the run's file the same way: upstream's own CREATE TABLE statements (the fake's `schema.sql`), then the seed |
| The client lists the server's tools, keeps the task's `selected_tools` | One CLI per server with the task's selected tools, from the image's `tools/list` (`tools/<server>.json`): `sn-csm-server create-new-case --account-id 53 ...` |
| The task's `context` goes as headers on every call (`x-user-email`, tokens) | The CLI's config sends the same headers |
| `benchmark/verifier.py` runs each verifier's query on `/api/sql-runner` | The fake answers each query itself, with the runner's rules, in its private state view; `MirageVerifier` then does upstream's extraction and comparisons in a verifier-only Mirage workspace (`graders/index.ts`). No SQLite, Python or VM in grading. The trial passes when every verifier does, as upstream's `overall_success_rate` counts a run |
| The model gets the system prompt (the domain's policy) and the user prompt | `harbor/instruction.md` is the two, verbatim, then the tools |

## Cost

A server's fake is one Node process per Harbor job (56 MB for CSM), every
trial a run of its own: a 1.3 MB copy of its seeded database, made in
about 50 ms. A tool call takes about 4 ms. No Docker and no VM: all 103
CSM tasks ran 32 at a time in 57 s with `nop`, no errors, grading about 4 s
each.

## How the mocks were checked

When the CSM mock was made, it was run beside upstream's image (by digest):
both seeded from the same file, every call sent to both, each reply's text
and error flag compared, then every row of every table. Every CSM seed made
the same database on both sides.

## Divergences from upstream

- Mode: the tasks are upstream's `oracle` mode, each with exactly its
  selected tools. The `plus_<n>_tools` modes add distractor tools; they are
  not written yet.
- Clock: upstream's servers stamp rows with the wall clock. A trial's clock
  starts at the time in the task's id (`task_20251125_152842_...` is
  2025-11-25 15:28:42 UTC), a second per call.
- `CURRENT_TIMESTAMP` in a schema's defaults reads the run's clock.
- Three tasks' contexts have a key with a stray space (`' x-user-email'`),
  which upstream's client sends as a header no server reads. The space is
  dropped here, so those tasks call as the user they name.
- A validation error names the database by its seed's id
  (`db_1762254390925_u5icw4thh`); upstream names the random id its client
  made for the run.
- Upstream ships no reference solutions. Each task's `harbor/solution/solve.sh`
  is written here (`solutions/<task id>.json`, the calls in order, using
  only the task's tools and following its policy), and was checked the
  same way: the same replies and tables on upstream's image and the mock,
  and the task's verifiers run on both.

## Oracle

The standalone V2 verifier and the Python release apply the same nine CSM
corrections. All 103 solutions pass in a direct replay against the local CSM
fake. All 103 untouched seeds score zero. The pinned upstream checks alone
accept 94 solutions. For a revised task, `upstream_score` preserves the
original reward and `reward_details.json` includes the original checks.

| Task ID suffix | Why the check changed |
|---|---|
| `41d2e871`, `905701cb`, `5a03bf03`, `4e203caa`, `0a1e4085`, `7f40ee66` | SQLite returns integers from `COUNT(*)`. The pinned expectations used strings, so equal counts failed. Only these six tasks convert those expectations to integers. |
| `1b29acb9` (Globex) | Repeated checks required the handover case to be both new and resolved. The revised checks require a new case, seven reassigned open cases, the correct primary contact, the former contact and portal user deactivated, and a notification to Derek Blake. |
| `87a5a87c` (Acme) | The receiving group already had five open cases. Its load check now excludes incoming case 53. |
| `f075229a` (Klein) | The seed already contained a matching case. The checks now target cases created after the seed and keep the case new while starting the response timer. The solution no longer moves the case into active work. |

To check the pinned source hashes and regenerate the comparison with
[the shared corrections](../../../scripts/datasets/enterpriseops/corrections.py),
run the first command without `--check`. The second command uses the
release's SQL seeds, the V2 tools, Harbor's query order, and the native
verifier. It does not need an external database or a model.

```sh
# From vfs-bench-2/
python3 -I datasets/enterpriseops/graders/build_corrections.py --check
node --test datasets/enterpriseops/tests/review.test.ts
```

Two more tasks (`task_20260101_122222_300_ad5a67e3_3757206c`,
`task_20260102_172945_725_ad5a67e3_5480e26f`) need a case updated after
it was created. They pass here, where the clock moves a second a call,
and as a real agent's run would upstream, but a fast replay of their
solutions on upstream's image often fails them.
