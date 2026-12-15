import { configDefaults, defineConfig } from 'vitest/config'

export default defineConfig({
  esbuild: { jsx: 'automatic' },
  // Art reviews can contain a disposable copy of another branch and its tests.
  test: { exclude: [...configDefaults.exclude, 'test-results-art/**'] },
})
