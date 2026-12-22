#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
# Two crisis notes: the one in history, and a misfiled one in the root.
box search-for-content --query crisis --type file | jq -r '.entries[] | "\(.id) \(.parent.name)/\(.name)"'

head -n 5 '/box/personal_final/history/2001 crisis notes.txt'

box create-comment --item '{"type":"file","id":"5696874158"}' --message 'Please review this note' | jq -c '{id, message, item}'

box create-task --item '{"type":"file","id":"5696874158"}' --message 'Review content' | jq -c '{id, message, action, item}'
