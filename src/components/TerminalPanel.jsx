import { useEffect, useRef } from 'react'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import '@xterm/xterm/css/xterm.css'

export default function TerminalPanel({ isOpen, height, workspacePath, onHeightChange, onClose }) {
  const containerRef = useRef(null)
  const termRef = useRef(null)
  const fitAddonRef = useRef(null)
  const dragState = useRef({ isDragging: false, startY: 0, startH: 0 })

  // ── Xterm Init & IPC ───────────────────────────────────────────────────────
  useEffect(() => {
    if (!isOpen || !containerRef.current || termRef.current) return

    const term = new Terminal({
      theme: { background: '#0d1117', foreground: '#c9d1d9' },
      fontFamily: "monospace", fontSize: 13, convertEol: true, cursorBlink: true
    })

    const fitAddon = new FitAddon()
    term.loadAddon(fitAddon)
    term.open(containerRef.current)
    requestAnimationFrame(() => fitAddon.fit())

    termRef.current = term
    fitAddonRef.current = fitAddon
    window.electronAPI.terminalCreate({ cwd: workspacePath })

    const unsubData = window.electronAPI.onTerminalData(data => term.write(data))
    const unsubExit = window.electronAPI.onTerminalExit(code => term.write(`\r\n[Exited: ${code}]\r\n`))

    // ── Local Echo / Input Buffer ────────────────────────────────────────────
    let buffer = ''
    const onDataDisp = term.onData((data) => {
      const code = data.charCodeAt(0)
      if (data === '\r') {
        const cmd = buffer.trim().toLowerCase()
        if (cmd === 'clear' || cmd === 'cls') { term.clear(); window.electronAPI.terminalInput('\n') }
        else if (cmd === 'exit' || cmd === 'quit') window.electronAPI.terminalDestroy()
        else window.electronAPI.terminalInput(buffer + '\n')
        term.write('\r\n'); buffer = ''
      }
      else if (data === '\x7f' || data === '\x08') { // Backspace
        if (buffer.length > 0) { buffer = buffer.slice(0, -1); term.write('\b \b') }
      }
      else if (data === '\x03') { // Ctrl+C
        term.write('^C\r\n'); buffer = ''; window.electronAPI.terminalInterrupt()
      }
      else if (code >= 32) { // Printable chars
        buffer += data; term.write(data)
      }
    })

    return () => {
      unsubData(); unsubExit(); onDataDisp.dispose();
      term.dispose(); window.electronAPI.terminalDestroy()
      termRef.current = null
    }
  }, [isOpen, workspacePath])

  // ── Re-fit on resize ───────────────────────────────────────────────────────
  useEffect(() => {
    if (isOpen && fitAddonRef.current) requestAnimationFrame(() => fitAddonRef.current.fit())
  }, [isOpen, height])

  // ── Drag to resize ─────────────────────────────────────────────────────────
  useEffect(() => {
    const onMove = (e) => {
      if (!dragState.current.isDragging) return
      const delta = dragState.current.startY - e.clientY
      onHeightChange(Math.min(600, Math.max(100, dragState.current.startH + delta)))
    }
    const onUp = () => dragState.current.isDragging = false
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp) }
  }, [onHeightChange])

  if (!isOpen) return null

  return (
    <div className="flex flex-col bg-editor-bg border-t border-editor-border shrink-0" style={{ height }}>
      {/* Resize Handle */}
      <div
        onMouseDown={(e) => {
          dragState.current = { isDragging: true, startY: e.clientY, startH: height }
          e.preventDefault()
        }}
        className="h-1 cursor-ns-resize hover:bg-editor-accent/40 bg-editor-border transition-colors"
      />

      {/* Toolbar */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-editor-border bg-editor-surface shrink-0 text-xs">
        <div className="flex gap-4 items-center">
          <span className="font-medium text-editor-text border-b-2 border-editor-accent">⚡ PowerShell</span>
          <button onClick={() => window.electronAPI.terminalCreate({ cwd: workspacePath })} className="text-editor-muted hover:text-editor-text text-lg leading-none">+</button>
        </div>
        <div className="flex gap-3 text-editor-muted">
          <button onClick={() => termRef.current?.clear()} className="hover:text-editor-text">Clear</button>
          <button onClick={onClose} className="hover:text-red-400">✕</button>
        </div>
      </div>

      {/* Terminal Container */}
      <div
        ref={containerRef}
        className="flex-1 overflow-hidden px-2 py-1"
        onClick={() => termRef.current?.focus()}
      />
    </div>
  )
}