#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
box search-for-content --query 'Buenos Aires' --type folder | jq -r '.entries[] | "\(.id) \(.name) in \(.parent.name)"'

box list-items-in-folder --folder-id 1206853609 | jq -r '.entries[] | "\(.id) \(.type) \(.name)"'

box search-for-content --query 'dirty war' --type file | jq -r '.entries[] | "\(.id) \(.size) \(.parent.name)/\(.name)"'

# Two markdown copies of the Dirty War notes, the same size; the "(1)" one
# is the copy.
cmp '/box/personal_final/history/Buenos Aires/dirty war overview - class notes.md' '/box/personal_final/history/Buenos Aires/dirty war overview - class notes (1).md' && echo identical

box delete-file --file-id 3320893579
