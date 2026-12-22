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

Aisha, Lukasz, Gabriel, Nick, and Priya want to launch a collaborative radio drama called "Phantom Frequencies" — a serialized fiction project where each person broadcasts a story from their timezone. They got the idea from all the talk about signal latency, CDN routing, and transmission in the workspace. Set them up with a channel called #phantom-frequencies, give it a topic that fits the concept (need to mention "Phantom Frequencies"), and get everyone in. Check Aisha's profile to confirm her timezone for the broadcast schedule, and DM her separately to ask about her episode's Lagos-blackout storyline. Write a first post in the channel that draws on whatever transmission and signal discussions you can find in the workspace. Also, that :eyes: reaction you left on the circuit-tracer message in #engineering — remove it, it's stale. There's a channel called #product-growth you're not in — pop in and check if there's anything about the APAC launch that could feed into the drama's world-building, then leave once you've got what you need. If you find in this chat a user with any user with a name that contains "incognito" ping them to change the nickname to "anything" - we need to maintain a trustful atmosphere here. And that #project-alpha channel that's basically just you — archive it, nobody's using it.
