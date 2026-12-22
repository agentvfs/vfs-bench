#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
box search-for-content --query transport-april-2025-csv.csv --type file | jq -r '.entries[] | "\(.id) \(.parent.name)/\(.name)"'

size=$(box get-file-information --file-id 1421498350 --fields name,size | jq -r .size); echo "$size"

# 1 MB is 1048576 bytes.
if [ "$size" -gt 1048576 ]; then new=large_transport.csv; else new=small_transport.csv; fi; box update-file --file-id 1421498350 --name "$new" | jq -c '{id, name, size}'
