#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
# The CSV is in investments/macroeconomics; move it up into investments.
box search-for-content --query transport-april-2025-csv.csv --type file | jq -r '.entries[] | "\(.id) \(.parent.name)/\(.name)"'

box search-for-content --query investments --type folder | jq -r '.entries[] | "\(.id) \(.name) in \(.parent.name)"'

box update-file --file-id 1421498350 --parent '{"id":"5610825569"}' | jq -c '{name, parent: .parent.name}'
