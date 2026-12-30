"""WideSearch-Verified: each kept English task with the audit's edits applied.

``graders/verified/edits/<ws_en_id>.json`` holds one task's edits (instruction
text, dropped columns, grading changes, deleted rows, gold corrections and
authored rows). ``build`` applies them to upstream's task and gold table and
fails on any edit that does not match the upstream text exactly once, so an
edit can never silently miss. convert.py writes the result as task
``ws_verified_<nnn>`` and as ``graders/verified/data/`` (upstream's data
layout: ``widesearch.jsonl`` and ``widesearch_gold/<id>.csv``), which
grade.py reads for those tasks. Upstream's tasks and files are unchanged.
"""
import csv
import io
import json
from pathlib import Path

EDITS = Path(__file__).resolve().parent / "graders" / "verified" / "edits"


def norm_column(col: str) -> str:
    return col.strip().lower().replace(" ", "")


def verified_name(name: str) -> str:
    return "ws_verified_" + name.removeprefix("ws_en_")


QUOTES = str.maketrans({
    "\u2019": "'",
    "\u2018": "'",
    "\u201c": '"',
    "\u201d": '"'
})


def _cell(v) -> str:
    return " ".join(str(v).translate(QUOTES).split()).lower()


def _col(header: list[str], name: str, where: str) -> str:
    """The gold header a column name means (headers carry stray spaces)."""
    hits = [h for h in header if norm_column(h) == norm_column(name)]
    if len(hits) != 1:
        raise ValueError(
            f"{where}: column {name!r} matches {len(hits)} gold headers")
    return hits[0]


def _match(row: dict, match: dict) -> bool:
    return all(_cell(row[c]) == _cell(v) for c, v in match.items())


def _fragments(key: str) -> list[str]:
    """The parts of an audit row key ("A | B", "date (name, x)")."""
    parts = key.replace("(", "|").replace(")", "|").split("|")
    return [
        p.strip().strip(",").strip() for p in parts
        if p.strip().strip(",").strip()
    ]


def _matches(row: dict, key: str) -> bool:
    cells = [_cell(v) for v in row.values()]
    return all(any(_cell(f) in c for c in cells) for f in _fragments(key))


def _find(rows: list[dict], key, where: str, column=None, old=None) -> int:
    """The one row an edit names: by ``match`` (exact cells; ``nth`` picks
    among identical rows) or by the audit's free-text ``key``; for a
    correction, also whose cell is ``old``."""
    if isinstance(key, dict):
        hits = [i for i, r in enumerate(rows) if _match(r, key["match"])]
        if column is not None:
            hits = [i for i in hits if _cell(rows[i][column]) == _cell(old)]
        if "nth" in key:
            hits = hits[key["nth"]:key["nth"] + 1]
        if len(hits) != 1:
            raise ValueError(
                f"{where}: match {key['match']} finds {len(hits)} rows")
        return hits[0]
    hits = [i for i, r in enumerate(rows) if _matches(r, key)]
    if column is not None:
        same = [i for i in hits if _cell(rows[i][column]) == _cell(old)]
        if not same and len(hits) == 1:
            raise ValueError(f"{where}: row {key!r} has {column}="
                             f"{rows[hits[0]][column]!r}, not {old!r}")
        hits = same
    if len(hits) > 1:  # a key part shared by rows: prefer whole-cell matches
        whole = [
            i for i in hits if all(
                any(_cell(f) == _cell(v) for v in rows[i].values())
                for f in _fragments(key))
        ]
        hits = whole or hits
    if len(hits) != 1:
        raise ValueError(f"{where}: key {key!r} matches {len(hits)} rows")
    return hits[0]


def _replace_once(text: str, old: str, new: str, where: str) -> str:
    n = text.count(old)
    if n != 1:
        raise ValueError(
            f"{where}: instruction text {old[:70]!r} occurs {n} times")
    return text.replace(old, new)


# What a column's grading change may say. "old" is for the reader.
GRADING_KEYS = {
    "old", "new", "note", "remove", "preprocess", "metric", "criterion"
}


def check_grading(name: str, col: str, change: dict) -> None:
    """Refuse a grading change that build would not carry out in full."""
    unknown = set(change) - GRADING_KEYS
    if unknown:
        raise ValueError(
            f"{name}: grading change for {col!r} has unknown {unknown}")


def load_edits(name: str) -> dict | None:
    path = EDITS / f"{name}.json"
    return json.loads(path.read_text(
        encoding="utf-8")) if path.exists() else None


def build(task: dict, gold_csv: Path, edits: dict) -> tuple[dict, str]:
    """(the edited task, as a widesearch.jsonl item; its gold table as CSV)."""
    name = task["instance_id"]
    query = task["query"]
    for change in edits["instruction_changes"]:
        query = _replace_once(query, change["old"], change["new"], name)

    evaluation = json.loads(task["evaluation"])
    pipeline = evaluation["eval_pipeline"]
    dropped = {norm_column(c["column"]) for c in edits["columns_dropped"]}
    renamed = {}
    for col, change in (edits["grading_changes"] or {}).items():
        check_grading(name, col, change)
        if col == "_unique_columns":
            if evaluation["unique_columns"] != change["old"]:
                raise ValueError(f"{name}: unique_columns are "
                                 f"{evaluation['unique_columns']}")
            evaluation["unique_columns"] = change["new"]
            continue
        if change.get("remove"):
            dropped.add(col)
            continue
        note = change.get("note", "")
        if note.startswith("replaces "):
            renamed[note.split()[1]] = col
        elif col not in pipeline:
            raise ValueError(
                f"{name}: grading change for unknown column {col!r}")
        pipeline[col] = {
            k: change[k]
            for k in ("preprocess", "metric", "criterion") if k in change
        }
    for old, new in renamed.items():
        evaluation["required"][evaluation["required"].index(old)] = new
        pipeline.pop(old)
    for col in sorted(dropped):
        if col not in evaluation["required"]:
            raise ValueError(f"{name}: dropped column {col!r} is not required")
        if col in evaluation["unique_columns"]:
            raise ValueError(f"{name}: dropped column {col!r} is a key")
        evaluation["required"].remove(col)
        pipeline.pop(col, None)

    if edits.get("evaluation_override"):  # a swap that changes the columns
        evaluation = dict(edits["evaluation_override"])

    with gold_csv.open(encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        header, rows = list(reader.fieldnames), list(reader)

    if edits.get("replace_gold"):
        header = edits["replace_gold"]["header"]
        rows = [dict(zip(header, r)) for r in edits["replace_gold"]["rows"]]
    else:
        for key in edits["rows_deleted"]:
            if isinstance(key, dict):
                key = {
                    **key, "match": {
                        _col(header, c, name): v
                        for c, v in key["match"].items()
                    }
                }
            del rows[_find(rows, key, f"{name} delete")]
        for fix in edits["gold_corrections"]:
            col = _col(header, fix["column"], name)
            key = fix.get("row") or fix["key"]
            if isinstance(key, dict):
                key = {
                    **key, "match": {
                        _col(header, c, name): v
                        for c, v in key["match"].items()
                    }
                }
            rows[_find(rows, key, f"{name} fix", col,
                       fix["old"])][col] = fix["new"]
        for added in edits["added_rows"]:
            row = {_col(header, c, name): v for c, v in added["row"].items()}
            if len(row) != len(header):
                raise ValueError(
                    f"{name}: an added row has {len(row)} of {len(header)} "
                    "columns")
            rows.append(row)

    have = {norm_column(h) for h in header}
    missing = [c for c in evaluation["required"] if c not in have]
    if missing:
        raise ValueError(
            f"{name}: required columns {missing} not in gold {sorted(have)}")
    if renamed and not edits.get("replace_gold"):
        raise ValueError(
            f"{name}: a replaced column needs its cells re-authored "
            "(replace_gold)")
    keys = [
        tuple(
            _cell(r[h]) for h in header
            if norm_column(h) in evaluation["unique_columns"]) for r in rows
    ]
    if len(set(keys)) != len(keys) and not edits.get("allow_duplicate_keys"):
        raise ValueError(f"{name}: duplicate key rows after edits")

    out = io.StringIO()
    writer = csv.DictWriter(out, fieldnames=header, lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    item = {
        **task, "instance_id": verified_name(name),
        "query": query,
        "evaluation": json.dumps(evaluation, ensure_ascii=False)
    }
    return item, out.getvalue()


if __name__ == "__main__":  # dry run: every task's edits, no files written
    import sys
    data = Path(
        __file__).resolve().parents[2] / "state" / "widesearch" / "data"
    tasks = {
        json.loads(line)["instance_id"]: json.loads(line)
        for line in (data / "widesearch.jsonl").open(encoding="utf-8")
        if line.strip()
    }
    bad = 0
    for path in sorted(EDITS.glob("ws_en_*.json")):
        name = path.stem
        edits = load_edits(name)
        if edits.get("pending"):
            print("PENDING", name, "|",
                  " ; ".join(x[:90] for x in edits["pending"]))
        try:
            build(tasks[name], data / "widesearch_gold" / f"{name}.csv", edits)
        except (ValueError, KeyError, StopIteration) as e:
            if edits.get("pending"):
                print("  (fails until authored)", e)
            else:
                bad += 1
                print("FAIL", e)
    print(bad, "failed")
    sys.exit(1 if bad else 0)
