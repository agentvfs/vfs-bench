#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
# investments holds only subfolders, so count the files anywhere under it:
# every file whose path runs through investments.
box list-items-in-folder --folder-id 5610825569 | jq -r '.entries[] | "\(.id) \(.type) \(.name)"'

n=$(box search-for-content --query . --type file --limit 200 | jq '[.entries[] | select(any(.path_collection.entries[]; .id == "5610825569"))] | length'); echo "$n"

box update-folder --folder-id 5610825569 --description "$n" | jq -c '{id, name, description}'
