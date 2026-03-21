// src/components/TerminalPanel/LogView.jsx
import { LINE_COLORS, COLORS, FONTS } from '../../theme.js'

export default function LogView({ log }) {
  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: '14px 18px', fontFamily: FONTS.mono, fontSize: 12, lineHeight: 1.7 }}>
      {log.map((line, i) => (
        <div key={i} style={{ color: LINE_COLORS[line.type] ?? COLORS.textSub }}>
          {line.text}
        </div>
      ))}
    </div>
  )
}
