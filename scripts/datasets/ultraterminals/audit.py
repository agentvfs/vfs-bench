import argparse
import asyncio
import json
import shlex
import subprocess
from contextlib import ExitStack
from pathlib import Path
from tempfile import TemporaryDirectory

from vfsbench import UltraTerminals


def audit_formulas():
    import openpyxl
    from vfsbench.suites._ultraterminals_verify import load_workbook

    formulas = {
        "=SUM((1,2)": "#VALUE!",
        "=SUM((A1,1)": "#VALUE!",
        "=SUM((A1,A1)": 6,
        "=SUM((A1:A1, A1:A1),1": 7,
        "=SUM(1,2": 3,
    }
    with TemporaryDirectory() as directory, ExitStack() as resources:
        root = Path(directory)
        source = root / "formulas.xlsx"
        book = openpyxl.Workbook()
        book.active.append([3])
        for formula in formulas:
            book.active.append([formula])
        book.save(source)
        book.close()
        subprocess.run([
            "soffice", "--headless", "--convert-to", "xlsx", "--outdir",
            str(root / "calc"),
            str(source)
        ],
                       check=True,
                       capture_output=True,
                       timeout=60)
        calc = openpyxl.load_workbook(root / "calc" / source.name,
                                      data_only=True)
        resources.callback(calc.close)
        model = load_workbook(source, directory, resources=resources)
        for i, (formula, expected) in enumerate(formulas.items(), 2):
            cell = f"A{i}"
            native = calc.active[cell].value
            actual = model["Sheet"][cell].value
            print(
                json.dumps(dict(formula=formula, calc=native,
                                formulon=actual)))
            if native != expected or actual != native:
                raise ValueError(f"{formula} differs from Calc or its control")


def reversed_write(task):
    seed = json.loads(task.file("inputs/world.json").read_bytes())
    target = json.loads(task.file("verifier/target.json").read_bytes())
    for app, records in seed.items():
        for key, fields in records.items():
            final = target[app].get(key, {})
            for field, value in fields.items():
                if isinstance(value, str) and final.get(field) == value:
                    # A final-state-only check cannot see this temporary edit.
                    return "\n".join(
                        shlex.join([
                            "apps", "update", app, key,
                            json.dumps({field: text})
                        ]) for text in (value + "-changed", value))
    raise ValueError(f"{task.id}: no unchanged text field")


async def audit(task):
    reference = task.file("solution/solve.sh").read_text().rstrip()
    partial, last = reference.rsplit("\n", 1)
    if not last.startswith("python3 /workspace/inputs/apps.py "):
        raise ValueError(f"{task.id}: unexpected last command")
    cases = {
        "reference": reference,
        "missing_write": partial,
        "restored_write": reference + "\n" + reversed_write(task),
    }
    row = {"id": task.id}
    for name, script in cases.items():
        async with task.start() as trial:
            result = await trial.exec(script)
            if result.return_code:
                raise RuntimeError(f"{task.id}: {result.stderr}")
            verdict = await trial.verify()
            if verdict.reward != int(name == "reference"):
                raise ValueError(f"{task.id} {name}: {verdict.reward}")
            row[name] = verdict.reward
            if not verdict.reward:
                row[name + "_reason"] = verdict.details["detail"]
    return row


async def main():
    for task in UltraTerminals(local_files_only=True):
        if task.metadata["pool"] == "business_automation":
            print(json.dumps(await audit(task)), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--formulas",
        action="store_true",
        help="Compare synthetic grouping cases with headless Calc")
    if parser.parse_args().formulas:
        audit_formulas()
    else:
        asyncio.run(main())
