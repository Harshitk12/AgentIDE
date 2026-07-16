// utils.js
function getShell() {
    if (process.platform === 'win32') {
        return { shell: 'powershell.exe', args: ['-NoLogo'] }
    }
    return { shell: process.env.SHELL || '/bin/bash', args: [] }
}

module.exports = { getShell }