#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
# Files with fomc in the name; the first result gets the comment.
box search-for-content --query fomc --type file | jq -r '.entries[] | "\(.id) \(.name)"'

first=$(box search-for-content --query fomc --type file | jq -r '.entries[0].id'); echo "$first"

box create-comment --item "{\"type\":\"file\",\"id\":\"$first\"}" --message Relevant | jq -c '{id, message, item}'
