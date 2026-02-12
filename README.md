# 🔭 Claude Code Agent Teams Dashboard

Real-time surveillance dashboard for Claude Code agent teams.

## Quick Start

```bash
chmod +x start.sh
./start.sh
```

Then open http://localhost:3847

## Demo Mode

No teams data yet? Generate sample data:

```bash
npm run demo
```

## Features

- **Live Dashboard** — Agent cards with status, roles, inbox counts
- **Message Stream** — All inter-agent messages, filterable by team/agent
- **Task Board** — Kanban view (pending / in-progress / completed)
- **History** — Accumulated message log
- **Real-time** — WebSocket + chokidar file watching, no polling

## Data Source

Watches `~/.claude/teams/<team-name>/`:
- `config.json` — Team config & member definitions
- `inboxes/<agent>.json` — Agent mailboxes
- `tasks/<id>.json` — Task files

Set `TEAMS_DIR` env var to watch a different path.

## Tech

Node.js + Express + WebSocket + chokidar. Vanilla HTML/CSS/JS frontend. Dark theme.
