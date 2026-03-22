// src/components/UpdateBanner.jsx
import { COLORS, FONTS } from '../theme.js'

export default function UpdateBanner({ version, onRestart }) {
  return (
    <div style={{ background: COLORS.updateBg, borderBottom: `1px solid ${COLORS.updateBorder}`, padding: '8px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <span style={{ fontFamily: FONTS.mono, fontSize: 12, color: COLORS.updateText }}>
        Update ready — v{version} downloaded
      </span>
      <button
        onClick={onRestart}
        style={{ background: COLORS.updateBorder, border: 'none', borderRadius: 5, padding: '4px 14px', color: COLORS.updateText, fontFamily: FONTS.mono, fontSize: 11, cursor: 'pointer' }}
      >
        RESTART TO APPLY
      </button>
    </div>
  )
}
