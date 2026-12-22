#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
# Files directly under history; the week 3 reading is the misfiled one.
box list-items-in-folder --folder-id 1660804823 | jq -r '.entries[] | "\(.id) \(.type) \(.name)"'

head -n 5 '/box/personal_final/history/digital history methods - week 3 reading.txt'

box list-items-in-folder --folder-id 2113564020 | jq -r '.entries[] | "\(.id) \(.type) \(.name)"'

box update-file --file-id 2797160615 --parent '{"id":"7905906319"}' | jq -c '{name, parent: .parent.name}'
