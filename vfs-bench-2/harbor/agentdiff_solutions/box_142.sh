#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
# The topic folders under history/readings.
box list-items-in-folder --folder-id 2113564020 | jq -r '.entries[] | "\(.id) \(.type) \(.name)"'

# Every file in them, then the names that appear in more than one folder.
for d in $(box list-items-in-folder --folder-id 2113564020 | jq -r '.entries[] | select(.type == "folder") | .id'); do box list-items-in-folder --folder-id "$d" --limit 1000 | jq -c --arg d "$d" '.entries[] | select(.type == "file") | {id, name, folder: $d}'; done > /workspace/readings_files.jsonl

jq -s -c 'group_by(.name)[] | select(map(.folder) | unique | length > 1)' /workspace/readings_files.jsonl

# One: "intro to hist methods.md" in ethics and in methodology, the same text.
cmp '/box/personal_final/history/readings/ethics/intro to hist methods.md' '/box/personal_final/history/readings/methodology/intro to hist methods.md' && echo identical

# It is an introduction to historical methods, so methodology keeps it and
# the stray copy in ethics goes to the trash.
box delete-file --file-id 8847291036

box get-file-information --file-id 8847291036 --fields name,item_status | jq -c .
