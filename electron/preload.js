const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  // ── Utility ─────────────────────────────────────────────────────────────
  ping: () => ipcRenderer.invoke('ping'),

  // ── Folder dialog & file system ──────────────────────────────────────────
  openFolder:  ()                    => ipcRenderer.invoke('dialog:openFolder'),
  listDir:     (dirPath)             => ipcRenderer.invoke('fs:listDir', dirPath),
  readFile:    (filePath)            => ipcRenderer.invoke('fs:readFile', filePath),
  writeFile:   (filePath, content)   => ipcRenderer.invoke('fs:writeFile', filePath, content),

  // ── Terminal ──────────────────────────────────────────────────────────────
  terminalCreate:    (opts)  => ipcRenderer.send('terminal:create', opts),
  terminalInput:     (data)  => ipcRenderer.send('terminal:input', data),
  terminalInterrupt: ()      => ipcRenderer.send('terminal:interrupt'),
  terminalDestroy:   ()      => ipcRenderer.send('terminal:destroy'),

  onTerminalData: (cb) => {
    const handler = (_e, data) => cb(data)
    ipcRenderer.on('terminal:data', handler)
    return () => ipcRenderer.removeListener('terminal:data', handler)
  },
  onTerminalExit: (cb) => {
    const handler = (_e, code) => cb(code)
    ipcRenderer.on('terminal:exit', handler)
    return () => ipcRenderer.removeListener('terminal:exit', handler)
  },

  // ── Workspace file watcher ────────────────────────────────────────────────
  workspaceWatch:   (dirPath) => ipcRenderer.send('workspace:watch', { dirPath }),
  workspaceUnwatch: ()        => ipcRenderer.send('workspace:unwatch'),
  onWorkspaceChanged: (cb) => {
    const handler = () => cb()
    ipcRenderer.on('workspace:changed', handler)
    return () => ipcRenderer.removeListener('workspace:changed', handler)
  },

  // ── Gemini AI ────────────────────────────────────────────────────────────
  geminiChat: (payload) => ipcRenderer.send('gemini:chat', payload),

  onGeminiChunk: (cb) => {
    const handler = (_e, data) => cb(data)
    ipcRenderer.on('gemini:chunk', handler)
    return () => ipcRenderer.removeListener('gemini:chunk', handler)
  },
  onGeminiDone: (cb) => {
    const handler = (_e, data) => cb(data)
    ipcRenderer.on('gemini:done', handler)
    return () => ipcRenderer.removeListener('gemini:done', handler)
  },
  onGeminiError: (cb) => {
    const handler = (_e, data) => cb(data)
    ipcRenderer.on('gemini:error', handler)
    return () => ipcRenderer.removeListener('gemini:error', handler)
  },
  onGeminiToolStart: (cb) => {
    const handler = (_e, data) => cb(data)
    ipcRenderer.on('gemini:tool_start', handler)
    return () => ipcRenderer.removeListener('gemini:tool_start', handler)
  },
  onGeminiToolResult: (cb) => {
    const handler = (_e, data) => cb(data)
    ipcRenderer.on('gemini:tool_result', handler)
    return () => ipcRenderer.removeListener('gemini:tool_result', handler)
  },
  onGeminiToolOutput: (cb) => {
    const handler = (_e, data) => cb(data)
    ipcRenderer.on('gemini:tool_output', handler)
    return () => ipcRenderer.removeListener('gemini:tool_output', handler)
  },
  onGeminiFsChanged: (cb) => {
    const handler = (_e, data) => cb(data)
    ipcRenderer.on('gemini:fs_changed', handler)
    return () => ipcRenderer.removeListener('gemini:fs_changed', handler)
  },
})
