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
      const local = loadEnv(mode, fileURLToPath(new URL('../..', import.meta.url)), ['SUPABASE_', 'AUTH_', 'CAMPAIGN_IMAGE_'])
      server.middlewares.use((request, response, next) => {
        if (!request.url?.startsWith('/api/')) return next()
        void serveRequest(request, response, async (input) => {
          try {
            const { handleRequest } = await server.ssrLoadModule('@vagabond/server/router') as typeof import('@vagabond/server/router')
            return await handleRequest(input, { ...local, ...process.env })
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
