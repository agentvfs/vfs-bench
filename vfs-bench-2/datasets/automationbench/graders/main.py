"""Entry point assembled after the generated rubric and model adapter."""
import json
from pathlib import Path

details = grade_snapshot(  # noqa: F821
    json.loads(Path("/input/task.json").read_text()),
    json.loads(Path("/input/state.json").read_text()))
Path("/output/reward_details.json").write_text(
    json.dumps(details, ensure_ascii=False))
print("partial_credit", details["partial_credit"])
