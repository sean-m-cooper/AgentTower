// src/components/NewSessionWizard/ToolPicker.jsx
import { PLATFORM_META, COLORS, FONTS } from '../../theme.js'

export default function ToolPicker({ selected, onSelect }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {Object.entries(PLATFORM_META).map(([key, meta]) => (
        <button key={key} onClick={() => onSelect(key)} style={{
          background: selected === key ? COLORS.border : COLORS.bgInput,
          border: `1px solid ${selected === key ? meta.color : COLORS.border}`,
          borderRadius: 8, padding: '12px 16px',
          display: 'flex', alignItems: 'center', gap: 12,
          cursor: 'pointer', textAlign: 'left',
        }}>
          <span style={{ color: meta.color, fontFamily: FONTS.mono, fontSize: 16 }}>{meta.icon}</span>
          <span style={{ color: COLORS.textPrimary, fontFamily: FONTS.mono, fontSize: 13 }}>{meta.label}</span>
        </button>
      ))}
    </div>
  )
}
