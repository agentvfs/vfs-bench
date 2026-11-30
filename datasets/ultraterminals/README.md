---
license: cc-by-4.0
configs:
- config_name: default
  data_files:
  - split: train
    path: index.jsonl
---

# UltraTerminals business automation

This release contains the 210 tasks in the upstream `business_automation` pool. They cover ten workflow families. The upstream split is `train_automation` and carries the three-test quality label. Each catalog row preserves the original prompt. Open a task by ID because several tasks in a family share the same prompt. [UltraTerminals inventory](https://huggingface.co/datasets/harness-hub/UltraTerminals/tree/2ff5c40051bbc5bbc0f764a4e9ba45b466caabda) · [Original Harbor bundles](https://huggingface.co/datasets/harness-hub/automation-adapter-envs/tree/7e3c1fefe791bc43901d93fbd4a11d6d39d851b5)

```python
from vfsbench import UltraTerminals

task = UltraTerminals()["autom-commission-reconciliation-001"]
async with task.start() as trial:
    result = await trial.exec("python3 /workspace/inputs/apps.py apps")
    print(result.stdout)
```

```bash
vfsbench run ultraterminals --task autom-commission-reconciliation-001 shell -c 'python3 /workspace/inputs/apps.py list crm'
```

A trial exposes the public starting world and the original `apps.py` under `/workspace/inputs`. Mirage runs that client in process and runs other Python scripts with Monty. The client accepts the original positional arguments, writes successful actions to `/workspace/outputs/actions.jsonl`, and serializes concurrent commands within the trial. The private upstream verifier replays the submitted actions from its own initial world, checks for protected writes and compares the final records with the target. Harbor's reference agent uses the same client to replay the reference mutations. Argument errors retain the upstream help text and exit status. For record errors the adapter prints the Python exception type and message and omits the CPython stack trace.

The simulated applications, records, prompts, and reference mutations were created by harness-hub for automation-adapter-envs and are licensed under CC BY 4.0. This port adapts the execution environment and converts the reference mutations into shell invocations. [Upstream attribution](https://huggingface.co/datasets/harness-hub/automation-adapter-envs/blob/7e3c1fefe791bc43901d93fbd4a11d6d39d851b5/LICENSES.md) · [License](https://creativecommons.org/licenses/by/4.0/)
