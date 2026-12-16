import { defineConfig } from 'vitest/config'

export default defineConfig({
  esbuild: { jsx: 'automatic' },
  // Leave room for the embedded PostgreSQL fixtures and the browser.
  test: { maxWorkers: 2 },
})
