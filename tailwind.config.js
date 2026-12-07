/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'ui-monospace', 'monospace'],
      },
      colors: {
        obsidian: '#05070c',
        charcoal: '#0a0f18',
        navy: '#0e1525',
        aparna: {
          DEFAULT: '#00d4ff',
          secondary: '#3b82f6',
          muted: 'rgba(0, 212, 255, 0.14)',
          border: 'rgba(0, 212, 255, 0.25)',
        },
        shreya: {
          DEFAULT: '#a855f7',
          secondary: '#8b5cf6',
          muted: 'rgba(168, 85, 247, 0.14)',
          border: 'rgba(168, 85, 247, 0.25)',
        },
      },
    },
  },
  plugins: [],
};
