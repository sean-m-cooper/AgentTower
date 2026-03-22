// src/components/PrereqScreen.jsx
import { COLORS, FONTS } from '../theme.js'

const INSTALL_LINKS = {
  claude:   { name: 'Claude Code', url: 'https://docs.anthropic.com/en/docs/claude-code' },
  gh:       { name: 'GitHub CLI',  url: 'https://cli.github.com' },
  opencode: { name: 'OpenCode',    url: 'https://opencode.ai' },
}

export default function PrereqScreen({ prereqs, onDismiss }) {
  const missing = Object.entries(prereqs).filter(([, ok]) => !ok)
  if (missing.length === 0) return null

  return (
    <div style={{ position: 'fixed', inset: 0, background: COLORS.bg, zIndex: 500, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ maxWidth: 500, width: '100%', padding: 32 }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 16, color: COLORS.textPrimary, fontWeight: 700, marginBottom: 8 }}>
          ◈ AGENT TOWER
        </div>
        <div style={{ fontFamily: FONTS.sans, fontSize: 13, color: COLORS.textMuted, marginBottom: 28, lineHeight: 1.6 }}>
          The following tools are required but were not found on your PATH. Install them and restart the app.
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 28 }}>
          {Object.entries(prereqs).map(([key, ok]) => {
            const info = INSTALL_LINKS[key]
            return (
              <div key={key} style={{ background: COLORS.bgCard, border: `1px solid ${ok ? COLORS.successBorder : COLORS.errorBorder}`, borderRadius: 8, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 16 }}>{ok ? '✓' : '✗'}</span>
                <span style={{ fontFamily: FONTS.mono, fontSize: 13, color: ok ? COLORS.successText : COLORS.errorText, flex: 1 }}>{info?.name ?? key}</span>
                {!ok && (
                  <a
                    href={info?.url}
                    target="_blank"
                    rel="noreferrer"
                    style={{ fontFamily: FONTS.mono, fontSize: 11, color: COLORS.warnText, textDecoration: 'none' }}
                    onClick={e => { e.preventDefault(); window.agentTower?.openExternal?.(info?.url) }}
                  >
                    Install →
                  </a>
                )}
              </div>
            )
          })}
        </div>
        <button
          onClick={onDismiss}
          style={{ background: COLORS.border, border: 'none', borderRadius: 6, padding: '10px 20px', color: COLORS.textMuted, fontFamily: FONTS.mono, fontSize: 11, cursor: 'pointer' }}
        >
          Continue anyway
        </button>
      </div>
    </div>
  )
}
