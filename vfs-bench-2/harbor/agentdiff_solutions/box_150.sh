#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
# The minutes are fomcminutes<date>.pdf in investments/macroeconomics.
box search-for-content --query fomc --type file | jq -r '.entries[] | "\(.id) \(.parent.name)/\(.name)"'

hub=$(box create-box-hub --title 'Fed Minutes Archive' | jq -r .id); echo "$hub"

ops=$(box search-for-content --query fomc --type file | jq -c '[.entries[] | select(.name | test("^fomc.*\\.pdf$"; "i")) | {action: "add", item: {type: "file", id}}]'); box manage-box-hub-items --hub-id "$hub" --operations "$ops"
