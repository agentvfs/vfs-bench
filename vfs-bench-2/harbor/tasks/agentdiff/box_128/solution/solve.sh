#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
box list-all-box-hubs | jq -r '.entries[] | "\(.id) \(.title)"'

n=$(box list-all-box-hubs | jq '.entries | length'); echo "$n"

box create-folder --name "Hubs_Found_$n" --parent '{"id":"0"}' | jq -c '{id, name}'
