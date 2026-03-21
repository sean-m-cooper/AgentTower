// src/components/NewSessionWizard/index.jsx
import { useState } from 'react'
import ToolPicker from './ToolPicker.jsx'
import SessionConfig from './SessionConfig.jsx'
import { COLORS, FONTS } from '../../theme.js'

export default function NewSessionWizard({ onSpawn, onClose }) {
  const [step, setStep] = useState(1)
  const [tool, setTool] = useState(null)
  const [cwd, setCwd] = useState('')
  const [task, setTask] = useState('')

  async function handleSelectFolder() {
    // In browser mode, no-op. Wired to Electron dialog in Chunk 4.
    if (window.agentTower?.selectFolder) {
      const folder = await window.agentTower.selectFolder()
      if (folder) setCwd(folder)
    }
  }

  function handleSpawn() {
    if (!tool || !cwd) return
    onSpawn({ tool, cwd, task: task.trim() || undefined })
    onClose()
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(3,3,10,0.9)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 300 }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{ background: COLORS.bgCard, border: `1px solid ${COLORS.border}`, borderRadius: 14, width: 460, padding: 24, boxShadow: '0 32px 80px rgba(0,0,0,0.7)' }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 13, color: COLORS.textPrimary, fontWeight: 700, marginBottom: 20 }}>
          {step === 1 ? 'Select Agent Tool' : 'Configure Session'}
        </div>
        {step === 1 && <ToolPicker selected={tool} onSelect={t => { setTool(t); setStep(2) }} />}
        {step === 2 && <SessionConfig cwd={cwd} task={task} onCwdChange={setCwd} onTaskChange={setTask} onSelectFolder={handleSelectFolder} />}
        <div style={{ display: 'flex', gap: 8, marginTop: 20, justifyContent: 'flex-end' }}>
          {step === 2 && <button onClick={() => setStep(1)} style={{ background: 'transparent', border: `1px solid ${COLORS.border}`, borderRadius: 6, padding: '8px 16px', color: COLORS.textMuted, fontFamily: FONTS.mono, fontSize: 11, cursor: 'pointer' }}>BACK</button>}
          <button onClick={onClose} style={{ background: 'transparent', border: `1px solid ${COLORS.border}`, borderRadius: 6, padding: '8px 16px', color: COLORS.textMuted, fontFamily: FONTS.mono, fontSize: 11, cursor: 'pointer' }}>CANCEL</button>
          {step === 2 && <button onClick={handleSpawn} disabled={!cwd} style={{ background: COLORS.border, border: 'none', borderRadius: 6, padding: '8px 16px', color: COLORS.textPrimary, fontFamily: FONTS.mono, fontSize: 11, cursor: cwd ? 'pointer' : 'not-allowed', opacity: cwd ? 1 : 0.4 }}>SPAWN</button>}
        </div>
      </div>
    </div>
  )
}
