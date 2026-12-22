#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
box create-box-hub --title 'Research Center' | jq -c '{id, title}'
