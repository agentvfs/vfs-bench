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

I need some help getting our Lunar New Year product launch coordination sorted out. We're targeting APAC markets and I want to make sure we're being culturally sensitive with our timing and messaging.

First, can you help me figure out who on our team has the right expertise for this? I need to reach out directly to our frontend person about some UI elements that need to be adapted, and also connect with our engineering lead separately about the technical rollout schedule.

Also, I noticed the #project-alpha-dev channel might have some people who aren't really needed for this particular launch, and I want to keep discussions focused. Can you check who's currently in that channel? We may need to streamline the membership a bit - I think there are a couple of folks who were added for previous projects but don't need to be looped in on the APAC launch details.
