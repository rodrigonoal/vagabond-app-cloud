import { build } from 'esbuild'

await build({
  entryPoints: ['packages/server/src/router.ts'],
  outfile: 'packages/server/runtime.mjs',
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node24',
  sourcemap: 'inline',
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
  logLevel: 'info',
})
