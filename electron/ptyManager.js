// electron/ptyManager.js
const os  = require('os')
const store = require('./sessionStore.js')
const { classify } = require('./statusDetector.js')

const SHELL = os.platform() === 'win32' ? 'cmd.exe' : 'bash'

const SPAWN_TEMPLATES = {
  claude:   { cmd: 'claude', args: ['--dangerously-skip-permissions'] },
  copilot:  { cmd: 'gh',     args: ['copilot', 'suggest'] },
  opencode: { cmd: 'opencode', args: [] },
}

const RING_SIZE = 5000 // max raw chunks per session

/**
 * @param {{ id: string, name?: string, tool: string, cwd: string, onData?: Function, onStatusChange?: Function, onExit?: Function }} opts
 */
function createSession({ id, name, tool, cwd, onData, onStatusChange, onExit }) {
  const template = SPAWN_TEMPLATES[tool]
  if (!template) throw new Error(`Unsupported tool: ${tool}`)

  // Lazy require so vi.mock('node-pty') is applied before first call in tests
  const pty = require('node-pty')
  const proc = pty.spawn(template.cmd, template.args, {
    name: 'xterm-256color',
    cwd,
    env: { ...process.env, TERM: 'xterm-256color' },
    cols: 220,
    rows: 50,
  })

  const session = {
    id, name: name ?? `${tool}-${id.slice(0, 6)}`, tool, cwd,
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
