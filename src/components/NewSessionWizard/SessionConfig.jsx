// src/components/NewSessionWizard/SessionConfig.jsx
import { COLORS, FONTS } from '../../theme.js'

export default function SessionConfig({ cwd, task, onCwdChange, onTaskChange, onSelectFolder }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div>
        <label style={{ fontFamily: FONTS.mono, fontSize: 11, color: COLORS.textMuted, letterSpacing: '0.06em', display: 'block', marginBottom: 6 }}>PROJECT FOLDER</label>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            readOnly
            value={cwd}
            placeholder="No folder selected"
            style={{ flex: 1, background: COLORS.bgInput, border: `1px solid ${COLORS.border}`, borderRadius: 6, padding: '8px 12px', color: COLORS.textPrimary, fontFamily: FONTS.mono, fontSize: 12, outline: 'none' }}
          />
          <button onClick={onSelectFolder} style={{ background: COLORS.border, border: 'none', borderRadius: 6, padding: '8px 14px', color: COLORS.textPrimary, fontFamily: FONTS.mono, fontSize: 11, cursor: 'pointer' }}>
            BROWSE
          </button>
        </div>
      </div>
      <div>
        <label style={{ fontFamily: FONTS.mono, fontSize: 11, color: COLORS.textMuted, letterSpacing: '0.06em', display: 'block', marginBottom: 6 }}>STARTING TASK <span style={{ color: COLORS.textDimmer }}>(optional)</span></label>
        <textarea
          value={task}
          onChange={e => onTaskChange(e.target.value)}
          placeholder="Describe what you want the agent to do..."
          rows={3}
          style={{ width: '100%', background: COLORS.bgInput, border: `1px solid ${COLORS.border}`, borderRadius: 6, padding: '8px 12px', color: COLORS.textPrimary, fontFamily: FONTS.mono, fontSize: 12, outline: 'none', resize: 'vertical', boxSizing: 'border-box' }}
        />
      </div>
    </div>
  )
}
