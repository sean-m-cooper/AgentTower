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
