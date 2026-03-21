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
