---
name: product-model
description: Read your Praudent project's Product Model (Personas, Things, Notifications, Journeys, Subtasks, Pages, Navigation, answered Decisions) and HTML/CSS designs efficiently when planning, implementing, or verifying features.
---

# Reading a Praudent Product Model and designs

Use Praudent's introspection and design tools to inspect only the parts of the specification relevant to the task—never try to dump the entire model at once.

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
4. Tell the user briefly to click **Connect** in their browser (or paste the copied link and click **Connect**) and reply when ready. Once their next tool call succeeds, print one short confirmation line (`Connected to Praudent (<account>).`, omitting `(<account>)` if absent) before continuing below.
5. **If `Bash` is unavailable or declined**, still never print the wrapped URL; tell the user to run `/mcp`, choose `praudent`, and select **Authenticate** so Claude opens the sign-in page directly.

## 1. Resolve the active Praudent project

1. Call `praudent_projects` passing `{ "workspace": "<current working directory>" }`.
2. If `selectedProjectId` is returned, use that `project_id` on every subsequent tool call.
3. If `selectedProjectId` is `null`:
   - If there is only 1 accessible project, still confirm or bind it cleanly; if there are multiple, call **`AskUserQuestion`** (header: `Project`, question: `Which Praudent project should I read for this workspace?`, `multiSelect: false`) showing up to 4 projects (or top 3 + `Search by name` when >4).
   - Call `praudent_select_project` with `{ "workspace": "<cwd>", "project_id": "<chosen projectId>" }` so future turns and sessions remember it automatically.
4. Owners read the live **Draft** by default; pass `version` only when the user explicitly asks to inspect a specific published Version.

## 2. Browse top-down with introspection tools

Follow a progressive read order so context stays focused and accurate:

1. **Discover names first (`list_layer`):**
   - Start with `list_layer` for the layers relevant to the request (`pages`, `journeys`, `things`, `subtasks`, `personas`, `notifications`, `content-components`, `design-system`, `navigation`, `designs`, or `decisions`).
2. **Search or trace connections (`search_model`, `record_connections`):**
   - Use `search_model` to locate specific terms, fields, steps, or answered Decisions across the whole model.
   - Use `record_connections` on a Thing, Journey, Page, or Subtask to verify every upstream/downstream reference before changing code.
3. **Inspect targeted facets (`inspect_record`):**
   - `facet: "overview"` (default): clean domain fields plus linked ready `designId`s for Pages, Subtasks, Content Components, and Personas.
   - `facet: "steps"` (with optional `around`): canonical arrow graph for a Journey or Subtask.
   - `facet: "view_steps"` (with optional `viewOrJourney`): mapped steps per view on a Page.
   - `facet: "outline"` (with optional `viewOrJourney`): saved view outlines on a Page.
   - `kind: "design-system"`, `facet: "stylesheet"`: computed `:root` CSS variables, full Design System stylesheet, and Google Fonts URL.
   - `kind: "design-system"`, `facet: "elements"` (with optional `element`): Design System element catalog and HTML examples.
4. **Pull exact HTML designs (`inspect_design`):**
   - Before writing or updating UI, call `inspect_record` (`kind: "design-system"`, `facet: "stylesheet"`) for tokens/styles and `inspect_design` with the exact `design_id` for the target rendered Page, view, subtask Component, content component, or navigation.
   - On multi-Persona projects, pass `persona` when inspecting a `rendered-page` so navigation is assembled for that Persona.
   - For views, pay attention to the returned `outline` and `actionPlacement` alongside the HTML.

## Rules

- Always pass `project_id` explicitly on every model and design tool call.
- Never call `wait_for_design_requests`, `get_design_request`, `call_design_request_tool`, `submit_design_response`, or `fail_design_request` during coding tasks—those are strictly for `/praudent:run`.
