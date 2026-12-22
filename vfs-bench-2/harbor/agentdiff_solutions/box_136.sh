#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
box search-for-content --query transport --type file | jq -r '.entries[] | "\(.id) \(.parent.name)/\(.name)"'

# Every line, the header among them, ends in a newline.
n=$(wc -l < /box/investments/macroeconomics/transport-april-2025-csv.csv | tr -d ' '); echo "$n"

box create-comment --item '{"type":"file","id":"1421498350"}' --message "Line count: $n" | jq -c '{id, message, item}'
