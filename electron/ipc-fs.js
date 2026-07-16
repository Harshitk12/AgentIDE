// ipc-fs.js
const { ipcMain, dialog } = require('electron')
const fs = require('fs')
const path = require('path')

// ─── IPC: Open folder dialog ──────────────────────────────────────────────────
ipcMain.handle('dialog:openFolder', async () => {
    const result = await dialog.showOpenDialog({ title: 'Open Folder', properties: ['openDirectory'] })
    if (result.canceled || result.filePaths.length === 0) return null
    return result.filePaths[0]
})

// ─── IPC: File system ─────────────────────────────────────────────────────────
const IGNORED = new Set([
    'node_modules', '.git', '.svn', 'dist', 'dist-electron',
    '.next', 'build', 'out', '.cache', 'coverage', '__pycache__',
    '.DS_Store', 'Thumbs.db',
])

async function buildTree(dirPath, depth = 0) {
    if (depth > 6) return []
    let entries
    try { entries = await fs.promises.readdir(dirPath, { withFileTypes: true }) }
    catch { return [] }

    entries.sort((a, b) => {
        if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? -1 : 1
        return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
    })

    const nodes = []
    for (const entry of entries) {
        if (IGNORED.has(entry.name) || entry.name.startsWith('.')) continue
        const fullPath = path.join(dirPath, entry.name)
        const ext = path.extname(entry.name).replace(/^\./, '')
        if (entry.isDirectory()) {
            nodes.push({ name: entry.name, path: fullPath, type: 'folder', children: await buildTree(fullPath, depth + 1) })
        } else {
            nodes.push({ name: entry.name, path: fullPath, type: 'file', ext })
        }
    }
    return nodes
}

ipcMain.handle('fs:listDir', async (_e, dirPath) => buildTree(dirPath))
ipcMain.handle('fs:readFile', async (_e, filePath) => fs.promises.readFile(filePath, 'utf-8'))
ipcMain.handle('fs:writeFile', async (_e, filePath, content) => { await fs.promises.writeFile(filePath, content, 'utf-8'); return true })

// ─── IPC: Workspace file watcher ──────────────────────────────────────────────
const watcherMap = new Map()

ipcMain.on('workspace:watch', (event, { dirPath }) => {
    const senderId = event.sender.id
    if (watcherMap.has(senderId)) {
        const { watcher, timer } = watcherMap.get(senderId)
        if (timer) clearTimeout(timer)
        try { watcher.close() } catch { }
        watcherMap.delete(senderId)
    }

    if (!dirPath) return

    let debounceTimer = null
    try {
        const watcher = fs.watch(dirPath, { recursive: true }, () => {
            if (debounceTimer) clearTimeout(debounceTimer)
            debounceTimer = setTimeout(() => {
                try { event.sender.send('workspace:changed') } catch { }
            }, 400)
        })
        watcher.on('error', () => { })
        watcherMap.set(senderId, { watcher, timer: null })
    } catch (err) {
        console.warn('[Watcher]', err.message)
    }
})

ipcMain.on('workspace:unwatch', (event) => {
    const senderId = event.sender.id
    if (watcherMap.has(senderId)) {
        const { watcher, timer } = watcherMap.get(senderId)
        if (timer) clearTimeout(timer)
        try { watcher.close() } catch { }
        watcherMap.delete(senderId)
    }
})