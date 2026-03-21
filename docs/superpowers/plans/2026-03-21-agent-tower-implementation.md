# AgentTower Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the AgentTower React/Vite prototype into a fully functioning cross-platform Electron desktop app that spawns and monitors Claude Code, GitHub Copilot CLI, and OpenCode sessions.

**Architecture:** Electron main process hosts node-pty for real terminal spawning and status detection; the existing React/Vite UI is served as the renderer process; IPC via contextBridge connects the two. electron-builder packages the app as one-click installers for Windows, macOS, and Linux.

**Tech Stack:** Electron 28, React 18, Vite 5, node-pty, xterm.js, Zustand, electron-builder, electron-updater, Vitest

> **Module system note:** All `electron/` files use **CommonJS** (`require`/`module.exports`). All `src/` files use **ESM** (`import`/`export`). Do not mix. Vitest handles both via separate config environments.

---

## File Map

### New files — Electron main process (`electron/`)
| File | Responsibility |
|------|---------------|
| `electron/main.js` | Electron entry point; creates BrowserWindow, registers IPC handlers, manages app lifecycle |
| `electron/preload.js` | contextBridge — exposes typed API to renderer |
| `electron/ptyManager.js` | Spawns/kills node-pty sessions, streams output, manages ring buffers |
| `electron/sessionStore.js` | In-memory session registry; persists metadata to `userData/sessions.json` |
| `electron/statusDetector.js` | Pipes PTY output through per-tool detector, returns classified status |
| `electron/detectors/claudeCode.js` | Claude Code pattern matching + JSONL log tailing |
| `electron/detectors/copilot.js` | GitHub Copilot CLI pattern matching |
| `electron/detectors/opencode.js` | OpenCode pattern matching |
| `electron/notificationService.js` | Electron Notification API wrapper |
| `electron/trayManager.js` | System tray icon, context menu, badge count |
| `electron/prereqChecker.js` | Checks claude/gh/opencode are in PATH |
| `electron/ipcHandlers.js` | Registers all ipcMain handlers; wires ptyManager + sessionStore |
| `electron/updater.js` | electron-updater setup |

### New files — React renderer (`src/`)
| File | Responsibility |
|------|---------------|
| `src/theme.js` | Color/spacing constants extracted from App.jsx |
| `src/store/sessions.js` | Zustand store: sessions[], activeId, filter; IPC listener setup |
| `src/components/Header.jsx` | Title bar, attention badge, keyboard hint bar |
| `src/components/AgentGrid.jsx` | Filter bar + responsive card grid |
| `src/components/Dot.jsx` | Animated status indicator dot (shared utility) |
| `src/components/KeyHint.jsx` | Keyboard shortcut badge (shared utility) |
| `src/components/AgentCard.jsx` | Single session card: status dot, preview, quick-reply |
| `src/components/TerminalPanel/index.jsx` | Full-screen overlay, tab nav, toolbar |
| `src/components/TerminalPanel/XTermView.jsx` | xterm.js Terminal instance with FitAddon |
| `src/components/TerminalPanel/LogView.jsx` | Clean text view with stripped ANSI |
| `src/components/TerminalPanel/InputBar.jsx` | Input field shown when status = waiting/error |
| `src/components/NewSessionWizard/index.jsx` | 2-step modal shell |
| `src/components/NewSessionWizard/ToolPicker.jsx` | Step 1: tool selection cards |
| `src/components/NewSessionWizard/SessionConfig.jsx` | Step 2: folder picker + task prompt |
| `src/components/PrereqScreen.jsx` | First-launch screen for missing CLI tools |
| `src/components/UpdateBanner.jsx` | "Update ready — restart to apply" banner |

### Modified files
| File | Change |
|------|--------|
| `src/App.jsx` | Shrink to ~80 lines: import components, wire Zustand, handle keyboard shortcuts |
| `src/main.jsx` | Add `initIpcListeners()` call (Task 11) |
| `package.json` | Add electron, node-pty, xterm, zustand, electron-builder, vitest, etc. |
| `vite.config.js` | Add `base: './'` for Electron file:// loading; add test config |
| `.gitignore` | Already updated |

### New config files
| File | Responsibility |
|------|---------------|
| `CLAUDE.md` | Architecture guide + code standards for this repo |
| `electron-builder.yml` | electron-builder packaging config |
| `.github/workflows/release.yml` | CI: build + publish releases on tag push |
| `vitest.config.js` | Vitest config for renderer + main process tests |

### Test files
| File | Tests |
|------|-------|
| `tests/electron/statusDetector.test.js` | Unit tests for each detector (claudeCode, copilot, opencode) |
| `tests/electron/ptyManager.test.js` | Unit tests for session lifecycle, ring buffer |
| `tests/electron/sessionStore.test.js` | Unit tests for store CRUD + persistence |
| `tests/src/store/sessions.test.js` | Zustand store unit tests |
| `tests/src/components/AgentCard.test.jsx` | AgentCard rendering + quick-reply |
| `tests/src/components/NewSessionWizard.test.jsx` | Wizard step navigation |

---

## Chunk 1: Foundation

> CLAUDE.md + theme extraction + App.jsx refactor + Zustand store (still mock data, runs in browser)

---

### Task 1: Create CLAUDE.md

**Files:**
- Create: `CLAUDE.md`

- [ ] **Step 1: Write CLAUDE.md**

```markdown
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
```

- [ ] **Step 2: Commit**

```bash
git add CLAUDE.md
git commit -m "docs: add CLAUDE.md with architecture guide and code standards"
```

---

### Task 2: Extract theme constants

**Files:**
- Create: `src/theme.js`
- Read first: `src/App.jsx` (lines 82–102)

- [ ] **Step 1: Create theme.js**

```js
// src/theme.js
export const PLATFORM_META = {
  copilot:  { label: "Copilot CLI",  color: "#3fb950", icon: "⬡" },
  claude:   { label: "Claude Code",  color: "#d4a97a", icon: "◈" },
  opencode: { label: "OpenCode",     color: "#a78bfa", icon: "◎" },
};

export const STATUS_META = {
  running: { label: "RUNNING",   border: "#3fb950", dot: "#4ade80", text: "#4ade80" },
  waiting: { label: "NEEDS YOU", border: "#f59e0b", dot: "#fbbf24", text: "#fbbf24" },
  error:   { label: "ERROR",     border: "#ef4444", dot: "#f87171", text: "#f87171" },
  done:    { label: "DONE",      border: "#2d3748", dot: "#4a5568", text: "#4a5568" },
};

export const LINE_COLORS = {
  cmd: "#4a5568", out: "#94a3b8", run: "#60a5fa",
  wait: "#fcd34d", err: "#f87171", done: "#4ade80",
};

export const STATUS_PRIORITY = { error: 0, waiting: 1, running: 2, done: 3 };

export const COLORS = {
  bg:           "#06060e",
  bgCard:       "#08080f",
  bgHeader:     "#0a0a14",
  bgInput:      "#040409",
  border:       "#1e293b",
  borderSub:    "#0f0f1c",
  textPrimary:  "#e2e8f0",
  textMuted:    "#64748b",
  textSub:      "#94a3b8",
  textDim:      "#475569",
  textDimmer:   "#334155",
  // Status accents
  successText:  "#4ade80",
  successBorder:"#14532d",
  successBg:    "#1e3a1e",
  errorText:    "#f87171",
  errorBorder:  "#991b1b",
  warnText:     "#f59e0b",
  // Update banner
  updateBg:     "#1e3a1e",
  updateBorder: "#14532d",
  updateText:   "#4ade80",
};

export const FONTS = {
  mono: "'DM Mono', monospace",
  sans: "'Sora', sans-serif",
};

export function fmt(s) {
  const m = Math.floor(s / 60);
  return m === 0 ? `${s}s` : `${m}m ${s % 60}s`;
}
```

- [ ] **Step 2: Commit**

```bash
git add src/theme.js
git commit -m "feat: extract theme constants and platform metadata to theme.js"
```

---

### Task 3: Set up Vitest

**Files:**
- Create: `vitest.config.js`
- Modify: `package.json`

- [ ] **Step 1: Install Vitest**

```bash
npm install -D vitest @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom
```

- [ ] **Step 2: Create vitest.config.js**

```js
// vitest.config.js
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    // Default environment for src/ tests (React components)
    environment: 'jsdom',
    setupFiles: ['./tests/setup.js'],
    globals: true,
    // Route electron/ tests to Node environment — they test CJS Node.js modules
    environmentMatchGlobs: [
      ['tests/electron/**', 'node'],
      ['tests/src/**', 'jsdom'],
    ],
  },
})
```

- [ ] **Step 3: Create test setup file**

```js
// tests/setup.js
import '@testing-library/jest-dom'
```

- [ ] **Step 4: Add test scripts to package.json**

In `package.json`, add to `"scripts"`:
```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 5: Verify Vitest runs**

```bash
npm test
```
Expected: "No test files found" — exits cleanly with no errors.

- [ ] **Step 6: Commit**

```bash
git add vitest.config.js tests/setup.js package.json package-lock.json
git commit -m "chore: add Vitest with jsdom and React Testing Library"
```

---

### Task 4: Create Zustand sessions store (mock data)

**Files:**
- Create: `src/store/sessions.js`
- Create: `tests/src/store/sessions.test.js`

- [ ] **Step 1: Install Zustand**

```bash
npm install zustand
```

- [ ] **Step 2: Write failing tests**

```js
// tests/src/store/sessions.test.js
import { describe, it, expect, beforeEach } from 'vitest'
import { act } from 'react'
import { useSessionStore } from '../../../src/store/sessions.js'

// Reset store between tests
beforeEach(() => {
  useSessionStore.setState({ sessions: [], activeId: null, filter: 'all' })
})

describe('upsertSession', () => {
  it('adds a new session', () => {
    act(() => useSessionStore.getState().upsertSession({ id: '1', name: 'test', status: 'running' }))
    expect(useSessionStore.getState().sessions).toHaveLength(1)
  })

  it('updates an existing session by id', () => {
    act(() => {
      useSessionStore.getState().upsertSession({ id: '1', name: 'test', status: 'running' })
      useSessionStore.getState().upsertSession({ id: '1', status: 'waiting' })
    })
    const sessions = useSessionStore.getState().sessions
    expect(sessions).toHaveLength(1)
    expect(sessions[0].status).toBe('waiting')
  })
})

describe('dismissSession', () => {
  it('removes a session by id', () => {
    act(() => {
      useSessionStore.getState().upsertSession({ id: '1', name: 'test', status: 'done' })
      useSessionStore.getState().dismissSession('1')
    })
    expect(useSessionStore.getState().sessions).toHaveLength(0)
  })
})

describe('appendOutput', () => {
  it('appends output chunk to session log', () => {
    act(() => {
      useSessionStore.getState().upsertSession({ id: '1', name: 'test', status: 'running', log: [] })
      useSessionStore.getState().appendOutput('1', { type: 'out', text: 'hello' })
    })
    const session = useSessionStore.getState().sessions[0]
    expect(session.log).toHaveLength(1)
    expect(session.log[0].text).toBe('hello')
  })

  it('keeps only the last 500 log entries', () => {
    act(() => {
      useSessionStore.getState().upsertSession({ id: '1', name: 'test', status: 'running', log: [] })
      for (let i = 0; i < 600; i++) {
        useSessionStore.getState().appendOutput('1', { type: 'out', text: `line ${i}` })
      }
    })
    const session = useSessionStore.getState().sessions[0]
    expect(session.log).toHaveLength(500)
  })
})

describe('filteredSessions', () => {
  it('returns all sessions when filter is all', () => {
    act(() => {
      useSessionStore.getState().upsertSession({ id: '1', status: 'running' })
      useSessionStore.getState().upsertSession({ id: '2', status: 'done' })
    })
    const { filteredSessions } = useSessionStore.getState()
    expect(filteredSessions()).toHaveLength(2)
  })

  it('filters by status', () => {
    act(() => {
      useSessionStore.getState().upsertSession({ id: '1', status: 'running' })
      useSessionStore.getState().upsertSession({ id: '2', status: 'done' })
      useSessionStore.setState({ filter: 'running' })
    })
    const { filteredSessions } = useSessionStore.getState()
    expect(filteredSessions()).toHaveLength(1)
  })
})
```

- [ ] **Step 3: Run tests — expect FAIL**

```bash
npm test tests/src/store/sessions.test.js
```
Expected: FAIL — `useSessionStore` not defined.

- [ ] **Step 4: Implement sessions store**

```js
// src/store/sessions.js
import { create } from 'zustand'
import { STATUS_PRIORITY } from '../theme.js'

const LOG_LIMIT = 500

export const useSessionStore = create((set, get) => ({
  sessions: [],
  activeId: null,
  filter: 'all',

  upsertSession: (session) => set(state => ({
    sessions: state.sessions.some(s => s.id === session.id)
      ? state.sessions.map(s => s.id === session.id ? { ...s, ...session } : s)
      : [...state.sessions, { log: [], startedAt: Date.now(), ...session }],
  })),

  appendOutput: (id, entry) => set(state => ({
    sessions: state.sessions.map(s => {
      if (s.id !== id) return s
      const log = [...s.log, entry]
      return { ...s, log: log.length > LOG_LIMIT ? log.slice(-LOG_LIMIT) : log }
    }),
  })),

  dismissSession: (id) => set(state => ({
    sessions: state.sessions.filter(s => s.id !== id),
    activeId: state.activeId === id ? null : state.activeId,
  })),

  setActiveId: (id) => set({ activeId: id }),
  setFilter: (filter) => set({ filter }),

  filteredSessions: () => {
    const { sessions, filter } = get()
    const list = filter === 'all' ? sessions : sessions.filter(s => s.status === filter)
    return [...list].sort((a, b) =>
      (STATUS_PRIORITY[a.status] ?? 9) - (STATUS_PRIORITY[b.status] ?? 9)
    )
  },

  attentionCount: () =>
    get().sessions.filter(s => s.status === 'waiting' || s.status === 'error').length,
}))
```

- [ ] **Step 5: Run tests — expect PASS**

```bash
npm test tests/src/store/sessions.test.js
```
Expected: All tests PASS.

- [ ] **Step 6: Commit**

```bash
git add src/store/sessions.js tests/src/store/sessions.test.js
git commit -m "feat: add Zustand sessions store with log buffering and filtering"
```

---

### Task 5: Extract AgentCard component

**Files:**
- Create: `src/components/AgentCard.jsx`
- Create: `tests/src/components/AgentCard.test.jsx`
- Read first: `src/App.jsx` (find the AgentCard/session card rendering — lines ~400–600)

- [ ] **Step 1: Write failing AgentCard test**

```jsx
// tests/src/components/AgentCard.test.jsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import AgentCard from '../../../src/components/AgentCard.jsx'

const baseSession = {
  id: '1',
  name: 'test-session',
  platform: 'claude',
  status: 'running',
  task: 'Write tests for the auth module',
  log: [{ type: 'out', text: 'Scanning files...' }],
  startedAt: Date.now() - 60000,
}

it('renders session name and task', () => {
  render(<AgentCard session={baseSession} onOpen={() => {}} onReply={() => {}} />)
  expect(screen.getByText('test-session')).toBeInTheDocument()
  expect(screen.getByText('Write tests for the auth module')).toBeInTheDocument()
})

it('shows last log line in preview', () => {
  render(<AgentCard session={baseSession} onOpen={() => {}} onReply={() => {}} />)
  expect(screen.getByText('Scanning files...')).toBeInTheDocument()
})

it('calls onOpen when card body is clicked', () => {
  const onOpen = vi.fn()
  render(<AgentCard session={baseSession} onOpen={onOpen} onReply={() => {}} />)
  fireEvent.click(screen.getByText('test-session'))
  expect(onOpen).toHaveBeenCalledWith('1')
})

it('shows quick-reply input when status is waiting', () => {
  const waitingSession = { ...baseSession, status: 'waiting' }
  render(<AgentCard session={waitingSession} onOpen={() => {}} onReply={() => {}} />)
  expect(screen.getByPlaceholderText(/reply/i)).toBeInTheDocument()
})

it('does not show quick-reply input when status is running', () => {
  render(<AgentCard session={baseSession} onOpen={() => {}} onReply={() => {}} />)
  expect(screen.queryByPlaceholderText(/reply/i)).not.toBeInTheDocument()
})

it('calls onReply with id and text when reply submitted', () => {
  const onReply = vi.fn()
  const waitingSession = { ...baseSession, status: 'waiting' }
  render(<AgentCard session={waitingSession} onOpen={() => {}} onReply={onReply} />)
  const input = screen.getByPlaceholderText(/reply/i)
  fireEvent.change(input, { target: { value: 'yes, proceed' } })
  fireEvent.submit(input.closest('form'))
  expect(onReply).toHaveBeenCalledWith('1', 'yes, proceed')
})
```

- [ ] **Step 2: Run tests — expect FAIL**

```bash
npm test tests/src/components/AgentCard.test.jsx
```
Expected: FAIL — `AgentCard` not found.

- [ ] **Step 3: Extract AgentCard from App.jsx**

Move the session card JSX from `App.jsx` into `src/components/AgentCard.jsx`. The component receives `{ session, onOpen, onReply }` props. Keep the same visual design — use `PLATFORM_META`, `STATUS_META`, `LINE_COLORS`, `fmt` from `src/theme.js`. Quick-reply form only renders when `session.status === 'waiting' || session.status === 'error'`.

Key structure:
```jsx
// src/components/AgentCard.jsx
import { useState } from 'react'
import { PLATFORM_META, STATUS_META, LINE_COLORS, COLORS, FONTS, fmt } from '../theme.js'
import Dot from './Dot.jsx'

export default function AgentCard({ session, onOpen, onReply }) {
  const [reply, setReply] = useState('')
  const platform = PLATFORM_META[session.platform] ?? { label: session.platform, color: '#64748b', icon: '○' }
  const statusMeta = STATUS_META[session.status]
  const lastLines = session.log.slice(-3)
  const elapsed = Math.floor((Date.now() - session.startedAt) / 1000)
  const showReply = session.status === 'waiting' || session.status === 'error'

  function handleReply(e) {
    e.preventDefault()
    if (!reply.trim()) return
    onReply(session.id, reply.trim())
    setReply('')
  }

  return (
    <div onClick={() => onOpen(session.id)} style={{
      background: COLORS.bgCard,
      border: `1px solid ${statusMeta.border}`,
      borderRadius: 12,
      padding: '16px',
      cursor: 'pointer',
      // ... rest of existing card styles from App.jsx
    }}>
      {/* port existing JSX from App.jsx, using theme constants */}
      {showReply && (
        <form onSubmit={handleReply} onClick={e => e.stopPropagation()}>
          <input
            placeholder="Reply..."
            value={reply}
            onChange={e => setReply(e.target.value)}
          />
        </form>
      )}
    </div>
  )
}
```

- [ ] **Step 4: Create shared Dot component**

```jsx
// src/components/Dot.jsx
export default function Dot({ color, size = 8 }) {
  return (
    <span style={{ position: 'relative', display: 'inline-block', width: size, height: size, flexShrink: 0 }}>
      <span style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: color, opacity: 0.2, animation: 'ping 2s ease-in-out infinite' }} />
      <span style={{ position: 'absolute', inset: '2px', borderRadius: '50%', background: color }} />
    </span>
  )
}
```

- [ ] **Step 5: Run tests — expect PASS**

```bash
npm test tests/src/components/AgentCard.test.jsx
```
Expected: All tests PASS.

- [ ] **Step 6: Commit**

```bash
git add src/components/AgentCard.jsx src/components/Dot.jsx tests/src/components/AgentCard.test.jsx
git commit -m "feat: extract AgentCard and Dot into standalone components"
```

---

### Task 6: Extract remaining components and refactor App.jsx

**Files:**
- Create: `src/components/Header.jsx`
- Create: `src/components/AgentGrid.jsx`
- Create: `src/components/TerminalPanel/index.jsx`
- Create: `src/components/TerminalPanel/LogView.jsx`
- Create: `src/components/TerminalPanel/InputBar.jsx`
- Create: `src/components/NewSessionWizard/index.jsx`
- Create: `src/components/NewSessionWizard/ToolPicker.jsx`
- Create: `src/components/NewSessionWizard/SessionConfig.jsx`
- Create: `src/components/KeyHint.jsx`
- Modify: `src/App.jsx`

- [ ] **Step 1: Extract Header**

```jsx
// src/components/Header.jsx
import { COLORS, FONTS } from '../theme.js'
import KeyHint from './KeyHint.jsx'

export default function Header({ attentionCount, onNewSession }) {
  return (
    <header style={{ background: COLORS.bgHeader, borderBottom: `1px solid ${COLORS.borderSub}`, padding: '12px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ fontFamily: FONTS.mono, fontSize: 15, color: COLORS.textPrimary, fontWeight: 700, letterSpacing: '0.04em' }}>
          ◈ AGENT TOWER
        </span>
        {attentionCount > 0 && (
          <span style={{ background: '#f59e0b', color: '#0a0a14', borderRadius: 4, padding: '1px 7px', fontFamily: FONTS.mono, fontSize: 10, fontWeight: 700 }}>
            {attentionCount} NEED{attentionCount > 1 ? 'S' : ''} YOU
          </span>
        )}
      </div>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <KeyHint keys={['N']} label="new session" />
        <KeyHint keys={['1–6']} label="open" />
        <KeyHint keys={['Esc']} label="close" />
      </div>
    </header>
  )
}
```

- [ ] **Step 2: Extract KeyHint**

```jsx
// src/components/KeyHint.jsx
import { COLORS, FONTS } from '../theme.js'

export default function KeyHint({ keys, label }) {
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
      {keys.map(k => (
        <kbd key={k} style={{ background: COLORS.bgInput, border: `1px solid ${COLORS.border}`, borderRadius: 4, padding: '1px 6px', fontFamily: FONTS.mono, fontSize: 10, color: COLORS.textDim, lineHeight: '16px' }}>{k}</kbd>
      ))}
      <span style={{ fontFamily: FONTS.mono, fontSize: 10, color: COLORS.textDimmer }}>{label}</span>
    </span>
  )
}
```

- [ ] **Step 3: Extract AgentGrid**

```jsx
// src/components/AgentGrid.jsx
import AgentCard from './AgentCard.jsx'
import { COLORS, FONTS } from '../theme.js'

const FILTERS = ['all', 'waiting', 'running', 'error', 'done']

export default function AgentGrid({ sessions, filter, onFilterChange, onOpenSession, onReplyToSession }) {
  return (
    <div style={{ padding: '20px', flex: 1 }}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {FILTERS.map(f => (
          <button key={f} onClick={() => onFilterChange(f)} style={{
            background: filter === f ? COLORS.border : 'transparent',
            border: `1px solid ${filter === f ? COLORS.border : COLORS.borderSub}`,
            borderRadius: 6, padding: '4px 12px',
            color: filter === f ? COLORS.textPrimary : COLORS.textMuted,
            fontFamily: FONTS.mono, fontSize: 11, cursor: 'pointer', letterSpacing: '0.06em',
          }}>
            {f.toUpperCase()}
          </button>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(420px, 1fr))', gap: 14 }}>
        {sessions.map(session => (
          <AgentCard key={session.id} session={session} onOpen={onOpenSession} onReply={onReplyToSession} />
        ))}
        {sessions.length === 0 && (
          <div style={{ color: COLORS.textMuted, fontFamily: FONTS.mono, fontSize: 12, padding: 40, textAlign: 'center', gridColumn: '1/-1' }}>
            No sessions. Press <kbd>N</kbd> to start one.
          </div>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Extract TerminalPanel components**

```jsx
// src/components/TerminalPanel/LogView.jsx
import { LINE_COLORS, COLORS, FONTS } from '../../theme.js'

export default function LogView({ log }) {
  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: '14px 18px', fontFamily: FONTS.mono, fontSize: 12, lineHeight: 1.7 }}>
      {log.map((line, i) => (
        <div key={i} style={{ color: LINE_COLORS[line.type] ?? COLORS.textSub }}>
          {line.text}
        </div>
      ))}
    </div>
  )
}
```

```jsx
// src/components/TerminalPanel/InputBar.jsx
import { useState } from 'react'
import { COLORS, FONTS } from '../../theme.js'

export default function InputBar({ sessionId, onSend }) {
  const [text, setText] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    if (!text.trim()) return
    onSend(sessionId, text.trim())
    setText('')
  }

  return (
    <form onSubmit={handleSubmit} style={{ padding: '12px 18px', borderTop: `1px solid ${COLORS.borderSub}`, display: 'flex', gap: 8 }}>
      <input
        autoFocus
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder="Type a reply and press Enter..."
        style={{ flex: 1, background: COLORS.bgInput, border: `1px solid ${COLORS.border}`, borderRadius: 6, padding: '8px 12px', color: COLORS.textPrimary, fontFamily: FONTS.mono, fontSize: 12, outline: 'none' }}
      />
      <button type="submit" style={{ background: COLORS.border, border: 'none', borderRadius: 6, padding: '8px 16px', color: COLORS.textPrimary, fontFamily: FONTS.mono, fontSize: 11, cursor: 'pointer' }}>
        SEND
      </button>
    </form>
  )
}
```

```jsx
// src/components/TerminalPanel/index.jsx
// NOTE: XTermView (xterm.js) is added in Task 12 (Chunk 4).
// In this chunk the toggle button exists but 'term' view falls back to LogView.
// This is intentional — do not create a placeholder XTermView.jsx now.
import { useState } from 'react'
import LogView from './LogView.jsx'
import InputBar from './InputBar.jsx'
import { COLORS, FONTS, STATUS_META, PLATFORM_META } from '../../theme.js'

export default function TerminalPanel({ session, onClose, onSend }) {
  const [view, setView] = useState('log') // 'log' | 'term' — xterm added in Task 12
  const platform = PLATFORM_META[session.platform] ?? { label: session.platform, color: '#64748b', icon: '○' }
  const showInput = session.status === 'waiting' || session.status === 'error'

  return (
    <div style={{ position: 'fixed', inset: 0, background: COLORS.bg, zIndex: 200, display: 'flex', flexDirection: 'column' }}>
      {/* Toolbar */}
      <div style={{ background: COLORS.bgHeader, borderBottom: `1px solid ${COLORS.borderSub}`, padding: '10px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontFamily: FONTS.mono, fontSize: 13, color: platform.color, fontWeight: 700 }}>
            {platform.icon} {session.name}
          </span>
          <span style={{ fontFamily: FONTS.mono, fontSize: 10, color: STATUS_META[session.status]?.text, border: `1px solid ${STATUS_META[session.status]?.border}`, borderRadius: 4, padding: '1px 7px' }}>
            {STATUS_META[session.status]?.label}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => setView(v => v === 'log' ? 'term' : 'log')} style={{ background: COLORS.bgInput, border: `1px solid ${COLORS.border}`, borderRadius: 5, padding: '4px 10px', color: COLORS.textDim, fontFamily: FONTS.mono, fontSize: 10, cursor: 'pointer' }}>
            {view === 'log' ? 'TERMINAL' : 'LOG'}
          </button>
          <button onClick={onClose} style={{ background: COLORS.bgInput, border: `1px solid ${COLORS.border}`, borderRadius: 5, padding: '4px 10px', color: COLORS.textDim, fontFamily: FONTS.mono, fontSize: 10, cursor: 'pointer' }}>
            ESC
          </button>
        </div>
      </div>
      {/* Output area */}
      <LogView log={session.log} />
      {/* Input */}
      {showInput && <InputBar sessionId={session.id} onSend={onSend} />}
    </div>
  )
}
```

- [ ] **Step 5: Extract NewSessionWizard components**

```jsx
// src/components/NewSessionWizard/ToolPicker.jsx
import { PLATFORM_META, COLORS, FONTS } from '../../theme.js'

export default function ToolPicker({ selected, onSelect }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {Object.entries(PLATFORM_META).map(([key, meta]) => (
        <button key={key} onClick={() => onSelect(key)} style={{
          background: selected === key ? COLORS.border : COLORS.bgInput,
          border: `1px solid ${selected === key ? meta.color : COLORS.border}`,
          borderRadius: 8, padding: '12px 16px',
          display: 'flex', alignItems: 'center', gap: 12,
          cursor: 'pointer', textAlign: 'left',
        }}>
          <span style={{ color: meta.color, fontFamily: FONTS.mono, fontSize: 16 }}>{meta.icon}</span>
          <span style={{ color: COLORS.textPrimary, fontFamily: FONTS.mono, fontSize: 13 }}>{meta.label}</span>
        </button>
      ))}
    </div>
  )
}
```

```jsx
// src/components/NewSessionWizard/SessionConfig.jsx
import { COLORS, FONTS } from '../../theme.js'

export default function SessionConfig({ cwd, task, onCwdChange, onTaskChange, onSelectFolder }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div>
        <label style={{ fontFamily: FONTS.mono, fontSize: 11, color: COLORS.textMuted, letterSpacing: '0.06em', display: 'block', marginBottom: 6 }}>PROJECT FOLDER</label>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            readOnly
            value={cwd}
            placeholder="No folder selected"
            style={{ flex: 1, background: COLORS.bgInput, border: `1px solid ${COLORS.border}`, borderRadius: 6, padding: '8px 12px', color: COLORS.textPrimary, fontFamily: FONTS.mono, fontSize: 12, outline: 'none' }}
          />
          <button onClick={onSelectFolder} style={{ background: COLORS.border, border: 'none', borderRadius: 6, padding: '8px 14px', color: COLORS.textPrimary, fontFamily: FONTS.mono, fontSize: 11, cursor: 'pointer' }}>
            BROWSE
          </button>
        </div>
      </div>
      <div>
        <label style={{ fontFamily: FONTS.mono, fontSize: 11, color: COLORS.textMuted, letterSpacing: '0.06em', display: 'block', marginBottom: 6 }}>STARTING TASK <span style={{ color: COLORS.textDimmer }}>(optional)</span></label>
        <textarea
          value={task}
          onChange={e => onTaskChange(e.target.value)}
          placeholder="Describe what you want the agent to do..."
          rows={3}
          style={{ width: '100%', background: COLORS.bgInput, border: `1px solid ${COLORS.border}`, borderRadius: 6, padding: '8px 12px', color: COLORS.textPrimary, fontFamily: FONTS.mono, fontSize: 12, outline: 'none', resize: 'vertical', boxSizing: 'border-box' }}
        />
      </div>
    </div>
  )
}
```

```jsx
// src/components/NewSessionWizard/index.jsx
import { useState } from 'react'
import ToolPicker from './ToolPicker.jsx'
import SessionConfig from './SessionConfig.jsx'
import { COLORS, FONTS } from '../../theme.js'

export default function NewSessionWizard({ onSpawn, onClose }) {
  const [step, setStep] = useState(1)
  const [tool, setTool] = useState(null)
  const [cwd, setCwd] = useState('')
  const [task, setTask] = useState('')

  async function handleSelectFolder() {
    // In browser mode, no-op. Wired to Electron dialog in Chunk 4.
    if (window.agentTower?.selectFolder) {
      const folder = await window.agentTower.selectFolder()
      if (folder) setCwd(folder)
    }
  }

  function handleSpawn() {
    if (!tool || !cwd) return
    onSpawn({ tool, cwd, task: task.trim() || undefined })
    onClose()
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(3,3,10,0.9)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 300 }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{ background: COLORS.bgCard, border: `1px solid ${COLORS.border}`, borderRadius: 14, width: 460, padding: 24, boxShadow: '0 32px 80px rgba(0,0,0,0.7)' }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 13, color: COLORS.textPrimary, fontWeight: 700, marginBottom: 20 }}>
          {step === 1 ? 'Select Agent Tool' : 'Configure Session'}
        </div>
        {step === 1 && <ToolPicker selected={tool} onSelect={t => { setTool(t); setStep(2) }} />}
        {step === 2 && <SessionConfig cwd={cwd} task={task} onCwdChange={setCwd} onTaskChange={setTask} onSelectFolder={handleSelectFolder} />}
        <div style={{ display: 'flex', gap: 8, marginTop: 20, justifyContent: 'flex-end' }}>
          {step === 2 && <button onClick={() => setStep(1)} style={{ background: 'transparent', border: `1px solid ${COLORS.border}`, borderRadius: 6, padding: '8px 16px', color: COLORS.textMuted, fontFamily: FONTS.mono, fontSize: 11, cursor: 'pointer' }}>BACK</button>}
          <button onClick={onClose} style={{ background: 'transparent', border: `1px solid ${COLORS.border}`, borderRadius: 6, padding: '8px 16px', color: COLORS.textMuted, fontFamily: FONTS.mono, fontSize: 11, cursor: 'pointer' }}>CANCEL</button>
          {step === 2 && <button onClick={handleSpawn} disabled={!cwd} style={{ background: COLORS.border, border: 'none', borderRadius: 6, padding: '8px 16px', color: COLORS.textPrimary, fontFamily: FONTS.mono, fontSize: 11, cursor: cwd ? 'pointer' : 'not-allowed', opacity: cwd ? 1 : 0.4 }}>SPAWN</button>}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 6: Rewrite App.jsx as shell (~80 lines)**

```jsx
// src/App.jsx
import { useState, useEffect } from 'react'
import { useSessionStore } from './store/sessions.js'
import Header from './components/Header.jsx'
import AgentGrid from './components/AgentGrid.jsx'
import TerminalPanel from './components/TerminalPanel/index.jsx'
import NewSessionWizard from './components/NewSessionWizard/index.jsx'
import { COLORS } from './theme.js'

// Seed mock sessions in browser-only mode (no Electron)
const MOCK_SESSIONS = [
  { id: '1', name: 'api-refactor', platform: 'copilot', status: 'waiting', task: 'Refactor auth middleware', log: [{ type: 'wait', text: 'Please confirm if you want to proceed.' }], startedAt: Date.now() - 60000 },
  { id: '2', name: 'test-suite', platform: 'claude', status: 'running', task: 'Write unit tests for payments module', log: [{ type: 'run', text: 'Running test discovery... (47/83)' }], startedAt: Date.now() - 120000 },
]

export default function App() {
  const { sessions, activeId, filter, filteredSessions, attentionCount, setActiveId, setFilter, upsertSession, dismissSession } = useSessionStore()
  const [showWizard, setShowWizard] = useState(false)

  // Seed mock data in browser dev mode
  useEffect(() => {
    if (!window.agentTower) {
      MOCK_SESSIONS.forEach(s => upsertSession(s))
    }
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    function onKey(e) {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
      if (e.key === 'Escape') { setActiveId(null); setShowWizard(false) }
      if (e.key === 'n' || e.key === 'N') setShowWizard(true)
      const idx = parseInt(e.key) - 1
      if (!isNaN(idx)) {
        const sorted = filteredSessions()
        if (sorted[idx]) setActiveId(sorted[idx].id)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [filteredSessions])

  function handleSpawn(opts) {
    window.agentTower?.spawnSession(opts)
  }

  function handleSendInput(id, text) {
    window.agentTower?.sendInput(id, text)
  }

  const activeSession = sessions.find(s => s.id === activeId)

  return (
    <div style={{ minHeight: '100vh', background: COLORS.bg, display: 'flex', flexDirection: 'column' }}>
      <Header attentionCount={attentionCount()} onNewSession={() => setShowWizard(true)} />
      <AgentGrid sessions={filteredSessions()} filter={filter} onFilterChange={setFilter} onOpenSession={setActiveId} onReplyToSession={handleSendInput} />
      {activeSession && <TerminalPanel session={activeSession} onClose={() => setActiveId(null)} onSend={handleSendInput} />}
      {showWizard && <NewSessionWizard onSpawn={handleSpawn} onClose={() => setShowWizard(false)} />}
    </div>
  )
}
```

- [ ] **Step 7: Verify app works in browser**

```bash
npm run dev
```
Open `http://localhost:5173`. Verify: two mock session cards appear, clicking a card opens the terminal panel, N key opens the wizard, Esc closes panels.

- [ ] **Step 8: Commit**

```bash
git add src/ tests/
git commit -m "refactor: decompose App.jsx into focused components, add Zustand store"
```

---

## Chunk 2: Electron Shell

> Install Electron, create main process + preload, wire Vite for Electron dev, app opens in a window

---

### Task 7: Install Electron and update package.json

**Files:**
- Modify: `package.json`
- Modify: `vite.config.js`

- [ ] **Step 1: Install Electron and dev tooling**

```bash
npm install -D electron@latest concurrently wait-on electron-is-dev
npm install electron-updater
```

- [ ] **Step 2: Update package.json**

Add `"main": "electron/main.js"` at the top level.

Update `"scripts"`:
```json
"scripts": {
  "dev": "vite",
  "electron:dev": "concurrently \"vite\" \"wait-on http://localhost:5173 && electron .\"",
  "build": "vite build",
  "electron:build": "vite build && electron-builder",
  "test": "vitest run",
  "test:watch": "vitest",
  "dist": "npm run electron:build"
}
```

- [ ] **Step 3: Update vite.config.js**

```js
// vite.config.js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: './',  // Required for Electron file:// loading
  build: {
    outDir: 'dist/renderer',
  },
})
```

- [ ] **Step 4: Commit**

```bash
git add package.json vite.config.js package-lock.json
git commit -m "chore: install Electron and configure dev/build scripts"
```

---

### Task 8: Create Electron main process

**Files:**
- Create: `electron/main.js`
- Create: `electron/preload.js`

- [ ] **Step 1: Create preload.js**

```js
// electron/preload.js
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('agentTower', {
  // Session management
  spawnSession:  (opts) => ipcRenderer.invoke('session:spawn', opts),
  killSession:   (id)   => ipcRenderer.invoke('session:kill', { id }),
  sendInput:     (id, text) => ipcRenderer.invoke('session:input', { id, text }),

  // File dialog
  selectFolder:  () => ipcRenderer.invoke('dialog:selectFolder'),

  // Prerequisites check
  checkPrereqs:  () => ipcRenderer.invoke('prereqs:check'),

  // Event subscriptions — renderer listens for main→renderer pushes
  onSessionUpdate: (cb) => {
    ipcRenderer.on('session:update', (_, data) => cb(data))
  },
  onUpdateStatus: (cb) => {
    ipcRenderer.on('update:status', (_, data) => cb(data))
  },
  removeAllListeners: (channel) => ipcRenderer.removeAllListeners(channel),
})
```

- [ ] **Step 2: Create main.js**

```js
// electron/main.js
const { app, BrowserWindow, ipcMain, dialog } = require('electron')
const path = require('path')
const isDev = require('electron-is-dev')

let mainWindow

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#06060e',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/renderer/index.html'))
  }

  mainWindow.on('close', (e) => {
    // Intentionally empty in this chunk — tray hide-to-tray logic is added in Task 14 (Chunk 5)
  })
}

app.whenReady().then(() => {
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// Temporary placeholder IPC handlers — ALL of these are replaced in Task 11.
// Do NOT add permanent handlers here; they belong in electron/ipcHandlers.js.
ipcMain.handle('dialog:selectFolder', async () => null)
ipcMain.handle('session:spawn',  async (_, opts) => { console.log('spawn:', opts); return null })
ipcMain.handle('session:kill',   async (_, { id }) => { console.log('kill:', id) })
ipcMain.handle('session:input',  async (_, { id, text }) => { console.log('input:', id, text) })
ipcMain.handle('prereqs:check',  async () => ({ claude: false, gh: false, opencode: false }))
```

- [ ] **Step 3: Run Electron in dev mode**

```bash
npm run electron:dev
```
Expected: Electron window opens showing the AgentTower UI with mock session cards. DevTools open automatically. Folder picker works (Browse button in New Session wizard).

- [ ] **Step 4: Commit**

```bash
git add electron/main.js electron/preload.js
git commit -m "feat: add Electron main process and preload contextBridge"
```

---

## Chunk 3: Backend — PTY Manager, Status Detectors, IPC

> Real agent spawning: node-pty + per-tool detectors + IPC handlers

---

### Task 9: Install node-pty and create status detectors

**Files:**
- Create: `electron/detectors/claudeCode.js`
- Create: `electron/detectors/copilot.js`
- Create: `electron/detectors/opencode.js`
- Create: `tests/electron/statusDetector.test.js`

- [ ] **Step 1: Install node-pty**

```bash
npm install node-pty
```

> Note: node-pty includes native bindings. On Windows, Visual Studio Build Tools must be installed. electron-builder handles native recompilation during packaging.

- [ ] **Step 2: Write detector tests**

```js
// tests/electron/statusDetector.test.js
// electron/ uses CommonJS — import via createRequire so Vitest can load CJS modules
import { createRequire } from 'module'
const require = createRequire(import.meta.url)
const { classify: classifyClaude }   = require('../../electron/detectors/claudeCode.js')
const { classify: classifyCopilot }  = require('../../electron/detectors/copilot.js')
const { classify: classifyOpencode } = require('../../electron/detectors/opencode.js')

describe('claudeCode detector', () => {
  it('returns waiting for y/n prompt', () => {
    expect(classifyClaude('Do you want to proceed? (y/n) ')).toBe('waiting')
  })
  it('returns waiting for > prompt at end of line', () => {
    expect(classifyClaude('Enter your choice > ')).toBe('waiting')
  })
  it('returns error for ERROR keyword', () => {
    expect(classifyClaude('ERROR: Something went wrong')).toBe('error')
  })
  it('returns done for checkmark completion', () => {
    expect(classifyClaude('✓ Task complete')).toBe('done')
  })
  it('returns null for normal output', () => {
    expect(classifyClaude('Analyzing files...')).toBeNull()
  })
  it('returns null for empty output', () => {
    expect(classifyClaude('')).toBeNull()
  })
})

describe('copilot detector', () => {
  it('returns waiting for Would you like me to', () => {
    expect(classifyCopilot('Would you like me to proceed with this change?')).toBe('waiting')
  })
  it('returns waiting for Should I proceed', () => {
    expect(classifyCopilot('Should I proceed with the refactor?')).toBe('waiting')
  })
  it('returns waiting for Please confirm', () => {
    expect(classifyCopilot('Please confirm (y/n):')).toBe('waiting')
  })
  it('returns error for FATAL', () => {
    expect(classifyCopilot('FATAL: connection refused')).toBe('error')
  })
  it('returns null for normal output', () => {
    expect(classifyCopilot('Reading file contents...')).toBeNull()
  })
})

describe('opencode detector', () => {
  it('returns waiting for ? prompt', () => {
    expect(classifyOpencode('Continue? ')).toBe('waiting')
  })
  it('returns error for error: prefix', () => {
    expect(classifyOpencode('error: failed to parse')).toBe('error')
  })
  it('returns done for Done. marker', () => {
    expect(classifyOpencode('Done.')).toBe('done')
  })
  it('returns null for normal output', () => {
    expect(classifyOpencode('Processing...')).toBeNull()
  })
})
```

- [ ] **Step 3: Run tests — expect FAIL**

```bash
npm test tests/electron/statusDetector.test.js
```
Expected: FAIL — modules not found.

- [ ] **Step 4: Implement detectors**

```js
// electron/detectors/claudeCode.js  (CommonJS)
const WAIT_PATTERNS  = [/\(y\/n\)/i, /[>?]\s*$/, /please confirm/i, /do you want/i]
const ERROR_PATTERNS = [/^error[:\s]/im, /^FATAL/m]
const DONE_PATTERNS  = [/^✓\s/m, /task complete/i, /^Done\./m]

function classify(output) {
  if (!output) return null
  if (ERROR_PATTERNS.some(p => p.test(output))) return 'error'
  if (DONE_PATTERNS.some(p => p.test(output)))  return 'done'
  if (WAIT_PATTERNS.some(p => p.test(output)))  return 'waiting'
  return null
}
module.exports = { classify }
```

```js
// electron/detectors/copilot.js  (CommonJS)
const WAIT_PATTERNS  = [/would you like me to/i, /should I proceed/i, /please confirm/i, /\(y\/n\)/i]
const ERROR_PATTERNS = [/^(ERROR|FATAL)/m]
const DONE_PATTERNS  = [/^✓/m, /completed successfully/i]

function classify(output) {
  if (!output) return null
  if (ERROR_PATTERNS.some(p => p.test(output))) return 'error'
  if (DONE_PATTERNS.some(p => p.test(output)))  return 'done'
  if (WAIT_PATTERNS.some(p => p.test(output)))  return 'waiting'
  return null
}
module.exports = { classify }
```

```js
// electron/detectors/opencode.js  (CommonJS)
const WAIT_PATTERNS  = [/\?\s*$/, /continue\?/i, /proceed\?/i]
const ERROR_PATTERNS = [/^error[:\s]/im, /failed to/i]
const DONE_PATTERNS  = [/^Done\./m, /^✓/m, /completed\./i]

function classify(output) {
  if (!output) return null
  if (ERROR_PATTERNS.some(p => p.test(output))) return 'error'
  if (DONE_PATTERNS.some(p => p.test(output)))  return 'done'
  if (WAIT_PATTERNS.some(p => p.test(output)))  return 'waiting'
  return null
}
module.exports = { classify }
```

- [ ] **Step 5: Run tests — expect PASS**

```bash
npm test tests/electron/statusDetector.test.js
```
Expected: All tests PASS.

- [ ] **Step 6: Commit**

```bash
git add electron/detectors/ tests/electron/statusDetector.test.js
git commit -m "feat: add per-tool status detectors with unit tests"
```

---

### Task 10: Build PTY Manager

**Files:**
- Create: `electron/ptyManager.js`
- Create: `electron/sessionStore.js`
- Create: `tests/electron/ptyManager.test.js`

- [ ] **Step 1: Write PTY Manager tests**

```js
// tests/electron/ptyManager.test.js
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createRequire } from 'module'

// Mock node-pty before requiring ptyManager (CJS interop).
// ptyManager uses: const pty = require('node-pty'); pty.spawn(...)
// Vitest CJS interop resolves require() to module.exports, so we use __esModule: false.
vi.mock('node-pty', () => {
  const spawn = vi.fn(() => ({
    onData: vi.fn(),
    onExit: vi.fn(),
    write:  vi.fn(),
    kill:   vi.fn(),
    resize: vi.fn(),
  }))
  // Return a plain object matching what require('node-pty') returns in CJS
  return { spawn }
})

const require = createRequire(import.meta.url)
const pty = require('node-pty')

// Reset session store and mocks between tests
beforeEach(() => {
  vi.clearAllMocks()
  // Clear the in-memory store so sessions don't bleed between tests
  const store = require('../../electron/sessionStore.js')
  store.all().forEach(s => store.del(s.id))
})

const { createSession, killSession, sendInput, getSession } = require('../../electron/ptyManager.js')

describe('createSession', () => {
  it('spawns a pty process for claude', () => {
    createSession({ id: 'test-1', tool: 'claude', cwd: '/tmp' })
    expect(pty.spawn).toHaveBeenCalledWith(
      expect.any(String),
      expect.arrayContaining(['--dangerously-skip-permissions']),
      expect.objectContaining({ cwd: '/tmp' })
    )
  })

  it('stores the session after spawn', () => {
    createSession({ id: 'test-2', tool: 'claude', cwd: '/tmp' })
    expect(getSession('test-2')).toBeDefined()
  })

  it('throws if tool is unsupported', () => {
    expect(() => createSession({ id: 'x', tool: 'unknown', cwd: '/tmp' })).toThrow()
  })
})

describe('sendInput', () => {
  it('writes text to the pty', () => {
    createSession({ id: 'test-3', tool: 'claude', cwd: '/tmp' })
    // Capture the mock PTY returned for THIS specific session
    const mockPty = pty.spawn.mock.results[pty.spawn.mock.calls.length - 1].value
    sendInput('test-3', 'yes\n')
    expect(mockPty.write).toHaveBeenCalledWith('yes\n')
  })
})

describe('killSession', () => {
  it('kills the pty process', () => {
    createSession({ id: 'test-4', tool: 'claude', cwd: '/tmp' })
    const mockPty = pty.spawn.mock.results[pty.spawn.mock.calls.length - 1].value
    killSession('test-4')
    expect(mockPty.kill).toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: Run tests — expect FAIL**

```bash
npm test tests/electron/ptyManager.test.js
```
Expected: FAIL — module not found.

- [ ] **Step 3: Implement session store**

```js
// electron/sessionStore.js  (CommonJS)
const sessions = new Map()

function set(id, session) { sessions.set(id, session) }
function get(id) { return sessions.get(id) }
function del(id) { sessions.delete(id) }
function all() { return [...sessions.values()] }
function has(id) { return sessions.has(id) }

module.exports = { set, get, del, all, has }
```

> Note: Persistence to `userData/sessions.json` (so sessions survive restart) is deferred to a future enhancement. The in-memory store is sufficient for v1.0.

- [ ] **Step 4: Implement PTY Manager**

```js
// electron/ptyManager.js
const pty = require('node-pty')
const os  = require('os')
const store = require('./sessionStore.js')
const { classify } = require('./statusDetector.js')

const SHELL = os.platform() === 'win32' ? 'cmd.exe' : 'bash'

const SPAWN_TEMPLATES = {
  claude:   { cmd: 'claude', args: ['--dangerously-skip-permissions'] },
  copilot:  { cmd: 'gh',     args: ['copilot', 'suggest'] },
  opencode: { cmd: 'opencode', args: [] },
}

const RING_SIZE = 5000 // max lines per session

/**
 * @param {{ id: string, name: string, tool: string, cwd: string, onData: Function, onStatusChange: Function, onExit: Function }} opts
 */
function createSession({ id, name, tool, cwd, onData, onStatusChange, onExit }) {
  const template = SPAWN_TEMPLATES[tool]
  if (!template) throw new Error(`Unsupported tool: ${tool}`)

  const proc = pty.spawn(template.cmd, template.args, {
    name: 'xterm-256color',
    cwd,
    env: { ...process.env, TERM: 'xterm-256color' },
    cols: 220,
    rows: 50,
  })

  const session = {
    id, name, tool, cwd,
    proc,
    status: 'running',
    rawBuffer: [],   // ring buffer of raw PTY chunks (for xterm)
    log: [],         // structured log lines (for clean view)
    startedAt: Date.now(),
  }
  store.set(id, session)

  proc.onData(data => {
    // Ring buffer
    session.rawBuffer.push(data)
    if (session.rawBuffer.length > RING_SIZE) session.rawBuffer.shift()

    onData?.({ id, chunk: data })

    // Classify
    const newStatus = classify(tool, data)
    if (newStatus && newStatus !== session.status) {
      session.status = newStatus
      onStatusChange?.({ id, status: newStatus })
    }
  })

  proc.onExit(({ exitCode }) => {
    const finalStatus = exitCode === 0 ? 'done' : 'error'
    session.status = finalStatus
    onExit?.({ id, exitCode, status: finalStatus })
  })

  return session
}

function killSession(id) {
  const session = store.get(id)
  if (!session) return
  session.proc.kill()
}

function sendInput(id, text) {
  const session = store.get(id)
  if (!session) return
  session.proc.write(text)
}

function getSession(id) { return store.get(id) }
function getAllSessions() { return store.all() }

module.exports = { createSession, killSession, sendInput, getSession, getAllSessions }
```

- [ ] **Step 5: Create statusDetector.js (router)**

```js
// electron/statusDetector.js
const claudeCode = require('./detectors/claudeCode.js')
const copilot    = require('./detectors/copilot.js')
const opencode   = require('./detectors/opencode.js')

const DETECTORS = { claude: claudeCode, copilot, opencode }

function classify(tool, output) {
  const detector = DETECTORS[tool]
  if (!detector) return null
  return detector.classify(output)
}

module.exports = { classify }
```

> Note: Update detector files to use `module.exports` instead of `export` since the main process uses CommonJS.

- [ ] **Step 6: Run tests — expect PASS**

```bash
npm test tests/electron/ptyManager.test.js
```
Expected: All tests PASS.

- [ ] **Step 7: Commit**

```bash
git add electron/ptyManager.js electron/sessionStore.js electron/statusDetector.js tests/electron/ptyManager.test.js
git commit -m "feat: add PTY manager and session store with unit tests"
```

---

### Task 10b: Test electron/sessionStore

**Files:**
- Create: `tests/electron/sessionStore.test.js`

- [ ] **Step 1: Write sessionStore tests**

```js
// tests/electron/sessionStore.test.js
import { describe, it, expect, beforeEach } from 'vitest'
import { createRequire } from 'module'
const require = createRequire(import.meta.url)
const store = require('../../electron/sessionStore.js')

beforeEach(() => {
  store.all().forEach(s => store.del(s.id))
})

describe('set / get / has / del', () => {
  it('stores and retrieves a session', () => {
    store.set('a', { id: 'a', status: 'running' })
    expect(store.get('a')).toMatchObject({ id: 'a', status: 'running' })
  })

  it('returns undefined for unknown id', () => {
    expect(store.get('nope')).toBeUndefined()
  })

  it('has() returns true after set', () => {
    store.set('b', { id: 'b' })
    expect(store.has('b')).toBe(true)
  })

  it('del() removes a session', () => {
    store.set('c', { id: 'c' })
    store.del('c')
    expect(store.has('c')).toBe(false)
  })
})

describe('all()', () => {
  it('returns all stored sessions', () => {
    store.set('x', { id: 'x' })
    store.set('y', { id: 'y' })
    expect(store.all()).toHaveLength(2)
  })
})
```

- [ ] **Step 2: Run tests — expect PASS**

```bash
npm test tests/electron/sessionStore.test.js
```
Expected: All tests PASS (the module is already implemented in Task 10).

- [ ] **Step 3: Commit**

```bash
git add tests/electron/sessionStore.test.js
git commit -m "test: add sessionStore unit tests"
```

---

### Task 11: Wire IPC handlers

**Files:**
- Create: `electron/ipcHandlers.js`
- Modify: `electron/main.js`

- [ ] **Step 1: Create ipcHandlers.js**

```js
// electron/ipcHandlers.js
const { ipcMain, dialog, BrowserWindow } = require('electron')
const { createSession, killSession, sendInput, getAllSessions } = require('./ptyManager.js')
const { checkPrereqs } = require('./prereqChecker.js')
const crypto = require('crypto')

function sendToRenderer(channel, data) {
  const win = BrowserWindow.getAllWindows()[0]
  if (win) win.webContents.send(channel, data)
}

function registerHandlers(mainWindow) {
  // Spawn a new agent session
  ipcMain.handle('session:spawn', async (_, { tool, cwd, task }) => {
    const id = crypto.randomUUID()
    const name = `${tool}-${id.slice(0, 6)}`  // e.g. "claude-abc123"
    createSession({
      id, name, tool, cwd,
      onData: ({ id, chunk }) => {
        sendToRenderer('session:update', { id, type: 'output', chunk })
      },
      onStatusChange: ({ id, status }) => {
        sendToRenderer('session:update', { id, type: 'status', status })
      },
      onExit: ({ id, status }) => {
        sendToRenderer('session:update', { id, type: 'status', status })
      },
    })
    // Send initial session metadata to renderer
    sendToRenderer('session:update', { id, name, type: 'created', tool, cwd, task, startedAt: Date.now() })
    // If task provided, send it as first input
    if (task) {
      setTimeout(() => sendInput(id, task + '\n'), 500)
    }
    return { id }
  })

  // Kill a session
  ipcMain.handle('session:kill', async (_, { id }) => {
    killSession(id)
  })

  // Send input to a session
  ipcMain.handle('session:input', async (_, { id, text }) => {
    sendInput(id, text.endsWith('\n') ? text : text + '\n')
  })

  // Open folder picker dialog
  ipcMain.handle('dialog:selectFolder', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openDirectory'],
      title: 'Select Project Folder',
    })
    return result.canceled ? null : result.filePaths[0]
  })

  // Check prerequisites
  ipcMain.handle('prereqs:check', async () => checkPrereqs())
}

module.exports = { registerHandlers }
```

- [ ] **Step 2: Create prereqChecker.js**

```js
// electron/prereqChecker.js
const { execSync } = require('child_process')

function commandExists(cmd) {
  try {
    execSync(`${process.platform === 'win32' ? 'where' : 'which'} ${cmd}`, { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}

function checkPrereqs() {
  return {
    claude:   commandExists('claude'),
    gh:       commandExists('gh'),
    opencode: commandExists('opencode'),
  }
}

module.exports = { checkPrereqs }
```

- [ ] **Step 3: Update main.js to use ipcHandlers**

In `electron/main.js`:
1. Add `const { registerHandlers } = require('./ipcHandlers.js')` at the top
2. Inside `createWindow()`, after `mainWindow` is created, call `registerHandlers(mainWindow)`
3. **Delete all five placeholder `ipcMain.handle` calls** (`dialog:selectFolder`, `session:spawn`, `session:kill`, `session:input`, `prereqs:check`) — they are now registered by `ipcHandlers.js`. Leaving them causes Electron to throw `"Handler already registered for 'dialog:selectFolder'"` at startup.

- [ ] **Step 4: Update Zustand store to listen for IPC events**

In `src/store/sessions.js`, add an `initIpcListeners` action:
```js
initIpcListeners: () => {
  if (!window.agentTower) return
  window.agentTower.onSessionUpdate((data) => {
    const { id, type, chunk, status, tool, cwd, task, startedAt } = data
    if (type === 'created') {
      get().upsertSession({ id, name: `${tool}-${id.slice(0,6)}`, platform: tool, status: 'running', task: task ?? '', startedAt })
    }
    if (type === 'output') {
      get().appendOutput(id, { type: 'out', text: chunk })
      // Also stream raw chunk for xterm (added in Chunk 4)
    }
    if (type === 'status') {
      get().upsertSession({ id, status })
    }
  })
},
```

Call `useSessionStore.getState().initIpcListeners()` in `src/main.jsx`:
```jsx
// src/main.jsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { useSessionStore } from './store/sessions.js'
import './index.css'

useSessionStore.getState().initIpcListeners()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode><App /></React.StrictMode>
)
```

- [ ] **Step 5: Test end-to-end in Electron**

```bash
npm run electron:dev
```
1. Click N → New Session → select Claude → Browse for a folder → Spawn
2. Verify: a new card appears in the dashboard
3. Verify: card status shows "RUNNING"
4. Verify: clicking the card opens the terminal panel showing output

- [ ] **Step 6: Commit**

```bash
git add electron/ipcHandlers.js electron/prereqChecker.js electron/main.js src/store/sessions.js src/main.jsx
git commit -m "feat: wire IPC handlers, connect renderer store to real agent sessions"
```

---

## Chunk 4: UI — xterm.js, Live Data, Prerequisites Screen

> Real terminal display, live card data, prereq check on first launch

---

### Task 12: Add xterm.js to TerminalPanel

**Files:**
- Modify: `src/components/TerminalPanel/XTermView.jsx`
- Modify: `src/components/TerminalPanel/index.jsx`
- Modify: `src/store/sessions.js`

- [ ] **Step 1: Install xterm.js**

```bash
npm install @xterm/xterm @xterm/addon-fit
```

- [ ] **Step 2: Implement XTermView**

```jsx
// src/components/TerminalPanel/XTermView.jsx
import { useEffect, useRef, forwardRef } from 'react'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import '@xterm/xterm/css/xterm.css'
import { COLORS } from '../../theme.js'

// forwardRef so TerminalPanel can hold a ref to the container and call __xtermWrite
const XTermView = forwardRef(function XTermView({ sessionId, initialBuffer, onInput }, ref) {
  const containerRef = useRef(null)
  const termRef      = useRef(null)
  const fitRef       = useRef(null)

  useEffect(() => {
    const term = new Terminal({
      theme: { background: COLORS.bg, foreground: COLORS.textPrimary, cursor: COLORS.textPrimary },
      fontFamily: "'DM Mono', monospace",
      fontSize: 13,
      scrollback: 5000,
      convertEol: true,
    })
    const fit = new FitAddon()
    term.loadAddon(fit)
    term.open(containerRef.current)
    fit.fit()
    termRef.current = term
    fitRef.current  = fit

    // Write existing buffer
    if (initialBuffer?.length) {
      initialBuffer.forEach(chunk => term.write(chunk))
    }

    // Allow typing — sends to PTY via store callback
    term.onData(data => onInput?.(sessionId, data))

    // Resize observer
    const ro = new ResizeObserver(() => fit.fit())
    ro.observe(containerRef.current)

    return () => {
      ro.disconnect()
      term.dispose()
    }
  }, [sessionId])

  // Expose __xtermWrite on the container so TerminalPanel can push live chunks
  useEffect(() => {
    const node = ref?.current ?? containerRef.current
    if (node) node.__xtermWrite = (chunk) => termRef.current?.write(chunk)
  })

  return <div ref={(node) => { containerRef.current = node; if (ref) ref.current = node }} style={{ flex: 1, overflow: 'hidden' }} />
})

export default XTermView
```

- [ ] **Step 3: Update TerminalPanel to show xterm by default**

In `src/components/TerminalPanel/index.jsx`, add `XTermView` as the default view. When `view === 'term'` (the xterm view), render `XTermView`. When `view === 'log'`, render `LogView`. Change the default state to `'term'`:

```jsx
const [view, setView] = useState('term')
// ...
{view === 'term'
  ? <XTermView sessionId={session.id} initialBuffer={session.rawBuffer ?? []} onInput={onSend} />
  : <LogView log={session.log} />
}
```

- [ ] **Step 4: Add rawBuffer to session store**

In `src/store/sessions.js`, update `upsertSession` to initialize `rawBuffer: []`, and add a `appendRaw` action:
```js
appendRaw: (id, chunk) => set(state => ({
  sessions: state.sessions.map(s => {
    if (s.id !== id) return s
    const rawBuffer = [...s.rawBuffer, chunk]
    return { ...s, rawBuffer: rawBuffer.length > 5000 ? rawBuffer.slice(-5000) : rawBuffer }
  }),
})),
```

In `src/store/sessions.js`, update the `initIpcListeners` action to call `appendRaw` for output chunks:

```js
// Inside initIpcListeners, in the onSessionUpdate callback:
if (type === 'output') {
  get().appendOutput(id, { type: 'out', text: chunk })
  get().appendRaw(id, chunk)   // ← add this line; feeds xterm live via rawBuffer
}
```

- [ ] **Step 5: Wire live output forwarding in TerminalPanel/index.jsx**

The store's `appendRaw` pushes chunks, but xterm.js needs new chunks written to the terminal instance imperatively. Add a `useEffect` in `TerminalPanel/index.jsx` that watches `session.rawBuffer` and writes only the newest chunk:

```jsx
// In src/components/TerminalPanel/index.jsx, add:
const xtermRef = useRef(null)  // ref passed to XTermView

// Forward new raw chunks to the live xterm instance
const prevBufLen = useRef(session.rawBuffer?.length ?? 0)
useEffect(() => {
  const buf = session.rawBuffer ?? []
  if (xtermRef.current && buf.length > prevBufLen.current) {
    const newChunks = buf.slice(prevBufLen.current)
    newChunks.forEach(chunk => xtermRef.current.__xtermWrite?.(chunk))
  }
  prevBufLen.current = buf.length
}, [session.rawBuffer])
```

Pass `ref={xtermRef}` to `<XTermView>` so `xtermRef.current` points to the container div with `__xtermWrite` attached.

- [ ] **Step 6: Add XTermView tests**

XTermView uses xterm.js which requires a real DOM canvas — mock the Terminal class:

```jsx
// tests/src/components/XTermView.test.jsx
import { it, expect, vi } from 'vitest'
import { render } from '@testing-library/react'

// Mock xterm.js — it requires a canvas context not available in jsdom
vi.mock('@xterm/xterm', () => ({
  Terminal: vi.fn().mockImplementation(() => ({
    loadAddon: vi.fn(),
    open:      vi.fn(),
    write:     vi.fn(),
    onData:    vi.fn(),
    dispose:   vi.fn(),
  })),
}))
vi.mock('@xterm/addon-fit', () => ({
  FitAddon: vi.fn().mockImplementation(() => ({ fit: vi.fn() })),
}))

import { Terminal } from '@xterm/xterm'
import XTermView from '../../../src/components/TerminalPanel/XTermView.jsx'

it('mounts without throwing', () => {
  expect(() => render(<XTermView sessionId="s1" initialBuffer={[]} onInput={() => {}} />)).not.toThrow()
})

it('creates a Terminal instance on mount', () => {
  render(<XTermView sessionId="s1" initialBuffer={[]} onInput={() => {}} />)
  expect(Terminal).toHaveBeenCalledOnce()
})

it('calls onInput when terminal fires onData', () => {
  const onInput = vi.fn()
  render(<XTermView sessionId="s1" initialBuffer={[]} onInput={onInput} />)
  // Grab the onData callback registered on the mock terminal
  const termInstance = Terminal.mock.results[0].value
  const onDataCb = termInstance.onData.mock.calls[0][0]
  onDataCb('hello')
  expect(onInput).toHaveBeenCalledWith('s1', 'hello')
})
```

- [ ] **Step 7: Run XTermView tests — expect PASS**

```bash
npm test tests/src/components/XTermView.test.jsx
```
Expected: All tests PASS.

- [ ] **Step 8: Add TerminalPanel integration test**

```jsx
// tests/src/components/TerminalPanel.test.jsx
import { it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import TerminalPanel from '../../../src/components/TerminalPanel/index.jsx'

vi.mock('../../../src/components/TerminalPanel/XTermView.jsx', () => ({
  default: ({ sessionId }) => <div data-testid="xterm-view">{sessionId}</div>
}))

const session = {
  id: 's1', name: 'test-session', platform: 'claude', status: 'running',
  task: 'Do something', log: [{ type: 'out', text: 'output line' }],
  rawBuffer: [], startedAt: Date.now(),
}

it('shows session name in toolbar', () => {
  render(<TerminalPanel session={session} onClose={() => {}} onSend={() => {}} />)
  expect(screen.getByText('test-session')).toBeInTheDocument()
})

it('shows xterm view by default', () => {
  render(<TerminalPanel session={session} onClose={() => {}} onSend={() => {}} />)
  expect(screen.getByTestId('xterm-view')).toBeInTheDocument()
})

it('switches to log view when toggle clicked', () => {
  render(<TerminalPanel session={session} onClose={() => {}} onSend={() => {}} />)
  fireEvent.click(screen.getByText('LOG'))
  expect(screen.getByText('output line')).toBeInTheDocument()
})

it('calls onClose when ESC clicked', () => {
  const onClose = vi.fn()
  render(<TerminalPanel session={session} onClose={onClose} onSend={() => {}} />)
  fireEvent.click(screen.getByText('ESC'))
  expect(onClose).toHaveBeenCalled()
})

it('shows InputBar when status is waiting', () => {
  const waiting = { ...session, status: 'waiting' }
  render(<TerminalPanel session={waiting} onClose={() => {}} onSend={() => {}} />)
  expect(screen.getByPlaceholderText(/reply/i)).toBeInTheDocument()
})
```

- [ ] **Step 9: Run TerminalPanel tests — expect PASS**

```bash
npm test tests/src/components/TerminalPanel.test.jsx
```
Expected: All tests PASS.

- [ ] **Step 10: Test in Electron**

```bash
npm run electron:dev
```
1. Spawn a Claude session in a folder with a project
2. Open the terminal panel — verify xterm.js renders with ANSI colors
3. Toggle to LOG view — verify clean text output
4. Type a reply in the terminal — verify it goes to the PTY

- [ ] **Step 11: Commit**

```bash
git add src/components/TerminalPanel/ src/store/sessions.js package.json package-lock.json tests/src/components/XTermView.test.jsx tests/src/components/TerminalPanel.test.jsx
git commit -m "feat: add xterm.js full terminal view with FitAddon, ANSI support, and live output forwarding"
```

---

### Task 12b: Add LogView smoke test

**Files:**
- Create: `tests/src/components/LogView.test.jsx`

- [ ] **Step 1: Write LogView test**

```jsx
// tests/src/components/LogView.test.jsx
import { it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import LogView from '../../../src/components/TerminalPanel/LogView.jsx'

it('renders log lines', () => {
  const log = [
    { type: 'cmd', text: 'Running tests...' },
    { type: 'out', text: 'All 12 tests passed.' },
    { type: 'err', text: 'Error: something broke' },
  ]
  render(<LogView log={log} />)
  expect(screen.getByText('Running tests...')).toBeInTheDocument()
  expect(screen.getByText('All 12 tests passed.')).toBeInTheDocument()
  expect(screen.getByText('Error: something broke')).toBeInTheDocument()
})

it('renders empty log without crashing', () => {
  expect(() => render(<LogView log={[]} />)).not.toThrow()
})
```

- [ ] **Step 2: Run tests — expect PASS**

```bash
npm test tests/src/components/LogView.test.jsx
```
Expected: All tests PASS.

- [ ] **Step 3: Commit**

```bash
git add tests/src/components/LogView.test.jsx
git commit -m "test: add LogView smoke tests"
```

---

### Task 13: Prerequisites screen

**Files:**
- Create: `src/components/PrereqScreen.jsx`
- Modify: `src/App.jsx`

- [ ] **Step 1: Create PrereqScreen**

```jsx
// src/components/PrereqScreen.jsx
import { COLORS, FONTS } from '../theme.js'

const INSTALL_LINKS = {
  claude:   { name: 'Claude Code',       url: 'https://docs.anthropic.com/en/docs/claude-code' },
  gh:       { name: 'GitHub CLI',        url: 'https://cli.github.com' },
  opencode: { name: 'OpenCode',          url: 'https://opencode.ai' },
}

export default function PrereqScreen({ prereqs, onDismiss }) {
  const missing = Object.entries(prereqs).filter(([, ok]) => !ok)
  if (missing.length === 0) return null

  return (
    <div style={{ position: 'fixed', inset: 0, background: COLORS.bg, zIndex: 500, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ maxWidth: 500, width: '100%', padding: 32 }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 16, color: COLORS.textPrimary, fontWeight: 700, marginBottom: 8 }}>
          ◈ AGENT TOWER
        </div>
        <div style={{ fontFamily: FONTS.sans, fontSize: 13, color: COLORS.textMuted, marginBottom: 28, lineHeight: 1.6 }}>
          The following tools are required but were not found on your PATH. Install them and restart the app.
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 28 }}>
          {Object.entries(prereqs).map(([key, ok]) => {
            const info = INSTALL_LINKS[key]
            return (
              <div key={key} style={{ background: COLORS.bgCard, border: `1px solid ${ok ? COLORS.successBorder : COLORS.errorBorder}`, borderRadius: 8, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 16 }}>{ok ? '✓' : '✗'}</span>
                <span style={{ fontFamily: FONTS.mono, fontSize: 13, color: ok ? COLORS.successText : COLORS.errorText, flex: 1 }}>{info?.name ?? key}</span>
                {!ok && (
                  <a href={info?.url} target="_blank" rel="noreferrer" style={{ fontFamily: FONTS.mono, fontSize: 11, color: COLORS.warnText, textDecoration: 'none' }} onClick={e => { e.preventDefault(); window.agentTower?.openExternal?.(info?.url) }}>
                    Install →
                  </a>
                )}
              </div>
            )
          })}
        </div>
        <button onClick={onDismiss} style={{ background: COLORS.border, border: 'none', borderRadius: 6, padding: '10px 20px', color: COLORS.textMuted, fontFamily: FONTS.mono, fontSize: 11, cursor: 'pointer' }}>
          Continue anyway
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Add openExternal to preload.js**

```js
// In electron/preload.js, add to contextBridge:
openExternal: (url) => ipcRenderer.invoke('shell:openExternal', url),
```

In `electron/ipcHandlers.js`:
```js
const { shell } = require('electron')
ipcMain.handle('shell:openExternal', (_, url) => shell.openExternal(url))
```

- [ ] **Step 3: Add prereq check to App.jsx**

```jsx
// In src/App.jsx, add:
const [prereqs, setPrereqs] = useState(null)
const [showPrereqs, setShowPrereqs] = useState(false)

useEffect(() => {
  if (!window.agentTower) return
  window.agentTower.checkPrereqs().then(result => {
    setPrereqs(result)
    if (Object.values(result).some(ok => !ok)) setShowPrereqs(true)
  })
}, [])
```

Render `PrereqScreen` before everything else when `showPrereqs`:
```jsx
{showPrereqs && prereqs && <PrereqScreen prereqs={prereqs} onDismiss={() => setShowPrereqs(false)} />}
```

- [ ] **Step 4: Write PrereqScreen tests**

```jsx
// tests/src/components/PrereqScreen.test.jsx
import { it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import PrereqScreen from '../../../src/components/PrereqScreen.jsx'

it('renders missing tool names', () => {
  render(<PrereqScreen prereqs={{ claude: false, gh: true, opencode: false }} onDismiss={() => {}} />)
  expect(screen.getByText('Claude Code')).toBeInTheDocument()
  expect(screen.getByText('OpenCode')).toBeInTheDocument()
})

it('calls onDismiss when "Continue anyway" is clicked', () => {
  const onDismiss = vi.fn()
  render(<PrereqScreen prereqs={{ claude: false, gh: false, opencode: false }} onDismiss={onDismiss} />)
  fireEvent.click(screen.getByText(/continue anyway/i))
  expect(onDismiss).toHaveBeenCalled()
})

it('shows check for installed tools', () => {
  render(<PrereqScreen prereqs={{ claude: true, gh: false, opencode: false }} onDismiss={() => {}} />)
  expect(screen.getByText('✓')).toBeInTheDocument()
})
```

- [ ] **Step 5: Run PrereqScreen tests — expect PASS**

```bash
npm test tests/src/components/PrereqScreen.test.jsx
```
Expected: All tests PASS.

- [ ] **Step 6: Test in Electron**

Temporarily return `false` for all prereqs in `prereqChecker.js`, run the app, verify the prereq screen appears with install links. Restore real checks.

- [ ] **Step 7: Commit**

```bash
git add src/components/PrereqScreen.jsx src/App.jsx electron/preload.js electron/ipcHandlers.js tests/src/components/PrereqScreen.test.jsx
git commit -m "feat: add prerequisite checker with install guidance on first launch"
```

---

## Chunk 5: Distribution — Tray, Notifications, electron-builder

> System tray, OS notifications, auto-update, packaging CI

---

### Task 14: System tray and notifications

**Files:**
- Create: `electron/trayManager.js`
- Create: `electron/notificationService.js`
- Modify: `electron/main.js`
- Modify: `electron/ipcHandlers.js`

- [ ] **Step 1: Create tray icon placeholder**

Create a minimal tray icon placeholder so Electron can start. Copy any existing PNG or create one:

```bash
# If assets/icon.png already exists (from Task 16):
cp assets/icon.png assets/tray-icon.png

# Otherwise, create a minimal 32x32 placeholder (requires ImageMagick):
magick -size 32x32 canvas:transparent assets/tray-icon.png
```

Verify:
```bash
ls assets/tray-icon.png
```
Expected: file exists.

> Note: The final icon is generated in Task 16 Step 3. Once Task 16 is complete, replace this placeholder with the real icon by running `cp assets/icon.png assets/tray-icon.png`.

- [ ] **Step 2: Create trayManager.js**

```js
// electron/trayManager.js
const { Tray, Menu, nativeImage, app } = require('electron')
const path = require('path')

let tray = null

function createTray(mainWindow) {
  const icon = nativeImage.createFromPath(path.join(__dirname, '../assets/tray-icon.png'))
  tray = new Tray(icon)
  tray.setToolTip('Agent Tower')

  tray.on('click', () => {
    if (mainWindow.isVisible()) {
      mainWindow.hide()
    } else {
      mainWindow.show()
      mainWindow.focus()
    }
  })

  updateMenu(mainWindow, 0)
}

function updateMenu(mainWindow, attentionCount) {
  if (!tray) return
  const label = attentionCount > 0
    ? `${attentionCount} agent${attentionCount > 1 ? 's' : ''} need${attentionCount === 1 ? 's' : ''} your attention`
    : 'All agents running'

  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Agent Tower', enabled: false },
    { label, enabled: false },
    { type: 'separator' },
    { label: 'Show', click: () => { mainWindow.show(); mainWindow.focus() } },
    { label: 'New Session', click: () => {
      mainWindow.show(); mainWindow.focus()
      mainWindow.webContents.send('tray:newSession')
    }},
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ]))

  // Badge count (macOS dock + Windows taskbar)
  if (process.platform === 'darwin') app.dock.setBadge(attentionCount > 0 ? String(attentionCount) : '')
}

function destroyTray() { tray?.destroy(); tray = null }

module.exports = { createTray, updateMenu, destroyTray }
```

- [ ] **Step 3: Create notificationService.js**

```js
// electron/notificationService.js
const { Notification, BrowserWindow } = require('electron')

// sessionName is the human-readable name (e.g. "api-refactor"), NOT the raw UUID id.
// ipcHandlers.js must pass the session's name field when calling this.
function notifyAgentWaiting({ sessionId, sessionName, tool }) {
  if (!Notification.isSupported()) return

  const n = new Notification({
    title: `${sessionName} needs your input`,
    body: `${tool} is waiting for a response`,
    silent: false,
  })

  n.on('click', () => {
    const win = BrowserWindow.getAllWindows()[0]
    if (win) {
      win.show()
      win.focus()
      win.webContents.send('notification:focusSession', sessionId)
    }
  })

  n.show()
}

module.exports = { notifyAgentWaiting }
```

- [ ] **Step 4: Wire tray + notifications into main.js and ipcHandlers.js**

In `electron/main.js`:
```js
const { createTray } = require('./trayManager.js')
// In createWindow(), after mainWindow created:
createTray(mainWindow)

// Hide to tray instead of quitting on close
mainWindow.on('close', (e) => {
  if (!app.isQuitting) {
    e.preventDefault()
    mainWindow.hide()
  }
})

app.on('before-quit', () => { app.isQuitting = true })
```

In `electron/ipcHandlers.js`, when `onStatusChange` fires with `status === 'waiting'`:
```js
const { notifyAgentWaiting } = require('./notificationService.js')
const { updateMenu } = require('./trayManager.js')
// Inside onStatusChange:
if (status === 'waiting') {
  const session = getSession(id)
  // Use session.name (human-readable, e.g. "api-refactor") not the raw UUID id
  notifyAgentWaiting({ sessionId: id, sessionName: session?.name ?? id, tool: session?.tool ?? tool })
}
// After any status change, update tray badge:
const waiting = getAllSessions().filter(s => s.status === 'waiting' || s.status === 'error').length
updateMenu(BrowserWindow.getAllWindows()[0], waiting)
```

Add `tray:newSession` and `notification:focusSession` listener in `src/App.jsx`:
```jsx
useEffect(() => {
  if (!window.agentTower) return
  window.agentTower.onTrayNewSession?.(() => setShowWizard(true))
  window.agentTower.onFocusSession?.((id) => setActiveId(id))
}, [])
```

Add to `preload.js`:
```js
onTrayNewSession:  (cb) => ipcRenderer.on('tray:newSession', cb),
onFocusSession:    (cb) => ipcRenderer.on('notification:focusSession', (_, id) => cb(id)),
```

- [ ] **Step 5: Manual test in Electron**

```bash
npm run electron:dev
```
1. Spawn a session — verify it starts
2. Manually trigger a status change to 'waiting' (or wait for a real one) — verify OS notification fires
3. Click the notification — verify app comes to foreground and correct session is focused
4. Close the main window — verify it hides to tray (doesn't quit)
5. Click the tray icon — verify app reappears

- [ ] **Step 6: Commit**

```bash
git add electron/trayManager.js electron/notificationService.js electron/main.js electron/ipcHandlers.js electron/preload.js src/App.jsx assets/
git commit -m "feat: add system tray, OS notifications, and hide-to-tray on close"
```

---

### Task 15: Auto-update

**Files:**
- Create: `electron/updater.js`
- Create: `src/components/UpdateBanner.jsx`
- Modify: `electron/main.js`
- Modify: `src/App.jsx`

- [ ] **Step 1: Create updater.js**

```js
// electron/updater.js
const { autoUpdater } = require('electron-updater')
const { BrowserWindow } = require('electron')

function setupUpdater() {
  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true

  autoUpdater.on('update-downloaded', (info) => {
    BrowserWindow.getAllWindows()[0]?.webContents.send('update:status', {
      status: 'ready',
      version: info.version,
    })
  })

  autoUpdater.checkForUpdatesAndNotify().catch(() => {
    // Silently ignore update check failures (e.g., no internet)
  })
}

module.exports = { setupUpdater }
```

- [ ] **Step 2: Create UpdateBanner**

First add update palette constants to `src/theme.js`:

```js
// Add to src/theme.js COLORS object:
updateBg:     '#1e3a1e',
updateBorder: '#14532d',
updateText:   '#4ade80',
```

Then create the component:

```jsx
// src/components/UpdateBanner.jsx
import { COLORS, FONTS } from '../theme.js'

export default function UpdateBanner({ version, onRestart }) {
  return (
    <div style={{ background: COLORS.updateBg, borderBottom: `1px solid ${COLORS.updateBorder}`, padding: '8px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <span style={{ fontFamily: FONTS.mono, fontSize: 12, color: COLORS.updateText }}>
        Update ready — v{version} downloaded
      </span>
      <button onClick={onRestart} style={{ background: COLORS.updateBorder, border: 'none', borderRadius: 5, padding: '4px 14px', color: COLORS.updateText, fontFamily: FONTS.mono, fontSize: 11, cursor: 'pointer' }}>
        RESTART TO APPLY
      </button>
    </div>
  )
}
```

- [ ] **Step 3: Wire into app**

In `electron/main.js`:
```js
const { setupUpdater } = require('./updater.js')
app.whenReady().then(() => { createWindow(); setupUpdater() })
```

In `src/App.jsx`, listen for `update:status` and show banner:
```jsx
const [pendingUpdate, setPendingUpdate] = useState(null)
useEffect(() => {
  window.agentTower?.onUpdateStatus?.(({ status, version }) => {
    if (status === 'ready') setPendingUpdate(version)
  })
}, [])
// In JSX, after Header:
{pendingUpdate && <UpdateBanner version={pendingUpdate} onRestart={() => window.agentTower?.restartForUpdate?.()} />}
```

Add to `preload.js`:
```js
restartForUpdate: () => ipcRenderer.invoke('update:install'),
```

> Note: `onUpdateStatus` was already added to `preload.js` in Task 8 (Chunk 2). Verify it exists before adding `restartForUpdate` — do not duplicate it.

Add to `ipcHandlers.js`:
```js
const { autoUpdater } = require('electron-updater')
ipcMain.handle('update:install', () => autoUpdater.quitAndInstall())
```

- [ ] **Step 4: Write UpdateBanner tests**

```jsx
// tests/src/components/UpdateBanner.test.jsx
import { it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import UpdateBanner from '../../../src/components/UpdateBanner.jsx'

it('renders the version number', () => {
  render(<UpdateBanner version="1.2.0" onRestart={() => {}} />)
  expect(screen.getByText(/1\.2\.0/)).toBeInTheDocument()
})

it('calls onRestart when button is clicked', () => {
  const onRestart = vi.fn()
  render(<UpdateBanner version="1.2.0" onRestart={onRestart} />)
  fireEvent.click(screen.getByText(/restart to apply/i))
  expect(onRestart).toHaveBeenCalled()
})
```

- [ ] **Step 5: Run UpdateBanner tests — expect PASS**

```bash
npm test tests/src/components/UpdateBanner.test.jsx
```
Expected: All tests PASS.

- [ ] **Step 6: Commit**

```bash
git add electron/updater.js src/components/UpdateBanner.jsx electron/main.js src/App.jsx electron/preload.js electron/ipcHandlers.js tests/src/components/UpdateBanner.test.jsx
git commit -m "feat: add auto-update with restart banner via electron-updater"
```

---

### Task 16: electron-builder packaging and GitHub Actions CI

**Files:**
- Create: `electron-builder.yml`
- Create: `.github/workflows/release.yml`
- Modify: `package.json`

- [ ] **Step 1: Create electron-builder.yml**

```yaml
# electron-builder.yml
appId: com.agenttower.app
productName: Agent Tower
copyright: Copyright © 2026

directories:
  output: dist/installers
  buildResources: assets

files:
  - dist/renderer/**
  - electron/**
  - package.json

extraResources:
  - from: assets/
    to: assets/

win:
  target:
    - target: nsis
      arch: [x64]
  icon: assets/icon.ico

mac:
  target:
    - target: dmg
      arch: [x64, arm64]
  icon: assets/icon.icns
  category: public.app-category.developer-tools

linux:
  target:
    - target: AppImage
      arch: [x64]
  icon: assets/icon.png
  category: Development

nsis:
  oneClick: false
  allowToChangeInstallationDirectory: true

publish:
  provider: github
  owner: sean-m-cooper
  repo: AgentTower
```

- [ ] **Step 2: Create source icon PNG**

Create a 1024×1024 PNG at `assets/icon-source.png`. For an MVP placeholder, use any image editor or online tool to make a simple dark square with the ◈ symbol. The file must exist before the next step.

Verify it exists:
```bash
ls assets/icon-source.png
```
Expected: file listed, no "No such file" error.

- [ ] **Step 3: Generate icon assets**

electron-builder requires `icon.ico` (Windows), `icon.icns` (macOS), and `icon.png` (Linux) in `assets/`.

```bash
# Install electron-icon-maker globally (one-time)
npm install -g electron-icon-maker

# Generate all formats
electron-icon-maker --input=assets/icon-source.png --output=assets/icons
```

Then copy to the paths electron-builder.yml references:
```bash
# On Windows (Git Bash):
cp assets/icons/mac/icon.icns assets/icon.icns
cp assets/icons/win/icon.ico  assets/icon.ico
cp assets/icons/png/512x512.png assets/icon.png
```

Verify all three exist:
```bash
ls assets/icon.ico assets/icon.icns assets/icon.png
```
Expected: all three files listed. If any are missing, `npm run dist` will fail with a hard error.

> Note: `electron-icon-maker` output paths may vary by version. If `assets/icons/mac/icon.icns` doesn't exist, check `assets/icons/` for the actual subdirectory structure and adjust the `cp` paths accordingly.

- [ ] **Step 4: Create GitHub Actions release workflow**

```yaml
# .github/workflows/release.yml
name: Release

on:
  push:
    tags:
      - 'v*'

jobs:
  build:
    strategy:
      matrix:
        os: [windows-latest, macos-latest, ubuntu-latest]

    runs-on: ${{ matrix.os }}

    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      # node-pty requires native compilation — ensure build tools are present
      - name: Install Windows build tools
        if: matrix.os == 'windows-latest'
        run: npm config set msvs_version 2022

      - run: npm ci

      - name: Run tests
        run: npm test

      - name: Build and publish
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        run: npm run dist -- --publish always
```

- [ ] **Step 5: Update package.json build script**

Ensure `package.json` has:
```json
"dist": "vite build && electron-builder --config electron-builder.yml"
```

- [ ] **Step 6: Test local build**

```bash
npm test && npm run dist
```
Expected: all tests pass, then `dist/installers/` contains the platform-appropriate installer. No errors.

- [ ] **Step 7: Commit**

```bash
git add electron-builder.yml .github/workflows/release.yml assets/ package.json
git commit -m "chore: add electron-builder config and GitHub Actions release CI"
```

---

### Task 17: Final smoke test and README update

- [ ] **Step 1: Full electron:dev smoke test**

```bash
npm run electron:dev
```

Verify all of:
- [ ] App opens in Electron window
- [ ] Spawning a session starts the real agent CLI process (not a mock) — verify in Activity Monitor / Task Manager
- [ ] N key opens new session wizard
- [ ] Tool picker shows Claude Code, Copilot, OpenCode
- [ ] Folder picker opens native OS dialog
- [ ] Spawning a real session starts the agent CLI
- [ ] Terminal panel shows xterm.js output with ANSI colors
- [ ] Log view toggle shows clean text
- [ ] Quick-reply sends text to the agent
- [ ] Waiting status triggers OS notification
- [ ] Notification click focuses correct session
- [ ] Close button hides to tray
- [ ] Tray icon right-click shows context menu
- [ ] Missing CLI tools show prereq screen on launch

- [ ] **Step 2: Run all tests**

```bash
npm test
```
Expected: All tests PASS.

- [ ] **Step 3: Update README**

Replace `README.md` with:

```markdown
# Agent Tower

Watch all your AI coding agents at once. Get alerted when they need input, respond directly, and spawn new sessions — all from one dashboard.

## Install

Download the latest installer for your platform from [GitHub Releases](https://github.com/sean-m-cooper/AgentTower/releases):

- **Windows:** `AgentTower-Setup.exe` — double-click and follow the installer
- **macOS:** `AgentTower.dmg` — drag to Applications
- **Linux:** `AgentTower.AppImage` — `chmod +x AgentTower.AppImage` then double-click

## Supported Agents

| Agent | Command |
|-------|---------|
| Claude Code | `claude` |
| GitHub Copilot CLI | `gh copilot` |
| OpenCode | `opencode` |

These must be installed and available in your PATH before launching Agent Tower.

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `N` | New session |
| `1`–`6` | Open session by priority |
| `Tab` / `Shift+Tab` | Cycle sessions |
| `Esc` | Close panel / modal |

## Development

```bash
npm install
npm run electron:dev   # Start Electron + Vite dev server together
npm test               # Run all tests
npm run dist           # Build platform installer
```

## Adding a New Agent Tool

See [CLAUDE.md](./CLAUDE.md) — "Adding a New Agent Tool" section.
```

- [ ] **Step 4: Final commit**

```bash
git add README.md
git commit -m "docs: update README for v1.0 — install, dev setup, supported agents"
```

- [ ] **Step 5: Tag v1.0.0 to trigger release CI**

```bash
git tag v1.0.0
git push origin main --tags
```
Expected: GitHub Actions builds installers for Windows, macOS, and Linux and publishes them to GitHub Releases.

---

*End of plan.*
