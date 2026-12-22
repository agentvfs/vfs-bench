#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
beta=$(box create-folder --name Project_Beta --parent '{"id":"0"}' | jq -r .id); echo "$beta"

docs=$(box create-folder --name Docs --parent "{\"id\":\"$beta\"}" | jq -r .id); echo "$docs"

# The tips are in history/readings/oral history.
box search-for-content --query 'interviewing tips FINAL.txt' --type file | jq -r '.entries[] | "\(.id) \(.parent.name)/\(.name)"'

box update-file --file-id 1364279594 --parent "{\"id\":\"$docs\"}" | jq -c '{name, parent: .parent.name}'
