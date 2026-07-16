// ipc-ai.js
const { ipcMain } = require('electron')
const { GoogleGenerativeAI } = require('@google/generative-ai')
const fs = require('fs')
const path = require('path')
const { spawn } = require('child_process')
const { getShell } = require('./utils')

const AI_TOOLS = [{
    functionDeclarations: [
        {
            name: 'read_file',
            description: 'Read the text content of a file in the workspace.',
            parameters: { type: 'OBJECT', properties: { path: { type: 'STRING', description: 'File path relative to workspace root' } }, required: ['path'] },
        },
        {
            name: 'write_file',
            description: 'Create a new file or overwrite an existing file with given content.',
            parameters: { type: 'OBJECT', properties: { path: { type: 'STRING', description: 'File path relative to workspace root' }, content: { type: 'STRING', description: 'Full file content to write' } }, required: ['path', 'content'] },
        },
        {
            name: 'create_folder',
            description: 'Create a new directory.',
            parameters: { type: 'OBJECT', properties: { path: { type: 'STRING', description: 'Directory path relative to workspace root' } }, required: ['path'] },
        },
        {
            name: 'list_directory',
            description: 'List files and sub-folders inside a directory.',
            parameters: { type: 'OBJECT', properties: { path: { type: 'STRING', description: 'Directory path relative to workspace root. Use "." for the workspace root.' } }, required: ['path'] },
        },
        {
            name: 'run_command',
            description: 'Run a shell command inside the workspace directory.',
            parameters: { type: 'OBJECT', properties: { command: { type: 'STRING', description: 'Shell command string' }, timeout_seconds: { type: 'NUMBER', description: 'Max seconds to wait' } }, required: ['command'] },
        },
    ],
}]

const SYSTEM_PROMPT = `You are a helpful AI coding assistant embedded inside a code editor called IDE.
You help developers with code questions, debugging, refactoring suggestions, explanations of code, and general programming concepts.
Be concise, practical, and friendly. When sharing code examples, use markdown code fences.
When a workspace is open you have tools to read/write files, create folders, and run shell commands — use them proactively when asked to create or edit code.`

function safePath(workspacePath, relativePath) {
    const full = path.resolve(workspacePath, relativePath)
    const ws = path.resolve(workspacePath)
    if (!full.startsWith(ws + path.sep) && full !== ws) {
        throw new Error(`Path "${relativePath}" is outside the workspace.`)
    }
    return full
}

async function executeTool(name, args, workspacePath, sender, messageId) {
    try {
        switch (name) {
            case 'read_file': {
                const full = safePath(workspacePath, args.path)
                const content = await fs.promises.readFile(full, 'utf-8')
                return { success: true, path: args.path, content }
            }
            case 'write_file': {
                const full = safePath(workspacePath, args.path)
                await fs.promises.mkdir(path.dirname(full), { recursive: true })
                await fs.promises.writeFile(full, args.content, 'utf-8')
                return { success: true, path: args.path, absolutePath: full, bytes: Buffer.byteLength(args.content) }
            }
            case 'create_folder': {
                const full = safePath(workspacePath, args.path)
                await fs.promises.mkdir(full, { recursive: true })
                return { success: true, path: args.path }
            }
            case 'list_directory': {
                const full = args.path === '.' ? path.resolve(workspacePath) : safePath(workspacePath, args.path)
                const entries = await fs.promises.readdir(full, { withFileTypes: true })
                const items = entries.map((e) => ({ name: e.name, type: e.isDirectory() ? 'folder' : 'file' }))
                return { success: true, path: args.path, items }
            }
            case 'run_command': {
                return await new Promise((resolve) => {
                    const timeoutMs = Math.min((args.timeout_seconds || 30), 120) * 1000
                    let output = ''
                    let timedOut = false

                    const { shell: sh, args: shArgs } = getShell()
                    const cmdArgs = process.platform === 'win32'
                        ? [...shArgs, '-Command', args.command]
                        : ['-c', args.command]

                    const proc = spawn(sh, cmdArgs, {
                        cwd: workspacePath,
                        stdio: ['pipe', 'pipe', 'pipe'],
                        windowsHide: true,
                    })

                    const timer = setTimeout(() => { timedOut = true; proc.kill() }, timeoutMs)
                    const onData = (data) => {
                        const text = data.toString()
                        output += text
                        try { sender.send('gemini:tool_output', { messageId, text }) } catch { }
                    }

                    proc.stdout.on('data', onData)
                    proc.stderr.on('data', onData)
                    proc.on('close', (code) => {
                        clearTimeout(timer)
                        resolve({ success: code === 0, exitCode: code, output: output.slice(0, 4000), timedOut })
                    })
                    proc.on('error', (err) => {
                        clearTimeout(timer)
                        resolve({ success: false, error: err.message, output })
                    })
                })
            }
            default:
                return { success: false, error: `Unknown tool: ${name}` }
        }
    } catch (err) {
        return { success: false, error: err.message }
    }
}

ipcMain.on('gemini:chat', async (event, { apiKey, messages, messageId, workspacePath }) => {
    if (!apiKey) return event.sender.send('gemini:error', { messageId, error: 'No API key provided. Please add your Gemini API key in the settings.' })

    try {
        const genAI = new GoogleGenerativeAI(apiKey)
        const sysPrompt = workspacePath ? `${SYSTEM_PROMPT}\n\nCurrent workspace root: ${workspacePath}` : SYSTEM_PROMPT
        const model = genAI.getGenerativeModel({
            model: 'gemini-2.5-flash',
            systemInstruction: sysPrompt,
            tools: workspacePath ? AI_TOOLS : [],
        })

        let history = messages.slice(0, -1).map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }],
        }))
        const firstUserIdx = history.findIndex((m) => m.role === 'user')
        history = firstUserIdx > 0 ? history.slice(firstUserIdx) : firstUserIdx === 0 ? history : []

        const chat = model.startChat({ history })
        const lastMsg = messages[messages.length - 1].content

        let streamResult = await chat.sendMessageStream(lastMsg)
        for await (const chunk of streamResult.stream) {
            const text = chunk.text()
            if (text) event.sender.send('gemini:chunk', { messageId, text })
        }
        let fullResponse = await streamResult.response

        let callRound = 0
        while ((fullResponse.functionCalls()?.length ?? 0) > 0 && callRound < 10) {
            callRound++
            const calls = fullResponse.functionCalls()
            const toolResults = []

            for (let i = 0; i < calls.length; i++) {
                const call = calls[i]
                const toolCardId = `${messageId}-tool-${callRound}-${i}`

                event.sender.send('gemini:tool_start', { messageId, toolCardId, name: call.name, args: call.args })
                const result = await executeTool(call.name, call.args, workspacePath, event.sender, messageId)
                event.sender.send('gemini:tool_result', { messageId, toolCardId, name: call.name, result })

                if (['write_file', 'create_folder'].includes(call.name) && result.success) {
                    event.sender.send('gemini:fs_changed', {
                        type: call.name,
                        relativePath: call.args.path,
                        absolutePath: result.absolutePath || path.join(workspacePath, call.args.path),
                    })
                }

                toolResults.push({ functionResponse: { name: call.name, response: result } })
            }

            streamResult = await chat.sendMessageStream(toolResults)
            for await (const chunk of streamResult.stream) {
                const text = chunk.text()
                if (text) event.sender.send('gemini:chunk', { messageId, text })
            }
            fullResponse = await streamResult.response
        }

        event.sender.send('gemini:done', { messageId })
    } catch (err) {
        const msg = err?.message ?? String(err)
        event.sender.send('gemini:error', { messageId, error: msg })
    }
})