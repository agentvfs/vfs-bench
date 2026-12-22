#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
# The macro-data folder is investments/macroeconomics; its transport CSV is
# the April 2025 one.
box list-items-in-folder --folder-id 1973339758 | jq -r '.entries[] | "\(.id) \(.type) \(.name)"'

head -n 2 /box/investments/macroeconomics/transport-april-2025-csv.csv

row=$(sed -n 2p /box/investments/macroeconomics/transport-april-2025-csv.csv); ref=$(echo "$row" | cut -d, -f1); period=$(echo "$row" | cut -d, -f2); value=$(echo "$row" | cut -d, -f3); echo "$ref $period $value"

name="transport_$(echo "$ref" | tr . _)_$(echo "$period" | tr . _).txt"; printf 'Series_reference: %s\nPeriod: %s\nData_value: %s\n' "$ref" "$period" "$value" > "/box/investments/macroeconomics/$name"; echo "$name"

box list-items-in-folder --folder-id 1973339758 | jq -r '.entries[] | select(.name | startswith("transport_")) | "\(.id) \(.name)"'
