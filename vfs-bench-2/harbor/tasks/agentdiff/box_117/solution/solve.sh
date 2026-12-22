#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
# Find the investments folder.
box search-for-content --query investments --type folder | jq -r '.entries[] | "\(.id) \(.name) in \(.parent.name)"'

inv=$(box search-for-content --query investments --type folder | jq -r '.entries[] | select(.name == "investments") | .id')

box create-folder --name Analysis_2026 --parent "{\"id\":\"$inv\"}" | jq -c '{id, name, parent: .parent.name}'
