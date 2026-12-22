#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
# The macro CSVs are in investments/macroeconomics; the CPI one is the
# selected price indexes for December 2025.
box list-items-in-folder --folder-id 5610825569 | jq -r '.entries[] | "\(.id) \(.type) \(.name)"'

box list-items-in-folder --folder-id 1973339758 | jq -r '.entries[] | "\(.id) \(.type) \(.name)"'

head -n 2 /box/investments/macroeconomics/selected-price-indexes-december-2025.csv

# Series_reference is column 1 and Series_title_1 column 8, quoted.
ref=$(sed -n 2p /box/investments/macroeconomics/selected-price-indexes-december-2025.csv | cut -d, -f1 | tr -d '"'); title=$(sed -n 2p /box/investments/macroeconomics/selected-price-indexes-december-2025.csv | cut -d, -f8 | tr -d '"'); echo "$ref | $title"

box update-folder --folder-id 1973339758 --name "macro_$(echo "$ref" | tr . _)_$title" --description "series=$ref; title=$title" | jq -c '{id, name, description}'
