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

I need your help coordinating something for our Polish-Ukrainian debugging session today. We're calling it the "Pierogi vs Varenyky Debug Session" because Olena and Sophie are bringing food during our break!

First, can you check on Sophie Dubois and Olena Petrenko's profiles? I want to make sure I have their roles right when I introduce them to the rest of the team. Also, I need to catch up on what's been happening in the engineering channel - there were some login issues discussed that might be relevant.

Could you find any channels that might already be discussing this topic, and if there isn't a dedicated space yet, please create a new channel for our pierogi-vs-varenyky session? We should also post a heads-up in core-infra about our debugging plans.

Oh, and Aisha left a great message earlier that I want to react to with a thumbs up. Also, I need to remove someone from one of our project channels who's no longer on the team. Thanks!
