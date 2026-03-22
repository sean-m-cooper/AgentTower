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
      : [...state.sessions, { log: [], rawBuffer: [], startedAt: Date.now(), ...session }],
  })),

  appendOutput: (id, entry) => set(state => ({
    sessions: state.sessions.map(s => {
      if (s.id !== id) return s
      const log = [...s.log, entry]
      return { ...s, log: log.length > LOG_LIMIT ? log.slice(-LOG_LIMIT) : log }
    }),
  })),

  appendRaw: (id, chunk) => set(state => ({
    sessions: state.sessions.map(s => {
      if (s.id !== id) return s
      const raw = [...(s.rawBuffer ?? []), chunk]
      return { ...s, rawBuffer: raw.length > 5000 ? raw.slice(-5000) : raw }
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

  initIpcListeners: () => {
    if (!window.agentTower) return
    window.agentTower.onSessionUpdate((data) => {
      const { id, type, chunk, status, name, tool, cwd, task, startedAt } = data
      if (type === 'created') {
        get().upsertSession({ id, name: name ?? `${tool}-${id.slice(0,6)}`, platform: tool, status: 'running', task: task ?? '', startedAt })
      }
      if (type === 'output') {
        get().appendOutput(id, { type: 'out', text: chunk })
        get().appendRaw(id, chunk)
      }
      if (type === 'status') {
        get().upsertSession({ id, status })
      }
    })
  },
}))
