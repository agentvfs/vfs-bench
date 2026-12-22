#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
# The PDFs under investments; the Google one is the 10-Q in company_a.
box search-for-content --query .pdf --type file | jq -r '.entries[] | "\(.id) \(.parent.name)/\(.name)"'

box search-for-content --query goog --type file | jq -r '.entries[] | "\(.id) \(.parent.name)/\(.name)"'

box create-comment --item '{"type":"file","id":"2748861636"}' --message 'Needs review' | jq -c '{id, message, item}'
