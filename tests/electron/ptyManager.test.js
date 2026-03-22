// tests/electron/ptyManager.test.js
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createRequire } from 'module'

// vi.mock hoisting works for ESM imports in vitest node environment.
// We use the mocked ESM import for assertions, and also patch require.cache
// so that CJS modules loaded via createRequire get the same mock object.
vi.mock('node-pty', () => {
  const spawn = vi.fn(() => ({
    onData: vi.fn(),
    onExit: vi.fn(),
    write:  vi.fn(),
    kill:   vi.fn(),
    resize: vi.fn(),
  }))
  return { default: { spawn }, spawn }
})

// ESM import of node-pty — this IS intercepted by vi.mock above
import * as ptyModule from 'node-pty'
const pty = ptyModule.default ?? ptyModule

const require = createRequire(import.meta.url)

// Patch require.cache so that createRequire-based requires of 'node-pty'
// (inside CJS modules like ptyManager.js) get the same mock object.
import { createRequire as cr } from 'module'
const _req = cr(import.meta.url)
const ptyResolved = _req.resolve('node-pty')
if (require.cache) {
  require.cache[ptyResolved] = {
    id: ptyResolved,
    filename: ptyResolved,
    loaded: true,
    exports: pty,
    parent: null,
    children: [],
    paths: [],
  }
}

// Reset session store and mocks between tests
beforeEach(() => {
  vi.clearAllMocks()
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
