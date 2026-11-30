import json
import posixpath
import re
import shlex
from collections import Counter, defaultdict
from contextvars import ContextVar
from dataclasses import dataclass, field
from uuid import uuid4

from aiohttp import TraceConfig
from mirage.cache.index.scope import command_scope, command_started
from mirage.workspace.shell_execution import ShellExecution
from mirage.workspace.workspace import Workspace


def flatten(text):
    # Match the upstream ERPBench mount witness normalization.
    text = re.sub(r"\\+u([0-9a-fA-F]{4})", lambda m: chr(int(m[1], 16)), text)
    return re.sub(r"\\+[nrt]|\\|\s+", "", text).lower()


def shows(output, witness):
    return bool(output) and all(
        flatten(v) in output
        for v in witness.get("all", ())) and ("any" not in witness or any(
            flatten(v) in output for v in witness["any"]))


@dataclass
class ReadCall:
    command: str | None = None
    ordinal: int = 0
    cwd: str | None = None
    key: str | None = None
    partial: bytearray | None = None
    reads: list = field(default_factory=list)
    shown: list = field(default_factory=list)

    def finish(self, output):
        if self.reads:
            text = flatten(output)
            self.shown.extend((index, witness) for index, witness in self.reads
                              if shows(text, witness))
            self.reads.clear()


class DeliveredStream:
    """Observe only chunks pulled by the stream's consumer."""

    def __init__(self, events, call, current):
        self.events = events
        self.current = current
        self.call = call
        call.partial = bytearray()

    def __aiter__(self):
        return self

    async def __anext__(self):
        token = self.current.set(self.call)
        try:
            event = await anext(self.events)
        except StopAsyncIteration:
            self.close()
            raise
        finally:
            self.current.reset(token)
        self.call.partial.extend(
            event if isinstance(event, bytes) else event.data)
        return event

    def close(self):
        if self.call.partial is not None:
            self.call.finish(self.call.partial.decode(errors="replace"))
            self.call.partial = None

    async def aclose(self):
        try:
            if hasattr(self.events, "aclose"):
                await self.events.aclose()
        finally:
            self.close()

    async def release(self):
        try:
            await self.events.release()
        finally:
            self.close()


class EvidenceFiles:

    def __init__(self, files, evidence):
        self.files = files
        self.evidence = evidence

    def __getattr__(self, name):
        return getattr(self.files, name)

    def _for_session(self, session_id):
        return EvidenceFiles(self.files._for_session(session_id),
                             self.evidence)

    async def readdir(self, path, **kwargs):
        if self.evidence.current.get() is not None:
            return await self.files.readdir(path, **kwargs)
        call = ReadCall()
        token = self.evidence.current.set(call)
        try:
            names = await self.files.readdir(path, **kwargs)
            call.finish("\n".join(names))
            return names
        finally:
            self.evidence.current.reset(token)

    async def read(self, path, *args, **kwargs):
        if self.evidence.current.get() is not None:
            return await self.files.read(path, *args, **kwargs)
        call = ReadCall()
        token = self.evidence.current.set(call)
        try:
            result = await self.files.read(path, *args, **kwargs)
            if isinstance(result, bytes):
                call.finish(result.decode(errors="replace"))
                return result
            return DeliveredStream(result, call, self.evidence.current)
        finally:
            self.evidence.current.reset(token)


class EvidenceWorkspace(Workspace):

    def __init__(self, evidence, **kwargs):
        self.evidence = evidence
        super().__init__(**kwargs)

    @property
    def vfs(self):
        return EvidenceFiles(super().vfs, self.evidence)

    async def _bind_session(self, session_id, run):
        # Give each direct VFS operation the same freshness boundary as a
        # shell command. Outside a command Mirage normally trusts listings
        # briefly, even after another client changes the mock.
        if command_started() is not None:
            return await super()._bind_session(session_id, run)
        async with command_scope():
            return await super()._bind_session(session_id, run)

    async def shell(self, command, *args, **kwargs):
        evidence = self.evidence
        if evidence.current.get() is not None:
            return await super().shell(command, *args, **kwargs)
        call = ReadCall(command, evidence.command_counts[command],
                        kwargs.get("cwd"))
        evidence.command_counts[command] += 1
        token = evidence.current.set(call)
        try:
            result = await super().shell(command, *args, **kwargs)
            if isinstance(result, ShellExecution):
                result.events = DeliveredStream(result.events, call,
                                                evidence.current)
            elif call.reads:
                call.finish((await result.stdout_str()) + "\n" +
                            (await result.stderr_str()))
            return result
        finally:
            evidence.current.reset(token)


def sdk_outputs(messages, cwd, observed):
    """Group SDK tool replies and subsequent polls by shell invocation."""
    commands, sessions, replies = {}, {}, {}
    pending = defaultdict(set)
    overlapping = set()
    if not isinstance(messages, (list, tuple)):
        return {}, overlapping
    for message in messages:
        if not isinstance(message, dict):
            continue
        kind = message.get("type")
        ident = message.get("call_id")
        if not isinstance(ident, str):
            continue
        if kind == "function_call" and message.get("name") in ("exec_command",
                                                               "write_stdin"):
            try:
                args = json.loads(message.get("arguments", ""))
            except (TypeError, ValueError):
                continue
            if not isinstance(args, dict):
                continue
            if message["name"] == "exec_command":
                command = args.get("cmd")
                if not isinstance(command, str):
                    continue
                # The Agents SDK prepends a directory change to the actual
                # shell invocation, while its transcript keeps cmd and workdir
                # separate. Match the exact invocation observed by Mirage.
                workdir = args.get("workdir")
                if isinstance(workdir, str) and workdir.strip():
                    path = posixpath.normpath(
                        posixpath.join(cwd or "", workdir))
                    wrapped = f"cd {shlex.quote(path)} || exit\n{command}"
                    if wrapped in observed:
                        command = wrapped
                commands[ident] = command
                running = pending[command]
                if running:
                    overlapping.add(command)
                running.add(ident)
                replies[ident] = []
            else:
                session_id = str(args.get("session_id"))
                if session_id in sessions:
                    commands[ident] = sessions[session_id]
        elif kind == "function_call_output" and ident in commands:
            origin = ident if ident in replies else commands[ident]
            output = message.get("output", "")
            if not isinstance(output, str):
                continue
            boundary = re.search(r"^(?:Output|Final output):\n", output, re.M)
            header = output[:boundary.start()] if boundary else output
            session = re.search(r"Process running with session ID (\d+)",
                                header)
            if session:
                sessions[session[1]] = origin
            else:
                pending[commands[origin]].discard(origin)
            if boundary:
                replies[origin].append(output[boundary.end():])
    by_command = defaultdict(list)
    for ident, parts in replies.items():
        by_command[commands[ident]].append(flatten("".join(parts)))
    return by_command, overlapping


class ReadEvidence:

    def __init__(self):
        self.current = ContextVar("erpbench_shell", default=None)
        self.calls = {}
        self.command_counts = Counter()

    async def install(self, workspace):
        # Tag each private mount's own HTTP requests in the caller's context.
        # The mock returns the indices and witnesses from that request.
        config = TraceConfig()
        config.on_request_start.append(self.tag_request)
        config.freeze()
        for mount in workspace.mounts():
            if mount.prefix.rstrip("/") not in {
                    "/gmail", "/drive", "/sheets", "/slack"
            }:
                continue
            accessor = mount.vfs.accessor
            owner = getattr(accessor, "token_manager", accessor)
            pool = owner.pool
            pool.get().trace_configs.append(config)

    async def tag_request(self, session, context, params):
        call = self.current.get()
        if call is not None:
            if call.key is None:
                call.key = uuid4().hex
                self.calls[call.key] = call
            params.headers["X-VFSBench-Read"] = call.key

    def receive(self, key, reads):
        if key in self.calls:
            self.calls[key].reads.extend(reads)

    def visible(self, agent):
        messages = (agent or {}).get("messages", ())
        outputs = {
            cwd: sdk_outputs(messages, cwd, self.command_counts)
            for cwd in {call.cwd
                        for call in self.calls.values()}
        }
        visible = []
        for call in self.calls.values():
            delivered, overlapping = outputs[call.cwd]
            # Repeated concurrent commands can have indistinguishable SDK
            # replies. Only credit evidence visible in every candidate.
            if delivered and call.command is not None:
                if call.command not in delivered:
                    continue
            candidates = delivered.get(call.command, ())
            if (candidates and call.command not in overlapping
                    and len(candidates) == self.command_counts[call.command]):
                candidates = (candidates[call.ordinal], )
            shown = call.shown
            if call.partial is not None:
                text = flatten(call.partial.decode(errors="replace"))
                shown = shown + [(idx, w)
                                 for idx, w in call.reads if shows(text, w)]
            for index, witness in shown:
                if all(shows(output, witness) for output in candidates):
                    visible.append(index)
        return visible
