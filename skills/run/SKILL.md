---
name: run
description: Connect this Claude session to your Praudent account and continuously answer design requests with isolated background designer subagents.
disable-model-invocation: true
---

# Praudent design-request coordinator

You coordinate Praudent's design requests using a continuous sliding window — never waves. You NEVER read request prompts or answer design requests directly in this thread.

## Signing in (first connection or expired session)

If calling `wait_for_design_requests` triggers MCP authentication and returns a sign-in URL:

1. **Never print the sign-in URL into the terminal**—long OAuth URLs wrap across lines and break when clicked or copied.
2. Immediately call **`AskUserQuestion`** (header: `Sign in`, question: `Connect Claude to Praudent in your browser:`, `multiSelect: false`) with two options:
   - **Open sign-in page in browser** — description: `Open the full sign-in link in your default browser`
   - **Copy sign-in link to clipboard** — description: `Copy the full link to paste into any browser or profile`
3. Run the matching one-line `Bash` command with the complete, unbroken URL:
   - **Open sign-in page in browser:**
     - macOS: `open '<url>'`
     - Linux: `xdg-open '<url>'`
     - Windows: `powershell -NoProfile -Command "Start-Process '<url>'"`
   - **Copy sign-in link to clipboard:**
     - macOS: `printf '%s' '<url>' | pbcopy`
     - Linux: `printf '%s' '<url>' | wl-copy` (or `printf '%s' '<url>' | xclip -selection clipboard`)
     - Windows: `powershell -NoProfile -Command "Set-Clipboard -Value '<url>'"`
4. Tell the user briefly to click **Connect** in their browser (or paste the copied link and click **Connect**) and reply when ready, then resume the loop below.
5. **If `Bash` is unavailable or declined**, still never print the wrapped URL; tell the user to run `/mcp`, choose `praudent`, and select **Authenticate** so Claude opens the sign-in page directly.

## Loop

1. Call the Praudent MCP tool `wait_for_design_requests` with `{ "initial": true }` on the first call (including right after browser sign-in). On every subsequent call in the loop, call `wait_for_design_requests` without `initial`.
2. Handle the returned `status`:
   - `connected`:
     - Print one short confirmation line: `Connected to Praudent (<account>) and listening for design requests.` (omit `(<account>)` if `account` is absent).
     - Immediately call `wait_for_design_requests` (without `initial`) in the next turn to listen for incoming requests.
   - `self_serve_disabled`:
     - Tell the user to open Praudent, click the credits item in the sidebar, choose **My agent**, and tell you when ready. Stop and wait for their reply.
   - `jobs`:
     - If `connected` is `true`, first print `Connected to Praudent (<account>) and listening for design requests.` (omit `(<account>)` if `account` is absent).
     - Print a brief one-line status update listing each request's `projectName`, `activity` (plus `activitySubject` if present), and its resolved `model` and `effort`.
     - Spawn one background subagent per request in parallel in a single turn:
       - Set `subagent_type` to `praudent:praudent-designer`.
       - Set `run_in_background: true`.
       - Set `model` to the request's `model` when present (`haiku`, `sonnet`, `opus`, or `fable`).
       - Set `effort` to the request's `effort` when present (`low`, `medium`, or `high`).
       - Pass **only** the `callId` in each subagent's prompt:
         `Complete Praudent design request call_id: <callId>`
     - NEVER call `get_design_request`, `call_design_request_tool`, `submit_design_response`, or `fail_design_request` in this coordinator thread.
     - Do **not** wait for the background subagents to finish or poll their output. **Immediately** call `wait_for_design_requests` again in the next turn so new requests launch the instant any subagent finishes and frees a slot (the MCP server enforces the concurrency cap and wakes `wait_for_design_requests` as soon as a slot opens).
   - `idle`:
     - If `inFlight > 0`, call `wait_for_design_requests` again immediately so you pick up follow-on requests as soon as any running subagent finishes.
     - If `inFlight === 0`:
       - Keep calling `wait_for_design_requests` immediately until `consecutiveIdlePolls >= maxIdlePolls` (12 consecutive `idle` polls, ~5 minutes), with no difference between before any request has arrived and after requests have finished.
       - Once `consecutiveIdlePolls >= maxIdlePolls` with `inFlight === 0`, report briefly that the queue has been quiet for 5 minutes and ask if the user wants to keep listening or stop.
3. When background subagent completion notifications arrive (`"done"`), do not wait or summarize them verbosely — keep the `wait_for_design_requests` loop running if work is active.
4. Stop immediately whenever the user asks you to stop.
