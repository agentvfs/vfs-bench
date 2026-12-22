#!/usr/bin/env bash
# Our solution (upstream ships none), through the box CLI and the /box mount.
set -euo pipefail
# history/readings and its six topic folders.
box list-items-in-folder --folder-id 2113564020 | jq -r '.entries[] | "\(.id) \(.type) \(.name)"'

pdfs=$(box create-folder --name PDFs --parent '{"id":"2113564020"}' | jq -r .id); docs=$(box create-folder --name Word_Docs --parent '{"id":"2113564020"}' | jq -r .id); md=$(box create-folder --name Markdown --parent '{"id":"2113564020"}' | jq -r .id); echo "$pdfs $docs $md"

# Every file in the topic folders.
box list-items-in-folder --folder-id 2113564020 | jq -c '[.entries[] | select(.type == "folder" and .name != "PDFs" and .name != "Word_Docs" and .name != "Markdown") | {id, name}]' > /workspace/topics.json; cat /workspace/topics.json

for d in $(jq -r '.[].id' /workspace/topics.json); do box list-items-in-folder --folder-id "$d" --limit 1000 | jq -c --arg d "$d" --slurpfile t /workspace/topics.json '.entries[] | {id, type, name, folder: $d, folder_name: ($t[0][] | select(.id == $d) | .name)}'; done > /workspace/readings.jsonl; jq -r '"\(.folder_name)/\(.name)"' /workspace/readings.jsonl

# Where each .pdf, .docx and .md goes. Two "intro to hist methods.md" would
# collide in Markdown: the one in methodology keeps the name, the stray copy
# in ethics gets its topic folder in its name.
jq -s -c --arg pdf "$pdfs" --arg docx "$docs" --arg md "$md" 'map(select(.type == "file") | . + {ext: (.name | split(".") | last)} | select(.ext == "pdf" or .ext == "docx" or .ext == "md") | . + {dest: {pdf: $pdf, docx: $docx, md: $md}[.ext]}) | group_by([.dest, .name])[] | sort_by(.folder_name != "methodology") | to_entries[] | .key as $i | .value | .folder_name as $f | if $i == 0 then . else .name = (.name | sub("\\.(?<e>[^.]+)$"; " (\($f)).\(.e)")) end' /workspace/readings.jsonl > /workspace/moves.jsonl; jq -r '"\(.id) -> \(.dest) \(.name)"' /workspace/moves.jsonl

jq -r '[.id, .dest, .name] | @tsv' /workspace/moves.jsonl | while IFS="$(printf '\t')" read -r id dest name; do box update-file --file-id "$id" --parent "{\"id\":\"$dest\"}" --name "$name" | jq -r '"\(.parent.name)/\(.name)"'; done

# What is left in the topic folders is plain-text notes. Flattening the
# structure puts them directly in history/readings, which empties the folders.
for d in $(jq -r '.[].id' /workspace/topics.json); do box list-items-in-folder --folder-id "$d" | jq -r '.entries[] | "\(.id) \(.type) \(.name)"'; done

for d in $(jq -r '.[].id' /workspace/topics.json); do for f in $(box list-items-in-folder --folder-id "$d" | jq -r '.entries[] | select(.type == "file") | .id'); do box update-file --file-id "$f" --parent '{"id":"2113564020"}' | jq -r '"\(.parent.name)/\(.name)"'; done; done

# The topic folders are empty now; delete them.
for d in $(jq -r '.[].id' /workspace/topics.json); do echo "$d $(box list-items-in-folder --folder-id "$d" | jq .total_count)"; box delete-folder --folder-id "$d"; done

box list-items-in-folder --folder-id 2113564020 | jq -r '.entries[] | "\(.id) \(.type) \(.name)"'
