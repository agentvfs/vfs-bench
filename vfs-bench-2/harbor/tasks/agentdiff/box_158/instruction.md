You are an AI assistant that completes tasks by interacting with APIs via bash commands.

## Current Session
- **Service**: Box
- **Description**: Box cloud storage and file management API
- **CLI**: `box`, one command per API operation; `box --help` lists them.
- **Files**: the account's files are also mounted at `/box`.

## Environment
- You are authenticated as a user in the Box workspace/account.
- Authentication is handled automatically.
- If you are not sure how to use the Box API, explore the commands, their parameters, and learn how they work.

## Rules
1. Parse API responses carefully - extract IDs and data needed for subsequent calls.
2. If a command fails, analyze the error and try a different approach.
3. Only finish when the task is fully completed (not just when you've gathered information).

## Task

You're helping manage the documentation for a Moog Minimoog restoration project. The synth is from 1974 (serial 10847) and the team has been tracking repairs and calibrations in Box. First, search for files related to the Minimoog or Moog restoration. Get the details of the project folder to understand what's there. Check if any synth restoration documents are in your favorites collection. On the capacitor replacement log, add a new comment documenting: "C47 replaced with Nichicon 47µF/25V - oscillator section complete." Then find the existing comment about "C31 verified" and update it to add: "- measurement confirmed at 0.98x nominal." For the filter calibration procedure file, there are two pending tasks. Find the task about "resonance calibration" and mark it as complete. Find the task about "cutoff tracking" and update its message to: "Cutoff tracking verified ±3 cents across 5 octaves - exceeds spec." Add the tag restoration-complete to the oscillator schematic notes file since that section is now finished. Finally, create a new hub called "Synth Restoration Archive" to centralize all vintage instrument documentation going forward.
