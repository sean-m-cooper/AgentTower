// src/components/TerminalPanel/index.jsx
import { useState, useEffect, useRef } from 'react'
import XTermView from './XTermView.jsx'
import LogView from './LogView.jsx'
import InputBar from './InputBar.jsx'
import { COLORS, FONTS, STATUS_META, PLATFORM_META } from '../../theme.js'

export default function TerminalPanel({ session, onClose, onSend }) {
  const [view, setView] = useState('term')
  const xtermRef = useRef(null)
  const prevBufLen = useRef(session.rawBuffer?.length ?? 0)
  const platform = PLATFORM_META[session.platform] ?? { label: session.platform, color: COLORS.textMuted, icon: '○' }
  const showInput = session.status === 'waiting' || session.status === 'error'

  useEffect(() => {
    const buf = session.rawBuffer ?? []
    if (xtermRef.current && buf.length > prevBufLen.current) {
      const newChunks = buf.slice(prevBufLen.current)
      newChunks.forEach(chunk => xtermRef.current.__xtermWrite?.(chunk))
    }
    prevBufLen.current = buf.length
  }, [session.rawBuffer])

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
      {view === 'term'
        ? <XTermView ref={xtermRef} sessionId={session.id} initialBuffer={session.rawBuffer ?? []} onInput={onSend} />
        : <LogView log={session.log} />
      }
      {/* Input */}
      {showInput && <InputBar sessionId={session.id} onSend={onSend} />}
    </div>
  )
}
