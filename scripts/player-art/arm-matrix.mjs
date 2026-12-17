// Run from the repository root with Node 24 and scripts/player-art dependencies.
import { build } from 'esbuild'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createRequire } from 'node:module'
import { PNG } from 'pngjs'

const output = resolve(process.env.ARM_REVIEW || 'test-results-art/arms')
mkdirSync(output, { recursive: true })
const built = await build({
  entryPoints: ['scripts/player-art/arm-matrix.ts'],
  loader: { '.txt': 'text', '.png': 'dataurl' },
  platform: 'node',
  bundle: true,
  write: false,
  format: 'cjs',
})
const save = (path, data) => writeFileSync(resolve(output, path), data)
// esbuild resolves the same ?raw imports used by the Vite loader.
const script = { exports: {} }
new Function('module', 'require', built.outputFiles[0].text)(script, createRequire(import.meta.url))
script.exports.run(PNG, save, process.argv.slice(2))
