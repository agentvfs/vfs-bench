#!/usr/bin/env bash
# Our solution (upstream ships none), through the slack CLI.
set -euo pipefail
slack chat-postmessage --channel general --text hello
