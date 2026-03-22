// src/components/TerminalPanel/XTermView.jsx
import { useEffect, useRef, forwardRef } from 'react'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import '@xterm/xterm/css/xterm.css'
import { COLORS } from '../../theme.js'

// forwardRef so TerminalPanel can hold a ref to the container and call __xtermWrite
const XTermView = forwardRef(function XTermView({ sessionId, initialBuffer, onInput }, ref) {
  const containerRef = useRef(null)
  const termRef      = useRef(null)
  const fitRef       = useRef(null)

  useEffect(() => {
    const term = new Terminal({
      theme: { background: COLORS.bg, foreground: COLORS.textPrimary, cursor: COLORS.textPrimary },
      fontFamily: "'DM Mono', monospace",
      fontSize: 13,
      scrollback: 5000,
      convertEol: true,
    })
    const fit = new FitAddon()
    term.loadAddon(fit)
    term.open(containerRef.current)
    fit.fit()
    termRef.current = term
    fitRef.current  = fit

    // Write existing buffer
    if (initialBuffer?.length) {
      initialBuffer.forEach(chunk => term.write(chunk))
    }

    // Allow typing — sends to PTY via store callback
    term.onData(data => onInput?.(sessionId, data))

    // Resize observer
    const ro = new ResizeObserver(() => fit.fit())
    ro.observe(containerRef.current)

    return () => {
      ro.disconnect()
      term.dispose()
    }
  }, [sessionId])

  // Expose __xtermWrite on the container so TerminalPanel can push live chunks
  useEffect(() => {
    const node = ref?.current ?? containerRef.current
    if (node) node.__xtermWrite = (chunk) => termRef.current?.write(chunk)
  })

  return <div ref={(node) => { containerRef.current = node; if (ref) ref.current = node }} style={{ flex: 1, overflow: 'hidden' }} />
})

export default XTermView
