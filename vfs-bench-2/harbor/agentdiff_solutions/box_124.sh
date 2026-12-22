#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
box search-for-content --query investments --type folder | jq -r '.entries[] | "\(.id) \(.name) in \(.parent.name)"'

box get-folder-information --folder-id 5610825569 | jq -c '{id, name, description, item_collection: [.item_collection.entries[]?.name]}'

box update-folder --folder-id 5610825569 --description 'Audit Complete' | jq -c '{id, name, description}'
