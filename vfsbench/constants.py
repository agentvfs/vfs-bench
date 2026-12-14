"""Controller defaults shared by the server, runner and verifier."""

import os

DEFAULT_ENDPOINT = "http://127.0.0.1:8931"
# Workspaces can outnumber these resource-intensive operations. Grading
# and simulation each have a separate budget so neither starves the other.
MAX_GRADERS = min(4, os.cpu_count() or 1)
# One resident Node worker per controller keeps the catalog shared.
# Increase only for workloads dominated by simultaneous simulated calls.
DEFAULT_AUTOMATION_WORKERS = 1
MAX_AUTOMATION_WORKERS = 4
