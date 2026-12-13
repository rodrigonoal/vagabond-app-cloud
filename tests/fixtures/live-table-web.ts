
import { fileURLToPath } from 'node:url'
import { createServer, type ViteDevServer } from 'vite'

export async function startLiveFrontends(ports: readonly number[], api: string) {
  const running: ViteDevServer[] = []
  const close = () => Promise.all(running.map((frontend) => frontend.close()))
  try {
    for (const port of ports) {
      const frontend = await createServer({
        root: fileURLToPath(new URL('../../apps/web', import.meta.url)),
        cacheDir: fileURLToPath(new URL('../../node_modules/.cache/live-table-' + port, import.meta.url)),
        server: {
          host: '127.0.0.1', port, strictPort: true,
          proxy: { '/api': { target: api, changeOrigin: false } },
        },
      })
      running.push(frontend)
      await frontend.listen()
    }
    return { close }
  } catch (error) {
    await close()
    throw error
  }
}
