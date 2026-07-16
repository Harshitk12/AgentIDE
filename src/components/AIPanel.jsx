import { useState, useRef, useEffect } from 'react'

const uid = () => Math.random().toString(36).slice(2)

// Ultra-minimal markdown parser (handles code blocks, inline code, and bold)
const renderContent = (text) => text.split(/(```[\s\S]*?```)/g).map((part, i) => {
  if (part.startsWith('```')) return (
    <pre key={i} className="my-1 p-2 bg-editor-bg border border-editor-border rounded overflow-x-auto text-[10px] font-mono whitespace-pre-wrap">
      {part.replace(/```.*\n/, '').replace(/```$/, '')}
    </pre>
  )
  const html = part.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>').replace(/`(.*?)`/g, '<code class="bg-editor-elevated text-editor-accent px-1 rounded">$1</code>')
  return <span key={i} dangerouslySetInnerHTML={{ __html: html }} />
})

export default function AIPanel({ workspacePath, onFsChanged }) {
  const [messages, setMessages] = useState([{ id: 'w', role: 'assistant', content: 'Hello! I am Gemini. Ask me to create files or run commands.' }])
  const [input, setInput] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('gemini-api-key') || '')
  const [showSettings, setShowSettings] = useState(false)

  const bottomRef = useRef(null)
  const streamId = useRef(null)

  useEffect(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), [messages])

  // ── IPC Listeners ──────────────────────────────────────────────────────────
  useEffect(() => {
    const api = window.electronAPI
    const unsubs = [
      api.onGeminiChunk(({ messageId, text }) => messageId === streamId.current && setMessages(p => p.map(m => m.id === messageId ? { ...m, content: m.content + text } : m))),
      api.onGeminiDone(({ messageId }) => { if (messageId === streamId.current) setIsStreaming(false) }),
      api.onGeminiError(({ messageId }) => { if (messageId === streamId.current) setIsStreaming(false) }),
      api.onGeminiToolStart(({ messageId, toolCardId, name, args }) => messageId === streamId.current && setMessages(p => [...p, { id: toolCardId, type: 'tool', name, args, status: 'running', output: '' }])),
      api.onGeminiToolResult(({ toolCardId, result }) => setMessages(p => p.map(m => m.id === toolCardId ? { ...m, status: result.success ? 'done' : 'error', result } : m))),
      api.onGeminiToolOutput(({ messageId, text }) => {
        if (messageId !== streamId.current) return
        setMessages(p => {
          const lastToolId = [...p].reverse().find(m => m.type === 'tool' && m.status === 'running')?.id
          return p.map(m => m.id === lastToolId ? { ...m, output: m.output + text } : m)
        })
      }),
      api.onGeminiFsChanged(onFsChanged)
    ]
    return () => unsubs.forEach(fn => fn && fn())
  }, [onFsChanged])

  // ── Send Message ───────────────────────────────────────────────────────────
  const send = () => {
    if (!input.trim() || isStreaming) return
    if (!apiKey) return setShowSettings(true)

    const userMsg = { id: uid(), role: 'user', content: input.trim() }
    const aiId = uid()

    setMessages(p => [...p, userMsg, { id: aiId, role: 'assistant', content: '', streaming: true }])
    setInput(''); setIsStreaming(true); streamId.current = aiId

    const history = messages.filter(m => m.id !== 'w' && m.type !== 'tool').map(m => ({ role: m.role, content: m.content })).concat({ role: 'user', content: userMsg.content })
    window.electronAPI.geminiChat({ apiKey, messages: history, messageId: aiId, workspacePath })
  }

  return (
    <aside className="flex flex-col h-full bg-editor-surface border-l border-editor-border shrink-0" style={{ width: '25%', minWidth: '220px' }}>

      {/* ── Header & Settings ────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-editor-border shrink-0">
        <span className="text-[11px] font-semibold tracking-widest text-editor-subtle uppercase">🤖 Gemini AI</span>
        <button onClick={() => setShowSettings(!showSettings)} className="text-editor-muted hover:text-editor-text">⚙️</button>
      </div>

      {showSettings && (
        <div className="p-3 bg-editor-elevated border-b border-editor-border flex gap-2">
          <input
            type="password" value={apiKey} placeholder="AIza..." onChange={e => setApiKey(e.target.value)}
            className="flex-1 px-2 py-1 bg-editor-bg border border-editor-border rounded text-xs text-editor-text outline-none"
          />
          <button onClick={() => { localStorage.setItem('gemini-api-key', apiKey); setShowSettings(false) }} className="px-3 py-1 bg-editor-accent text-white text-xs rounded">Save</button>
        </div>
      )}

      {/* ── Chat Messages ────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.map(m => m.type === 'tool' ? (
          // Tool Card
          <div key={m.id} className={`my-1 p-2 border rounded text-xs ${m.status === 'error' ? 'bg-red-900/20 border-red-900' : 'bg-editor-bg border-editor-border'}`}>
            <div className="font-medium text-editor-muted">🔧 {m.name} {m.status === 'running' && '...'}</div>
            <code className="text-[10px] text-editor-subtle break-all">{m.args?.path || m.args?.command || ''}</code>
            {m.output && <pre className="mt-1 max-h-32 overflow-auto text-[10px] text-editor-text whitespace-pre-wrap break-all">{m.output}</pre>}
          </div>
        ) : (
          // Chat Bubble
          <div key={m.id} className={`flex gap-2 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className="w-6 h-6 rounded-full bg-editor-elevated flex items-center justify-center text-[10px] shrink-0 text-editor-subtle">{m.role === 'user' ? 'U' : 'G'}</div>
            <div className={`p-2 text-xs rounded-lg min-w-0 break-words ${m.role === 'user' ? 'bg-editor-accent/20 text-editor-accent' : 'bg-editor-elevated text-editor-text'}`}>
              {m.role === 'user' ? m.content : renderContent(m.content)}
              {m.streaming && <span className="animate-pulse text-editor-accent">▌</span>}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* ── Input ────────────────────────────────────────────────────────────── */}
      <div className="p-3 border-t border-editor-border shrink-0">
        <div className="flex bg-editor-bg border border-editor-border rounded-xl px-2 py-2 focus-within:border-editor-accent/60">
          <textarea
            rows={1} value={input} onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
            placeholder={apiKey ? "Ask Gemini anything..." : "Add API key to chat..."}
            disabled={isStreaming}
            className="flex-1 bg-transparent text-xs text-editor-text resize-none outline-none max-h-24 overflow-auto"
          />
          <button onClick={send} disabled={!input.trim() || isStreaming} className="p-1.5 ml-1 rounded-lg bg-editor-accent text-white disabled:opacity-40">
            ➤
          </button>
        </div>
      </div>
    </aside>
  )
}