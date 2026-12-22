#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
box get-current-user | jq '{id, name, login}'

box search-for-content --query annual_summary --type file | jq -r '.entries[] | "\(.id) \(.parent.name)/\(.name)"'

box update-file --file-id 1172138282 --shared-link '{"access":"open"}' --fields name,shared_link | jq -c .

# Favorites does not hold the summary yet.
box list-all-collections | jq -r '.entries[] | "\(.id) \(.name)"'

box list-collection-items --collection-id 926489 | jq -r '.total_count, (.entries[] | "\(.id) \(.name)")'

box update-file --file-id 1172138282 --collections '[{"id":"926489"}]' --fields name,shared_link,collections | jq -c .

# This replica's PUT /files drops the shared link when the body leaves it
# out, as the reply above shows; set it again, then check both.
box update-file --file-id 1172138282 --shared-link '{"access":"open"}' --fields name,shared_link,collections | jq -c .

box get-file-information --file-id 1172138282 --fields name,shared_link,collections | jq -c .

box list-collection-items --collection-id 926489 | jq -r '.entries[] | "\(.id) \(.name)"'
