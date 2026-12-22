#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
# Two text files match: the notes in history and one in the root.
box search-for-content --query crisis | jq -r '.entries[] | "\(.id) \(.type) \(.parent.name)/\(.name)"'

grep -c 2001 '/box/personal_final/history/2001 crisis notes.txt' /box/misfiled_crisis_notes.txt || true

# The root one mentions 2001 and is not in history, so it moves there.
box search-for-content --query history --type folder | jq -r '.entries[] | "\(.id) \(.name) in \(.parent.name)"'

box update-file --file-id 9979104500 --parent '{"id":"1660804823"}' | jq -c '{name, parent: .parent.name}'
