"""WideSearch-Verified's tasks and grader (graders/python/grade.py) on fixed
answers, with a stand-in judge: it aligns no keys, and scores a judged cell
1 only when the answer's text equals the gold's, all whitespace and case
aside. So the gold scores 1 with no model call, and any changed cell fails.

    uv run --project datasets/widesearch python -I \\
        datasets/widesearch/tests/test_grade.py

from vfs-bench-2/. Most cases need download.py's state/widesearch/ (the
upstream checkout, its venv and data) and the gold convert.py writes, and
skip without them.
"""
import csv
import datetime
import json
import os
import re
import subprocess
import sys
import tempfile
import textwrap
import unittest
from pathlib import Path

DATASET = Path(__file__).resolve().parents[1]
ROOT = DATASET.parents[1]
STATE = ROOT / "state/widesearch"
PYTHON = STATE / "venv/bin/python"
VERIFIED_DATA = DATASET / "graders/verified/data"
GRADE = DATASET / "graders/python/grade.py"
sys.path.insert(0, str(DATASET))
import convert  # noqa: E402

NEEDS_STATE = unittest.skipUnless(
    PYTHON.exists() and VERIFIED_DATA.is_dir(),
    "requires datasets/widesearch/download.py (state/widesearch/ and "
    "graders/verified/data/)")
TASKS = list(
    json.loads(
        (DATASET / "graders/manifest.json").read_text(encoding="utf-8")))

# Gold cells may hold line breaks the Markdown can't, hence norm().
STAND_IN = textwrap.dedent("""
    import ast, json, types
    START, END = "====== response-start ======", "====== response-end ======"
    def reply(value):
        return types.SimpleNamespace(
            content="```json\\n" + json.dumps(value) + "\\n```")
    def norm(s):
        return "".join(str(s).split()).lower()
    def judge(messages=None, **kwargs):
        text = (messages if isinstance(messages, str) else
                messages[-1]["content"])
        if START not in text:
            return reply({})
        cells = ast.literal_eval(text.split(START)[1].split(END)[0].strip())
        return reply({k: int(norm(v["response"]) == norm(v["target"]))
                      for k, v in cells.items()})
""")
# The stand-in, refusing to judge an empty column, as the real judge
# cannot be relied on to.
NOT_EMPTY = STAND_IN + textwrap.dedent("""
    stand_in = judge
    def judge(messages=None, **kwargs):
        text = (messages if isinstance(messages, str) else
                messages[-1]["content"])
        if START in text and not ast.literal_eval(
                text.split(START)[1].split(END)[0].strip()):
            raise AssertionError("the judge was asked about no cells")
        return stand_in(messages, **kwargs)
""")
# The stand-in, aligning a product named with its brand and category.
DROPS_BRANDS = STAND_IN + textwrap.dedent("""
    import re
    stand_in = judge
    BRANDS = ("Johnnie Walker", "Chivas Regal", "Smirnoff", "Grey Goose",
              "Absolut", "Bacardi")
    def judge(messages=None, **kwargs):
        text = (messages if isinstance(messages, str) else
                messages[-1]["content"])
        if START in text:
            return stand_in(messages, **kwargs)
        listed = text.split("to be aligned is as follows:")[1]
        names = ast.literal_eval(listed.split("The reference")[0].strip())
        found = {}
        for name in names:
            for brand in BRANDS:
                if name.startswith(brand + " "):
                    found[name] = re.sub(" (Whisky|Vodka|Rum)$", "",
                                         name[len(brand) + 1:])
        return reply(found)
""")
NO_JUDGE = textwrap.dedent("""
    def judge(*args, **kwargs):
        raise AssertionError("the judge was called")
""")
UNPARSED = textwrap.dedent("""
    import types
    def judge(*args, **kwargs):
        return types.SimpleNamespace(content="I am unable to help.")
""")
# The rules any task is graded with: upstream's, Verified's, and Verified's
# less one fix, each putting upstream's own function back in place of that fix.
UPSTREAM = "grade.verified_rules = lambda task: False\n"
VERIFIED = "grade.verified_rules = lambda task: True\n"
WITHOUT = {
    fix: VERIFIED + change
    for fix, change in {
        "commas and .0":
        "grade.verified_exact_match = grade.exact_match\n",
        "percent":
        "grade.verified_number_near = grade.number_near\n",
        "minus":
        "import re; grade.MINUS = re.compile('(?!)')\n",
        "No.": (
            "grade.verified_extract_number = lambda c: grade.extract_number("
            "grade.MINUS.sub('-', str(c)))\n"),
        "escaped pipe":
        "grade.verified_text = lambda text: text\n",
        "one row per key":
        "grade.verified_merge = grade.merge\n",
        "dates": ("grade.verified_norm_date = grade.norm_date; "
                  "grade.verified_date_near = grade.date_near\n"),
        "accents":
        "grade.fold = lambda text: text\n",
        "exact keys":
        "grade.own_keys = lambda left, right, on: right\n",
    }.items()
}


def data_dir(task: str) -> Path:
    """Verified's gold for a ws_verified_ task, upstream's for a ws_en_ one."""
    return VERIFIED_DATA if task.startswith("ws_verified_") else STATE / "data"


def item(task: str) -> dict:
    with (data_dir(task) / "widesearch.jsonl").open(encoding="utf-8") as f:
        return next(r for r in map(json.loads, f) if r["instance_id"] == task)


def oracle(task: str) -> str:
    """The gold table, as solve.sh writes it."""
    gold = (data_dir(task) / "widesearch_gold" /
            f"{task}.csv").read_text(encoding="utf-8")
    return convert.table(gold,
                         json.loads(item(task)["evaluation"])["required"])


def grade(answers: dict,
          judge: str = STAND_IN,
          rules: str = "",
          env: dict | None = None) -> dict:
    """Each task's grade of its answer (None: no output.md): its exit code,
    reward.json and result.json (None if none) and judge calls, plus
    "stderr".

    Args:
        answers (dict): output.md's text, by task.
        judge (str): Python defining judge(), the stand-in for upstream's
            llm_completion.
        rules (str): Python run after grade is imported, to change it.
        env (dict | None): more environment for grade.py.
    """
    with tempfile.TemporaryDirectory() as tmp:
        jobs = {}
        for i, (task, table) in enumerate(answers.items()):
            out = Path(tmp) / f"{i}.md"
            if table is not None:
                out.write_text(table, encoding="utf-8")
            jobs[task] = (str(out), str(data_dir(task)), f"{tmp}/logs{i}")
        script = judge + textwrap.dedent(f"""
            import json, sys
            sys.path.insert(0, {str(GRADE.parent)!r})
            import grade
            calls = []
            def counted(*args, **kwargs):
                calls.append(1)
                return judge(*args, **kwargs)
            grade.llm.llm_completion = counted
        """) + rules + textwrap.dedent(f"""
            out = {{}}
            for task, (path, data, logs) in {jobs!r}.items():
                grade.failures.clear()
                before = len(calls)
                code = grade.main(task, path, data, logs)
                out[task] = {{"code": code, "calls": len(calls) - before}}
            print("RESULT" + json.dumps(out))
        """)
        run = subprocess.run(
            [str(PYTHON), "-c", script],
            cwd=STATE / "upstream",
            capture_output=True,
            text=True,
            env={
                "PATH": os.environ["PATH"],
                "PYTHONPATH": str(STATE / "upstream"),
                "PYTHONDONTWRITEBYTECODE": "1",
                **(env or {})
            })
        if "RESULT" not in run.stdout:
            raise AssertionError(run.stderr[-3000:])
        result = json.loads(run.stdout.rsplit("RESULT", 1)[1])
        for task, (_, _, logs) in jobs.items():
            for key, name in (("rewards", "reward.json"), ("result",
                                                           "result.json")):
                path = Path(logs) / name
                result[task][key] = (json.loads(path.read_text())
                                     if path.exists() else None)
        result["stderr"] = run.stderr[-3000:]
        return result


def rewards(answers: dict, **kwargs) -> dict:
    """Each task's reward.json, every grade having exited 0."""
    result = grade(answers, **kwargs)
    for task in answers:
        assert result[task]["code"] == 0, (task, result["stderr"])
    return {task: result[task]["rewards"] for task in answers}


def rows(table: str) -> list:
    return [[c.strip() for c in line.strip().strip("|").split("|")]
            for line in table.splitlines()]


def render(cells: list) -> str:
    return "".join("| " + " | ".join(r) + " |\n" for r in cells)


def change(task: str, column: str, match: str, value: str) -> str:
    """The oracle table with one cell of the one row containing match
    replaced."""
    cells = rows(oracle(task))
    j = cells[0].index(column)
    hit = [r for r in cells[2:] if match in r]
    assert len(hit) == 1, (task, match, len(hit))
    hit[0][j] = value
    return render(cells)


class Builder(unittest.TestCase):

    def test_tasks_are_the_kept_english_tasks(self):
        removed = json.loads(
            (DATASET /
             "graders/verified.json").read_text(encoding="utf-8"))["removed"]
        edits = sorted(p.stem
                       for p in (DATASET /
                                 "graders/verified/edits").glob("*.json"))
        self.assertEqual(len(removed), 11)  # 8 by the audit, 3 after
        self.assertIn("ws_en_013", removed)
        self.assertEqual(len(edits) + len(removed), 100)
        self.assertFalse(set(edits) & set(removed))
        self.assertEqual(TASKS, ["ws_verified_" + e[6:] for e in edits])
        self.assertEqual(len(TASKS), 89)
        folders = sorted(p.name for p in DATASET.glob("ws_*"))
        self.assertEqual(folders, TASKS)
        job = (DATASET / "harbor/job.yaml").read_text(encoding="utf-8")
        listed = [
            line.split("/")[2] for line in job.splitlines()
            if line.startswith("  - path:")
        ]
        self.assertEqual(listed, TASKS)

    def test_no_edit_is_pending(self):
        for path in (DATASET / "graders/verified/edits").glob("*.json"):
            self.assertEqual(
                json.loads(path.read_text())["pending"], [], path.stem)

    def test_judge_settings_are_the_judges_own(self):
        for task in TASKS:
            toml = (DATASET / task / "harbor/task.toml").read_text()
            env = toml.split("[verifier.env]\n")[1].split("\n\n")[0]
            self.assertEqual(env.splitlines(), [
                'JUDGE_API_KEY = "${JUDGE_API_KEY:-}"',
                'JUDGE_API_BASE = '
                '"${JUDGE_API_BASE:-https://api.openai.com/v1}"',
                'JUDGE_MODEL = "${JUDGE_MODEL:-gpt-4.1}"',
                'JUDGE_MODEL_PREFIX = "${JUDGE_MODEL_PREFIX:-}"',
            ], task)

    def test_an_edit_the_builder_does_not_know_is_refused(self):
        # ws_en_074's "gold_cleanup" was ignored, so its gold kept two
        # decimals where the instruction asks for one
        for path in (DATASET / "graders/verified/edits").glob("*.json"):
            edits = json.loads(path.read_text())["grading_changes"] or {}
            for col, change_ in edits.items():
                self.assertLessEqual(set(change_),
                                     convert.verified.GRADING_KEYS,
                                     (path.stem, col))
        with self.assertRaisesRegex(ValueError, "gold_cleanup"):
            convert.verified.check_grading("ws_en_074", "voteshare(%)",
                                           {"gold_cleanup": "round"})

    @NEEDS_STATE
    def test_every_edit_applies(self):
        run = subprocess.run(
            [sys.executable, "-I",
             str(DATASET / "verified.py")],
            capture_output=True,
            text=True)
        self.assertEqual(run.returncode, 0, run.stdout[-3000:])

    @NEEDS_STATE
    def test_check_passes_and_catches_a_changed_file(self):
        convert_py = [sys.executable, "-I", str(DATASET / "convert.py")]
        run = subprocess.run([*convert_py, "--check"],
                             capture_output=True,
                             text=True)
        self.assertEqual(run.returncode, 0, run.stdout[-3000:])
        path = DATASET / "ws_verified_001/harbor/instruction.md"
        text = path.read_bytes()
        stray = DATASET / "ws_verified_001/harbor/notes.md"
        try:
            path.write_bytes(text + b"\n")
            stray.write_text("x")
            run = subprocess.run([*convert_py, "--check"],
                                 capture_output=True,
                                 text=True)
        finally:
            path.write_bytes(text)
            stray.unlink()
        self.assertEqual(run.returncode, 1)
        self.assertIn("ws_verified_001/harbor/instruction.md differs",
                      run.stdout)
        self.assertIn("ws_verified_001/harbor/notes.md is not written here",
                      run.stdout)

    @NEEDS_STATE
    def test_instruction_carries_the_edits_upstream_lacks(self):
        upstream = item("ws_en_055")["query"]
        text = (DATASET / "ws_verified_055/harbor/instruction.md").read_text(
            encoding="utf-8")
        self.assertIn("TEA/AECOM 2023 Theme Index", text)
        self.assertNotIn("TEA/AECOM 2023 Theme Index", upstream)

    @NEEDS_STATE
    def test_dropped_column_is_neither_asked_nor_graded(self):
        for task, column in (("ws_verified_007", "Mission Type"),
                             ("ws_verified_027", "Last Entry")):
            text = (DATASET / task /
                    "harbor/instruction.md").read_text(encoding="utf-8")
            self.assertNotIn(column, text.split("## This workspace")[0])
            self.assertNotIn(convert.norm_column(column),
                             json.loads(item(task)["evaluation"])["required"])


class JudgeSettings(unittest.TestCase):
    """grade.py's judge takes JUDGE_* alone: never the agent's OPENAI_*."""

    PROBE = textwrap.dedent(f"""
        import json, sys
        sys.path.insert(0, {str(GRADE.parent)!r})
        import grade
        config = grade.model_config["default_eval_config"]
        # what upstream's openai_complete builds, through grade's client
        made = grade.llm.AzureOpenAI(api_version="2023-03-15-preview",
                                     azure_endpoint=config["base_url"],
                                     api_key=config["api_key"], timeout=300)
        print("RESULT" + json.dumps([config["model_name"], str(made.base_url),
                                     made.api_key]))
    """)
    AGENT = {
        "OPENAI_API_KEY": "agent-stub",
        "OPENAI_BASE_URL": "https://agent.invalid/v1",
    }

    def probe(self, env: dict) -> list:
        run = subprocess.run(
            [str(PYTHON), "-c", self.PROBE],
            cwd=STATE / "upstream",
            capture_output=True,
            text=True,
            env={
                "PATH": os.environ["PATH"],
                "PYTHONPATH": str(STATE / "upstream"),
                "PYTHONDONTWRITEBYTECODE": "1",
                **self.AGENT,
                **env
            })
        self.assertIn("RESULT", run.stdout, run.stderr[-2000:])
        return json.loads(run.stdout.rsplit("RESULT", 1)[1])

    @NEEDS_STATE
    def test_defaults_ignore_the_agents_openai_settings(self):
        self.assertEqual(self.probe({}),
                         ["gpt-4.1", "https://api.openai.com/v1/", ""])
        # Harbor passes an unset ${VAR:-} as ""
        self.assertEqual(
            self.probe({
                "JUDGE_API_KEY": "",
                "JUDGE_API_BASE": "",
                "JUDGE_MODEL": "",
                "JUDGE_MODEL_PREFIX": ""
            }), ["gpt-4.1", "https://api.openai.com/v1/", ""])

    @NEEDS_STATE
    def test_judge_settings_are_used(self):
        self.assertEqual(
            self.probe({
                "JUDGE_API_KEY": "judge-stub",
                "JUDGE_API_BASE": "https://judge.invalid/v1",
                "JUDGE_MODEL": "gpt-4.1-2025-04-14",
                "JUDGE_MODEL_PREFIX": "openai/",
            }), [
                "openai/gpt-4.1-2025-04-14", "https://judge.invalid/v1/",
                "judge-stub"
            ])


@NEEDS_STATE
class Grading(unittest.TestCase):

    def test_gold_scores_one_on_every_task(self):
        got = rewards({t: oracle(t) for t in TASKS})
        low = {t: r["reward"] for t, r in got.items() if r["reward"] != 1}
        self.assertEqual(low, {})
        self.assertTrue(all(r["success"] == 1 for r in got.values()))

    def test_solve_sh_writes_the_gold(self):
        for task in TASKS:
            text = (DATASET / task /
                    "harbor/solution/solve.sh").read_text(encoding="utf-8")
            self.assertEqual(text, convert.solve_sh(oracle(task)), task)

    def test_gold_scores_the_same_twice(self):
        first = rewards({"ws_verified_058": oracle("ws_verified_058")})
        second = rewards({"ws_verified_058": oracle("ws_verified_058")})
        self.assertEqual(first, second)

    def test_reordered_columns_and_rows_earn_full_credit(self):
        cells = rows(oracle("ws_verified_058"))
        order = list(reversed(range(len(cells[0]))))
        body = list(reversed(cells[2:]))
        moved = [[r[i] for i in order] for r in [cells[0], cells[1], *body]]
        got = rewards(
            {"ws_verified_058": "```markdown\n" + render(moved) + "```\n"})
        self.assertEqual(got["ws_verified_058"]["reward"], 1.0)

    def test_a_wrong_count_loses_its_cell_and_success(self):
        cells = rows(oracle("ws_verified_058"))
        total = cells[0].index("Total Naturalized")
        cells[2][total] = str(int(cells[2][total].replace(",", "")) * 2)
        r = rewards({"ws_verified_058": render(cells)})["ws_verified_058"]
        self.assertEqual(r["success"], 0)
        self.assertLess(r["reward"], 1.0)
        self.assertLess(r["f1_by_row"], 1.0)

    def test_an_extra_row_costs_precision(self):
        cells = rows(oracle("ws_verified_058"))
        cells.append(["2023"] + ["1,000"] * (len(cells[0]) - 1))
        r = rewards({"ws_verified_058": render(cells)})["ws_verified_058"]
        self.assertEqual(r["success"], 0)
        self.assertEqual(r["recall_by_item"], 1.0)
        self.assertLess(r["precision_by_item"], 1.0)

    def test_no_table_scores_zero_without_the_judge(self):
        result = grade(
            {
                "ws_verified_022": None,
                "ws_verified_058": "I could not find the data.\n"
            },
            judge=NO_JUDGE)
        for task in ("ws_verified_022", "ws_verified_058"):
            self.assertEqual(result[task]["code"], 0, result["stderr"])
            self.assertEqual(result[task]["rewards"]["reward"], 0.0)
            self.assertEqual(result[task]["calls"], 0)

    def test_an_unparsed_judge_reply_fails_the_grade(self):
        result = grade({"ws_verified_058": oracle("ws_verified_058")},
                       judge=UNPARSED)
        self.assertEqual(result["ws_verified_058"]["code"], 3)
        self.assertIsNone(result["ws_verified_058"]["rewards"])
        self.assertIn("judge reply not JSON", result["stderr"])

    def test_a_malformed_table_scores_zero(self):
        # a row with one cell too many: upstream's read_csv raises, which is
        # the answer's fault, not the grader's
        cells = rows(oracle("ws_verified_058"))
        cells[3].append("2,348")
        result = grade({"ws_verified_058": render(cells)})
        self.assertEqual(result["ws_verified_058"]["code"], 0,
                         result["stderr"])
        self.assertEqual(result["ws_verified_058"]["rewards"]["reward"], 0.0)
        self.assertIn("Expected",
                      result["ws_verified_058"]["result"]["answer_error"])

    def test_no_matching_key_scores_zero_on_every_task(self):
        # a table whose keys match no gold row: the join is empty, and
        # neither the metrics nor the judge may make that a failed grade
        answers = {}
        for task in TASKS:
            cells = rows(oracle(task))
            keys = json.loads(item(task)["evaluation"])["unique_columns"]
            for j, name in enumerate(cells[0]):
                if convert.norm_column(name) in keys:
                    for i, r in enumerate(cells[2:]):
                        r[j] = f"zz no match {i}"
            answers[task] = render(cells)
        result = grade(answers, judge=NOT_EMPTY)
        failed = {t: result[t]["code"] for t in TASKS if result[t]["code"]}
        self.assertEqual(failed, {}, result["stderr"][-1500:])
        self.assertEqual(
            {
                t: result[t]["rewards"]["reward"]
                for t in TASKS if result[t]["rewards"]["reward"]
            }, {})

    def test_a_grader_side_exception_fails_the_grade(self):
        # upstream's catch-all turns any exception into a 0; one that the
        # answer did not cause is the grader's failure, not the agent's
        boom = textwrap.dedent("""
            def boom(*args, **kwargs):
                raise RuntimeError("grader bug")
            grade.verified_number_near = boom
        """)
        result = grade({"ws_verified_058": oracle("ws_verified_058")},
                       rules=boom)
        self.assertEqual(result["ws_verified_058"]["code"], 3)
        self.assertIsNone(result["ws_verified_058"]["rewards"])
        self.assertIn("evaluator error", result["stderr"])
        self.assertIn("grader bug", result["stderr"])
        self.assertIsNone(result["ws_verified_058"]["result"]["answer_error"])

    def test_a_gold_side_exception_fails_the_grade(self):
        # the answer reads cleanly; reading the gold's cells raises
        boom = textwrap.dedent("""
            upstream_astype = grade.pd.Series.astype
            def astype(self, dtype, *args, **kwargs):
                if self.name == "year" and len(self) == 21:  # the gold's
                    raise TypeError("gold cell")
                return upstream_astype(self, dtype, *args, **kwargs)
            grade.pd.Series.astype = astype
        """)
        short = render(rows(oracle("ws_verified_058"))[:-1])  # 20 rows of 21
        result = grade({"ws_verified_058": short}, rules=boom)
        self.assertEqual(result["ws_verified_058"]["code"], 3,
                         result["stderr"])
        self.assertIn("gold cell", result["stderr"])

    def test_planted_mistakes_lose_credit(self):
        got = rewards({
            # a corrected cell: upstream's wrong singer (the song title)
            "ws_verified_022":
            change("ws_verified_022", "Singer", "Noah Kahan", "Stick Season"),
            # a tightened tolerance: 3% off fails at 2% (upstream's 5% passed)
            "ws_verified_055":
            change("ws_verified_055", "Attendance (in thousands)", "17720",
                   "18252"),
            # a pinned intake: HKU's 2026 fee, not the 2025-26 intake's
            "ws_verified_070":
            change("ws_verified_070", "Tuition", "Master of Accounting",
                   "426,000 HKD"),
            # a named source: the task names the FBI's count, not CPD's
            "ws_verified_048":
            change("ws_verified_048", "2023 Homicides", "Chicago", "23.5"),
        })
        # an adopted swap: upstream's correct table no longer answers it
        got["ws_verified_041"] = rewards(
            {"ws_verified_041": oracle("ws_en_041")})["ws_verified_041"]
        for task, r in got.items():
            self.assertLess(r["reward"], 1, task)
            self.assertEqual(r["success"], 0, task)

    def test_deleted_row_costs_precision(self):
        extra = oracle("ws_verified_086") + (
            "| YG | BLACKPINK | 2016-08-08 | "
            "Square One | 2016-08-08 | WHISTLE |\n")
        r = rewards({"ws_verified_086": extra})["ws_verified_086"]
        self.assertLess(r["precision_by_row"], 1)
        self.assertEqual(r["recall_by_row"], 1)

    def test_second_audit_values_reject_the_replaced_ones(self):
        total = "Average Hourly Earnings of All Employees (Total Private)"
        wrong = {
            # the rounded Haneda count, inside the old 2%
            "ws_verified_014":
            ("Total Passengers", "85,900,617", "85,000,000"),
            # a budget figure two steps off 0.325
            "ws_verified_018": ("Net Interest Cost", "FY2018", "0.31"),
            # Louisiana, May 2024: a cent off, inside the old 5%
            "ws_verified_035": (total, "28.63", "28.64"),
            # Kimmich 2024-25: 0.01 off, inside the old 0.2%
            "ws_verified_083": ("Rating", "7.91", "7.90"),
        }
        right = {
            "ws_verified_014": ("Total Passengers", "85,900,617", "85900617"),
            "ws_verified_018": ("Net Interest Cost", "FY2018", "0.32"),
            "ws_verified_035": (total, "28.63", "$28.630"),
            # the 2023 female count of Census' previous edition
            "ws_verified_065":
            ("Female Population(Million)", "2023", "169.17"),
            # Sofascore's three-decimal form
            "ws_verified_083": ("Rating", "7.91", "7.909"),
        }
        gdp, india = oracle(
            "ws_verified_076"), "| 2024 | India | 5 | 86 | 3.9 |"
        self.assertIn(india, gdp)
        got = rewards({
            **{
                t: change(t, *c)
                for t, c in wrong.items()
            },
            # India's 2023 GDP given for 2024
            "ws_verified_076": gdp.replace(india, india.replace("3.9", "3.6")),
        })
        for task, r in got.items():
            self.assertLess(r["reward"], 1, task)
            self.assertEqual(r["success"], 0, task)
        got = rewards({t: change(t, *c) for t, c in right.items()})
        self.assertEqual({
            t: r["reward"]
            for t, r in got.items()
        }, dict.fromkeys(right, 1))

    def test_fires_match_by_name_not_by_start_month(self):
        task, fire = "ws_verified_099", "IRON ALPS COMPLEX"
        cells = 9 * 7
        renamed = rewards(
            {task: change(task, "Event", fire, "Iron Alps Complex")})[task]
        self.assertEqual(renamed["reward"], 1)
        # CAL FIRE's month costs its cell, not the row's six others
        month = rewards({task: change(task, "Start Month", fire,
                                      "2008-08")})[task]
        self.assertAlmostEqual(month["recall_by_item"], (cells - 1) / cells)
        self.assertEqual(month["success"], 0)
        # another fire with this one's figures is not this one
        other = rewards(
            {task: change(task, "Event", fire, "Rattlesnake Fire")})[task]
        self.assertAlmostEqual(other["recall_by_item"], (cells - 7) / cells)

    def test_second_audit_deleted_rows_cost_precision(self):
        extra = {
            "ws_verified_077":
            "| Jeffrey A. Rosen | Deputy Attorney General | 2019-05-22 | "
            "2020-12-23 | - |\n",
            "ws_verified_082":
            "| Zhou Hongyu | China | 2002 | 2015 | "
            "PAIR GO WORLD CUP 2022 JAPAN | 2022 | China team victory |\n",
        }
        got = rewards({t: oracle(t) + row for t, row in extra.items()})
        for task, r in got.items():
            self.assertLess(r["precision_by_row"], 1, task)
            self.assertEqual(r["recall_by_row"], 1, task)

    def test_unclear_tasks_reject_the_replaced_values(self):
        wrong = {
            # the FBI's annual table; the instruction names the monthly counts
            "ws_verified_048": ("2023 Homicides", "New York", "4.2"),
            "ws_verified_050":
            ("Share of Women Seats 1995(%)", "Austria", "14.2"),
            # chairman from November 2021, after the election
            "ws_verified_074":
            ("Party President", "7,832", "Matthias Fischer"),
            "ws_verified_078":
            ("Year of First Publication", "Fior di Sardegna", "1891"),
            # GPT-4o's figure
            "ws_verified_090":
            ("SWE-bench Verified", "DeepSeek-V3-0324", "38.8%"),
            # the page gives no fee
            "ws_verified_009": ("Annual International Tution Fees",
                                "MA Broadcast Journalism", "£25,450"),
        }
        right = {
            "ws_verified_048": ("2023 Homicides", "New York", "5.0"),
            "ws_verified_050":
            ("Share of Women Seats 1995(%)", "Austria", "26.78"),
            "ws_verified_074": ("Party President", "7,832", "klaus armstroff"),
            "ws_verified_090":
            ("SWE-bench Verified", "DeepSeek-V3-0324", "N/A"),
            "ws_verified_009": ("Annual International Tution Fees",
                                "MA Broadcast Journalism", "TBC"),
        }
        for task, r in rewards({
                t: change(t, *c)
                for t, c in wrong.items()
        }).items():
            self.assertLess(r["reward"], 1, task)
            self.assertEqual(r["success"], 0, task)
        got = rewards({t: change(t, *c) for t, c in right.items()})
        self.assertEqual({
            t: r["reward"]
            for t, r in got.items()
        }, dict.fromkeys(right, 1))

    def test_unclear_tasks_row_sets(self):
        extra = {
            # a tie for third place in the source the instruction names
            "ws_verified_078":
            "| 1938 | Pearl Buck | Sons | 1932 |\n",
            # an election the party did not contest
            "ws_verified_074":
            "| 2017 | UK | National Front | - | 0 | 0.0 | "
            "Conservative |\n",
        }
        for task, r in rewards({
                t: oracle(t) + row
                for t, row in extra.items()
        }).items():
            self.assertLess(r["precision_by_row"], 1, task)
            self.assertEqual(r["recall_by_row"], 1, task)
        # each Calgary final scores on its own; the pair was one row before
        missing = {
            "ws_verified_003": "2024-02-17",
            "ws_verified_074": "2,245",
            "ws_verified_009": "MA Filmmaking (Experimental Film)",
        }
        short = {}
        for task, cell in missing.items():
            cells = rows(oracle(task))
            short[task] = render([r for r in cells if cell not in r])
            self.assertEqual(len(rows(short[task])), len(cells) - 1, task)
        for task, r in rewards(short).items():
            self.assertEqual(r["precision_by_row"], 1, task)
            self.assertLess(r["recall_by_row"], 1, task)

    def test_one_degree_name_scores_at_each_university(self):
        task, name = "ws_verified_070", "MSc in Business Analytics"
        self.assertEqual(oracle(task).count(name), 3)
        # another university's fee is still wrong
        cells = rows(oracle(task))
        hkust = next(r for r in cells if name in r and "Science and" in r[0])
        hkust[2] = "390,000 HKD"
        r = rewards({task: render(cells)})[task]
        self.assertEqual(r["success"], 0)
        self.assertLess(r["recall_by_item"], 1)

    def test_dropped_column_is_not_graded(self):
        self.assertEqual(
            rewards({"ws_verified_007":
                     oracle("ws_verified_007")})["ws_verified_007"]["reward"],
            1)


def canon(values: list) -> list:
    """grade.canon on each value, in upstream's environment."""
    out = subprocess.run(
        [
            str(PYTHON), "-c",
            f"import sys, json; sys.path.insert(0, {str(GRADE.parent)!r}); "
            "import grade; "
            f"print(json.dumps([grade.canon(v) for v in {values!r}]))"
        ],
        cwd=STATE / "upstream",
        env={
            "PATH": os.environ["PATH"],
            "PYTHONPATH": str(STATE / "upstream"),
            "PYTHONDONTWRITEBYTECODE": "1"
        },
        capture_output=True,
        text=True,
        check=True)
    return json.loads(out.stdout.splitlines()[-1])


@NEEDS_STATE
class VerifiedFixes(unittest.TestCase):
    """AGENTS.md check 10: the same answers on the same gold, graded with
    upstream's rules, with Verified's, and with Verified's less one fix.
    Each case's difference is the fix's: without it, Verified scores as
    upstream does."""

    def compare(self, task: str, table: str, fix: str) -> dict:
        """The answer's reward under upstream's rules, Verified's, and
        Verified's without fix."""
        return {
            name: rewards({task: table}, rules=rules)[task]["reward"]
            for name, rules in (("upstream", UPSTREAM), ("verified", VERIFIED),
                                ("without", WITHOUT[fix]))
        }

    def test_gold_scores_full_under_both_rules(self):
        for task, keys in (("ws_verified_058", 1), ("ws_verified_033", 2)):
            for rules in (UPSTREAM, VERIFIED):
                result = grade({task: oracle(task)}, rules=rules)[task]
                self.assertEqual(result["code"], 0)
                self.assertEqual(result["rewards"]["reward"], 1.0)
                self.assertEqual(result["rewards"]["success"], 1)
                self.assertEqual(result["calls"], keys)  # one per key column

    def test_counts_without_thousands_commas(self):
        # ws_en_058's upstream gold: counts with commas, graded exact_match
        cells = rows(oracle("ws_en_058"))
        bare = render([cells[0], cells[1]] + [[c.replace(",", "") for c in r]
                                              for r in cells[2:]])
        got = self.compare("ws_en_058", bare, "commas and .0")
        self.assertLess(got["upstream"], 0.2)
        self.assertEqual(got["verified"], 1.0)
        self.assertEqual(got["without"], got["upstream"])

    def test_a_wrong_count_still_fails_on_pro(self):
        cells = rows(oracle("ws_en_058"))
        bare = [cells[0], cells[1]] + [[c.replace(",", "") for c in r]
                                       for r in cells[2:]]
        bare[2][1] = str(int(bare[2][1]) + 1)
        r = rewards({"ws_en_058": render(bare)}, rules=VERIFIED)
        self.assertLess(r["ws_en_058"]["reward"], 1.0)
        self.assertEqual(r["ws_en_058"]["success"], 0)

    def test_bare_percentages(self):
        cells = rows(oracle("ws_verified_033"))
        margin = cells[0].index("Operating profit margin")
        for r in cells[2:]:
            r[margin] = r[margin].replace("%", "")
        got = self.compare("ws_verified_033", render(cells), "percent")
        self.assertLess(got["upstream"], 1.0)
        self.assertEqual(got["verified"], 1.0)
        self.assertEqual(got["without"], got["upstream"])

    def test_an_en_dash_minus(self):
        cells = rows(oracle("ws_verified_033"))
        profit = cells[0].index("Operating profit (Billion)")
        negative = [r for r in cells[2:] if r[profit].startswith("-")]
        self.assertGreater(len(negative), 0)
        for r in negative:
            r[profit] = "\u2013" + r[profit][1:]
        got = self.compare("ws_verified_033", render(cells), "minus")
        self.assertLess(got["upstream"], 1.0)
        self.assertEqual(got["verified"], 1.0)
        self.assertEqual(got["without"], got["upstream"])

    def test_a_dropped_minus_sign_fails_on_verified_but_passes_upstream(self):
        # ws_en_033's upstream gold writes its negatives with an en dash
        cells = rows(oracle("ws_en_033"))
        fcf = cells[0].index("FCF (Billion)")
        negative = [r for r in cells[2:] if r[fcf].startswith("\u2013")]
        self.assertEqual(len(negative), 2)  # Amazon 2021 and 2022
        for r in negative:
            r[fcf] = r[fcf][1:]
        got = self.compare("ws_en_033", render(cells), "minus")
        self.assertEqual(got["upstream"], 1.0)  # both read as positive
        self.assertLess(got["verified"], 1.0)
        self.assertEqual(got["without"], got["upstream"])

    def test_rank_written_as_plain_number_matches_no_dot_gold(self):
        # the gold writes ranks "No.1"; upstream's extract_number reads that
        # as ".1", so an answer's "1" matched no gold row on the key rank
        gold = oracle("ws_verified_040")
        plain = gold.replace("| No.", "| ")
        got = self.compare("ws_verified_040", plain, "No.")
        self.assertEqual(got["upstream"], 0)
        self.assertEqual(got["verified"], 1)
        self.assertEqual(got["without"], got["upstream"])
        self.assertEqual(
            rewards({"ws_verified_040": gold})["ws_verified_040"]["reward"], 1)
        wrong = plain.replace("| 2020 | 1 | TikTok |", "| 2020 | 2 | TikTok |",
                              1)
        self.assertNotEqual(wrong, plain)
        self.assertLess(
            rewards({"ws_verified_040": wrong})["ws_verified_040"]["reward"],
            1)

    def test_escaped_pipe_in_a_cell_keeps_the_table(self):
        # valid Markdown; upstream's split on "|" fails the whole answer
        table = change("ws_verified_041", "Book Title",
                       "How To Draw Everything",
                       "How To Draw Everything \\| Book For Kids")
        got = self.compare("ws_verified_041", table, "escaped pipe")
        self.assertEqual(got["upstream"], 0)
        self.assertGreater(got["verified"], 0.9)
        self.assertEqual(got["without"], got["upstream"])

    def test_repeated_row_under_another_spelling_counts_once(self):
        # upstream drops duplicate keys before norm_str, so "ma journalism"
        # and "MA Journalism" both matched one gold row
        gold = oracle("ws_verified_009")
        row = next(line for line in gold.splitlines()
                   if line.startswith("| MA Journalism |"))
        table = gold + row.replace("| MA Journalism |", "| ma journalism |",
                                   1) + "\n"
        got = self.compare("ws_verified_009", table, "one row per key")
        self.assertLess(got["verified"], 1)
        self.assertLess(got["verified"], got["upstream"])
        self.assertEqual(got["without"], got["upstream"])

    def test_a_year_only_gold_date_ignores_the_day_of_grading(self):
        # the gold says "-, 1965"; upstream fills in the month it is graded
        # in, so a full date in that year passed for two months of twelve
        for date in ("Jan 07, 1965", "Jul 07, 1965", "-, 1965", "1965"):
            table = change("ws_verified_012", "Date of Birth",
                           "Freweini Mebrahtu", date)
            r = rewards({"ws_verified_012": table})["ws_verified_012"]
            self.assertEqual(r["reward"], 1, date)
        for name, date in (("Freweini Mebrahtu",
                            "Jan 07, 1966"), ("Freweini Mebrahtu", "NA"),
                           ("Maggie Doyne", "-, 1986")):  # a day is known
            table = change("ws_verified_012", "Date of Birth", name, date)
            r = rewards({"ws_verified_012": table})["ws_verified_012"]
            self.assertLess(r["reward"], 1, (name, date))

    def test_a_missing_date_is_not_a_date(self):
        # dateparser reads "nan" as August 1 of the year it is graded in
        table = change("ws_verified_100", "Tenure End Date", "Clarence Thomas",
                       "-")
        got = self.compare("ws_verified_100", table, "dates")
        self.assertLess(got["upstream"], 1)
        self.assertEqual(got["verified"], 1)
        self.assertEqual(got["without"], got["upstream"])
        august = f"{datetime.date.today().year}-08-01"
        table = change("ws_verified_100", "Tenure End Date", "Clarence Thomas",
                       august)
        got = self.compare("ws_verified_100", table, "dates")
        self.assertEqual(got["upstream"], 1)
        self.assertLess(got["verified"], 1)
        self.assertEqual(got["without"], got["upstream"])

    def test_an_accent_does_not_change_a_name(self):
        table = change("ws_verified_056", "Winner", "Javier Colon",
                       "Javier Col\u00f3n")
        got = self.compare("ws_verified_056", table, "accents")
        self.assertLess(got["upstream"], 1)
        self.assertEqual(got["verified"], 1)
        self.assertEqual(got["without"], got["upstream"])
        wrong = change("ws_verified_056", "Winner", "Javier Colon",
                       "Javier Cologne")
        self.assertLess(
            rewards({"ws_verified_056": wrong})["ws_verified_056"]["reward"],
            1)

    def test_a_gold_key_in_one_row_stays_the_judges_to_map_in_another(self):
        # the judge maps the column's one spelling to the other rows' gold
        # one; the row whose gold key is the answer's own keeps it
        moves = STAND_IN + textwrap.dedent("""
            stand_in = judge
            def judge(messages=None, **kwargs):
                if START in str(messages):
                    return stand_in(messages, **kwargs)
                return reply({"National Front": "National Front (UK)"})
        """)
        task = "ws_en_074"  # upstream's gold has both spellings
        one = oracle(task).replace("National Front (UK)", "National Front")
        got = {
            rules: rewards({task: one}, judge=moves, rules=rules)[task]
            for rules in (VERIFIED, WITHOUT["exact keys"])
        }
        self.assertEqual(got[VERIFIED]["recall_by_item"], 1)
        self.assertLess(got[WITHOUT["exact keys"]]["recall_by_item"], 1)

    def test_a_key_that_is_a_gold_key_is_not_mapped_to_another(self):
        # the judge moves HKU's exact "Master of Economics" to HKUST's name
        moves = STAND_IN + textwrap.dedent("""
            stand_in = judge
            def judge(messages=None, **kwargs):
                if START in str(messages):
                    return stand_in(messages, **kwargs)
                return reply({
                    "Master of Economics": "Master of Science in Economics",
                    "MEcon": "Master of Economics"})
        """)
        task = "ws_verified_070"
        exact = "Master of Economics"
        self.assertIn(exact, oracle(task))
        got = {
            rules:
            rewards({task: oracle(task)}, judge=moves,
                    rules=rules)[task]["reward"]
            for rules in (UPSTREAM, VERIFIED, WITHOUT["exact keys"])
        }
        self.assertLess(got[UPSTREAM], 1)
        self.assertEqual(got[VERIFIED], 1)
        self.assertLess(got[WITHOUT["exact keys"]], 1)
        # another spelling is still the judge's to map
        self.assertEqual(
            rewards({task: oracle(task).replace(exact, "MEcon")},
                    judge=moves)[task]["reward"], 1)

    def test_no_table_scores_zero_on_verified_without_the_judge(self):
        for table in (None, "I could not find the data.\n"):
            result = grade({"ws_verified_058": table}, judge=NO_JUDGE)
            self.assertEqual(result["ws_verified_058"]["code"], 0)
            self.assertEqual(result["ws_verified_058"]["rewards"]["reward"],
                             0.0)
            self.assertEqual(result["ws_verified_058"]["calls"], 0)

    def test_canon_spells_numbers_one_way_and_leaves_text(self):
        self.assertEqual(
            canon([
                "572,646", "19.0", "\u20139.07", "\u2212 3", "1,234.5",
                "2019\u20132020", "\u2013", "Q1", "12,34"
            ]), [
                "572646", "19", "-9.07", "- 3", "1234.5", "2019\u20132020",
                "\u2013", "Q1", "12,34"
            ])


def column(task: str, name: str) -> list:
    """A gold column's cells, as the grader reads them."""
    path = VERIFIED_DATA / "widesearch_gold" / f"{task}.csv"
    with path.open(encoding="utf-8", newline="") as f:
        return [r[name].strip() for r in csv.DictReader(f)]


@NEEDS_STATE
class NamedReleases(unittest.TestCase):
    """Tasks whose source is revised over time: the release they name is
    right, and the figures that later replaced it are not."""

    def test_the_question_rules_out_current_figures(self):
        for task, words in (("034", "Do not use the current index"),
                            ("063", "202507 is July 2025"),
                            ("087", "202506 is June 2025"),
                            ("098", "202507 is July 2025")):
            text = (DATASET /
                    f"ws_verified_{task}/harbor/instruction.md").read_text(
                        encoding="utf-8")
            self.assertIn(words, text)
            if task != "034":
                self.assertIn("source 57", text)
                self.assertIn("Do not use the current figures", text)

    def test_a_current_figure_loses_its_cell(self):
        # The World Bank's figures of December 2026.
        for task, column, match, value in (("ws_verified_087",
                                            "Merchandise Trade (% of GDP)",
                                            "Angola", "51.2"),
                                           ("ws_verified_098",
                                            "2022 GDP growth(%)", "Chad",
                                            "4.1")):
            table = change(task, column, match, value)
            self.assertLess(rewards({task: table})[task]["reward"], 1, task)

    def test_house_prices_are_the_releases_own(self):
        task, england = "ws_verified_034", "House price in England(Pounds)"
        # upstream's cell, 1.9% off the release; then the price as printed
        # in the release's file, and rounded to the nearest hundred
        for value, right in (("291,560", False), ("286,221", True), ("286200",
                                                                     True)):
            table = change(task, england, "2022/01", value)
            reward = rewards({task: table})[task]["reward"]
            self.assertEqual(reward == 1, right, value)


@NEEDS_STATE
class SecondAudit(unittest.TestCase):
    """A sample of the second audit's cells, tolerances and judging rules. The
    stand-in judge shows a rule reaches the judge with its column; only the
    real judge can show that it reads the wording as meant."""

    # (task, column, a phrase of the column's new rule)
    RULES = [
        ("ws_verified_005", "Minimum GPA requirement", "no minimum"),
        ("ws_verified_010", "website", "one of the accepted hosts"),
        ("ws_verified_015", "Company Establishment Time", "however close"),
        ("ws_verified_016", "Meet", "wrong only if both texts give one"),
        ("ws_verified_039", "specific address",
         "same university's main campus"),
        ("ws_verified_046", "Roster of Female Competitors", "at most three"),
        ("ws_verified_052", "Sea / Basin", "any other part of the North Sea"),
        ("ws_verified_059", "Talk Title", "names The City 2.0"),
        ("ws_verified_071", "Source of Wealth", "a company in brackets"),
        ("ws_verified_072", "Vice President", "separated by a slash"),
        ("ws_verified_086", "Included Songs", "marked [optional]"),
        # listing every option passed every cell of these two
        ("ws_verified_094", "Genre", "names four or more genres is wrong"),
        ("ws_verified_097", "Leading Actress",
         "someone who is not in the reference"),
    ]

    def test_a_planted_mistake_fails_its_cell(self):
        cases = [
            # beside the corrected cell: the value it replaced
            ("ws_verified_019", "Revenue in 2024(million)", "MBX Biosciences",
             "N/A"),
            ("ws_verified_020", "Area", "SGang Gwaay", "11032 ha"),
            ("ws_verified_051", "State Rankings", "Bedford High School", "64"),
            ("ws_verified_095", "Director", "The Frog", "Moo Wan-il"),
            # inside upstream's 5%, outside the new tolerance: the nominal
            # 1,400 MW, another Nielsen count, a units figure 3% off
            ("ws_verified_053", "Net Capacity (MW)", "Shin-Hanul-1", "1400"),
            ("ws_verified_024", "Nielsen HHLD Rating", "2024", "42.1"),
            ("ws_verified_015", "Number of Managed Units in 2024",
             "Asset Living", "300,000"),
        ]
        self.assertEqual(len({c[0] for c in cases}), len(cases))
        for task, r in rewards({c[0]: change(*c) for c in cases}).items():
            self.assertLess(r["reward"], 1, task)
            self.assertEqual(r["success"], 0, task)

    def test_a_value_inside_the_new_tolerance_passes(self):
        got = rewards({
            "ws_verified_053":
            change("ws_verified_053", "Net Capacity (MW)", "Shin-Hanul-1",
                   "1,410"),
            "ws_verified_024":
            change("ws_verified_024", "Viewership(million)", "2024", "123.4"),
        })
        for task, r in got.items():
            self.assertEqual(r["reward"], 1, task)

    def test_a_row_the_audit_deleted_costs_precision(self):
        got = rewards({
            "ws_verified_052":
            oracle("ws_verified_052") +
            "| Hollandse Kust Zuid 3-4 | North Sea (NL) | 770 | 70 | "
            "Siemens-Gamesa SG 11.0-200 | 2023 | Vattenfall |\n",
            "ws_verified_092":
            oracle("ws_verified_092") +
            "| YG | 2014 | AKMU | 200% | 2014-04-20 |\n",
        })
        for task, r in got.items():
            self.assertLess(r["precision_by_row"], 1, task)
            self.assertEqual(r["recall_by_row"], 1, task)

    def test_new_rules_reach_the_judge_with_their_column(self):
        answers = {}
        for task, name, _ in self.RULES:
            cells = rows(oracle(task))
            cells[2][cells[0].index(name)] = "another wording"
            answers[task] = render(cells)
        # accepts anything in a column judged under one of the rules
        follows = STAND_IN + textwrap.dedent(f"""
            stand_in = judge
            def judge(messages=None, **kwargs):
                text = (messages if isinstance(messages, str) else
                        messages[-1]["content"])
                if START in text and any(
                        p in text for p in {[r[2] for r in self.RULES]!r}):
                    return reply({{k: 1 for k in ast.literal_eval(
                        text.split(START)[1].split(END)[0].strip())}})
                return stand_in(messages, **kwargs)
        """)
        accepted = rewards(answers, judge=follows)
        refused = rewards(answers)
        for task in answers:
            self.assertEqual(accepted[task]["reward"], 1, task)
            self.assertLess(refused[task]["reward"], 1, task)

    def test_a_reference_a_rule_names_is_in_the_gold(self):
        for task, name, named in (
            ("ws_verified_059", "Talk Title", ["The City 2.0"]),
            ("ws_verified_064", "Current Constitution Effective Date",
             ["1879-07-04", "1968-04-23", "1896-01-01", "1876-02-15"]),
            ("ws_verified_069", "Director", ["Chris Renaud, Patrick Delage"]),
            ("ws_verified_085", "Country/Region of Production", [
                "Italy / USA", "USA / Canada", "USA / Brazil / Mainland China",
                "Italy / France / Germany", "UK / USA"
            ]),
        ):
            gold = column(task, name)
            for value in named:
                self.assertTrue(any(value in cell for cell in gold),
                                (task, value))
        self.assertEqual(
            column("ws_verified_046",
                   "Roster of Female Competitors").count("-"), 1)
        self.assertTrue(
            all("(accepted hosts: " in c
                for c in column("ws_verified_010", "website")))


@NEEDS_STATE
class SpiritsBrands(unittest.TestCase):
    """ws_verified_002, whose rows were first an undefined answer set."""
    task = "ws_verified_002"

    def reward(self, table: str, **kwargs) -> float:
        return rewards({self.task: table}, **kwargs)[self.task]["reward"]

    def test_each_row_names_its_sources(self):
        edits = json.loads(
            (DATASET / "graders/verified/edits/ws_en_002.json").read_text(
                encoding="utf-8"))
        listed = {(s["row_key"], s["column"])
                  for s in edits["authored"]["cell_sources"]}
        for brand, product, *_ in edits["replace_gold"]["rows"]:
            for column in ("Product", "ABV %"):
                self.assertIn((f"{brand}, {product}", column), listed)

    def test_plausible_mistakes_lose_credit(self):
        cells = rows(oracle(self.task))
        head, body = cells[:2], cells[2:]
        bacardi = [[*r[:3], "40%"] if r[0] == "Bacardi" else r for r in body]
        flat = [[*r[:3], "40%"] for r in body]
        limited = [*body, ["Bacardi", "Sevillian Orange", "Rum", "45%"]]
        for name, changed in (("Bacardi's repeated line",
                               bacardi), ("40% for all", flat),
                              ("a limited edition",
                               limited), ("one flavor missing", body[:-1])):
            self.assertLess(self.reward(render(head + changed)), 1, name)

    def test_names_with_the_brand_keep_every_row(self):
        # Smirnoff, Absolut and Bacardi all sell "Lime": the key map reads
        # the names without their brands, so the brand column tells them
        # apart.
        cells = rows(oracle(self.task))
        named = [[r[0], f"{r[0]} {r[1]} {r[2]}", *r[2:]] for r in cells[2:]]
        table = render(cells[:2] + named)
        self.assertLess(self.reward(table), 0.1)
        self.assertEqual(self.reward(table, judge=DROPS_BRANDS), 1)


def dollars(cell: str) -> int:
    return int(cell.strip("$").replace(",", ""))


@NEEDS_STATE
class AnnieAwards(unittest.TestCase):
    """ws_verified_057, whose award lists first had no rule for what counts."""
    task = "ws_verified_057"

    def reward(self, body: list) -> float:
        table = render(rows(oracle(self.task))[:2] + body)
        return rewards({self.task: table})[self.task]["reward"]

    def body(self) -> list:
        return rows(oracle(self.task))[2:]

    def test_the_question_names_the_site_without_a_link(self):
        text = (DATASET / self.task /
                "harbor/instruction.md").read_text(encoding="utf-8")
        self.assertIn("official Annie Awards website", text)
        self.assertNotIn("annieawards.org", text)
        self.assertIn("Box Office Mojo", text)
        self.assertNotIn("boxofficemojo.com", text)

    def test_the_gold_uses_the_questions_category_names(self):
        text = (DATASET / self.task /
                "harbor/instruction.md").read_text(encoding="utf-8")
        names = text.split("use these short names: ")[1].split(". In")[0]
        names = names.replace(" (the award for the best animated feature)",
                              "").split(", ")
        names += ["Voice Acting (Female)", "Voice Acting (Male)"]
        body = self.body()
        self.assertEqual(len(body), 159)
        self.assertEqual({r[1] for r in body}, set(names))
        self.assertTrue(all(r[2] for r in body))

    def test_the_order_of_rows_does_not_matter(self):
        self.assertEqual(self.reward(self.body()[::-1]), 1)

    def test_a_box_office_figure_may_be_written_another_way(self):
        body = self.body()
        self.assertEqual(sum(r[3] == "NA" for r in body), 18)
        plain = [[*r[:3],
                  str(dollars(r[3])) if r[3] != "NA" else "N/A"] for r in body]
        self.assertEqual(self.reward(plain), 1)

    def test_plausible_mistakes_lose_credit(self):
        body = self.body()
        for name, changed, most in (
            ("one category missing", body[:-1], 0.999),
            ("a TV special of the studio",
             [*body, ["Prep & Landing", "Directing", "Up",
                      "$293,004,164"]], 0.999),
            ("no winner for the 37th's Production Design",
             [[*r[:2], "/", r[3]] if r[2] == "Coraline" else r
              for r in body], 0.999),
            ("Nominated for every winner", [[*r[:2], "Nominated", r[3]]
                                            for r in body], 0.76),
            ("the film itself for every winner", [[*r[:2], r[0], r[3]]
                                                  for r in body], 0.81),
            ("Shrek's total of all releases",
             [[*r[:3], "$270,491,111"] if r[2] == "Shrek" else r
              for r in body], 0.99),
            ("box office in millions",
             [[*r[:3], f"${dollars(r[3]) / 1e6:.1f} million"]
              if r[3] != "NA" else r for r in body], 0.78),
        ):
            self.assertLess(self.reward(changed), most, name)


@NEEDS_STATE
class SchoolShootings(unittest.TestCase):
    """ws_verified_084, whose gold first held a fraction of its answers."""
    task = "ws_verified_084"

    def reward(self, body: list) -> float:
        table = render(rows(oracle(self.task))[:2] + body)
        return rewards({self.task: table})[self.task]["reward"]

    def body(self) -> list:
        return rows(oracle(self.task))[2:]

    def test_the_question_gives_the_date_and_not_the_version(self):
        text = (DATASET / self.task /
                "harbor/instruction.md").read_text(encoding="utf-8")
        self.assertIn("in the version saved on June 24, 2025", text)
        self.assertNotIn("1297219568", text)
        self.assertNotIn("wikipedia.org", text)

    def test_the_gold_is_the_period_and_the_deaths_asked_for(self):
        body = self.body()
        self.assertEqual(len(body), 187)
        for date, *_, deaths, _, _ in body:
            self.assertTrue("2010-01-01" <= date <= "2024-12-31", date)
            self.assertGreaterEqual(int(deaths), 1, date)

    def test_valid_alternatives_earn_full_credit(self):
        body = self.body()
        for r in body:
            day = datetime.date.fromisoformat(r[0])
            r[0] = f"{day:%B} {day.day}, {day.year}"
            r[4] = r[4].split(" or ")[0]  # one of the readings it accepts
        self.assertEqual(self.reward(body), 1)

    def test_plausible_mistakes_lose_credit(self):
        body = self.body()
        one_dead = [r for r in body if r[5:7] == ["1", "Yes"]]
        self.assertEqual(len(one_dead), 16)
        for name, changed in (
            ("rows where only a shooter died left out",
             [r for r in body if r not in one_dead]),
            ("the marks lost", [[*r[:6], "No", r[7]] for r in body]),
            ("shooters subtracted",
             [[*r[:5], str(int(r[5]) - (r[6] == "Yes")), *r[6:]]
              for r in body]),
            ("one incident missing", body[:-1]),
            ("a row of 2025", [*body, ["2025-01-22", *body[-1][1:]]]),
        ):
            self.assertLess(self.reward(changed), 1, name)


@NEEDS_STATE
class SeoulGirlsHighSchools(unittest.TestCase):
    """ws_verified_067, whose student numbers first had no source to read."""
    task = "ws_verified_067"

    def reward(self, body: list) -> float:
        table = render(rows(oracle(self.task))[:2] + body)
        return rewards({self.task: table})[self.task]["reward"]

    def body(self) -> list:
        return rows(oracle(self.task))[2:]

    def test_the_question_gives_the_date_and_no_answer(self):
        text = (DATASET / self.task /
                "harbor/instruction.md").read_text(encoding="utf-8")
        self.assertIn("as it stood on January 15, 2026 (Korean time)", text)
        self.assertNotIn("39013987", text)
        self.assertNotIn("wikipedia.org", text)
        for row in self.body():
            for i in (0, 1, 2, 5, 7, 8):  # not the year, type and count
                if row[i] != "/":
                    self.assertNotIn(row[i], text)

    def test_the_gold_follows_the_questions_rules(self):
        body = self.body()
        self.assertEqual(len(body), 56)
        for name, english, _, year, kind, foundation, students, *_ in body:
            self.assertTrue(name.endswith("여자고등학교"), name)
            self.assertNotIn("\u2019", english)
            self.assertRegex(year, r"^\d{4}$")
            self.assertRegex(students, r"^\d+$")
            self.assertEqual(foundation == "/", kind == "Public", name)

    def test_valid_alternatives_earn_full_credit(self):
        body = self.body()
        for r in body:
            r[0] = r[0].replace(" ", "")
            r[3] += "년"
            r[6] = f"{int(r[6]):,} 명"
        self.assertEqual(self.reward(body[::-1]), 1)

    def test_plausible_mistakes_lose_credit(self):
        body = self.body()
        for name, changed, most in (
            ("one school missing", body[:-1], 0.992),
            ("a girls' commercial school",
             [*body, ["서울여자상업고등학교", *body[-1][1:]]], 0.992),
            ("no foundations", [[*r[:5], "/", *r[6:]] for r in body], 0.91),
            ("ginkgo for every tree", [[*r[:7], "은행나무", r[8]]
                                       for r in body], 0.94),
            ("tree and flower swapped", [[*r[:7], r[8], r[7]]
                                         for r in body], 0.9),
            ("one number for every school", [[*r[:6], "631", *r[7:]]
                                             for r in body], 0.9),
            ("names alone", [[r[0], *["/"] * 8] for r in body], 0.15),
        ):
            self.assertLess(self.reward(changed), most, name)


@NEEDS_STATE
class MacauResorts(unittest.TestCase):
    """ws_verified_079, whose figures were not published for every resort."""
    task = "ws_verified_079"

    def reward(self, body: list) -> float:
        table = render(rows(oracle(self.task))[:2] + body)
        return rewards({self.task: table})[self.task]["reward"]

    def body(self) -> list:
        return rows(oracle(self.task))[2:]

    def test_the_question_gives_no_answer(self):
        text = (DATASET / self.task /
                "harbor/instruction.md").read_text(encoding="utf-8")
        figures = {c for r in self.body() for c in r[2:]}
        for example in ("1235", "-250", "73.5%", "64%"):
            self.assertIn(example, text)
            self.assertNotIn(example, figures)
        for name in ("Sands", "Wynn", "Melco", "MGM", "SJM", "Galaxy",
                     "Venetian", "Lisboa", "Studio City", "City of Dreams",
                     "Altira", "sec.gov", "hkexnews"):
            self.assertNotIn(name, text)

    def test_the_gold_has_each_resort_from_its_first_full_report(self):
        first = {
            "The Parisian Macao": 2016,
            "Wynn Palace": 2016,
            "MGM Cotai": 2018,
            "Grand Lisboa": 2021,  # SJM printed no RevPAR before
            "Grand Lisboa Palace Resort": 2021
        }
        body = self.body()
        names = {r[0] for r in body}
        self.assertEqual(len(names), 14)
        self.assertEqual(
            sorted((r[0], int(r[1])) for r in body),
            sorted((name, year) for name in names
                   for year in range(first.get(name, 2015), 2026)))
        for row in body:
            self.assertRegex(row[2], r"^\d+$")
            self.assertRegex(row[3], r"^-?\d+$")
            self.assertRegex(row[4], r"^\d+(\.\d)?%$")
            self.assertRegex(row[5], r"^\d+$")

    def test_valid_alternatives_earn_full_credit(self):
        body = [[
            r[0], r[1], f"${int(r[2]):,} million",
            f"{int(r[3]):,}".replace("-", "\u2212"), r[4].strip("%"),
            f"{int(r[5]):,}"
        ] for r in self.body()]
        self.assertEqual(self.reward(body[::-1]), 1)

    def test_plausible_mistakes_lose_credit(self):
        body = self.body()
        by_key = {(r[0], r[1]): r for r in body}

        def change(name, year, column, value):
            row = list(by_key[name, year])
            row[column] = value
            return [row if r[:2] == [name, year] else r for r in body]

        def us_dollars(row):
            return [
                *row[:2], *(str(round(int(c) / 7.8)) for c in row[2:4]),
                row[4],
                str(round(int(row[5]) / 7.8))
            ]

        for name, changed, most in (
            ("one year missing", body[:-1], 0.997),
            ("a year before the opening",
             [*body, ["MGM Cotai", "2017", *["/"] * 4]], 0.997),
            ("SJM missed", [r for r in body if "Lisboa" not in r[0]], 0.97),
            ("SJM's 2020 from the 2021 report", [
                *body,
                ["Grand Lisboa", "2020", "2178", "-1006", "17.9%", "288"]
            ], 0.997),
            ("Galaxy added", [
                *body, *(["Galaxy Macau",
                          str(y), "1", "1", "98%", "/"]
                         for y in range(2015, 2026))
            ], 0.97),
            ("the Venetian's revenue before eliminations",
             change("The Venetian Macao", "2024", 2, "2831"), 0.9995),
            ("MGM's 2017 revenue as restated in 2018",
             change("MGM Macau", "2017", 2, "14481"), 0.9995),
            ("MGM's 2021 EBITDA as first announced",
             change("MGM Macau", "2021", 3, "564"), 0.9995),
            ("losses without a sign", [[*r[:3], r[3].strip("-"), *r[4:]]
                                       for r in body], 0.97),
            ("MGM in US dollars",
             [us_dollars(r) if "MGM" in r[0] else r for r in body], 0.94),
            ("the comparison column",
             [[*r[:2], *by_key.get((r[0], str(int(r[1]) - 1)), r)[2:]]
              for r in body], 0.45),
            ("names and years alone", [[*r[:2], *["/"] * 4]
                                       for r in body], 0.34),
        ):
            self.assertLess(self.reward(changed), most, name)


# Other English names of ws_verified_082's tournaments, by the start of the
# key's own. "{}" is the edition.
OTHER_NAMES = {
    "Huang Longshi Shuang Deng Cup":
    "{} Huanglongshi Cup Women's Team Match",
    "Qionglong Mountain Bingsheng Cup":
    "{} Bingsheng Cup (Suzhou)",
    "Tiantaishan Cup":
    "{} Huading Tea Cup World Women's Team Championship",
    "Wu Qingyuan Cup":
    "{} Go Seigen Cup",
    "SENKO CUP":
    "{} Senko Cup",
    "International New Stars Go Match":
    "{} International Rookie Team Match",
    "Okage Cup":
    "{} Ise Okage Cup International Team Match",
    "SportAccord World Mind Games":
    "{} World Mind Games, Women's Individual",
    "Hoban Cup":
    "{} Hupan Cup World Women's Team Championship",
    "IMSA Elite Mind Games (2016), women's individual":
    "{} World Elite Mind Games, Women's Individual Go",
    "IMSA Elite Mind Games (2017), women's individual":
    "{} World Elite Mind Games, Women's Individual Go",
    "IMSA Elite Mind Games (2017), women's team":
    "{} World Elite Mind Games, Women's Team Go",
}


@NEEDS_STATE
class WomenGoPlayers(unittest.TestCase):
    """ws_verified_082, whose key lacked 31 results and held pair events."""
    task = "ws_verified_082"
    edits = DATASET / "graders/verified/edits/ws_en_082.json"

    def score(self, body: list, **kwargs) -> dict:
        table = render(rows(oracle(self.task))[:2] + body)
        return rewards({self.task: table}, **kwargs)[self.task]

    def body(self) -> list:
        return rows(oracle(self.task))[2:]

    def test_the_question_rules_out_what_the_key_leaves_out(self):
        text = (DATASET / self.task /
                "harbor/instruction.md").read_text(encoding="utf-8")
        self.assertIn(
            "Do not include pair (mixed doubles) events, matches between only "
            "two players or two teams, or amateur youth events.", text)
        for name in ("Okage", "New Stars", "SportAccord", "IMSA", "Luyang"):
            self.assertNotIn(name, text)
        body = self.body()
        self.assertEqual(len(body), 111)
        self.assertFalse([r for r in body if "Mixed Doubles" in r[4]])

    def test_each_added_row_is_in_the_key_and_has_a_source(self):
        body = self.body()
        added = json.loads(
            self.edits.read_text(encoding="utf-8"))["added_rows"]
        self.assertEqual(len(added), 32)
        for entry in added:
            self.assertRegex(entry["url"], "^https://")
            self.assertIn(list(entry["row"].values()), body)

    def test_a_tournament_name_tells_its_edition(self):
        # the judge maps this column alone, so it does not see the year
        years = {}
        for row in self.body():
            years.setdefault(row[4], set()).add(row[5])
        self.assertFalse({n: y for n, y in years.items() if len(y) > 1})

    def test_other_names_of_a_tournament_earn_full_credit(self):
        body, names = self.body(), {}
        for row in body:
            for part, other in OTHER_NAMES.items():
                if part in row[4]:
                    edition = re.search(r"\d+(st|nd|rd|th)", row[4])[0]
                    names[row[4]] = other.format(edition)
        self.assertGreater(len(names), 40)
        self.assertEqual(len(set(names.values())), len(names))
        renamed = [[*r[:4], names.get(r[4], r[4]), *r[5:]] for r in body]
        self.assertLess(self.score(renamed)["reward"], 0.5)
        aligns = STAND_IN + textwrap.dedent(f"""
            stand_in = judge
            NAMES = {({v: k for k, v in names.items()})!r}
            def judge(messages=None, **kwargs):
                text = (messages if isinstance(messages, str) else
                        messages[-1]["content"])
                if START in text:
                    return stand_in(messages, **kwargs)
                return reply({{k: v for k, v in NAMES.items() if k in text}})
        """)
        self.assertEqual(self.score(renamed[::-1], judge=aligns)["reward"], 1)
        # one result under two names counts once
        twice = self.score(body + [r for r in renamed if r not in body],
                           judge=aligns)
        self.assertEqual(twice["recall_by_item"], 1)
        self.assertLess(twice["precision_by_row"], 0.7)

    def test_plausible_mistakes_lose_credit(self):
        body = self.body()

        def change(name, tournament, column, value):
            hit = [r for r in body if r[0] == name and tournament in r[4]]
            self.assertEqual(len(hit), 1, (name, tournament))
            return [[*r[:column], value, *r[column + 1:]] if r is hit[0] else r
                    for r in body]

        for name, changed in (
            ("Choi's lost final of 2017 given as won",
             change("Choi Jeong", "4th Okage", 6, "Champion of team event")),
            ("the team result given for the individual event",
             change("Yu Zhiying", "(2017), women's individual", 6,
                    "Runner-up of team event")),
            ("the 15th edition a year early",
             change("Yu Zhiying", "15th International New Stars", 5, "2013")),
            ("another player's result",
             change("Zhou Hongyu", "6th Okage", 0, "Kim Eunji")),
            ("a result missing", body[:-1]),
        ):
            got = self.score(changed)
            self.assertLess(got["recall_by_row"], 1, name)
            self.assertLess(got["reward"], 1, name)
            self.assertEqual(got["success"], 0, name)

    def test_events_the_question_rules_out_cost_precision(self):
        yu = ["Yu Zhiying", "China", "1997", "2010"]
        kim = ["Kim Eunji", "South Korea", "2007", "2020"]
        body = self.body()
        for row in (
            [
                *yu, 'The 8th "Luyang Zhibang Cup" China-Japan-Korea Go '
                "Celebrity Mixed Doubles Tournament", "2024", "Third place"
            ],
            [
                *yu, "Bacchus Cup Korea-China Future Tianyuan Match", "2015",
                "Champion of team event"
            ],
            [
                *kim, "Korea-Japan Genius Girls Three-Game Match", "2023",
                "Champion"
            ],
        ):
            got = self.score([*body, row])
            self.assertLess(got["precision_by_row"], 1, row[4])
            self.assertEqual(got["recall_by_row"], 1, row[4])
            self.assertLess(got["reward"], 1, row[4])


@NEEDS_STATE
class AttorneyJobs(unittest.TestCase):
    """ws_verified_036, whose gold first held 12 of 117 jobs."""
    task = "ws_verified_036"
    DOCUMENTS = {
        "cover letter", "writing sample", "transcript",
        "proof of bar membership", "application form",
        "letters of recommendation", "references"
    }

    def score(self, body: list) -> dict:
        table = render(rows(oracle(self.task))[:2] + body)
        return rewards({self.task: table})[self.task]

    def body(self) -> list:
        return rows(oracle(self.task))[2:]

    def test_the_question_names_no_site_and_gives_no_answer(self):
        text = (DATASET / self.task /
                "harbor/instruction.md").read_text(encoding="utf-8")
        for name in ("USAJOBS", "usajobs", "Historic JOA", "Sourcebook",
                     "ussc.gov", "Sentencing Commission"):
            self.assertNotIn(name, text)
        self.assertNotRegex(text, r"\b8\d{8}\b")
        for name in self.DOCUMENTS:
            self.assertIn(name, text)

    def test_the_gold_follows_the_questions_rules(self):
        body = self.body()
        self.assertEqual(len(body), 104)
        self.assertEqual(len({r[1] for r in body}), 104)
        districts = {}
        for name, number, count, years, documents, limit, months in body:
            self.assertRegex(name, r"District of [A-Zt]")
            self.assertRegex(number, r"^8\d{8}$")
            self.assertRegex(count, r"^[1-9]\d*$")
            self.assertRegex(years, r"^\d$")
            self.assertRegex(limit, r"^(\d+|no limit|not required)$")
            named = documents.split("; ")
            self.assertTrue(
                documents == "resume only" or self.DOCUMENTS.issuperset(named),
                documents)
            self.assertEqual(limit == "not required", "writing sample"
                             not in named, name)
            districts.setdefault(name, []).append(
                (years, frozenset(named), limit, months))
        self.assertEqual(len(districts), 42)
        for name, versions in districts.items():
            self.assertGreater(len(versions), 1, name)
            self.assertEqual(len({v[:3] for v in versions}), len(versions))
            self.assertEqual(len({v[3] for v in versions}), 1, name)

    def test_valid_alternatives_earn_full_credit(self):
        body = [[
            *r[:3], r[3] + " years",
            ", ".join(reversed(r[4].split("; "))).capitalize(),
            r[5].capitalize(), r[6] + " months"
        ] for r in self.body()]
        self.assertEqual(self.score(body[::-1])["success"], 1)

    def test_documents_are_compared_as_a_set_without_the_judge(self):
        body = self.body()
        i = next(i for i, r in enumerate(body) if r[4].count(";") == 2)
        named = body[i][4].split("; ")
        self.assertNotIn("references", named)
        for cell, right in (
            ("; ".join(named[::-1]), 1),
            (" ;".join(named).upper(), 1),
            ("; ".join(named[1:]), 0),
            ("; ".join([*named, "references"]), 0),
            ("; ".join([*named[1:], "references"]), 0),
            ("not " + "; ".join(named), 0),
            ("resume only", 0),
            ("-", 0),
        ):
            changed = [[*r[:4], cell, *r[5:]] if j == i else r
                       for j, r in enumerate(body)]
            table = render(rows(oracle(self.task))[:2] + changed)
            got = rewards({self.task: table}, judge=NO_JUDGE)[self.task]
            self.assertEqual(got["success"], right, cell)

    def test_plausible_mistakes_lose_credit(self):
        body = self.body()

        def fill(i, value):
            return [[*r[:i], value, *r[i + 1:]] for r in body]

        first = {}
        for r in body:
            first.setdefault(r[0], r)
        for name, changed, most in (
            ("one count wrong", [[*body[0][:2], "99", *body[0][3:]],
                                 *body[1:]], 0.9995),
            ("one version missing", body[:-1], 0.996),
            ("a district whose announcements agree",
             [*body, ["District of Hawaii", "800000000",
                      *body[0][2:]]], 0.996),
            ("each district's first version alone", list(first.values()), 0.6),
            ("the national average for every district", fill(6, "52"), 0.87),
            ("the last announcement of a version for 30 rows",
             [[r[0], str(int(r[1]) + 1), *r[2:]] if i < 30 else r
              for i, r in enumerate(body)], 0.72),
            ("no announcement opened",
             [[*r[:2], "1", "1", "resume only", "not required", r[6]]
              for r in body], 0.8),
            ("made-up control numbers", [[r[0], str(100 + i), *r[2:]]
                                         for i, r in enumerate(body)], 0.01),
        ):
            got = self.score(changed)
            self.assertLess(got["reward"], most, name)
            self.assertEqual(got["success"], 0, name)


if __name__ == "__main__":
    unittest.main()
