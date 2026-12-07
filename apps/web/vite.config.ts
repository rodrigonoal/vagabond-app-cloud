import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { fileURLToPath } from 'node:url'
import { errorResponse } from '@vagabond/server/http'
import { serveRequest } from '@vagabond/server/node-http'

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), {
    name: 'vagabond-local-api',
    configureServer(server) {
      const local = loadEnv(mode, fileURLToPath(new URL('../..', import.meta.url)), ['SUPABASE_', 'AUTH_', 'BETTER_AUTH_', 'DATABASE_', 'CAMPAIGN_IMAGE_'])
      server.middlewares.use((request, response, next) => {
        if (!request.url?.startsWith('/api/')) return next()
        void serveRequest(request, response, async (input) => {
          try {
            const [{ handleRequest }, { coherentCloudEnvironment }] = await Promise.all([
              server.ssrLoadModule('@vagabond/server/router') as Promise<typeof import('@vagabond/server/router')>,
              server.ssrLoadModule('@vagabond/server/supabase') as Promise<typeof import('@vagabond/server/supabase')>,
            ])
            return await handleRequest(input, coherentCloudEnvironment({ ...local, ...process.env }))
          } catch (error) {
            server.config.logger.error(error instanceof Error ? error.message : 'Local API could not be loaded.')
            return errorResponse(error)
          }
        }).catch(() => {
          if (!response.headersSent) response.statusCode = 500
          response.end()
        })
      })
    },
  }],
  optimizeDeps: { include: ['pdfmake/build/pdfmake', 'pdfmake/build/vfs_fonts'] },
  build: {
    rollupOptions: { output: { manualChunks: { react: ['react', 'react-dom/client'] } } },
  },
}))
