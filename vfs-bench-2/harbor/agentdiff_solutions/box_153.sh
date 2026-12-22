#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
# The Google 10-Q is in investments/company_a.
box search-for-content --query 10-q --type file | jq -r '.entries[] | "\(.id) \(.parent.name)/\(.name)"'

box list-file-comments --file-id 2748861636 | jq -r '.entries[] | "\(.id) \(.message)"'

n=$(box list-file-comments --file-id 2748861636 | jq '.total_count'); echo "$n"

box create-folder --name "File_Has_${n}_Comments" --parent '{"id":"0"}' | jq -c '{id, name}'
