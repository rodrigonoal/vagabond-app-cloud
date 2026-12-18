
import { defineConfig, searchForWorkspaceRoot } from 'vite'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, relative } from 'node:path'

const repo = fileURLToPath(new URL('../..', import.meta.url))
const publicDir = new URL('../../apps/web/public/', import.meta.url)
export default defineConfig({
  base: './',
  publicDir: fileURLToPath(publicDir),
  esbuild: { jsx: 'automatic' },
  server: { fs: { allow: [searchForWorkspaceRoot(repo), repo] } },
  build: {
    target: 'es2022',
    copyPublicDir: false,
    rollupOptions: {
      input: {
        experiment: fileURLToPath(new URL('./index.html', import.meta.url)),
        baseline: fileURLToPath(new URL('./baseline.html', import.meta.url)),
        compare: fileURLToPath(new URL('./compare.html', import.meta.url)),
      },
    },
  },
  plugins: [{
    name: 'vagabond-study-plates',
    apply: 'build',
    generateBundle() {
      const files = readdirSync(new URL('environment/', publicDir), {recursive:true, withFileTypes:true})
        .filter(entry=>entry.isFile())
        .map(entry=>relative(fileURLToPath(publicDir),join(entry.parentPath,entry.name)).replaceAll('\\','/'))
      for (const path of [...files, 'miniatures/ogre.webp', 'miniatures/alligator-crocodile.webp',
        'miniatures/facings/alligator-crocodile-north.webp','miniatures/facings/alligator-crocodile-south.webp']) {
        this.emitFile({ type:'asset', fileName:path, source:readFileSync(new URL(path,publicDir)) })
      }
    },
  }],
})
