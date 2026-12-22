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

I need to do a quick audit of our #engineering channel. Can you get me the full details about the channel and check who's currently in it?

Post the audit results to #general - I want a message showing the exact member count (as a number) and a list of the current members by name.

After that, rename #engineering to "engineering-backend" since that's what the team mainly works on. Then post a follow-up message in #general confirming the rename was successful with the new channel name.
