#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
box create-folder --name Backup --parent '{"id":"0"}' | jq -c '{id, name, parent: .parent.name}'

inner=$(box create-folder --name Backup --parent '{"id":"5610825569"}' | jq -r .id); echo "$inner"

box update-folder --folder-id "$inner" --name Backup_in_investments | jq -c '{id, name, parent: .parent.name}'
