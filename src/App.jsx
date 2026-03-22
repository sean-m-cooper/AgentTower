// src/App.jsx
import { useState, useEffect } from 'react'
import { useSessionStore } from './store/sessions.js'
import Header from './components/Header.jsx'
import AgentGrid from './components/AgentGrid.jsx'
import TerminalPanel from './components/TerminalPanel/index.jsx'
import NewSessionWizard from './components/NewSessionWizard/index.jsx'
import { COLORS } from './theme.js'
import PrereqScreen from './components/PrereqScreen.jsx'
import UpdateBanner from './components/UpdateBanner.jsx'

// Seed mock sessions in browser-only mode (no Electron)
const MOCK_SESSIONS = [
  { id: '1', name: 'api-refactor', platform: 'copilot', status: 'waiting', task: 'Refactor auth middleware', log: [{ type: 'wait', text: 'Please confirm if you want to proceed.' }], startedAt: Date.now() - 60000 },
  { id: '2', name: 'test-suite', platform: 'claude', status: 'running', task: 'Write unit tests for payments module', log: [{ type: 'run', text: 'Running test discovery... (47/83)' }], startedAt: Date.now() - 120000 },
]

export default function App() {
  const { sessions, activeId, filter, filteredSessions, attentionCount, setActiveId, setFilter, upsertSession } = useSessionStore()
  const [showWizard, setShowWizard] = useState(false)
  const [prereqs, setPrereqs] = useState(null)
  const [showPrereqs, setShowPrereqs] = useState(false)
  const [pendingUpdate, setPendingUpdate] = useState(null)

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

  // Check prerequisites on startup (Electron only)
  useEffect(() => {
    if (!window.agentTower) return
    window.agentTower.checkPrereqs().then(result => {
      setPrereqs(result)
      if (Object.values(result).some(ok => !ok)) setShowPrereqs(true)
    })
  }, [])

  // Listen for tray/notification events
  useEffect(() => {
    if (!window.agentTower) return
    window.agentTower.onTrayNewSession?.(() => setShowWizard(true))
    window.agentTower.onFocusSession?.((id) => setActiveId(id))
  }, [])

  // Listen for auto-update events
  useEffect(() => {
    window.agentTower?.onUpdateStatus?.(({ status, version }) => {
      if (status === 'ready') setPendingUpdate(version)
    })
  }, [])

  function handleSpawn(opts) {
    window.agentTower?.spawnSession(opts)
  }

  function handleSendInput(id, text) {
    window.agentTower?.sendInput(id, text)
  }

  const activeSession = sessions.find(s => s.id === activeId)

  return (
    <div style={{ minHeight: '100vh', background: COLORS.bg, display: 'flex', flexDirection: 'column' }}>
      {showPrereqs && prereqs && <PrereqScreen prereqs={prereqs} onDismiss={() => setShowPrereqs(false)} />}
      <Header attentionCount={attentionCount()} onNewSession={() => setShowWizard(true)} />
      {pendingUpdate && <UpdateBanner version={pendingUpdate} onRestart={() => window.agentTower?.restartForUpdate?.()} />}
      <AgentGrid sessions={filteredSessions()} filter={filter} onFilterChange={setFilter} onOpenSession={setActiveId} onReplyToSession={handleSendInput} />
      {activeSession && <TerminalPanel session={activeSession} onClose={() => setActiveId(null)} onSend={handleSendInput} />}
      {showWizard && <NewSessionWizard onSpawn={handleSpawn} onClose={() => setShowWizard(false)} />}
    </div>
  )
}
