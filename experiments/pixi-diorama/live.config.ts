
import { fileURLToPath } from 'node:url'
import { defineConfig, mergeConfig, type Plugin } from 'vite'
import app from '../../apps/web/vite.config'
import { integrateLiveRenderer } from './live/integration'

const web = fileURLToPath(new URL('../../apps/web/', import.meta.url))
export default defineConfig(async (env) => {
  const production = await app(env)
  const plugins = (production.plugins as Plugin[]).filter(plugin => !plugin?.name?.startsWith('vagabond-offline-'))
  const reference = env.mode === 'reference'
  const output = fileURLToPath(new URL(reference ? './live-current-dist/' : './live-dist/', import.meta.url))
  return mergeConfig({ ...production, plugins }, {
    root: web,
    plugins: reference ? [] : [integrateLiveRenderer()],
    server: { host: '127.0.0.1', port: 5200, strictPort: true },
    preview: { host: '127.0.0.1', port: reference ? 5203 : 5202, strictPort: true },
    build: { outDir: output, emptyOutDir: true },
  })
})
