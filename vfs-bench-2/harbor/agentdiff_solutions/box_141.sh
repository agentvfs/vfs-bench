#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
hub=$(box create-box-hub --title 'Model Evaluations' | jq -r .id); echo "$hub"

box search-for-content --query agent-diff-research --type folder | jq -r '.entries[] | "\(.id) \(.name)"'

box list-items-in-folder --folder-id 1173971943 | jq -r '.entries[] | "\(.id) \(.type) \(.name)"'

# Each one is a model's run over the benchmark: prompts with pass/fail and scores.
for f in /box/agent-diff-research/*.json; do echo "$f"; head -c 200 "$f"; echo; done

ops=$(box list-items-in-folder --folder-id 1173971943 | jq -c '[.entries[] | select(.type == "file" and (.name | endswith(".json"))) | {action: "add", item: {type: "file", id}}]'); box manage-box-hub-items --hub-id "$hub" --operations "$ops"
