#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
box search-for-content --query macroeconomics --type folder | jq -r '.entries[] | "\(.id) \(.name) in \(.parent.name)"'

box update-folder --folder-id 1973339758 --name 'Global Economics' | jq -c '{id, name}'
