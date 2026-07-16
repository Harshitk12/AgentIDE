export default function StatusBar({ activeFile, workspacePath, terminalOpen, onToggleTerminal }) {
  const { lang = '—', ext = '', modified } = activeFile || {}
  const wsName = workspacePath ? workspacePath.split(/[\\/]/).pop() : 'No workspace'

  return (
    <footer className="flex items-center justify-between h-6 px-3 bg-editor-accent/90 shrink-0 select-none text-[10px] font-medium text-white/80">

      {/* Left Side */}
      <div className="flex items-center gap-3">
        <span><span className="opacity-75">⎇</span> main</span>
        <span>{wsName}</span>

        <button
          onClick={onToggleTerminal}
          title="Toggle Terminal (Ctrl+`)"
          className={`px-1.5 py-0.5 rounded transition-colors ${terminalOpen ? 'bg-white/20 text-white' : 'hover:bg-white/10 hover:text-white'}`}
        >
          &gt;_ Terminal
        </button>
      </div>

      {/* Right Side */}
      <div className="flex items-center gap-4">
        {modified && <span className="text-white/60 animate-pulse">Saving…</span>}
        {ext && <span>{ext.toUpperCase()}</span>}
        <span>{lang}</span>
        <span>UTF-8</span>
        <span>LF</span>
      </div>
    </footer>
  )
}