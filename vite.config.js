import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { createRequire } from 'module'

// vite-plugin-monaco-editor ships as CJS; use createRequire to load it safely
const require = createRequire(import.meta.url)
const monacoEditorPlugin = require('vite-plugin-monaco-editor')

// The plugin fn may live on .default when loaded via require
const monacoPlugin = monacoEditorPlugin.default ?? monacoEditorPlugin

export default defineConfig({
  plugins: [
    react(),
    // Bundles Monaco workers locally so no CDN is needed (Electron-safe)
    monacoPlugin({
      languageWorkers: ['editorWorkerService', 'typescript', 'json', 'css', 'html'],
    }),
  ],
  base: './',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      // Polyfill Node's 'path' module for use in the renderer (browser) context
      'path': 'path-browserify',
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
})
