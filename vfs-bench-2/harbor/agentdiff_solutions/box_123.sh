#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
# The folder has no tags yet, so the three are its whole list.
box search-for-content --query investments --type folder | jq -r '.entries[] | "\(.id) \(.name) in \(.parent.name)"'

box get-folder-information --folder-id 5610825569 --fields name,tags | jq -c .

box update-folder --folder-id 5610825569 --tags finance --tags investments --tags quarterly | jq -c '{id, name, tags}'
