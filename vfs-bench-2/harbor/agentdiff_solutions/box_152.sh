#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
# The minutes are fomcminutesYYYYMMDD.pdf in investments/macroeconomics.
box list-items-in-folder --folder-id 1973339758 | jq -r '.entries[] | "\(.id) \(.type) \(.name)"'

# The description names the meeting's month and year, as in the example.
box list-items-in-folder --folder-id 1973339758 | jq -r '.entries[] | select(.name | test("^fomcminutes[0-9]{8}\\.pdf$")) | (.name | capture("(?<y>[0-9]{4})(?<m>[0-9]{2})(?<d>[0-9]{2})")) as $t | "\(.id)\tFOMC minutes from \(["January","February","March","April","May","June","July","August","September","October","November","December"][($t.m | tonumber) - 1]) \($t.y)"' > /workspace/fomc.tsv; cat /workspace/fomc.tsv

while IFS="$(printf '\t')" read -r id desc; do box update-file --file-id "$id" --description "$desc" | jq -c '{name, description}'; done < /workspace/fomc.tsv
