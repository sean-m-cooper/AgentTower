# AgentTower — Full Application Design

**Date:** 2026-03-21
**Status:** Approved

## Overview

AgentTower is a terminal session monitor dashboard for managing multiple AI coding agents in parallel. This document describes the design for turning the current React/Vite prototype into a fully functioning cross-platform desktop application.

**Goal:** A polished, easy-to-install desktop app that lets users spawn, monitor, and interact with multiple AI coding agents simultaneously — accessible even to users with low technical expertise.

---

## Constraints & Requirements

- **Platforms:** Windows, macOS, Linux
- **Install experience:** One-click installer, no technical setup required
- **Supported agents at launch:** Claude Code, GitHub Copilot CLI, OpenCode
- **Primary mode:** App spawns and manages agents (attach-to-existing is backlog)
- **Terminal display:** Full ANSI terminal (xterm.js) in panel view; clean text for card previews
- **Alerts:** OS-level system notifications + in-app highlights when agents need input
- **Project selection:** Native OS folder picker dialog

---

## Section 1: Architecture

### Stack

| Layer | Technology |
|-------|-----------|
| App shell | Electron |
| UI | React 18 + Vite (existing codebase) |
| Terminal spawning | node-pty (main process) |
| Terminal display | xterm.js + FitAddon (renderer) |
| State management | Zustand (replaces useState) |
| IPC | Electron ipcMain / ipcRenderer / contextBridge |
| Packaging | electron-builder |
| Auto-update | electron-updater |

### Process Model

**Main Process (Node.js)**
- PTY Manager — node-pty spawns and streams real terminals per session
- Status Detector — per-tool regex + JSONL parsing → running / waiting / error / done
- Session Store — in-memory agent registry; persists metadata to disk
- Notification Service — Electron Notification API for OS-level toasts
- Tray Manager — system tray icon, attention badge, show/hide window

**Renderer Process (React)**
- Dashboard (AgentGrid) — card grid, filters, header
- TerminalPanel — xterm.js full terminal + clean log view toggle
- NewSessionWizard — tool picker → folder picker → spawn
- AgentCard — status, last output preview, quick-reply input
- Zustand store — sessions[], activeId, filters; synced from main via IPC events

**IPC Bridge**
Structured API via contextBridge. Key channels:
- `session:spawn` — renderer → main, initiates new PTY session
- `session:update` — main → renderer, streams status + output chunks
- `session:input` — renderer → main, sends keystrokes to PTY stdin
- `session:kill` — renderer → main, terminates a session

### Data Flow

```
User clicks "New Session"
→ Renderer sends ipc: session:spawn { tool, cwd, task? }
→ Main spawns node-pty process with tool command
→ PTY output streams → Status Detector classifies each chunk
→ Main sends ipc: session:update { id, status, output } to renderer
→ Zustand store updates → AgentCard re-renders
→ If status = "waiting" → Notification Service fires OS toast
→ User types reply → ipc: session:input { id, text } → PTY stdin
```

### Key Structural Change: Refactor App.jsx

The current 1,225-line App.jsx is decomposed into focused modules as a prerequisite to all other work.

**Before:** `src/App.jsx` — 1,225 lines, all components + state + styles, no module boundaries

**After:**
```
src/
  App.jsx                          (~80 lines, shell only)
  components/
    AgentCard.jsx
    AgentGrid.jsx
    Header.jsx
    TerminalPanel/
      index.jsx
      XTermView.jsx
      LogView.jsx
      InputBar.jsx
    NewSessionWizard/
      index.jsx
      ToolPicker.jsx
      SessionConfig.jsx
  store/
    sessions.js                    (Zustand store)
  theme.js                         (color/spacing constants)
  lib/                             (main process — Electron)
    ptyManager.js
    statusDetector.js
    notificationService.js
    trayManager.js
    ipcHandlers.js
```

---

## Section 2: Agent Spawning & Status Detection

### Spawn Templates

Each tool has a spawn template — command + args + env executed by node-pty in the chosen directory.

| Tool | Command |
|------|---------|
| Claude Code | `claude --dangerously-skip-permissions` |
| GitHub Copilot CLI | `gh copilot suggest` |
| OpenCode | `opencode` |

### Status Detection Pipeline

PTY output chunks pass through a per-tool detector that classifies current state:

| Status | Trigger |
|--------|---------|
| `running` | Output flowing, no prompt detected |
| `waiting` | Prompt pattern matched (y/n, `>`, `?`) |
| `error` | Error keywords or non-zero exit signals |
| `done` | Completion markers or clean process exit (0) |

**Claude Code — detection strategy:**
- Primary: tail `~/.claude/logs/` JSONL → `type: "human"` prompt = waiting, `type: "assistant"` = running
- Fallback: stdout regex — `/[>?]\s*$/` = waiting, `/error/i` = error, `/^✓/` = done

**Copilot & OpenCode:**
- Stdout-only regex patterns defined in `detectors/` config — swappable without touching core logic

### Session Lifecycle

```
spawn → idle → running ↔ waiting
                  ↓           ↓
                error        done
                  ↓
              terminated
```

Sessions persist in the store until explicitly dismissed. Terminated sessions retain full scrollback.

---

## Section 3: UI Structure & Terminal Integration

### Component Tree

```
App.jsx (~80 lines)
├── Header                  — title, attention badge, global controls
├── AgentGrid               — filter bar + card layout
│   └── AgentCard           — status dot, output preview, quick-reply
├── TerminalPanel           — full-screen overlay
│   ├── XTermView           — xterm.js, ANSI output, 5,000 line scrollback
│   ├── LogView             — clean text toggle view
│   └── InputBar            — shown when status = waiting/error
└── NewSessionWizard        — 2-step modal
    ├── ToolPicker          — Claude Code / Copilot / OpenCode
    └── SessionConfig       — folder picker + optional task prompt
```

### TerminalPanel: Dual View

**Full Terminal (xterm.js) — default:**
- Full ANSI color & cursor rendering
- 5,000 line scrollback buffer
- Interactive — keyboard input goes directly to PTY
- FitAddon resizes to panel dimensions

**Clean Log View — toggle:**
- ANSI codes stripped
- Structured line types: cmd / out / wait / err / done
- Also used for AgentCard preview snippets

### AgentCard: Real Data

| | Prototype | Real App |
|-|-----------|---------|
| Data source | Static AGENTS array | Zustand store (IPC-synced) |
| Output | Fake terminal history strings | Last N lines from PTY output buffer |
| Duration | Static timestamp | Live store timestamp |
| Input | No-op | Quick-reply sends to PTY stdin |

### NewSessionWizard

Step 1: Tool picker (Claude Code, Copilot, OpenCode)
Step 2: Folder picker via `dialog.showOpenDialog` (replaces manual path input) + optional starting prompt

### Styling

Existing visual design (dark theme, DM Mono, color-coded status, platform colors) is preserved. Inline styles extracted to `theme.js` constants to eliminate duplication across components.

---

## Section 4: Packaging & Distribution

### Installers (electron-builder)

| Platform | Output | Install experience |
|----------|--------|--------------------|
| Windows | `AgentTower-Setup.exe` (NSIS) | Double-click, next, done |
| macOS | `AgentTower.dmg` | Drag to Applications. Universal binary (Intel + Apple Silicon) |
| Linux | `AgentTower.AppImage` | Single portable file, no install required |

### Auto-Update (electron-updater)

- App checks GitHub Releases on startup
- Downloads new version silently in background
- Prompts user to restart when ready: "Update ready — restart to apply"

### System Tray

- App hides to tray when window is closed (agents keep running)
- Tray icon badge shows count of agents needing attention
- Right-click menu: Show, New Session, Quit
- Left-click: show/hide main window
- OS notification click: brings window to foreground, focuses relevant agent

### Prerequisites Check (First Launch)

On first run, the app checks for required CLI tools in PATH. Missing tools show a friendly setup screen with install links — no silent failures.

Tools checked: `claude`, `gh`, `opencode`

### Distribution

GitHub Releases as the distribution channel. GitHub Actions CI publishes platform artifacts on each tagged release. Users download from the Releases page or receive updates automatically via electron-updater.

---

## Out of Scope (Backlog)

- Attach to existing terminal sessions (monitoring mode)
- Additional agent tools beyond the initial three
- Remote/headless operation

---

## First Steps

1. Create `CLAUDE.md` to establish architecture and code standards for the repo
2. Add `.superpowers/` to `.gitignore`
3. Refactor `App.jsx` into component modules (prerequisite for all other work)
4. Set up Electron shell around existing Vite/React app
