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
          <span style={{ background: COLORS.warnText, color: COLORS.bgHeader, borderRadius: 4, padding: '1px 7px', fontFamily: FONTS.mono, fontSize: 10, fontWeight: 700 }}>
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
