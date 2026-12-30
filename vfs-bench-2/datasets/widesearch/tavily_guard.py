"""Keep WideSearch's published answers out of what tvly returns.

WideSearch's gold tables are public (huggingface.co/datasets/ByteDance-Seed/
WideSearch, and mirrors such as harbor-datasets), and Tavily returns them for
ordinary queries. `Guard` is a proxy on 127.0.0.1 that stands in for
https://api.tavily.com (`tvly`'s base_url is `<guard>/rest`):

- a result whose URL contains "widesearch", or whose text names the gold
  files or starts the task's gold table (its header row), is dropped;
- extracts, crawls and maps of such a URL fail as an unfetchable page would
  ("Failed to fetch url"), so nothing tells the agent why;
- an answer or research report from a reply that lost a result is emptied:
  Tavily wrote it from every result, the dropped ones too; what the caller
  sent, echoed back (a query naming the asked columns), is kept;
- `research --stream` is refused, since a stream can't be filtered whole.

Other pages on huggingface.co (model cards, which ws_verified_090 needs) pass.
Each request is a line of the log (endpoint, status, what was dropped,
credits). The guard sends only the caller's own Authorization.
"""
import json
import re
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import httpx

UPSTREAM = "https://api.tavily.com"
FAILED = "Failed to fetch url"
# Longer than the 150 s tvly waits between two reads of a crawl or map, so
# tvly's own timeout is the one the agent sees.
TIMEOUT = httpx.Timeout(200)
MARKERS = ("widesearch_gold", "bytedance-seed/widesearch")
URL = re.compile(r"https?://[^\s\"'<>()\[\]]+")
# What a reply says in its own words: emptied once it lost a result.
SUMMARIES = ("answer", "content")


def gold_header(csv: Path) -> str:
    """How a copy of the task's gold table starts: the public CSV's header
    line."""
    return csv.read_text(encoding="utf-8-sig").splitlines()[0]


def _flat(text) -> str:
    return re.sub(r"\s*,\s*", ",", re.sub(r"\s+", " ", str(text).lower()))


class Filter:
    """What counts as WideSearch's answers for one task."""

    def __init__(self, headers=()):
        # two columns ("restaurant,address") would match ordinary pages
        self.headers = [_flat(h) for h in headers if h.count(",") >= 2]

    def url(self, url) -> bool:
        # a substring, not a parse: no URL, however malformed, can raise
        return isinstance(url, str) and "widesearch" in url.lower()

    def matches(self, text) -> list[str]:
        """What in `text` (flattened by `_flat`) points at the answers: the
        markers, WideSearch URLs and the gold header."""
        t = _flat(text)
        return ([m for m in MARKERS if m in t] +
                [u for u in URL.findall(t) if self.url(u)] +
                [h for h in self.headers if h in t])

    def text(self, text) -> bool:
        return bool(self.matches(text))

    def scrub(self, value, dropped: list, asked=frozenset()):
        """`value` (parsed JSON) minus every entry that points at the
        answers: a dict whose url or text is blocked, or a blocked URL.
        A string the caller sent (`asked`: the query, echoed) is kept."""
        if isinstance(value, list):
            kept = []
            for item in value:
                if isinstance(
                        item,
                        str) and item.startswith("http") and self.url(item):
                    dropped.append(item)
                elif isinstance(item, dict) and self._bad(item):
                    dropped.append(item.get("url") or "?")
                else:
                    kept.append(self.scrub(item, dropped, asked))
            return kept
        if isinstance(value, dict):
            return {k: self.scrub(v, dropped, asked) for k, v in value.items()}
        # a report or answer that cites the gold file was written from it
        if (isinstance(value, str) and not value.startswith("http")
                and value not in asked and self.text(value)):
            dropped.append("text")
            return ""
        return value

    def _bad(self, item: dict) -> bool:
        url = item.get("url") or ""
        body = " ".join(
            str(item.get(k) or "")
            for k in ("title", "content", "raw_content"))
        return bool(url) and (self.url(url) or self.text(body))


def clean(f: Filter, answer, dropped: list, asked=frozenset()):
    """`answer` scrubbed, and its summaries emptied if it lost anything."""
    answer = f.scrub(answer, dropped, asked)
    if dropped and isinstance(answer, dict):
        for key in SUMMARIES:
            if isinstance(answer.get(key), str):
                answer[key] = ""
    return answer


def _urls(value) -> list[str]:
    if isinstance(value, str):
        return [value]
    return [u for u in value or [] if isinstance(u, str)]


def _usage(answer, keep: bool) -> dict:
    """Tavily's `usage` block, taken out of the answer unless the caller
    asked for it, so the agent sees what it would without the guard."""
    if not isinstance(answer, dict):
        return {}
    u = answer.get("usage") if keep else answer.pop("usage", None)
    return u if isinstance(u, dict) else {}


def guard_rest(f: Filter, endpoint: str, body: dict, send) -> tuple:
    """One POST through the filter. `send(body)` forwards it and returns
    the parsed answer."""
    dropped: list = []
    asked = {v for v in body.values() if isinstance(v, str)}
    if endpoint == "extract":
        urls = _urls(body.get("urls"))
        blocked = [u for u in urls if f.url(u)]
        allowed = [u for u in urls if not f.url(u)]
        dropped += blocked
        failed = [{"url": u, "error": FAILED} for u in blocked]
        if not allowed:
            return {
                "results": [],
                "failed_results": failed,
                "response_time": 0.0
            }, dropped
        gone: list = []
        answer = clean(f, send({**body, "urls": allowed}), gone, asked)
        dropped += gone
        if isinstance(answer, dict):
            answer["failed_results"] = (
                answer.get("failed_results") or []) + failed + [{
                    "url": u,
                    "error": FAILED
                } for u in gone if u not in ("?", "text")]
        return answer, dropped
    if endpoint in ("crawl", "map") and f.url(body.get("url")):
        dropped.append(body["url"])
        return {
            "base_url": body["url"],
            "results": [],
            "response_time": 0.0
        }, dropped
    return clean(f, send(body), dropped, asked), dropped


class _Upstream(Exception):

    def __init__(self, r: httpx.Response):
        self.r = r


def _error(message: str) -> dict:
    return {"detail": {"error": message}}  # Tavily's own error shape


class Guard:
    """The proxy, on a free 127.0.0.1 port, in a thread of this process."""

    def __init__(self,
                 headers: list[str],
                 log: Path,
                 upstream: str = UPSTREAM):
        self.filter = Filter(headers)
        self.log = log
        self.upstream = upstream.rstrip("/")
        self.client = httpx.Client(timeout=TIMEOUT)
        self.lock = threading.Lock()
        guard = self

        class Handler(BaseHTTPRequestHandler):

            def log_message(self, *args):
                pass

            def do_POST(self):
                guard._handle(self, "POST")

            def do_GET(self):
                guard._handle(self, "GET")

        self.server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        self.url = f"http://127.0.0.1:{self.server.server_port}"
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def close(self):
        self.server.shutdown()
        self.server.server_close()
        self.client.close()

    def _handle(self, req, method: str):
        path = req.path.split("?", 1)[0]
        entry: dict = {"method": method, "endpoint": path}
        try:
            if not path.startswith("/rest/"):
                status, answer = 404, _error(f"{path} is not served")
            else:
                entry["endpoint"] = path[len("/rest/"):].strip("/")
                serve = self._post if method == "POST" else self._get
                status, answer = serve(req, entry)
        except Exception as e:  # any failure is the guard's: 502, logged
            status, answer = 502, _error(
                "the Tavily guard could not complete the request")
            entry["error"] = f"{type(e).__name__}: {e}"
        entry["status"] = status
        # a research poll is logged once it is done, not every few seconds
        if entry.get("state") not in ("pending", "in_progress"):
            with self.lock, self.log.open("a") as out:
                out.write(json.dumps(entry) + "\n")
        data = answer if isinstance(answer,
                                    bytes) else json.dumps(answer).encode()
        req.send_response(status)
        req.send_header("Content-Type", "application/json")
        req.send_header("Content-Length", str(len(data)))
        req.end_headers()
        req.wfile.write(data)

    def _auth(self, req) -> dict:
        auth = req.headers.get("Authorization")
        return {} if auth is None else {"Authorization": auth}

    def _post(self, req, entry: dict) -> tuple:
        endpoint = entry["endpoint"]
        body = json.loads(
            req.rfile.read(int(req.headers.get("Content-Length") or 0))
            or b"{}")
        if not isinstance(body, dict):
            return 400, _error("the request body must be a JSON object")
        entry["args"] = {k: v for k, v in body.items() if k != "api_key"}
        if body.get("stream"):
            return 400, _error("research --stream is not available here: "
                               "run it without --stream")
        asked = bool(body.get("include_usage"))

        def send(b: dict):
            if endpoint != "research":
                b = {
                    **b, "include_usage": True
                }  # for the log; dropped below unless asked
            r = self.client.post(f"{self.upstream}/{endpoint}",
                                 json=b,
                                 headers=self._auth(req))
            if r.status_code >= 300:
                raise _Upstream(r)
            return r.json()

        try:
            answer, entry["dropped"] = guard_rest(self.filter, endpoint, body,
                                                  send)
        except _Upstream as e:
            return e.r.status_code, e.r.content
        entry["credits"] = _usage(answer, asked).get("credits")
        return 200, answer

    def _get(self, req, entry: dict) -> tuple:
        # tvly research polls GET research/{id} until the report is done
        endpoint = entry["endpoint"]
        r = self.client.get(f"{self.upstream}/{endpoint}",
                            headers=self._auth(req),
                            params={"include_usage": "true"}
                            if endpoint.startswith("research/") else None)
        if r.status_code >= 300:
            return r.status_code, r.content
        answer = r.json()
        if not isinstance(answer, dict):
            raise ValueError(f"a {type(answer).__name__}, not an object")
        entry["state"] = answer.get("status")
        entry["credits"] = _usage(answer, False).get("credits")
        entry["dropped"] = []
        return 200, clean(self.filter, answer, entry["dropped"])
