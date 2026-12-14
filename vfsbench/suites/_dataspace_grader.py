import json
import runpy
import sys
from pathlib import Path
from types import SimpleNamespace


def load_grader(reference):
    review = reference.with_name("review.py")
    if not review.is_file():
        review = reference.parent.parent / "review.py"
    upstream = runpy.run_path(str(reference))
    merged = runpy.run_path(str(review), init_globals=upstream)
    return SimpleNamespace(**merged)


if __name__ == "__main__":
    source, directory, task = sys.argv[1:]
    root = Path(directory)
    grader = load_grader(Path(source))
    result = grader.reviewed_result(
        config=grader.load_task_config(root / "configs" / (task + ".json")),
        prediction_path=root / "predictions" / task / "prediction.csv",
        gold_path=root / "gold" / task / "gold.csv")
    (root / "result.json").write_text(json.dumps(result))
