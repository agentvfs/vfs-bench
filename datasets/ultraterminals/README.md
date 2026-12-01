---
license: other
license_name: mixed-per-task
license_link: https://huggingface.co/datasets/harness-hub/automation-adapter-envs/blob/7e3c1fefe791bc43901d93fbd4a11d6d39d851b5/LICENSES.md
configs:
- config_name: default
  data_files:
  - split: train
    path: index.jsonl
---

# UltraTerminals for vfsbench

This catalog contains all **712** entries in the pinned UltraTerminals knowledge-work and business-automation inventory. The upstream task IDs, instructions, agent and verifier timeouts, and scoring rules are preserved. Each row includes its upstream split, source, workflow family, and license. [UltraTerminals inventory](https://huggingface.co/datasets/harness-hub/UltraTerminals/tree/2ff5c40051bbc5bbc0f764a4e9ba45b466caabda) · [Harbor bundles and original tasks](https://huggingface.co/datasets/harness-hub/automation-adapter-envs/tree/7e3c1fefe791bc43901d93fbd4a11d6d39d851b5)

| Pool | Upstream split | Tasks | Agent environment | Verification |
| --- | --- | ---: | --- | --- |
| Knowledge work | `train` | 502 | Documents, spreadsheets, PDFs and other inputs under `/workspace/inputs`. Mirage supplies `officecli`, `pdfinfo`, `pdftotext`, `jq` and `awk`. vfsbench registers `csv2json` for these tasks. | The original Python verifier checks files under `/workspace/outputs`. |
| Business automation | `train_automation` | 210 | Ten simulated workflows using the original `python3 /workspace/inputs/apps.py` command. | The private verifier replays the mutation log, rejects protected writes and compares the final records with the target. |

```python
from vfsbench import UltraTerminals

dataset = UltraTerminals()
knowledge = [t for t in dataset.get_tasks() if t.metadata["pool"] == "knowledge_work"]
task = dataset.get_task("bank-credit-quality-ccb-bwb-fsbc-2026h1")
print(task.instruction)
async with task.start() as trial:
    print((await trial.exec("ls /workspace/inputs")).stdout)
```

```bash
vfsbench run ultraterminals --task autom-commission-reconciliation-001 shell -c 'python3 /workspace/inputs/apps.py list crm'
vfsbench-harbor export ultraterminals --task bank-credit-quality-ccb-bwb-fsbc-2026h1 --output ./bank-job
```

Listing tasks and reading metadata requires only the catalog. The `family` field uses the upstream task kind when present and otherwise uses the lowercase source dataset name, such as `convfinqa` or `maud`. Knowledge-work prompts and assets are SHA-256-verified and fetched from the pinned Hugging Face bundle as needed. Starting a trial copies its public inputs. Verification resolves the task's private checks. Harbor export includes the selected tasks' reference files on the controller, and Harbor uploads them into a trial when the oracle agent runs.

The 110 spreadsheet graders recalculate submitted formulas with Formulon on the controller. From the repository root, initialize the Mirage submodule and install with `pip install ./vfs-bench-2/submodule/mirage/python '.[ultraterminals]'`. This extra also installs `python-docx` for the 54 tasks that check Word documents alongside spreadsheets. The other 392 knowledge tasks and all 210 business tasks use the base package. [Formulon](https://github.com/libraz/formulon)

The original grader still selects the cells, applies its tolerances and runs its scenario checks. The spreadsheet engine appears in the verification details. To reproduce the original Calc environment, install `soffice` on the controller and select it explicitly.

```python
from vfsbench import TrialConfig, UltraTerminals

task = UltraTerminals().get_task("srl-formulas-05bd2a1f3f72bb4d")
config = TrialConfig(suite_options={"spreadsheet_engine": "libreoffice"})
async with task.start(config=config) as trial:
    report = await trial.verify()
```

Knowledge verification streams the declared output files to private storage under the task's verifier timeout. A submission that exceeds 20 MiB in one file or 64 MiB across those files earns zero and the verification details identify the limit. Each controller event loop admits one expensive grader per reported CPU, up to four across suites. The default spreadsheet backend admits one spreadsheet grader per loop to limit peak memory during WebAssembly compilation. Literal-only workbooks use openpyxl directly. Other trials can continue executing while verification waits. On POSIX a cancelled UltraTerminals grader also stops its child processes.

The vfsbench `csv2json` command uses Python’s standard CSV parser on the controller. Agents can run `csv2json -n file.csv | jq -c .` in the virtual shell to read quoted CSV records as JSON with string values. The command name and newline-delimited flag also exist in D3. [D3 command source](https://github.com/d3/d3-dsv/blob/v3.0.1/bin/dsv2json.js)

Use `pdftotext file.pdf -` for PDF text. Use `officecli get book.xlsx / --depth 2` to inspect a workbook, `officecli set book.xlsx /Sheet1/A1 --prop value=42` to write a cell, and `officecli query report.docx paragraph` to read a document. These commands are available in the workspace without installing Python packages. The trial instructions and `/SKILL.md` describe this environment and name the selected spreadsheet grader. Harbor links to the same workspace guidance. The pinned upstream task text retains its original LibreOffice description.

The portable spreadsheet verifier can recover completed cells up to malformed worksheet XML and grade subsequent sheets. It reads leading decimal values in malformed numeric cells using Calc's convention. Recovery uses a verifier-private copy and supports damaged archives up to 64 MiB uncompressed. In the agent workspace a formula may display `#OCLI_NOTEVAL!` when OfficeCLI has no preview value.

Business trials register the same client as `apps` in Mirage. Run `apps` to list available apps, `apps list APP` to list records, and `apps get APP ID` to read a record. Both `apps` and `python3 /workspace/inputs/apps.py` read and write the same trial action log. The generated `/SKILL.md` documents the command. The business client accepts the original positional arguments and serializes concurrent commands in each trial. Argument errors retain the original help text and exit status. Record errors include the exception type and message and omit the CPython stack trace.

To reproduce the conversion, run `scripts/datasets/ultraterminals/export.py --inventory <inventory>/data/knowledge_work.jsonl --bundles <bundle-checkout> --check` with checkouts of the revisions linked above. To run the empty and reference controls through the installed package, use `python scripts/datasets/ultraterminals/replay.py`. It accepts repeated `--task` IDs, `--concurrency` and `--spreadsheet-engine {formulon,libreoffice}`.

The business workflows and their simulated records are licensed CC BY 4.0 by harness-hub. Knowledge-work tasks adapt financial QA, spreadsheet, contract, consulting and public-record sources under the terms recorded per row. The original publishers retain the rights to the documents in their tasks. This release changes the runtime and converts the business reference mutations to shell commands. [Source credits and license details](https://huggingface.co/datasets/harness-hub/automation-adapter-envs/blob/7e3c1fefe791bc43901d93fbd4a11d6d39d851b5/LICENSES.md)
