// src/components/KeyHint.jsx
import { COLORS, FONTS } from '../theme.js'

export default function KeyHint({ keys, label }) {
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
      {keys.map(k => (
        <kbd key={k} style={{ background: COLORS.bgInput, border: `1px solid ${COLORS.border}`, borderRadius: 4, padding: '1px 6px', fontFamily: FONTS.mono, fontSize: 10, color: COLORS.textDim, lineHeight: '16px' }}>{k}</kbd>
      ))}
      <span style={{ fontFamily: FONTS.mono, fontSize: 10, color: COLORS.textDimmer }}>{label}</span>
    </span>
  )
}
