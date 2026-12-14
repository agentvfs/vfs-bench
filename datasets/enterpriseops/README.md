---
license: apache-2.0
pretty_name: EnterpriseOps-Gym for vfsbench
tags:
  - tool-use
  - servicenow
---

# EnterpriseOps-Gym

This release contains all 649 tasks from the upstream oracle split at revision `c8e538eae8a6205294f0a86675fefdc1fac408f6`. The release uses the original policies, customer requests and selected MCP tools. Fixture and grading corrections are documented below. [Upstream dataset](https://huggingface.co/datasets/ServiceNow-AI/EnterpriseOps-Gym) · [Original scoring issues](https://github.com/agentvfs/vfs-bench/blob/main/vfs-bench-2/datasets/enterpriseops/README.md#oracle)

## Domains and runtime

| Domain | Tasks | Local simulator |
| --- | ---: | --- |
| Customer Service Management | 103 | Bundled Mirage Kit / SQLite |
| IT Service Management | 103 | Upstream ITSM image |
| Human Resources | 102 | Upstream HR image |
| Calendar | 61 | Upstream Calendar image |
| Drive | 64 | Upstream Drive image |
| Email | 67 | Upstream Email image |
| Teams | 61 | Upstream Teams image |
| Hybrid | 88 | The images selected by each task |

Install `vfsbench[enterpriseops]` and start Docker to run the 546 additional workflows. Use `[t for t in EnterpriseOps().get_tasks() if t.metadata["domain"] == "calendar"]` to select a domain without starting services. At trial start the controller resolves the pinned domain Parquet and shared 14 MB seed archive, starts only the task's simulators and seeds the original user context. The agent workspace runs the Mirage shell and Monty Python in process by default. Docker runs the backing services in separate Linux/amd64 containers with networking disabled. Only the controller can call the private SQL endpoint. The Mirage shell exposes the selected MCP tools as commands. Trial teardown removes the containers and their volumes. These trials have the same lifetime as their workspace. Server snapshot and clone operations are available for the bundled CSM server.

All 2,936 released SQL checks for these 546 rows ran on the original seeded simulators. Every untouched task scored zero. A mail settings task earned 1 after its POP and IMAP settings were changed through the CLI while a concurrent untouched trial earned 0. Upstream supplies these rows without reference solutions. Two Teams rows name tools absent from the pinned image. Following upstream's filter, their CLIs expose the selected tools the image actually serves. [Tool inventory exceptions](../../scripts/datasets/enterpriseops/unavailable-tools.json)

Three original conversion corrections address invalid upstream SQL. Two hybrid tasks (IDs ending in `cd2083a8` and `8e21a82f`) direct ITSM checks to Drive or Email. The corrected grader runs the same SQL on ITSM. For the ITSM task ending in `47076c15`, the upstream repository supplies two revised checks. The Hub version repeats those checks and refers to a nonexistent column in the last copy. All three publish `upstream_reward` and `upstream_checks` in the verification details. [Revised ITSM task](https://github.com/ServiceNow/EnterpriseOps-Gym/blob/271f2c357f763376997dfd16807fcde2474ae41b/data/revised/itsm/task_20251212_172511_458_e6427839_47076c15.json)

### Corrections verified against the native services

The 546 Docker-backed tasks use Mirage’s shifted system clock. The shell, Python and the native mock processes share the task timestamp. The controller installs a checksum-pinned Debian libfaketime package into each private trial container. It is downloaded once to the source cache. Two scheduling requests were exported after their target meetings. The tasks ending in `7e32b59a` and `5ae689d9` start on 2025-12-03 and 2026-01-02 UTC respectively.

| Task ID suffix | Fixture or verifier correction |
| --- | --- |
| `61f5be29` | Authenticate as Bob from the seed. Check the meeting in Pacific time and its event-specific 20-minute popup. |
| `f931fd42` | Use the member of the original seed archive containing the request’s ITSM principal, employee, offering and knowledge article. |
| `eef6d2ed` | Read Calendar ACL grantees from their scope records and check each role. |
| `1a174d84` | Check the requested calendar access and meeting. The upstream grader also requires two unrequested attendees. |
| `eef4d0c4` | Accept a sender-only Gmail filter with unrelated fields absent or empty as well as the upstream wildcard representation. |
| `8da0c6a5`, `b353b16a` | Check the reported Drive storage usage and inventory count or review period using the seeded values. The original checks require a particular English phrase. |
| `7cb6254a` | Check the recipient, subject and labels on the same sent message. |

The grader retains every SQL predicate, including predicates with the same label, except for the task-specific corrections documented here. Integer SQL results can match integer expectations exported as decimal strings. Verification details expose `initially_passing_checks` and `newly_passing_checks`; the reward still requires every release check to pass. When the grading rules differ, `upstream_reward` and `upstream_checks` report the original grader on the same state.

The private Email simulator decodes raw MIME on send and accepts sparse filters through its authenticated REST endpoint. The Teams adapter reads back a committed townhall if the pinned service fails to serialize its response. The CLI reports explicit tool and service failures through its exit status.

## Run a CSM task

From a repository checkout with `vfsbench` installed, the first task onboards Apex Industries and records a support case. Each trial owns a seeded SQLite database behind the bundled ServiceNow mock. Mirage exposes the task's selected tools as `sn-csm-server` commands. The shell and Python workspace use the in-process runtime by default.

For the OpenAI Agents SDK, pass `trial.instructions` as the agent's instructions and `task.instruction` as the user input to `Runner.run`. The former includes the original CSM policy, the scenario date and the workspace guide. The latter is the upstream customer request. `task.system_prompt` exposes the original policy on its own. Harbor 0.25 passes one instruction string to its agent, so its export places the policy before a labeled customer request.

Mirage starts the shell clock and the Kit mock clock at the same task epoch. The shell advances with elapsed time. The mock advances one second each time it generates a timestamp and saves its tick count in a snapshot. Apex uses November 19, 2025, the date in the request. Wayne Enterprises uses December 31, 2025, so “next year” means the 2026 coverage period in the upstream checks. Other tasks start at the timestamp in the task ID.

```python
from vfsbench import EnterpriseOps

task = EnterpriseOps()["task_20251125_152842_063_b393a327_9622ac64"]
async with task.start() as trial:
    lookup = await trial.exec("""sn-csm-server find-product '{"name":"NGINX Plus"}'""")
    print(lookup.stdout)
    grade = await trial.verify()
    print(grade.reward, grade.details["checks"])
```

```sh
vfsbench run enterpriseops --task task_20251125_152842_063_b393a327_9622ac64 shell -c 'sn-csm-server find-product --help'
vfsbench-harbor export enterpriseops --task task_20251125_152842_063_b393a327_9622ac64 --output csm-job
cd csm-job
harbor run -c job.json -a oracle
```

## CSM verification and reference solutions

The controller runs the task's fixed SQL checks against its final mock database. The reward is 1 when every check passes. The grader can run entirely locally. Agent workspaces contain the selected CLI, the task workspace and scratch space. Harbor receives a separate reference script for its oracle agent. The port's authors wrote the reference solutions and checked them against the upstream simulator.

All 103 reference solutions pass. All 103 untouched databases score zero. For `a40b1f4e`, the policy forbids reopening a closed case. The mock must return the closed state of CS-0001213 during a lookup. No alert or change is appropriate.

The [outcome rules](../../vfs-bench-2/datasets/enterpriseops/graders/outcomes.json) add 54 checks on 47 workflows to the 516 release checks. For tasks requesting notifications, the local policy allows only the requested case, address and type combinations. It checks successful deliveries after the last seeded notification (733 in all 18 databases). Incident and article checks use topic patterns unless the user specifies exact text. An active Jira case requires its response and resolution SLA links. The checks are conservative and can miss a valid paraphrase or disallow a plausible extra recipient.

Run `python -m scripts.datasets.enterpriseops.audit` for the blank attempts, references and 94 altered solutions. The grading details include the original result under `upstream` whenever the checks differ.

### Corrections for nine CSM tasks

| Task ID suffix | Correction | Reference checks passed, corrected / original |
| --- | --- | --- |
| `41d2e871`, `905701cb`, `5a03bf03`, `4e203caa`, `0a1e4085`, `7f40ee66` | Use integer expected values for the 29 SQL count comparisons. The queries and the upstream type-strict comparator are preserved. | 29 of 29 / 0 of 29 |
| `1b29acb9` (Globex) | Replace 44 repeated and conflicting checks with seven checks covering the original open cases, the primary contact change, deactivation of both contact and portal user, one new handover case, and its notification. | 7 of 7 / 32 of 44 |
| `87a5a87c` (Acme) | Check the triage group's five other open cases separately from incoming case 53. The separate assignment check verifies its transfer. | 4 of 4 / 3 of 4 |
| `f075229a` (Klein) | Check the new community case and its running response SLA. The customer prefers initial registration, and the original server supports a running SLA in that state. The corrected reference leaves the case new. The eight checks exclude pre-existing cases, including case 1212 with the same description. | 8 of 8 / 8 of 9 |

`grade.reward` and `grade.details["checks"]` use the release verifier. On these nine tasks, `grade.details["upstream"]` contains the original reward, counts and per-check outcomes for the same final state. Harbor records these details in the trial’s `vfsbench.json`. The task manifest identifies the original verifier asset under `upstream_verifiers`. To reproduce the earlier 94-task selection, select tasks whose manifest omits that field.

Two source requests leave inputs implicit. In the Tomcat task (`41d2e871`), case creation requires a channel and the verifier expects `web`, but the customer supplies no channel. In the Simon contract task (`4e203caa`), the customer asks for “mid-November” and the verifier expects the 15th. The workspace date for that task is January 21, 2026, after the requested November 2025 contract start.

## Release layout and reproduction

`index.jsonl` catalogs the tasks. CSM manifests link content-addressed assets for the selected tools, SQL seed, verifier and oracle. Other manifests identify the domain Parquet and seed archive by SHA-256. Shared seeds are stored once. The folder can be uploaded as one Hugging Face dataset. Use `load_dataset("owner/repo", revision=...)` for a published copy.

Generate the pinned inputs using the v2 EnterpriseOps downloader. The exporter reads the original message roles from Parquet and requires PyArrow and PyYAML. Before rebuilding the worker, follow the [V2 setup](../../vfs-bench-2/README.md#setup) through `pnpm setup:mocks` to stage the compatible Prisma mock sources. Run the following commands from the repository root.

```sh
python scripts/datasets/enterpriseops/export.py --check
sh scripts/datasets/enterpriseops/build.sh
python scripts/datasets/enterpriseops/replay.py --jobs 8
```

Omit `--check` to regenerate the release. The build uses esbuild 0.27.7 from the V2 lockfile to bundle the ServiceNow mock, SQL schema and grading rules. Install the root package with its `harbor` extra to run the Harbor example.
