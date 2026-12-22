#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
box search-for-content --query crisis --type file | jq -r '.entries[] | "\(.id) \(.parent.name)/\(.name)"'

# The notes' section on the December uprising quotes the slogan.
grep -n -A 12 'DECEMBER UPRISING' '/box/personal_final/history/2001 crisis notes.txt'

slogan=$(grep 'Slogan:' '/box/personal_final/history/2001 crisis notes.txt' | sed 's/.*Slogan: "\([^"]*\)".*/\1/'); echo "$slogan"

box create-comment --item '{"type":"file","id":"5696874158"}' --message "$slogan" | jq -c '{id, message, item}'
