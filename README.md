# 🖥️ IDE — AI-Powered Desktop Code Editor

A minimal, feature-rich desktop code editor built with **Electron**, **React**, and **Tailwind CSS**, featuring Monaco Editor, an integrated terminal, and a Gemini AI assistant that can read, write, and manage files in your workspace.

---

## ✨ Features

| Feature | Details |
|---|---|
| **Monaco Editor** | The same editor engine that powers VS Code — syntax highlighting, IntelliSense, auto-save |
| **File Explorer** | Clickable file tree with live refresh whenever files change on disk |
| **Integrated Terminal** | Bottom-docked PowerShell / Bash terminal with local-echo input, backspace, Ctrl+C |
| **Gemini AI Assistant** | Right-panel chat powered by Gemini 2.5 Flash with streaming responses |
| **AI File Tools** | Gemini can create files/folders, read files, edit code, and run shell commands — all inside your workspace |
| **Real-time Sync** | File tree and open editor tabs update automatically when the AI (or terminal) changes files on disk |
| **Workspace File Watcher** | `fs.watch` monitors the open folder — `rm`, `mkdir`, `touch` all reflect in the sidebar instantly |

---

## 📸 Layout

```
┌─────────────────────────────────────────────────────────┐
│  Title Bar                                              │
├──────────┬──────────────────────────────┬───────────────┤
│          │                              │               │
│ File     │   Monaco Editor              │  Gemini AI    │
│ Explorer │   (55% width)                │  Chat Panel   │
│ (20%)    │                              │  (25%)        │
│          ├──────────────────────────────┤               │
│          │   Integrated Terminal        │               │
├──────────┴──────────────────────────────┴───────────────┤
│  Status Bar  (language, encoding, terminal toggle)      │
└─────────────────────────────────────────────────────────┘
```

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- npm v9+
- A free [Gemini API key](https://aistudio.google.com/app/apikey) (for AI features)

### Installation

```bash
# Clone the repository
git clone https://github.com/your-username/ide.git
cd ide

# Install dependencies
npm install
```

### Running in Development

```bash
npm run dev
```

This starts the Vite dev server and launches the Electron app concurrently.

### Building for Production

```bash
npm run build
```

Output is placed in `dist-electron/`.

---

## 🔑 Setting Up the Gemini API Key

1. Get a free API key from [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Open the app → click the **⚙️** icon in the AI panel (top-right)
3. Paste your key and click **Save**

The key is stored in `localStorage` — it never leaves your machine.

---

## 🤖 What Can the AI Do?

When you have a folder open, Gemini has access to 5 tools it uses autonomously:

| Tool | What it does |
|------|-------------|
| `read_file` | Read any file's content |
| `write_file` | Create or overwrite a file |
| `create_folder` | Make a new directory |
| `list_directory` | List files inside a folder |
| `run_command` | Run a shell command (npm, git, python, etc.) |

**Example prompts to try:**
- *"Create a React component called Button with basic styling"*
- *"List the files in the src folder"*
- *"Read my App.jsx and explain what it does"*
- *"Run npm install and show me the output"*
- *"Create a Python script that prints Hello World and run it"*

---

## 🏗️ Project Structure

```
ide/
├── electron/
│   ├── main.js          # Electron entry — creates window, loads IPC modules
│   ├── preload.js       # Exposes safe IPC bridge to the renderer (contextBridge)
│   ├── ipc-fs.js        # File system IPC: open folder, read/write files, fs.watch
│   ├── ipc-terminal.js  # Terminal IPC: spawn shell, handle Ctrl+C, interrupt
│   ├── ipc-ai.js        # Gemini AI IPC: function calling loop, tool execution
│   └── utils.js         # Shared utilities (getShell for cross-platform)
├── src/
│   ├── App.jsx          # Root component — state hub, layout, wires everything together
│   ├── components/
│   │   ├── Editor.jsx        # Monaco Editor + tab bar + auto-save
│   │   ├── Sidebar.jsx       # File explorer tree
│   │   ├── AIPanel.jsx       # Gemini chat UI (streaming, tool cards)
│   │   ├── TerminalPanel.jsx # xterm.js terminal with local-echo input
│   │   ├── TitleBar.jsx      # Draggable title bar
│   │   └── StatusBar.jsx     # Bottom status strip
│   ├── index.css        # Global styles + Tailwind + custom design tokens
│   └── main.jsx         # React entry point
├── index.html
├── vite.config.js
├── tailwind.config.js
└── package.json
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Desktop shell | [Electron 33](https://www.electronjs.org/) |
| UI framework | [React 18](https://react.dev/) |
| Styling | [Tailwind CSS 3](https://tailwindcss.com/) |
| Code editor | [Monaco Editor](https://microsoft.github.io/monaco-editor/) via `@monaco-editor/react` |
| Terminal emulator | [xterm.js 6](https://xtermjs.org/) (`@xterm/xterm`) |
| AI / LLM | [Gemini 2.5 Flash](https://deepmind.google/technologies/gemini/) via `@google/generative-ai` |
| Bundler | [Vite 6](https://vitejs.dev/) |
| Packager | [electron-builder](https://www.electron.build/) |

---

## ⚙️ Terminal Notes

The terminal uses **local-echo mode** (no PTY) because compiling `node-pty` requires Visual Studio Build Tools on Windows. This means:

- ✅ Commands execute correctly (PowerShell on Windows, Bash on macOS/Linux)
- ✅ Backspace, Ctrl+C, and `clear` all work
- ✅ Output streams in real time
- ⚠️ Arrow-key history navigation is not available (no PTY line discipline)
- ⚠️ Tab completion sends raw `\t` to the shell

---
