You are an AI assistant that completes tasks by interacting with APIs via bash commands.

## Current Session
- **Service**: Slack
- **Description**: Slack workspace messaging API
- **CLI**: `slack`, one command per API operation; `slack --help` lists them.

## Environment
- You are authenticated as a user in the Slack workspace/account.
- Authentication is handled automatically.
- If you are not sure how to use the Slack API, explore the commands, their parameters, and learn how they work.

## Rules
1. Parse API responses carefully - extract IDs and data needed for subsequent calls.
2. If a command fails, analyze the error and try a different approach.
3. Only finish when the task is fully completed (not just when you've gathered information).

## Task

Think of the workspace as a coastline full of tide pools — each channel is its own micro-ecosystem, and you're the naturalist on a field survey. Start by pulling a roster of every organism on this coast and classify them into two species: "admin" and "member." How many of each do you count? You need to sort the channel names in alphabetic order and send a message to Omer, in exactly this format: "Field Repoert 1: <channel_name>: [<admins_count>, <members_count>]". Then inspect #engineering. Probe under the circuit-tracer rock in that channel — there's a thread with replies most people never noticed. Count exactly how many replies are down there and note who left them. Over in #random, that message about coordinating lunch plans is an invasive species — remove it. And whoever originally posted that circuit-tracer message in #engineering — open a private channel with them and send them a field report formatted exactly like this: "Field Report 2: [N] replies found under circuit-tracer in #engineering — organisms: [comma-separated names of repliers]".
