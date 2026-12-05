# Praudent plugin for Claude

Connects Claude Code (CLI or Claude Desktop **Code** tab) on macOS, Windows, or Linux directly to Praudent over HTTPS (`https://api.praudent.com/mcp`) with browser-approved OAuth 2.1 sign-in—no Node.js, npm, or local software required.

## Setup

1. Install this plugin in Claude:
   - `/plugin marketplace add praudent/claude-plugin`
   - `/plugin install praudent@praudent`
2. On first connection, approve opening Praudent in your browser (or run `/mcp`, choose `praudent`, and select **Authenticate**) to sign in and grant access.

## Reading your Product Model and designs while coding

- Run `/praudent:project` to pick and bind a Praudent project to the current folder (or just ask Claude to build/inspect a Page or Journey from Praudent and it will prompt you to pick a project).
- Claude reads your Personas, Things, Notifications, Journeys, Subtasks, Pages, Navigation, answered Decisions, Design System stylesheet/elements, and live HTML designs efficiently on demand.

## Answering modeling runs on your Claude plan

1. Choose **My agent** in Praudent (click the credits item in the sidebar).
2. Run `/praudent:run` in Claude to start answering design requests with isolated background subagents.
3. Run `/praudent:model` at any time to inspect, override (`haiku`, `sonnet`, `opus`, or `fable`, and `low`/`medium`/`high` effort), or reset worker models.

## Requirements

- Claude Code CLI or Claude Desktop (**Code** tab)
- No Node.js or npm installation required
