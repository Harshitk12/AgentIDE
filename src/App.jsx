import { useState, useCallback, useEffect } from 'react'
import Sidebar from './components/Sidebar'
import Editor from './components/Editor'
import AIPanel from './components/AIPanel'
import TitleBar from './components/TitleBar'
import StatusBar from './components/StatusBar'
import TerminalPanel from './components/TerminalPanel'

const LANGS = { js: 'javascript', ts: 'typescript', jsx: 'javascript', tsx: 'typescript', py: 'python', json: 'json', md: 'markdown', html: 'html', css: 'css', sh: 'shell' }

export default function App() {
  const [ws, setWs] = useState(null)
  const [tree, setTree] = useState([])
  const [treeLoading, setTreeLoading] = useState(false)
  const [files, setFiles] = useState([])
  const [activeFile, setActiveFile] = useState(null)
  const [termOpen, setTermOpen] = useState(false)
  const [termHeight, setTermHeight] = useState(220)

  // ── File System sync ───────────────────────────────────────────────────────
  const refreshTree = useCallback(async (path = ws) => {
    if (path) setTree(await window.electronAPI.listDir(path).catch(() => []))
  }, [ws])

  const handleOpenFolder = async () => {
    const path = await window.electronAPI.openFolder()
    if (!path) return
    setWs(path); setTreeLoading(true)
    await refreshTree(path)
    setTreeLoading(false)
  }

  useEffect(() => {
    if (!ws) return
    window.electronAPI.workspaceWatch(ws)
    const unsub = window.electronAPI.onWorkspaceChanged(() => refreshTree(ws))
    return () => { unsub(); window.electronAPI.workspaceUnwatch() }
  }, [ws, refreshTree])

  // ── File interactions ──────────────────────────────────────────────────────
  const handleFileOpen = async (node) => {
    if (!files.some(f => f.path === node.path)) {
      const content = await window.electronAPI.readFile(node.path).catch(e => `// Error: ${e.message}`)
      setFiles(p => [...p, { ...node, lang: LANGS[node.ext] || 'plaintext', content, modified: false, version: 0 }])
    }
    setActiveFile(node.path)
  }

  const handleTabClose = (path) => {
    setFiles(p => {
      const rem = p.filter(f => f.path !== path)
      if (activeFile === path) setActiveFile(rem[rem.length - 1]?.path || null)
      return rem
    })
  }

  const updateFile = (path, updates) => setFiles(p => p.map(f => f.path === path ? { ...f, ...updates } : f))

  const handleFsChanged = async ({ type, absolutePath }) => {
    refreshTree()
    if (type === 'write_file' && absolutePath && files.some(f => f.path === absolutePath)) {
      const content = await window.electronAPI.readFile(absolutePath).catch(() => null)
      if (content !== null) setFiles(p => p.map(f => f.path === absolutePath ? { ...f, content, modified: false, version: f.version + 1 } : f))
    }
  }

  const current = files.find(f => f.path === activeFile) || null

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-editor-bg">
      <TitleBar activeFile={current} />

      <div className="flex flex-1 overflow-hidden min-h-0">
        <Sidebar workspacePath={ws} tree={tree} treeLoading={treeLoading} activeFilePath={activeFile} onOpenFolder={handleOpenFolder} onRefreshTree={() => refreshTree()} onFileOpen={handleFileOpen} />

        <div className="flex flex-col min-w-0 overflow-hidden" style={{ width: '55%' }}>
          <Editor openFiles={files} activeFilePath={activeFile} onTabActivate={setActiveFile} onTabClose={handleTabClose} onContentChange={(p, c) => updateFile(p, { content: c, modified: true })} onFileSaved={(p) => updateFile(p, { modified: false })} />
          <TerminalPanel isOpen={termOpen} height={termHeight} workspacePath={ws} onHeightChange={setTermHeight} onClose={() => setTermOpen(false)} />
        </div>

        <AIPanel workspacePath={ws} onFsChanged={handleFsChanged} />
      </div>

      <StatusBar activeFile={current} workspacePath={ws} terminalOpen={termOpen} onToggleTerminal={() => setTermOpen(!termOpen)} />
    </div>
  )
}