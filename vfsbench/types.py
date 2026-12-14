"""Data passed between runners, trials and verifiers."""

from __future__ import annotations

import math
from dataclasses import asdict, dataclass, field


@dataclass(frozen=True)
class AgentResult:
    """Runner-observed output of the attempt. Any of these fields may be
    absent."""

    final_answer: str | None = None
    metadata: dict = field(default_factory=dict)
    output: dict | list | str | int | float | bool | None = None


@dataclass(frozen=True)
class CommandResult:
    stdout: str
    stderr: str
    return_code: int


@dataclass(frozen=True)
class CommandEvent:
    command: str
    cwd: str | None
    started_at: str
    finished_at: str
    return_code: int | None
    stdout: str
    stderr: str


@dataclass(frozen=True)
class TrialTrace:
    commands: tuple[CommandEvent, ...] = ()
    agent: dict | None = None
    workspace_events: tuple[dict, ...] = ()


@dataclass(frozen=True)
class VerificationResult:
    reward: float
    details: dict = field(default_factory=dict)

    def __post_init__(self):
        if not isinstance(self.reward,
                          (float, int)) or not math.isfinite(self.reward):
            raise ValueError("Verifier reward must be finite")

    @classmethod
    def from_metrics(cls, metrics: dict) -> VerificationResult:
        return cls(metrics["reward"], {
            k: v
            for k, v in metrics.items() if k != "reward"
        })


@dataclass(frozen=True)
class TrialReport:
    trial_id: str
    task_id: str
    dataset: str | None
    repo_id: str | None
    revision: str | None
    snapshot: str | None
    started_at: str | None
    closed_at: str | None
    trace: TrialTrace
    result: AgentResult | None
    verification: VerificationResult | None
    verification_error: str | None
    startup_error: str | None = None

    def to_dict(self) -> dict:
        return asdict(self)
