# Agent Tower

A terminal session monitor for agentic coding workflows. Watch all your AI coding agents at once — get alerted when they need your input, respond directly, and spawn new sessions without leaving the dashboard.

![Agent Tower Dashboard](docs/screenshot.png)

## Features

- **Multi-platform support** — Copilot CLI, Claude Code, Cursor, Aider, Windsurf
- **Status monitoring** — Running, Needs You, Error, Done with live timers
- **Single-click terminal** — Open a session's full output and respond inline
- **Tab navigation** — Press `Tab` / `Shift+Tab` to cycle between sessions while in the terminal view
- **Spawn new sessions** — Two-step modal: pick your tool, write your prompt
- **Keyboard shortcuts** — `1–6` open sessions, `N` new session, `?` architecture overview
- **Filter bar** — Quickly scope to sessions needing attention

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `1` – `6` | Open session by priority order |
| `N` | Open new session modal |
| `Tab` | Cycle to next session (in terminal view) |
| `Shift+Tab` | Cycle to previous session (in terminal view) |
| `Esc` | Close terminal / modal |
| `?` | Open architecture overview |

## Getting Started

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build
```

## Architecture

This is currently a **UI prototype** — sessions are simulated with mock data. For real terminal integration, see the Architecture overlay in the app (press `?`) which covers:

- **PTY spawning** via `node-pty` in an Electron/Tauri shell
- **Status detection** via per-platform output classifiers
- **WebSocket bridge** between the daemon and the UI (`ws://localhost:7891`)
- **tmux integration** via `pipe-pane` and `send-keys` for existing sessions

### Recommended Stack for Production

| Layer | Technology |
|-------|-----------|
| Shell | Electron + Vite + React |
| PTY | node-pty |
| IPC | WebSocket (ws://localhost:7891) |
| State | Zustand + immer |
| tmux | pipe-pane + send-keys |
| Logs | JSONL tail (Claude Code, Aider) |

## Project Structure

```
agent-tower/
├── src/
│   ├── main.jsx          # React entry point
│   └── App.jsx           # Main application component
├── index.html
├── vite.config.js
└── package.json
```

## Contributing

This is an early-stage prototype. PRs welcome — especially for:
- Real PTY/WebSocket daemon integration
- Per-platform output classifiers
- Desktop notifications
- Persistent session history

## License

MIT
