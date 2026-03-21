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
