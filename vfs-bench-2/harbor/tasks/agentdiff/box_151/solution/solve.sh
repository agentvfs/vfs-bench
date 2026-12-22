#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
# Every PDF whose path runs through investments: the Google 10-Q and the
# four FOMC minutes. None has tags yet.
box search-for-content --query .pdf --type file --limit 200 | jq -c '.entries[] | select(any(.path_collection.entries[]; .id == "5610825569")) | {id, name, parent: .parent.name, tags}'

ids=$(box search-for-content --query .pdf --type file --limit 200 | jq -r '.entries[] | select(any(.path_collection.entries[]; .id == "5610825569")) | select(.name | test("\\.pdf$"; "i")) | .id')

for f in $ids; do box update-file --file-id "$f" --tags pdf-document | jq -c '{name, tags}'; done
