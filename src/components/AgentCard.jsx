// src/components/AgentCard.jsx
import { useState } from 'react'
import { PLATFORM_META, STATUS_META, LINE_COLORS, COLORS, FONTS, fmt } from '../theme.js'
import Dot from './Dot.jsx'

export default function AgentCard({ session, onOpen, onReply }) {
  const [reply, setReply] = useState('')
  const platform = PLATFORM_META[session.platform] ?? { label: session.platform, color: COLORS.textMuted, icon: '○' }
  const statusMeta = STATUS_META[session.status] ?? STATUS_META.running
  const lastLine = session.log[session.log.length - 1]
  const elapsed = Math.floor((Date.now() - session.startedAt) / 1000)
  const showReply = session.status === 'waiting' || session.status === 'error'

  function handleReply(e) {
    e.preventDefault()
    if (!reply.trim()) return
    onReply(session.id, reply.trim())
    setReply('')
  }

  return (
    <div
      onClick={() => onOpen(session.id)}
      style={{
        background: COLORS.bgCard,
        border: `1px solid ${showReply ? statusMeta.border : COLORS.borderSub}`,
        borderRadius: 10,
        overflow: 'hidden',
        boxShadow: showReply ? `0 0 20px ${statusMeta.border}15` : 'none',
        transition: 'all 0.15s',
        cursor: 'pointer',
      }}
    >
      {showReply && (
        <div style={{ height: 2, background: `linear-gradient(90deg, transparent, ${statusMeta.border}, transparent)` }} />
      )}
      <div style={{ padding: '16px 18px 14px' }}>
        {/* Header row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 9 }}>
          <Dot color={statusMeta.dot} />
          <span style={{ fontFamily: FONTS.mono, fontSize: 13, color: COLORS.textPrimary, fontWeight: 700, letterSpacing: '0.03em' }}>
            {session.name}
          </span>
          <div style={{ flex: 1 }} />
          <span style={{ fontFamily: FONTS.mono, fontSize: 10, color: platform.color, background: `${platform.color}12`, border: `1px solid ${platform.color}30`, borderRadius: 4, padding: '2px 7px', display: 'flex', alignItems: 'center', gap: 5 }}>
            <span>{platform.icon}</span>{platform.label.toUpperCase()}
          </span>
          <span style={{ fontFamily: FONTS.mono, fontSize: 10, color: statusMeta.text, background: `${statusMeta.border}12`, border: `1px solid ${statusMeta.border}40`, borderRadius: 4, padding: '2px 8px', letterSpacing: '0.1em', fontWeight: 700 }}>
            {statusMeta.label}
          </span>
        </div>

        {/* Task description */}
        <p style={{ fontFamily: FONTS.sans, fontSize: 12, color: COLORS.textDim, margin: '0 0 11px', lineHeight: 1.5 }}>
          {session.task}
        </p>

        {/* Log preview */}
        {lastLine && (
          <div style={{ background: COLORS.bgInput, border: `1px solid ${COLORS.borderSub}`, borderRadius: 6, padding: '7px 11px', marginBottom: 13, fontFamily: FONTS.mono, fontSize: 11, color: LINE_COLORS[lastLine.type] ?? COLORS.textSub, display: 'flex', gap: 7, alignItems: 'flex-start' }}>
            <span style={{ color: COLORS.textDimmer, flexShrink: 0 }}>›</span>
            <span style={{ overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
              {lastLine.text}
            </span>
          </div>
        )}

        {/* Footer row */}
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 14, flex: 1 }}>
            <div>
              <div style={{ fontFamily: FONTS.mono, fontSize: 8, color: COLORS.textDimmer, letterSpacing: '0.14em', marginBottom: 2 }}>TIME</div>
              <div style={{ fontFamily: FONTS.mono, fontSize: 12, color: COLORS.textDimmer }}>{fmt(elapsed)}</div>
            </div>
          </div>
          <button
            onClick={e => { e.stopPropagation(); onOpen(session.id) }}
            style={{
              background: showReply ? `${statusMeta.border}18` : COLORS.bgButton,
              border: `1px solid ${showReply ? statusMeta.border : COLORS.borderButton}`,
              borderRadius: 7, padding: '7px 14px',
              color: showReply ? statusMeta.text : COLORS.textDimmer,
              fontFamily: FONTS.mono, fontSize: 11, fontWeight: 700,
              letterSpacing: '0.08em', cursor: 'pointer',
            }}
          >
            {showReply ? 'RESPOND' : 'VIEW'}
          </button>
        </div>
      </div>

      {/* Quick-reply form */}
      {showReply && (
        <form onSubmit={handleReply} onClick={e => e.stopPropagation()} style={{ borderTop: `1px solid ${statusMeta.border}40`, background: COLORS.bgInput, padding: '10px 18px', display: 'flex', gap: 10, alignItems: 'center' }}>
          <input
            placeholder="Reply..."
            value={reply}
            onChange={e => setReply(e.target.value)}
            onClick={e => e.stopPropagation()}
            style={{ flex: 1, background: 'none', border: 'none', outline: 'none', fontFamily: FONTS.mono, fontSize: 12, color: COLORS.textPrimary }}
          />
        </form>
      )}
    </div>
  )
}
