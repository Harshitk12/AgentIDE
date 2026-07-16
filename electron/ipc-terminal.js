// ipc-terminal.js
const { ipcMain } = require('electron')
const { spawn } = require('child_process')
const { getShell } = require('./utils')

const terminalMap = new Map()

function spawnShell(cwd, sender) {
    const { shell, args } = getShell()
    const proc = spawn(shell, args, {
        cwd,
        env: { ...process.env, TERM: 'xterm-color', COLORTERM: 'truecolor' },
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: false,
    })

    proc.stdout.on('data', (data) => {
        try { sender.send('terminal:data', data.toString()) } catch { }
    })
    proc.stderr.on('data', (data) => {
        try { sender.send('terminal:data', data.toString()) } catch { }
    })
    proc.on('exit', (code) => {
        try { sender.send('terminal:exit', code) } catch { }
        terminalMap.delete(sender.id)
    })
    proc.on('error', (err) => {
        try { sender.send('terminal:data', `\r\n[Error] ${err.message}\r\n`) } catch { }
    })

    return proc
}

ipcMain.on('terminal:create', (event, { cwd }) => {
    const senderId = event.sender.id
    if (terminalMap.has(senderId)) {
        try { terminalMap.get(senderId).proc.kill() } catch { }
        terminalMap.delete(senderId)
    }

    const workDir = cwd || process.env.USERPROFILE || process.env.HOME || process.cwd()
    const proc = spawnShell(workDir, event.sender)
    terminalMap.set(senderId, { proc, cwd: workDir })
    event.sender.send('terminal:data', `\r\n`)
})

ipcMain.on('terminal:input', (event, data) => {
    const entry = terminalMap.get(event.sender.id)
    if (entry?.proc?.stdin?.writable) {
        entry.proc.stdin.write(data)
    }
})

ipcMain.on('terminal:interrupt', (event) => {
    const senderId = event.sender.id
    const entry = terminalMap.get(senderId)
    if (!entry) return

    const { cwd } = entry
    const doRestart = () => {
        const newProc = spawnShell(cwd, event.sender)
        terminalMap.set(senderId, { proc: newProc, cwd })
    }

    try {
        if (process.platform === 'win32') {
            const killer = spawn('taskkill', ['/F', '/T', '/PID', String(entry.proc.pid)], {
                windowsHide: true, stdio: 'ignore',
            })
            killer.on('close', () => doRestart())
            killer.on('error', () => doRestart())
        } else {
            entry.proc.kill('SIGINT')
            setTimeout(doRestart, 200)
        }
    } catch {
        doRestart()
    }
})

ipcMain.on('terminal:destroy', (event) => {
    const senderId = event.sender.id
    const entry = terminalMap.get(senderId)
    if (entry) {
        try { entry.proc.kill() } catch { }
        terminalMap.delete(senderId)
    }
})