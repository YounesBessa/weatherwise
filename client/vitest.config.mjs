import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react({ include: /\.(js|jsx)$/ })],
  // The components are .js files containing JSX.
  oxc: { include: /\.(js|jsx)$/, exclude: /node_modules/, lang: 'jsx', jsx: { runtime: 'automatic' } },
  test: {
    environment: 'jsdom',
    setupFiles: ['./test/setup.js'],
    css: false,
  },
})
