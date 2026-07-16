export default function TitleBar({ activeFile }) {
  return (
    <header className="flex items-center h-8 px-4 bg-editor-surface border-b border-editor-border select-none shrink-0" style={{ WebkitAppRegion: 'drag' }}>

      {/* App icon + name */}
      <div className="no-drag flex items-center gap-2 text-xs font-semibold tracking-widest text-editor-subtle uppercase">
        <span className="text-editor-accent font-mono font-bold text-sm tracking-normal">&lt;/&gt;</span> IDE
      </div>

      {/* Active file name centred */}
      {activeFile && (
        <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-1.5 text-xs font-medium text-editor-text">
          {activeFile.modified && <span className="w-1.5 h-1.5 rounded-full bg-editor-muted" />}
          {activeFile.name}
        </div>
      )}
    </header>
  )
}