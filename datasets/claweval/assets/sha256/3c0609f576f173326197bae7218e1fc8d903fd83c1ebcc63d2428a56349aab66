#!/bin/sh
set -e
# Store the commands and observations that the reference actually executed.
{
    printf '{"schema_version":"ATIF-v1.6","session_id":"oracle","agent":{"name":"oracle","version":"1"},"steps":['
    n=1
    while test -f "/tmp/oracle/$n.cmd"; do
        printf '{"step_id":%s,"source":"agent","message":"","tool_calls":[{"tool_call_id":"call_%s","function_name":"shell","arguments":{"command":' "$n" "$n"
        jq -Rs . < "/tmp/oracle/$n.cmd"
        printf '}}],"observation":{"results":[{"source_call_id":"call_%s","content":' "$n"
        jq -Rs . < "/tmp/oracle/$n.out"
        printf '}] }},'
        n=$((n + 1))
    done
    printf '{"step_id":%s,"source":"agent","message":' "$n"
    jq -Rs . < /solution/reply.md
    printf '}]}\n'
} > /logs/agent/trajectory.json
