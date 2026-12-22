#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
# investments holds only subfolders, so look at every file under it.
box list-items-in-folder --folder-id 5610825569 | jq -r '.entries[] | "\(.id) \(.type) \(.name)"'

box search-for-content --query . --type file --limit 200 | jq -c '[.entries[] | select(any(.path_collection.entries[]; .id == "5610825569")) | {id, name, size}] | sort_by(.size)' > /workspace/investments_files.json; jq -r '.[0], .[-1] | "\(.id) \(.size) \(.name)"' /workspace/investments_files.json

# Keep each one's extension.
small=$(jq -r '.[0].id' /workspace/investments_files.json); small_ext=$(jq -r '.[0].name | split(".") | last' /workspace/investments_files.json)

large=$(jq -r '.[-1].id' /workspace/investments_files.json); large_ext=$(jq -r '.[-1].name | split(".") | last' /workspace/investments_files.json)

box update-file --file-id "$small" --name "smallest_file.$small_ext" | jq -c '{id, name}'

box update-file --file-id "$large" --name "largest_file.$large_ext" | jq -c '{id, name}'
