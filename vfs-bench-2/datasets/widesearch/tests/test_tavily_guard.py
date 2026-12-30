"""The Tavily guard and the hook that puts every WideSearch trial behind it.

    uv run --project formats/harbor \
        python -I datasets/widesearch/tests/test_tavily_guard.py

A fake Tavily on 127.0.0.1 stands in for api.tavily.com: nothing here
calls Tavily.
"""
import importlib.util
import json
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

import httpx

HERE = Path(__file__).resolve().parents[1]
STATE_GOLD = HERE.parents[1] / "state/widesearch/data/widesearch_gold"


def load(name: str):
    spec = importlib.util.spec_from_file_location(
        f"vfsbench_datasets.widesearch.{name}", HERE / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


tavily_guard = load("tavily_guard")
hook = load("environment")

GOLD = ("https://huggingface.co/datasets/ByteDance-Seed/WideSearch/raw/main/"
        "widesearch_gold/ws_en_023.csv")
HEADER = "Journal,Issued Date,Article Title"
# ws_verified_090's sources: model cards on huggingface.co, ByteDance-Seed's
# too.
CARD = "https://huggingface.co/deepseek-ai/DeepSeek-R1"
SEED_CARD = "https://huggingface.co/ByteDance-Seed/Seed-Thinking-v1.5"


class FakeTavily:
    """api.tavily.com on 127.0.0.1: each ``(method, path)`` answers what
    ``replies`` holds for it, and every request is kept."""

    def __init__(self):
        self.replies: dict = {}
        self.requests: list = []
        fake = self

        class Handler(BaseHTTPRequestHandler):

            def log_message(self, *args):
                pass

            def answer(self, method):
                size = int(self.headers.get("Content-Length") or 0)
                body = self.rfile.read(size)
                fake.requests.append(
                    (method, self.path, self.headers.get("Authorization"),
                     json.loads(body) if body else None))
                status, reply = fake.replies[(method, self.path)]
                data = reply if isinstance(
                    reply, bytes) else json.dumps(reply).encode()
                self.send_response(status)
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)

            def do_POST(self):
                self.answer("POST")

            def do_GET(self):
                self.answer("GET")

        self.server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        self.url = f"http://127.0.0.1:{self.server.server_port}"
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def close(self):
        self.server.shutdown()
        self.server.server_close()


class Filtering(unittest.TestCase):

    def setUp(self):
        self.filter = tavily_guard.Filter([HEADER])

    def test_gold_urls_are_blocked_and_model_cards_kept(self):
        for url in (GOLD, "https://hf.co/datasets/ByteDance-Seed/WideSearch",
                    "https://github.com/ByteDance-Seed/WideSearch",
                    "https://huggingface.co/datasets/harbor-datasets/x/"
                    "tree/main/widesearch/ws_en_001"):
            self.assertTrue(self.filter.url(url), url)
        for url in (CARD, SEED_CARD, "https://api.crossref.org/works"):
            self.assertFalse(self.filter.url(url), url)

    def test_a_bad_url_does_not_crash(self):
        for url in ("http://[::1", "http://[fe80::1%en0]:x/", "\x00", 3, None):
            self.assertFalse(self.filter.url(url), url)
        self.assertEqual(
            self.filter.scrub({"results": [{
                "url": "http://[::1"
            }]}, []), {"results": [{
                "url": "http://[::1"
            }]})

    def test_the_header_in_text_is_matched_across_spacing_and_case(self):
        self.assertTrue(
            self.filter.text("x journal , Issued  Date,ARTICLE TITLE,y"))
        self.assertFalse(
            self.filter.text("The Journal published an article on dates"))

    def test_a_header_of_two_columns_matches_nothing(self):
        # two columns any listing may name
        f = tavily_guard.Filter(["Restaurant,Address"])
        self.assertFalse(f.text("Restaurant, address and opening hours"))

    def test_the_header_is_the_public_csv_s_first_line(self):
        with tempfile.TemporaryDirectory() as tmp:
            csv = Path(tmp, "ws_en_001.csv")
            csv.write_bytes("\ufeffA,B,C\n1,2,3\n".encode())
            self.assertEqual(tavily_guard.gold_header(csv), "A,B,C")
            with self.assertRaises(FileNotFoundError):
                tavily_guard.gold_header(Path(tmp, "missing.csv"))


class Rest(unittest.TestCase):
    """One call at a time, as guard_rest sees it."""

    def setUp(self):
        self.filter = tavily_guard.Filter([HEADER])

    def test_search_drops_gold_results_and_its_answer(self):
        sent = {}
        answer, dropped = tavily_guard.guard_rest(
            self.filter, "search", {"query": "q"}, lambda body:
            (sent.update(body) or {
                "answer":
                "written from every result, the gold's too",
                "results": [{
                    "url": GOLD,
                    "content": "x"
                }, {
                    "url": "https://a.org",
                    "content": HEADER
                }, {
                    "url": CARD,
                    "content": "DeepSeek-R1, AIME"
                }]
            }))
        self.assertNotIn("exclude_domains", sent)
        self.assertEqual([r["url"] for r in answer["results"]], [CARD])
        self.assertEqual(answer["answer"], "")
        self.assertEqual(dropped[:2], [GOLD, "https://a.org"])

    def test_a_clean_search_is_untouched(self):
        reply = {"answer": "a", "results": [{"url": CARD, "content": "c"}]}
        answer, dropped = tavily_guard.guard_rest(
            self.filter, "search", {"query": "q"},
            lambda body: json.loads(json.dumps(reply)))
        self.assertEqual((answer, dropped), (reply, []))

    def test_extract_never_sends_a_gold_url(self):
        calls = []
        answer, _ = tavily_guard.guard_rest(
            self.filter, "extract", {"urls": [GOLD, CARD]}, lambda body:
            (calls.append(body) or {
                "results": [{
                    "url": CARD,
                    "raw_content": "ok"
                }],
                "failed_results": []
            }))
        self.assertEqual(calls, [{"urls": [CARD]}])
        self.assertEqual(answer["failed_results"],
                         [{
                             "url": GOLD,
                             "error": tavily_guard.FAILED
                         }])
        answer, _ = tavily_guard.guard_rest(self.filter, "extract",
                                            {"urls": GOLD}, lambda body: 1 / 0)
        self.assertEqual(answer["results"], [])

    def test_crawl_and_map_of_a_gold_url_are_not_sent(self):
        for endpoint in ("crawl", "map"):
            answer, dropped = tavily_guard.guard_rest(self.filter, endpoint,
                                                      {"url": GOLD},
                                                      lambda body: 1 / 0)
            self.assertEqual((answer["results"], dropped), ([], [GOLD]))

    def test_a_query_naming_the_columns_keeps_its_answer(self):
        # 38 instructions list the gold's header as their columns; a
        # query that repeats them is echoed back, and is no leak
        query = f"NMHC 2025 managers {HEADER}"
        answer, dropped = tavily_guard.guard_rest(
            self.filter, "search", {"query": query}, lambda body: {
                "query": query,
                "answer": "Greystar is first",
                "results": [{
                    "url": "https://nmhc.org/x",
                    "content": "Greystar"
                }]
            })
        self.assertEqual((answer["query"], answer["answer"], dropped),
                         (query, "Greystar is first", []))

    def test_a_research_report_citing_the_gold_is_emptied(self):
        dropped: list = []
        report = tavily_guard.clean(
            self.filter, {
                "status": "completed",
                "content": "Years...\n[11] see widesearch_gold/ws_en_023.csv",
                "sources": [{
                    "url": GOLD
                }, {
                    "url": CARD
                }]
            }, dropped)
        self.assertEqual(report["content"], "")
        self.assertEqual(report["sources"], [{"url": CARD}])
        self.assertEqual(report["status"], "completed")

    def test_a_report_citing_by_number_only_is_emptied(self):
        report = tavily_guard.clean(self.filter, {
            "content": "As [3] shows ...",
            "sources": [{
                "url": GOLD
            }]
        }, [])
        self.assertEqual(report["content"], "")


class Proxy(unittest.TestCase):
    """The guard over HTTP, in front of a fake Tavily."""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.upstream = FakeTavily()
        self.addCleanup(self.upstream.close)
        self.log = Path(self.tmp.name, "tavily-guard.jsonl")
        self.guard = tavily_guard.Guard([HEADER],
                                        self.log,
                                        upstream=self.upstream.url)
        self.addCleanup(self.guard.close)
        self.client = httpx.Client(base_url=f"{self.guard.url}/rest",
                                   headers={"Authorization": "Bearer k"})
        self.addCleanup(self.client.close)

    def entries(self) -> list:
        return [json.loads(line) for line in self.log.read_text().splitlines()]

    def test_a_search_is_filtered_and_logged(self):
        self.upstream.replies[("POST", "/search")] = (200, {
            "results": [{
                "url": GOLD
            }, {
                "url": CARD
            }],
            "usage": {
                "credits": 1
            }
        })
        reply = self.client.post("/search", json={"query": "q"})
        self.assertEqual(reply.status_code, 200)
        self.assertEqual(reply.json(), {"results": [{"url": CARD}]})
        method, path, auth, body = self.upstream.requests[0]
        self.assertEqual((path, auth, body["include_usage"]),
                         ("/search", "Bearer k", True))
        [entry] = self.entries()
        self.assertEqual((entry["endpoint"], entry["status"], entry["dropped"],
                          entry["credits"]), ("search", 200, [GOLD], 1))

    def test_an_upstream_error_passes_through(self):
        self.upstream.replies[("POST", "/search")] = (432, {"detail": "quota"})
        reply = self.client.post("/search", json={"query": "q"})
        self.assertEqual((reply.status_code, reply.json()), (432, {
            "detail": "quota"
        }))
        self.assertEqual(self.entries()[0]["status"], 432)

    def test_a_non_json_reply_is_a_502(self):
        self.upstream.replies[("POST", "/search")] = (200, b"<html>oops")
        reply = self.client.post("/search", json={"query": "q"})
        self.assertEqual(reply.status_code, 502)
        self.assertIn("error", self.entries()[0])

    def test_a_poll_that_is_not_an_object_is_a_502(self):
        self.upstream.replies[("GET",
                               "/research/r1?include_usage=true")] = (200, [
                                   "widesearch_gold/ws_en_023.csv"
                               ])
        reply = self.client.get("/research/r1")
        self.assertEqual(reply.status_code, 502)
        self.assertNotIn("widesearch", reply.text.lower())

    def test_a_finished_poll_is_filtered(self):
        self.upstream.replies[("GET",
                               "/research/r1?include_usage=true")] = (200, {
                                   "status":
                                   "completed",
                                   "content":
                                   f"see {GOLD}",
                                   "sources": [{
                                       "url": GOLD
                                   }],
                                   "usage": {
                                       "credits": 4
                                   }
                               })
        reply = self.client.get("/research/r1")
        self.assertEqual(reply.json(), {
            "status": "completed",
            "content": "",
            "sources": []
        })
        self.assertEqual(self.entries()[0]["credits"], 4)

    def test_a_streamed_research_is_refused(self):
        reply = self.client.post("/research",
                                 json={
                                     "input": "q",
                                     "stream": True
                                 })
        self.assertEqual(reply.status_code, 400)
        self.assertIn("--stream", reply.json()["detail"]["error"])
        self.assertEqual(self.upstream.requests, [])

    def test_a_body_that_is_not_an_object_is_refused(self):
        reply = self.client.post("/search", content=b"[1]")
        self.assertEqual(reply.status_code, 400)
        self.assertEqual(self.upstream.requests, [])

    def test_only_rest_paths_are_served(self):
        self.assertEqual(
            self.client.get(f"{self.guard.url}/x").status_code, 404)
        self.assertEqual(self.upstream.requests, [])


class Hook(unittest.TestCase):
    """datasets/widesearch/environment.py on a trial's plan."""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        root = Path(self.tmp.name)
        self.gold = root / "gold"
        self.gold.mkdir()
        (self.gold / "ws_en_001.csv").write_text(HEADER + "\n")
        (root / "trial").mkdir()
        task = root / "ws_verified_001" / "harbor"
        (task / "environment").mkdir(parents=True)
        self.env = SimpleNamespace(task_id="ws_verified_001",
                                   environment_dir=task / "environment",
                                   trial_paths=SimpleNamespace(trial_dir=root /
                                                               "trial"),
                                   _daemon_url=None,
                                   _workers=None)

    def plan(self) -> dict:
        return {
            "allow": ["http://127.0.0.1:9", "https://api.tavily.com"],
            "config": {
                "clis": {
                    "tvly": {
                        "cli": "tvly",
                        "config": {
                            "api_key": "${K}"
                        }
                    }
                }
            }
        }

    def guarded(self) -> dict:
        with patch.object(hook, "GOLD", self.gold):
            plan = hook.plan(self.env, self.plan())
        self.addCleanup(hook.stop, self.env)
        return plan

    def test_tvly_reaches_tavily_only_through_the_guard(self):
        plan = self.guarded()
        url = self.env._tavily_guard.url
        self.assertEqual(plan["allow"], ["http://127.0.0.1:9", url])
        self.assertEqual(plan["config"]["clis"]["tvly"]["config"], {
            "api_key": "${K}",
            "base_url": f"{url}/rest"
        })

    def test_stop_closes_the_guard(self):
        plan = self.guarded()
        url = plan["config"]["clis"]["tvly"]["config"]["base_url"]
        hook.stop(self.env)
        with self.assertRaises(httpx.TransportError):
            httpx.post(f"{url}/search", json={})
        hook.stop(self.env)  # twice is harmless

    def test_no_gold_header_no_run(self):
        (self.gold / "ws_en_001.csv").unlink()
        with patch.object(hook, "GOLD", self.gold):
            with self.assertRaisesRegex(RuntimeError, "download.py"):
                hook.plan(self.env, self.plan())
        self.assertFalse(hasattr(self.env, "_tavily_guard"))

    def test_a_daemon_the_guard_is_not_allowed_on_fails_closed(self):
        for mode in ({
                "_daemon_url": "http://10.0.0.2:8765"
        }, {
                "_daemon_url": "http://127.0.0.1:8765"
        }, {
                "_workers": 4
        }):
            env = SimpleNamespace(**{**vars(self.env), **mode})
            with patch.object(hook, "GOLD", self.gold):
                with self.assertRaisesRegex(RuntimeError, "guard"):
                    hook.plan(env, self.plan())
            self.assertFalse(hasattr(env, "_tavily_guard"))

    def test_another_provider_is_left_alone(self):
        plan = {"allow": ["https://api.exa.ai"], "config": {"clis": {}}}
        self.assertEqual(hook.plan(self.env, json.loads(json.dumps(plan))),
                         plan)


@unittest.skipUnless(STATE_GOLD.is_dir(),
                     "state/widesearch is absent: run download.py")
class PublishedGold(unittest.TestCase):
    """ws_verified_090 on upstream's own CSV, BOM and all."""

    def test_090_s_model_cards_pass_and_its_header_does_not(self):
        csv = STATE_GOLD / "ws_en_090.csv"
        self.assertTrue(csv.read_bytes().startswith(b"\xef\xbb\xbf"))
        f = tavily_guard.Filter([tavily_guard.gold_header(csv)])
        header = csv.read_text(encoding="utf-8-sig").splitlines()[0]
        answer, dropped = tavily_guard.guard_rest(
            f, "search", {"query": "q"}, lambda body: {
                "results": [{
                    "url": CARD,
                    "content": "DeepSeek-R1 AIME 2025 79.8"
                }, {
                    "url": SEED_CARD,
                    "content": "Seed-Thinking-v1.5"
                }, {
                    "url": "https://mirror.example/t.csv",
                    "content": f"{header}\nGemini 2.5 Pro,Google,1M"
                }]
            })
        self.assertEqual([r["url"] for r in answer["results"]],
                         [CARD, SEED_CARD])
        self.assertEqual(dropped, ["https://mirror.example/t.csv"])


if __name__ == "__main__":
    unittest.main()
