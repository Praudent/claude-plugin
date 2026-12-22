# Praudent plugin for Claude

Runs Praudent's Product Model and design workflow locally on your computer through one self-contained executable (`praudent-runner`), connecting Claude Code (CLI or Claude Desktop **Code** tab) on macOS (`arm64`, `x64`), Linux (`x64`), and Windows (`x64`) to your Praudent account. No system Node.js runtime is required.

## Setup

1. Install this plugin in Claude:
   - `/plugin marketplace add praudent/claude-plugin`
   - `/plugin install praudent@praudent`
2. Run `/praudent:bootstrap` in Claude and approve this computer in your browser on first run. Credentials are stored per-origin in `~/.praudent/credential` (`0600`).

## Starting or continuing a Project in Claude

- Run `/praudent:bootstrap` to create a new Praudent Project or continue unfinished local work.
- Praudent saves your private Draft as work finishes and gives you a direct live link. You can watch in Praudent and answer questions in either Claude or the browser.
- Run `/praudent:model` at any time to inspect, override (`haiku`, `sonnet`, `opus`, or `fable`, and `low`/`medium`/`high` effort), or reset worker models offline on this computer.

## Reading and ingesting existing Products

- Run `/praudent:project` to bind a Praudent Project to the current folder and inspect Personas, Things, Notifications, Journeys, Subtasks, Pages, Navigation, Decisions, and Designs on demand.
- Run `/praudent:ingest` to ingest an existing codebase or running site into Praudent and optionally generate HTML designs locally.

## Version compatibility & local protection

- The runner negotiates protocol and graph versions with Praudent before claiming work. If an older plugin version is installed, update the plugin in Claude before resuming incompatible work.
- Embedded prompt assets are compressed, authenticated, encrypted, and decoded only while an active call runs. Obfuscation resists casual inspection; it is not a security boundary against the local machine owner.
