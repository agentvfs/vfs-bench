#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
# The history folder is personal_final/history; a new file there is an upload.
box search-for-content --query history --type folder | jq -r '.entries[] | "\(.id) \(.name) in \(.parent.name)"'

echo 'Hi, I am working on history project' > /box/personal_final/history/history_project_note.txt

box list-items-in-folder --folder-id 1660804823 | jq -r '.entries[] | select(.type == "file") | "\(.id) \(.name)"'
