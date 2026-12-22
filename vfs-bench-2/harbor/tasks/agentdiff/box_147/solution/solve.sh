#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
# Upload through the mount, then delete (trash) it by id.
printf 'delete-me' > /box/tmp_delete_me.txt

id=$(box list-items-in-folder --folder-id 0 | jq -r '.entries[] | select(.name == "tmp_delete_me.txt") | .id'); echo "$id"

box delete-file --file-id "$id"

box list-items-in-folder --folder-id 0 | jq -r '.entries[] | "\(.id) \(.type) \(.name)"'
