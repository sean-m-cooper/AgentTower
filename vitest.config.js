// vitest.config.js
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    // Default environment for src/ tests (React components)
    environment: 'jsdom',
    setupFiles: ['./tests/setup.js'],
    globals: true,
    // Route electron/ tests to Node environment — they test CJS Node.js modules
    environmentMatchGlobs: [
      ['tests/electron/**', 'node'],
      ['tests/src/**', 'jsdom'],
    ],
  },
})
