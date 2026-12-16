import { configDefaults, defineConfig } from 'vitest/config'

export default defineConfig({
  esbuild: { jsx: 'automatic' },
  // Art reviews can contain a disposable copy of another branch and its tests.
  // The offline packer has a separate node:test suite under scripts/player-art.
  test: { exclude: [...configDefaults.exclude, 'test-results-art/**', 'scripts/player-art/*.test.mjs'] },
})
