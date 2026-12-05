---
name: model
description: View or override the Claude model (haiku, sonnet, opus, fable) and reasoning effort used by Praudent's default (UX planning & modeling) and visual-design workers.
disable-model-invocation: true
---

# Praudent worker model configuration

Manage which Claude model and effort level Praudent uses for each worker type. Changes are stored on your Praudent account and take effect on the very next job without restarting Claude.

## Supported options

- **Models:** `haiku`, `sonnet`, `opus`, `fable`
- **Effort:** `low`, `medium`, `high`
- **Worker types:** `default` (UX planning & modeling), `visual-design` (Visual design), or `all`

## Signing in (first connection or expired session)

If calling `praudent_model_config` triggers MCP authentication and returns a sign-in URL:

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
4. Tell the user briefly to click **Connect** in their browser (or paste the copied link and click **Connect**) and reply when ready. Once their next tool call succeeds, print one short confirmation line (`Connected to Praudent (<account>).`, omitting `(<account>)` if absent) before continuing with the steps below.
5. **If `Bash` is unavailable or declined**, still never print the wrapped URL; tell the user to run `/mcp`, choose `praudent`, and select **Authenticate** so Claude opens the sign-in page directly.

## Steps

1. If the user ran `/praudent:model` with **no arguments** (interactive picker flow):
   - Call `praudent_model_config` with `{ "action": "get" }`.
   - Print the current settings in two short lines:
     - **UX planning & modeling (`default`):** `<model>` · `<effort>` effort (`default` or `override`)
     - **Visual design (`visual-design`):** `<model>` · `<effort>` effort (`default` or `override`)
   - Do **not** ask the user to type a command in plain text. Call the built-in **`AskUserQuestion`** tool so they can pick with arrow keys or clicks:
     - **Question 1** (header: `Worker`, question: `Which Praudent worker do you want to configure?`, `multiSelect: false`) with 4 options:
       - `UX planning & modeling` — description: `default · currently <model>, <effort> effort`
       - `Visual design` — description: `visual-design · currently <model>, <effort> effort`
       - `Both workers` — description: `Apply the same model and effort to both worker types`
       - `Reset to defaults` — description: `Clear saved overrides and restore Praudent's defaults`
   - If the user picks **Reset to defaults**:
     - Call `praudent_model_config` with `{ "action": "reset", "worker_type": "all" }` and show the restored active configuration.
     - Stop.
   - Otherwise, call **`AskUserQuestion`** once more with **2 questions together**:
     - **Question 1** (header: `Model`, question: `Which Claude model should it use?`, `multiSelect: false`) with 4 options:
       - `sonnet` — balanced speed and quality (add `(current)` if currently active for the selected worker)
       - `opus` — highest quality (add `(current)` if active)
       - `haiku` — fastest and lightest (add `(current)` if active)
       - `fable` — Fable model family (add `(current)` if active)
     - **Question 2** (header: `Effort`, question: `Which reasoning effort should it use?`, `multiSelect: false`) with 3 options:
       - `medium` — default balance (add `(current)` if active)
       - `high` — deeper reasoning (add `(current)` if active)
       - `low` — faster, lighter reasoning (add `(current)` if active)
   - Call `praudent_model_config` with `{ "action": "set", "worker_type": "<default|visual-design|all>", "model": "<chosen model>", "effort": "<chosen effort>" }`.
   - Confirm the updated active configuration for both worker types concisely.
2. If the user passed **reset** arguments (for example `/praudent:model reset`, `/praudent:model reset default`, or `/praudent:model reset visual-design`):
   - Call `praudent_model_config` with `{ "action": "reset", "worker_type": "<default|visual-design|all>" }`.
   - Display the updated active configuration clearly.
3. If the user passed **set** arguments directly (for example `/praudent:model default opus`, `/praudent:model visual-design fable high`, `/praudent:model default low`, `/praudent:model all sonnet medium`):
   - Parse `worker_type` (`default`, `visual-design`, or `all`), optional `model` (`haiku`, `sonnet`, `opus`, or `fable`), and optional `effort` (`low`, `medium`, or `high`).
   - Call `praudent_model_config` with `{ "action": "set", "worker_type": ..., "model": ..., "effort": ... }`.
   - If it returns `validation_error`, show the exact error message and offer to pick interactively with `AskUserQuestion`.
   - Otherwise, confirm the updated active configuration for both worker types.
