#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
# The display name is the user's name.
box get-current-user | jq '{id, name, login}'

name=$(box get-current-user | jq -r .name)

box create-folder --name "$name" --parent '{"id":"0"}' | jq -c '{id, name, parent: .parent.name}'
