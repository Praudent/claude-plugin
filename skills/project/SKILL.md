---
name: project
description: Choose which Praudent project (Draft for projects you own, or latest published Version for shared projects) is bound to this repository/folder.
disable-model-invocation: true
---

# Select a Praudent project for this workspace

Bind a Praudent project to the current working directory so coding sessions automatically inspect the right Product Model and HTML designs. Bindings are stored per workspace path on your Praudent account and never modify files in your repository.

## Signing in (first connection or expired session)

If calling a Praudent MCP tool triggers authentication and returns a sign-in URL:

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

1. Determine the current workspace path (the current working directory / repository root).
2. If the user ran `/praudent:project clear`:
   - Call `praudent_select_project` with `{ "workspace": "<cwd>", "project_id": null }`.
   - Confirm that this folder is no longer bound to a Praudent project and stop.
3. Call `praudent_projects` with `{ "workspace": "<cwd>" }`.
   - If the list is empty, tell the user no accessible Praudent projects were found for their signed-in account and stop.
4. If the user passed a project name or ID (for example `/praudent:project Habit Tracker`):
   - Match case-insensitively by exact ID, exact name, or unique partial name against the returned `projects`.
   - If exactly one project matches, call `praudent_select_project` with `{ "workspace": "<cwd>", "project_id": "<matched projectId>" }`, confirm the binding (including whether it reads the live Draft or a published Version, plus ready design count), and stop.
   - If multiple projects match, continue to step 5 showing only the matching projects.
5. Interactive picker flow (when no argument was given or multiple projects matched):
   - Do **not** ask the user to type a project ID in plain text. Use the built-in **`AskUserQuestion`** tool so they can choose with arrow keys or clicks:
     - **Question** (header: `Project`, question: `Which Praudent project should this folder use?`, `multiSelect: false`).
     - If there are **1–4 projects**, show all of them as options:
       - Label: `<project.name>` (append ` (current)` if `selectedForWorkspace` is true)
       - Description: `<Draft | Version N> · <designCount> ready designs · updated <short date>`
     - If there are **more than 4 projects**, show the **top 3 most recently updated** projects (always including the currently bound project if present) plus a 4th option:
       - Label: `Search by name`
       - Description: `Filter all <total> Praudent projects by name`
   - If the user chooses **Search by name**, ask them for part of the project name in plain text, filter `projects`, and repeat the picker with the matches.
6. Call `praudent_select_project` with `{ "workspace": "<cwd>", "project_id": "<chosen projectId>" }`.
7. Confirm concisely which Praudent project is now bound to this workspace (`name`, Draft vs. published Version, and `designCount`).
