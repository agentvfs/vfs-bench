#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
# The census CSVs sit one folder below macroeconomics.
box list-items-in-folder --folder-id 1973339758 | jq -r '.entries[] | "\(.id) \(.type) \(.name)"'

box list-items-in-folder --folder-id 9782984299 --limit 5 | jq -c '{total_count, first: [.entries[].name]}'

box update-folder --folder-id 9782984299 --name Census_2018_Data | jq -c '{id, name}'
