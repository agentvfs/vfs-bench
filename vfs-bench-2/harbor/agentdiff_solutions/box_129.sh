#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
# Four FOMC minutes PDFs, all in investments/macroeconomics.
box search-for-content --query fomc --type file | jq -r '.entries[] | "\(.id) \(.parent.name)/\(.name)"'

ids=$(box search-for-content --query fomc --type file | jq -r '.entries[] | select(.name | test("fomc"; "i")) | .id')

dest=$(box create-folder --name FOMC_Reports --parent '{"id":"0"}' | jq -r .id); echo "$dest"

for f in $ids; do box update-file --file-id "$f" --parent "{\"id\":\"$dest\"}" | jq -c '{name, parent: .parent.name}'; done
