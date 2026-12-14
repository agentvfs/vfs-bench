import csv
import json
import runpy
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace

from vfsbench import DataSpace
from vfsbench.suites.dataspace import evaluator, references


def swap_last_two(row):
    return row[:-2] + row[-2:][::-1]


def changes_labeled_values(grader, table, config):
    headers = table.headers
    if (headers != tuple(c.gold_name for c in config.columns)
            or len(set(headers)) != len(headers) or not all(headers)):
        return False
    # Compare under the original headers, respecting numeric tolerances and
    # row ordering. Two columns can be identical even with different names.
    matrix = grader.precompute_prediction_columns(table, config)
    order = swap_last_two(tuple(range(len(headers))))
    swapped = grader.rows_for_permutation(matrix, order, len(table.rows))
    return swapped is None or not grader.relations_equal(
        grader.normalize_gold_rows(table, config),
        swapped,
        order_sensitive=config.order_sensitive)


def audit(task, grader, root):
    prediction = references(task, root)
    config = grader.load_task_config(root / "configs" /
                                     f"{task.upstream_id}.json")
    gold = root / "gold" / task.upstream_id / "gold.csv"
    table = grader.read_strict_csv(gold, participant_output=False)
    headers, rows = table.headers, table.rows

    def score(columns, records):
        with prediction.open("w", encoding="utf-8", newline="") as stream:
            writer = csv.writer(stream)
            writer.writerow(columns)
            writer.writerows(records)
        return grader.evaluate_task(config=config,
                                    prediction_path=prediction,
                                    gold_path=gold).score

    result = dict(id=task.id,
                  reference=score(headers, rows),
                  reordered_columns=None,
                  swapped_values=None,
                  duplicate_row=None,
                  missing_row=None)
    if rows:
        result["duplicate_row"] = score(headers, rows + rows[:1])
        result["missing_row"] = score(headers, rows[:-1])
    if len(headers) >= 2:
        result["reordered_columns"] = score(swap_last_two(headers),
                                            map(swap_last_two, rows))
        if changes_labeled_values(grader, table, config):
            result["swapped_values"] = score(headers, map(swap_last_two, rows))
    return result


def main():
    grader = SimpleNamespace(**runpy.run_path(str(evaluator())))
    for task in DataSpace(local_files_only=True):
        with TemporaryDirectory() as directory:
            print(json.dumps(audit(task, grader, Path(directory))))


if __name__ == "__main__":
    main()
