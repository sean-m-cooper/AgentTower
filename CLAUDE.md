# AgentTower — Developer Guide

## Architecture

AgentTower is an Electron desktop app. The codebase has two distinct halves:

- **`electron/`** — Main process (Node.js). Manages PTY sessions, IPC, tray, notifications. No React.
- **`src/`** — Renderer process (React + Vite). UI only. Communicates with main via `window.agentTower` (contextBridge API). Never import Electron APIs here.

The preload script (`electron/preload.js`) is the only bridge between the two halves. All IPC goes through it.

## Code Standards

- **No large files.** Each file has one clear responsibility. If a file exceeds ~200 lines, it's probably doing too much.
- **No inline styles in components.** Use constants from `src/theme.js`.
- **Zustand for all UI state.** No `useState` for shared state — use the sessions store.
- **TDD for logic.** All `electron/` modules and Zustand store actions have unit tests. React components have tests for behavior (not snapshot tests).
- **Commits are small and focused.** One logical change per commit.

## Adding a New Agent Tool

1. Add a detector in `electron/detectors/<toolname>.js` implementing `{ classify(output): status | null }`.
2. Register it in `electron/statusDetector.js`.
3. Add spawn config in `electron/ptyManager.js` SPAWN_TEMPLATES.
4. Add platform metadata in `src/theme.js` PLATFORM_META.
5. Add a prereq check entry in `electron/prereqChecker.js`.
6. Write detector unit tests in `tests/electron/statusDetector.test.js`.

## Dev Commands

```bash
npm run dev          # Start Vite dev server (browser only, mock data)
npm run electron:dev # Start Electron + Vite together
npm test             # Run all tests
npm run build        # Production build
npm run dist         # Package installers
```

## IPC Channels

| Channel | Direction | Payload |
|---------|-----------|---------|
| `session:spawn` | renderer → main | `{ tool, cwd, task? }` |
| `session:kill` | renderer → main | `{ id }` |
| `session:input` | renderer → main | `{ id, text }` |
| `session:update` | main → renderer | `{ id, status, outputChunk, metadata }` |
| `dialog:selectFolder` | renderer → main | — |
| `prereqs:check` | renderer → main | — |
| `update:status` | main → renderer | `{ status, version? }` |
| `shell:openExternal` | renderer → main | `url` |
| `update:install` | renderer → main | — |
| `tray:newSession` | main → renderer | — |
| `notification:focusSession` | main → renderer | `id` |
