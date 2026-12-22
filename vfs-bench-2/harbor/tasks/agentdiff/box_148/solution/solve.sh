#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
# The notes are in personal_final/history.
box search-for-content --query '2001 crisis notes.txt' --type file | jq -r '.entries[] | "\(.id) \(.parent.name)/\(.name)"'

box get-file-information --file-id 5696874158 --fields name,size,file_version | jq -c .

# Download, append the line, and write it back over the same file: a new
# version, not a new file.
cp '/box/personal_final/history/2001 crisis notes.txt' /workspace/notes.txt; tail -c 1 /workspace/notes.txt | od -c | head -n 1

echo 'UPDATED: Version 2' >> /workspace/notes.txt; tail -n 2 /workspace/notes.txt

cp /workspace/notes.txt '/box/personal_final/history/2001 crisis notes.txt'

box get-file-information --file-id 5696874158 --fields name,size,file_version | jq -c .
