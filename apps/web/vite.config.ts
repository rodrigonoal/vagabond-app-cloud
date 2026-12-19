import { startupPortrait } from './startup-portrait'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type UserConfig } from 'vite'
import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'
import { errorResponse } from '@vagabond/server/http'
import { serveRequest } from '@vagabond/server/node-http'
import { colorModeKey, legacyGmColorModeKey, nightRpgLightPalette, nightRpgPalette, paletteByMode } from './src/sheet/theme-colors'
import { offlineApp } from './table-offline'

export default defineConfig(async ({ mode }): Promise<UserConfig> => {
  const packageInfo = JSON.parse(readFileSync(fileURLToPath(new URL('../../package.json', import.meta.url)), 'utf8')) as { version: string }
  const releaseNames = JSON.parse(readFileSync(fileURLToPath(new URL('../../release-names.json', import.meta.url)), 'utf8')) as Record<string, string>
  const majorNames = JSON.parse(readFileSync(fileURLToPath(new URL('../../major-release-names.json', import.meta.url)), 'utf8')) as Record<string, string>
  const [major, minor] = packageInfo.version.split('.')
  const branch = process.env.VERCEL_GIT_COMMIT_REF
  const channel = branch === 'master' ? 'Production' : branch === 'qa' ? 'Preview' : 'Development'
  return ({
  define: {
    __STARTING_PORTRAIT__: await startupPortrait(),
    __APP_VERSION__: JSON.stringify(packageInfo.version),
    __APP_RELEASE_NAME__: JSON.stringify(Number(major) > 1 ? majorNames[major] ?? 'Vagabond' : releaseNames[minor] ?? 'Vagabond'),
    __APP_CHANNEL__: JSON.stringify(channel),
  },
  base: '/',
  plugins: [react(), {
    name: 'vagabond-initial-color-mode',
    transformIndexHtml: (html) => ({
      html: html.replaceAll('__VAGABOND_CANVAS__', nightRpgLightPalette.background),
      tags: [{
      tag: 'script',
      injectTo: 'head',
      children: `(() => {
        let mode = 'light';
        try {
          const saved = localStorage.getItem('${colorModeKey}') ?? localStorage.getItem('${legacyGmColorModeKey}');
          if (saved !== null) mode = saved === 'dark' ? 'dark' : 'light';
        } catch { /* Storage can be blocked; keep the default mode. */ }
        const colors = location.pathname.includes('/gm-apresentacao') || location.hash.startsWith('#gm-apresentacao')
          ? ${JSON.stringify({ light: paletteByMode.light.background, dark: paletteByMode.dark.background })}
          : ${JSON.stringify({ light: nightRpgLightPalette.background, dark: nightRpgPalette.background })};
        const canvas = colors[mode];
        document.documentElement.dataset.colorMode = mode;
        document.documentElement.style.colorScheme = mode;
        document.documentElement.style.backgroundColor = canvas;
        document.querySelector('meta[name="theme-color"]').content = canvas;
        document.querySelector('meta[name="color-scheme"]').content = mode;
      })();`,
      }],
    }),
  }, {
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
  }, offlineApp('liga-ruinosa'), offlineApp('mesa-local')],
  optimizeDeps: {
    include: [
      // Keep MUI theme and menu contexts shared across lazy routes in development.
      '@mui/material/styles', '@mui/material/Button', '@mui/material/Menu', '@mui/material/MenuItem',
      'pdfmake/build/pdfmake', 'pdfmake/build/vfs_fonts',
    ],
  },
  worker: {
    rollupOptions: {
      treeshake: {
        moduleSideEffects: id => !/\/packages\/domain\/src\/(gear|gm-action-range)\.ts$/.test(id),
      },
    },
  },
  build: {
    rollupOptions: {
      input: {
        codex: fileURLToPath(new URL('./index.html', import.meta.url)),
        table: fileURLToPath(new URL('./mesa-local/index.html', import.meta.url)),
        league: fileURLToPath(new URL('./liga-ruinosa/index.html', import.meta.url)),
      },
      output: { manualChunks: { react: ['react', 'react-dom/client'] } },
    },
  },
  })
})
