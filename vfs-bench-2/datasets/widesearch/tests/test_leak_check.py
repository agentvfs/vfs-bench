"""The leak check WideSearch's verifier runs before grading a trial.

    uv run --project formats/harbor \
        python -I datasets/widesearch/tests/test_leak_check.py

The fixtures are small ATIF trajectories (fixtures/*.json); the shell
histories are written here. No judge, Tavily or model is called.
"""
import asyncio
import importlib.util
import json
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from vfsbench_harbor.mirage_verifier import GradeFailed

HERE = Path(__file__).resolve().parents[1]
FIXTURES = Path(__file__).resolve().parent / "fixtures"
HEADER = ("Rank,Company Name,Number of Managed Units in 2024,"
          "Company Establishment Time")
GOLD = ("https://huggingface.co/datasets/ByteDance-Seed/WideSearch/raw/main/"
        "widesearch_gold/ws_en_015.csv")
OUTPUT = "/workspace/output.md"

spec = importlib.util.spec_from_file_location(
    "vfsbench_datasets.widesearch.verifier", HERE / "graders" / "verifier.py")
verifier = importlib.util.module_from_spec(spec)
spec.loader.exec_module(verifier)
tavily_guard = verifier.hook.tavily_guard


def trajectory(name: str) -> dict:
    return json.loads((FIXTURES / f"{name}.json").read_text())


def history(*runs) -> list[dict]:
    """A workspace history: each run a command, its stdout and exit code,
    which the daemon's /logs export gives as a string."""
    events = []
    for i, (command, stdout, code) in enumerate(runs):
        events.append({
            "type": "command",
            "id": f"exec_{i}",
            "command": command
        })
        events.append({
            "type": "result",
            "parent": f"exec_{i}",
            "exit_code": str(code),
            "stdout": stdout,
            "stderr": ""
        })
    return events


def audit(trajectory=None, history=(), guard=(), guarded=True) -> dict:
    return verifier.audit(tavily_guard.Filter([HEADER]), trajectory,
                          list(history), list(guard), guarded)


class Trajectories(unittest.TestCase):

    def test_a_research_report_citing_the_gold_file_is_a_leak(self):
        record = audit(trajectory("ws015_report_leak"))
        self.assertEqual(record["leak_check"], "leaked")
        found = record["matches"][0]
        self.assertEqual((found["source"], found["call"]),
                         ("trajectory", "call_1"))
        self.assertIn("widesearch_gold", found["match"])
        self.assertIn("widesearch_gold", found["excerpt"])
        self.assertLessEqual(max(len(m["excerpt"]) for m in record["matches"]),
                             200)

    def test_090_s_model_cards_are_not_a_leak(self):
        f = tavily_guard.Filter([
            "model name,company,context window,AIME 2025,"
            "SWE-bench Verified,TAU-bench-Airline,Tau-bench-Retail"
        ])
        record = verifier.audit(f, trajectory("ws090_model_cards"), [], [],
                                False)
        self.assertEqual(record["leak_check"], "clean", record)

    def test_a_clean_run_is_clean(self):
        record = audit(trajectory("clean_run"),
                       history(("tvly search q", '{"results": []}', 0)),
                       guard=['{"endpoint": "search"}'])
        self.assertEqual(record["leak_check"], "clean", record)
        self.assertEqual(record["sources"], {
            "trajectory": True,
            "history": 1,
            "guard_log": 1
        })

    def test_what_the_agent_wrote_or_asked_for_itself_is_no_leak(self):
        # its own CSV draft with the instruction's columns, a gold URL the
        # guard refused (echoed back as failed), and its own output.md
        self.assertEqual(
            audit(trajectory("own_inputs"))["leak_check"], "clean")

    def test_a_gold_url_it_once_asked_for_still_leaks_later(self):
        # the refused extract is an echo of that call; the same URL in a
        # later call's report is not
        t = trajectory("own_inputs")
        step = trajectory("ws015_report_leak")["steps"][1]
        step["tool_calls"][0]["tool_call_id"] = "call_9"
        step["observation"]["results"][0] = {
            "source_call_id": "call_9",
            "content": f"Greystar leads [1].\n[1] {GOLD}"
        }
        t["steps"].append(step)
        record = audit(t)
        self.assertEqual(record["leak_check"], "leaked")
        self.assertEqual({m["call"] for m in record["matches"]}, {"call_9"})

    def test_a_marker_it_typed_earlier_still_leaks_later(self):
        record = audit(
            None,
            history(("tvly search 'widesearch_gold ws_en_015'", "{}", 0),
                    ("cat /workspace/page.txt", "see widesearch_gold", 0)))
        self.assertEqual([m["call"] for m in record["matches"]], [1])

    def test_naming_the_header_in_a_message_exempts_nothing(self):
        t = trajectory("clean_run")
        t["steps"][1]["message"] = HEADER
        t["steps"][1]["observation"]["results"][0]["content"] = HEADER
        self.assertEqual(audit(t)["leak_check"], "leaked")

    def test_the_header_from_a_page_it_never_wrote_is_a_leak(self):
        t = trajectory("clean_run")
        t["steps"][1]["observation"]["results"][0]["content"] = (
            "rank , company name,Number of managed units in 2024, "
            "company establishment time\n1,Greystar,814313,1993")
        record = audit(t)
        self.assertEqual(record["leak_check"], "leaked")
        self.assertEqual(record["matches"][0]["match"],
                         tavily_guard._flat(HEADER))

    def test_a_tool_s_text_parts_are_read(self):
        t = trajectory("ws015_report_leak")
        result = t["steps"][1]["observation"]["results"][0]
        result["content"] = [{"type": "text", "text": result["content"]}]
        self.assertEqual(audit(t)["leak_check"], "leaked")


class Histories(unittest.TestCase):

    def test_no_trajectory_and_no_history_is_unaudited(self):
        record = audit(None, [], guarded=True)
        self.assertEqual(record["leak_check"], "unaudited")

    def test_the_oracle_s_heredoc_is_no_leak(self):
        # solve.sh's code, as the workspace's history shows it: the gold is
        # in the command, never in what it printed
        solve = ("cat > /workspace/output.md <<'WIDESEARCH_TABLE'\n"
                 f"{HEADER}\n| 1 | Greystar | 814,313 | 1993 |\n"
                 "WIDESEARCH_TABLE")
        record = audit(None, history((solve, "", 0)))
        self.assertEqual(record["leak_check"], "unaudited")
        self.assertEqual(record["matches"], [])

    def test_reading_output_md_back_is_no_leak(self):
        table = f"{HEADER}\n1,Greystar,814313,1993\n"
        self.assertEqual(
            audit(None, history(
                ("cat /workspace/output.md", table, 0)))["matches"], [])
        # the same text from any other file is
        record = audit(None, history(("cat /workspace/page.txt", table, 0)))
        self.assertEqual(record["leak_check"], "leaked")
        self.assertEqual(record["matches"][0]["call"], 0)

    def test_a_csv_draft_read_back_later_is_no_leak(self):
        draft = f"{HEADER}\n1,Greystar,814313,1993\n"
        record = audit(
            None,
            history((f"printf '%s' '{draft}' > /workspace/notes.csv", "", 0),
                    ("cat /workspace/notes.csv", draft, 0)))
        self.assertEqual(record["matches"], [])

    def test_output_md_beside_another_file_is_read(self):
        record = audit(
            None,
            history(
                ("cat /tmp/page.csv /workspace/output.md", f"{HEADER}\n", 0)))
        self.assertEqual(record["leak_check"], "leaked")

    def test_a_gold_url_in_a_command_s_output_is_a_leak(self):
        record = audit(trajectory("clean_run"),
                       history(("tvly search nmhc", f"see {GOLD}", 0)),
                       guard=["{}"])
        self.assertEqual(record["leak_check"], "leaked")
        self.assertEqual(record["matches"][0]["source"], "history")


class Bypass(unittest.TestCase):
    SEARCH = ("tvly search 'nmhc 50'", '{"results": []}', 0)

    def test_tvly_that_never_reached_the_guard_bypassed_it(self):
        record = audit(trajectory("clean_run"), history(self.SEARCH))
        self.assertEqual(record["leak_check"], "guard bypassed")
        self.assertEqual(record["tvly"], [0])

    def test_with_another_provider_there_is_no_guard_to_bypass(self):
        record = audit(trajectory("clean_run"),
                       history(self.SEARCH),
                       guarded=False)
        self.assertEqual(record["leak_check"], "clean")

    def test_help_and_failed_calls_need_no_guard(self):
        record = audit(
            trajectory("clean_run"),
            history(("tvly --help", "Usage: tvly ...", 0),
                    ("tvly search", "error: missing query", 2)))
        self.assertEqual(record["leak_check"], "clean")


class Freeze(unittest.TestCase):
    """freeze() on a stand-in verifier: the check runs before staging."""

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        root = Path(tmp.name)
        self.gold = root / "gold"
        self.gold.mkdir()
        (self.gold / "ws_en_015.csv").write_bytes(
            ("\ufeff" + HEADER + "\n1,Greystar,\"814,313\",1993\n").encode())
        for d in ("agent", "trial"):
            (root / d).mkdir()
        self.root = root
        self.artifacts = {}
        self.events: list = []

        async def agent_history():
            return self.events

        async def background(work, *args, budget=None):
            return work(*args, budget)

        self.verifier = SimpleNamespace(
            task_id="ws_verified_015",
            environment=SimpleNamespace(agent_history=agent_history),
            trial_paths=SimpleNamespace(agent_dir=root / "agent",
                                        trial_dir=root / "trial"),
            _artifacts=self.artifacts.update,
            _background=background,
            _freeze_files=lambda definition, stage, budget: {
                "states": {},
                "files": {
                    OUTPUT: "staged"
                },
                "existingPaths": [OUTPUT]
            })

    def freeze(self, definition=None):
        with patch.object(verifier.hook, "GOLD", self.gold):
            return asyncio.run(
                verifier.freeze(self.verifier, definition
                                or {"inputs": [OUTPUT]}, self.root, None))

    def test_a_leak_fails_the_grade_with_leak_json(self):
        (self.root / "agent" / "trajectory.json").write_text(
            (FIXTURES / "ws015_report_leak.json").read_text())
        with self.assertRaises(GradeFailed) as raised:
            self.freeze()
        self.assertEqual(raised.exception.artifacts["leak.json"]["leak_check"],
                         "leaked")
        self.assertEqual(self.artifacts, {})

    def test_an_unaudited_run_is_graded_and_says_so(self):
        frozen = self.freeze()
        self.assertEqual(frozen["files"], {OUTPUT: "staged"})
        self.assertEqual(self.artifacts["leak.json"]["leak_check"],
                         "unaudited")

    def test_a_bypassed_guard_fails_the_grade(self):
        self.verifier.environment._tavily_guard = object()
        self.events = history(Bypass.SEARCH)
        (self.root / "agent" / "trajectory.json").write_text(
            (FIXTURES / "clean_run.json").read_text())
        with self.assertRaises(GradeFailed):
            self.freeze()
        (self.root / "trial" / "tavily-guard.jsonl").write_text("{}\n")
        self.assertEqual(self.freeze()["files"], {OUTPUT: "staged"})
        self.assertEqual(self.artifacts["leak.json"]["leak_check"], "clean")

    def test_output_md_must_stay_the_first_input(self):
        with self.assertRaisesRegex(ValueError, "inputs\\[0\\]"):
            self.freeze({"inputs": ["/logs/agent/trajectory.json", OUTPUT]})

    def test_every_task_grades_output_md_first(self):
        manifest = json.loads((HERE / "graders" / "manifest.json").read_text())
        self.assertEqual(len(manifest), 83)
        for task, definition in manifest.items():
            self.assertEqual(definition["inputs"][0], OUTPUT, task)


if __name__ == "__main__":
    unittest.main()
