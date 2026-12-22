#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
hub=$(box create-box-hub --title 'Economic Data' | jq -r .id); echo "$hub"

box search-for-content --query macroeconomics --type folder | jq -r '.entries[] | "\(.id) \(.name) in \(.parent.name)"'

box manage-box-hub-items --hub-id "$hub" --operations '[{"action":"add","item":{"type":"folder","id":"1973339758"}}]'
