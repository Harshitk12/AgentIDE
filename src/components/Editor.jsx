import { useRef, useCallback, useEffect } from 'react'
import MonacoEditor, { loader } from '@monaco-editor/react'
import * as monaco from 'monaco-editor'

// Use the locally-installed monaco-editor bundle — prevents CDN fetch that CSP blocks
loader.config({ monaco })


export default function Editor({
  openFiles,
  activeFilePath,
  onTabActivate,
  onTabClose,
  onContentChange,
  onFileSaved,
}) {
  const saveTimer = useRef(null)
  const activeFile = openFiles.find((f) => f.path === activeFilePath) ?? null

  // ── Auto-save (debounced 800 ms) ──────────────────────────────────────────
  const handleChange = useCallback((value) => {
    if (!activeFilePath) return
    onContentChange(activeFilePath, value ?? '')

    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(async () => {
      try {
        await window.electronAPI.writeFile(activeFilePath, value ?? '')
        onFileSaved(activeFilePath)
      } catch (err) {
        console.error('[IDE] Save failed:', err)
      }
    }, 800)
  }, [activeFilePath, onContentChange, onFileSaved])

  // Clear pending save timer if unmounted
  useEffect(() => () => clearTimeout(saveTimer.current), [])

  return (
    <main className="flex flex-col w-full h-full bg-editor-bg overflow-hidden">

      {/* ── Tab bar ─────────────────────────────────────────────────────── */}
      <div className="flex bg-editor-surface border-b border-editor-border overflow-x-auto shrink-0">
        {openFiles.map((file) => (
          <div
            key={file.path}
            onClick={() => onTabActivate(file.path)}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-medium cursor-pointer border-r border-editor-border ${file.path === activeFilePath ? 'bg-editor-bg text-editor-text' : 'text-editor-subtle hover:bg-editor-elevated'
              }`}
          >
            <span>{file.name}</span>
            {file.modified && <span className="w-1.5 h-1.5 rounded-full bg-editor-accent" />}
            <button
              onClick={(e) => { e.stopPropagation(); onTabClose(file.path) }}
              className="ml-1 opacity-50 hover:opacity-100 hover:text-red-400"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      {/* ── Content area ────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-hidden">
        {!activeFile ? (
          <div className="flex items-center justify-center h-full text-editor-muted text-sm">
            Select a file to start editing
          </div>
        ) : (
          <MonacoEditor
            key={`${activeFile.path}-v${activeFile.version ?? 0}`}
            height="100%"
            width="100%"
            language={activeFile.lang ?? 'plaintext'}
            theme="vs-dark"
            defaultValue={activeFile.content}
            onChange={handleChange}
            loading={<div className="p-4 text-editor-muted">Loading Editor...</div>}
            options={{
              fontSize: 13,
              fontFamily: "'JetBrains Mono', monospace",
              minimap: { enabled: false },
              wordWrap: 'off',
              tabSize: 2,
            }}
          />
        )}
      </div>
    </main>
  )
}