import { useState } from 'react'

// ── Recursive tree node ───────────────────────────────────────────────────────
function TreeNode({ node, depth, activeFilePath, onFileOpen }) {
  const [open, setOpen] = useState(depth === 0)
  const isDir = node.type === 'folder'
  const isActive = node.path === activeFilePath

  return (
    <div>
      <div
        onClick={() => isDir ? setOpen(!open) : onFileOpen(node)}
        className={`flex items-center gap-1.5 px-2 py-[3px] text-xs font-mono cursor-pointer truncate select-none ${isActive ? 'bg-editor-accent/20 text-editor-accent' : 'text-editor-text hover:bg-editor-elevated'
          }`}
        style={{ paddingLeft: `${8 + depth * 14}px` }}
      >
        <span className="w-3 text-editor-muted text-center shrink-0">{isDir ? (open ? '▾' : '▸') : ''}</span>
        <span>{isDir ? '📁' : '📄'}</span>
        <span className={isDir ? 'font-medium' : ''}>{node.name}</span>
      </div>

      {isDir && open && node.children && (
        <div>
          {node.children.length === 0
            ? <div className="text-[10px] text-editor-muted italic py-0.5" style={{ paddingLeft: `${8 + (depth + 2) * 14}px` }}>Empty</div>
            : node.children.map(child => (
              <TreeNode key={child.path} node={child} depth={depth + 1} activeFilePath={activeFilePath} onFileOpen={onFileOpen} />
            ))
          }
        </div>
      )}
    </div>
  )
}

// ── Sidebar panel ─────────────────────────────────────────────────────────────
export default function Sidebar({ workspacePath, tree, treeLoading, activeFilePath, onOpenFolder, onRefreshTree, onFileOpen }) {
  const folderName = workspacePath ? workspacePath.split(/[\\/]/).pop() : null

  return (
    <aside className="flex flex-col h-full bg-editor-surface border-r border-editor-border shrink-0" style={{ width: '20%', minWidth: '180px' }}>

      {/* ── Header ───────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-editor-border shrink-0">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-editor-subtle">Explorer</span>
        <div className="flex gap-2 text-sm text-editor-muted">
          <button onClick={onOpenFolder} className="hover:text-editor-text transition-colors" title="Open Folder">📂</button>
          {workspacePath && <button onClick={onRefreshTree} className="hover:text-editor-text transition-colors" title="Refresh">🔄</button>}
        </div>
      </div>

      {folderName && (
        <div className="px-3 py-1.5 border-b border-editor-border text-[11px] font-bold text-editor-accent truncate uppercase shrink-0">
          {folderName}
        </div>
      )}

      {/* ── Tree / States ────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto py-1">
        {!workspacePath ? (
          <div className="flex flex-col items-center justify-center h-full gap-3 p-4 text-center">
            <p className="text-xs text-editor-muted">No folder open</p>
            <button onClick={onOpenFolder} className="px-3 py-1.5 bg-editor-accent text-white text-xs rounded hover:bg-editor-accent/80 transition-colors">
              Open Folder
            </button>
          </div>
        ) : treeLoading ? (
          <div className="p-4 text-xs text-editor-muted animate-pulse text-center">Loading...</div>
        ) : tree.length === 0 ? (
          <div className="p-4 text-xs text-editor-muted text-center">Folder is empty</div>
        ) : (
          tree.map(node => <TreeNode key={node.path} node={node} depth={0} activeFilePath={activeFilePath} onFileOpen={onFileOpen} />)
        )}
      </div>

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      <div className="p-2 border-t border-editor-border text-[10px] text-editor-muted text-center truncate shrink-0">
        {workspacePath ? workspacePath.replace(/\\/g, '/') : 'No workspace'}
      </div>
    </aside>
  )
}