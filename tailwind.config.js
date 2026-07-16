/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'ui-monospace', 'monospace'],
      },
      colors: {
        // Dark editor theme palette
        editor: {
          bg:       '#0d1117',   // Deep dark background
          surface:  '#161b22',   // Panel surface
          elevated: '#21262d',   // Elevated cards/hover
          border:   '#30363d',   // Borders
          muted:    '#484f58',   // Muted text
          text:     '#c9d1d9',   // Primary text
          subtle:   '#8b949e',   // Subtle text
          accent:   '#58a6ff',   // Blue accent
          green:    '#3fb950',   // Success/add
          yellow:   '#d29922',   // Warning
          red:      '#f85149',   // Error/delete
          purple:   '#bc8cff',   // Purple keyword
        },
      },
    },
  },
  plugins: [],
}
