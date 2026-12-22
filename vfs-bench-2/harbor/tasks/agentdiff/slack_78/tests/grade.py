"""Grade one Agent-Diff trial with upstream's evaluator, in the verifier's VM.

    python3 /tests/grade.py

Each Agent-Diff task's ``tests/grade.py`` is this file (written by
``harbor/agentdiff.py``). It runs where ``MicrosandboxVerifier`` runs a test,
with what the task's ``mirage.yaml`` gives that VM: upstream's evaluation
engine at its pinned commit (``/opt/agentdiff/evaluationEngine``), the
package its DSL compiler imports, jsonschema, built for the VM's Linux
(``/opt/agentdiff/site``, ``agentdiff.py --site``), and the run's SQLite
(``/var/lib/mock-data/agentdiff_<service>/agentdiff_<service>.db``).

Upstream evaluates a run (``evaluate_run``) by diffing the environment's
schema against the snapshot taken when the run started (``Differ``), then
compiling the task's expected output (``DSLCompiler``) and running its
assertions on the diff (``AssertionEngine``). Here the snapshot is the
run's ``<table>_snapshot_before`` tables, which the fake copies when it
seeds the run, and the diff is ``Differ.get_diff``'s, row for row: for
each of upstream's tables, by primary key, the rows the run added, the
rows it removed, and each row any column of which is distinct, with its
before and after, every value as psycopg2 reads it from Postgres (a
timestamp a ``datetime``, JSONB its value, ``bytea`` ``"<binary_data>"``,
as ``_sanitize_row`` leaves it). The compiler and the engine are
upstream's, unchanged.

The one divergence is the pre-Harbor port's (``agentdiff/README.md``): Box
rows' ``path`` column, which upstream added after the tasks' assertions
were written and which every move changes, joins the ignored fields, as
``path_collection`` already is.

``reward.json`` gets upstream's assertion-weighted score, the share of
assertions that pass (its leaderboard's per-service score);
``reward_details.json`` the evaluation as ``evaluate_run`` stores it:
``passed`` (upstream's pass/fail), ``score``, ``failures`` and the diff.
"""
import importlib.util
import json
import sqlite3
import sys
from datetime import date, datetime
from decimal import Decimal
from pathlib import Path

ENGINE = Path("/opt/agentdiff/evaluationEngine")
SITE = Path("/opt/agentdiff/site")
TESTS = Path(__file__).resolve().parent
VERIFIER = Path("/logs/verifier")
# Columns the evaluator ignores here besides the task's own (above).
IGNORED = {"box": ["path"]}


def module(name):
    """One of the engine's modules, loaded by its file: the package's
    ``__init__`` imports the differ, which needs SQLAlchemy and Postgres."""
    spec = importlib.util.spec_from_file_location(f"agentdiff_{name}",
                                                  ENGINE / f"{name}.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def value(kind, raw):
    """A stored value as psycopg2 reads the column back, sanitized as the
    differ sanitizes it."""
    if raw is None:
        return None
    if kind == "bool":
        return bool(raw)
    if kind in ("datetime", "datetimetz"):
        return datetime.fromisoformat(raw)
    if kind == "date":
        return date.fromisoformat(raw)
    if kind in ("json", "array"):
        return json.loads(raw)
    if kind == "bytes":
        return "<binary_data>"
    if kind == "decimal":
        return Decimal(raw)
    if kind == "float":
        return float(raw)
    return raw


def diff(db, schema):
    """``Differ.get_diff``: inserts, updates and deletes, table by table."""
    inserts, updates, deletes = [], [], []
    for table, cols in schema["tables"].items():
        names = [c["name"] for c in cols]
        kinds = {c["name"]: c["kind"] for c in cols}
        pk = [c["name"] for c in cols if c.get("pk")]
        if not pk:
            continue

        def rows(name):
            out = {}
            quoted = ", ".join(f'"{n}"' for n in names)
            for r in db.execute(f'SELECT {quoted} FROM "{name}"'):
                row = dict(zip(names, r))
                out[tuple(row[k] for k in pk)] = row
            return out

        before = rows(f"{table}_snapshot_before")
        after = rows(table)

        def py(row):
            out = {n: value(kinds[n], row[n]) for n in names}
            return out

        for key, row in after.items():
            if key not in before:
                inserts.append({**py(row), "__table__": table})
        for key, row in after.items():
            old = before.get(key)
            if old is None:
                continue
            a, b = py(row), py(old)
            # IS DISTINCT FROM, column by column; a content column compared
            # as stored.
            if any((row[n] != old[n]) if kinds[n] == "bytes" else a[n] != b[n]
                   for n in names):
                updates.append({"__table__": table, "after": a, "before": b})
        for key, row in before.items():
            if key not in after:
                deletes.append({**py(row), "__table__": table})
    return {"inserts": inserts, "updates": updates, "deletes": deletes}


def jsonable(value):
    """``model_dump(mode="json")`` of the diff, for the details file."""
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    if isinstance(value, Decimal):
        return str(value)
    if isinstance(value, dict):
        return {k: jsonable(v) for k, v in value.items()}
    if isinstance(value, list):
        return [jsonable(v) for v in value]
    return value


def main():
    sys.path.insert(0, str(SITE))
    schema = json.loads((TESTS / "schema.json").read_text())
    service = schema["service"]
    spec = json.loads((TESTS / "expected.json").read_text())
    extra = IGNORED.get(service, [])
    if extra:
        ignore = dict(spec.get("ignore_fields") or {})
        ignore["global"] = [*(ignore.get("global") or []), *extra]
        spec["ignore_fields"] = ignore
    db_path = Path(f"/var/lib/mock-data/agentdiff_{service}/"
                   f"agentdiff_{service}.db")
    VERIFIER.mkdir(parents=True, exist_ok=True)
    found = None
    try:
        db = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
        try:
            found = diff(db, schema)
        finally:
            db.close()
        compiled = module("compiler").DSLCompiler().compile(spec)
        evaluation = module("assertion").AssertionEngine(compiled).evaluate(
            found)
    except Exception as exc:  # as evaluate_run reports one
        evaluation = {
            "passed":
            False,
            "score": {
                "passed": 0,
                "total": 0,
                "percent": 0.0
            },
            "failures": [
                "Runtime error during evaluation: "
                f"{exc.__class__.__name__}: {exc}"
            ],
        }
    if found is not None:
        evaluation.setdefault("diff", jsonable(found))
    reward = evaluation["score"]["percent"] / 100.0
    (VERIFIER / "reward.json").write_text(json.dumps({"reward": reward}))
    (VERIFIER / "reward_details.json").write_text(
        json.dumps(evaluation, ensure_ascii=False, indent=1, default=str))
    for failure in evaluation.get("failures", []):
        print(f"[FAIL] {failure}")
    print(f"passed {evaluation['passed']}  score {evaluation['score']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
