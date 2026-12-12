import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { fileURLToPath } from 'node:url'
import { errorResponse } from '@vagabond/server/http'
import { serveRequest } from '@vagabond/server/node-http'
import { colorModeKey, legacyGmColorModeKey, paletteByMode } from './src/sheet/theme-colors'
import { neutralOwlPalettes, neutralOwlParam } from './src/sheet/neutral-owl-preview'
import { herbariumPalette, herbariumPreviewPalette } from './src/sheet/herbarium'
import { nightRpgLightPalette, nightRpgPalette } from './src/sheet/odyssey-preview'

export default defineConfig(({ mode, command }) => ({
  base: './',
  plugins: [react(), {
    name: 'vagabond-initial-color-mode',
    transformIndexHtml: (html, { server }) => ({
      html: html.replaceAll('__VAGABOND_CANVAS__', paletteByMode.light.background),
      tags: [{
      tag: 'script',
      injectTo: 'head',
      children: `(() => {
        let preference = 'light';
        const query = new URLSearchParams(location.search);
        // Night RPG is the product theme. Development servers on other ports keep the previews opt-in.
        const localOdyssey = ${command === 'serve' && !server?.config.env.VITE_LOCAL_ODYSSEY_PORT ? 'false' : command === 'serve'
          ? `location.port === ${JSON.stringify(server?.config.env.VITE_LOCAL_ODYSSEY_PORT)}` : 'true'}
          && !['odyssey', '${neutralOwlParam}', 'owl-surfaces', 'neutral-owl-components'].some(name => query.has(name));
        if (localOdyssey) document.documentElement.dataset.odysseyDefault = 'night';
        try {
          const saved = localStorage.getItem('${colorModeKey}') ?? localStorage.getItem('${legacyGmColorModeKey}');
          if (saved === 'dark' || saved === 'herbarium') preference = saved;
        } catch { /* Storage can be blocked; keep the default mode. */ }
        const mode = preference === 'dark' ? 'dark' : 'light';
        let canvas = ${JSON.stringify({ light: paletteByMode.light.background, dark: paletteByMode.dark.background })}[mode];
        if (localOdyssey && !location.hash.startsWith('#gm-apresentacao')) canvas = mode === 'dark' ? '${nightRpgPalette.background}' : '${nightRpgLightPalette.background}';
        ${command === 'serve' ? `
          const candidates = ${JSON.stringify(Object.entries(neutralOwlPalettes).map(([name, p]) => [name, { light: p.light.background, dark: p.dark.background }]))};
          const candidate = new URLSearchParams(location.search).get('${neutralOwlParam}');
          canvas = candidates.find(([name]) => name === candidate)?.[1][mode] ?? canvas;
        ` : ''}
        if (preference === 'herbarium') {
          canvas = '${herbariumPalette.background}';
          ${command === 'serve' ? `
            const previews = ${JSON.stringify(Object.fromEntries(['parchment', 'earth'].map(name =>
              [name, herbariumPreviewPalette('?herbarium=' + name).background])))};
            if (Object.hasOwn(previews, query.get('herbarium'))) canvas = previews[query.get('herbarium')];
          ` : ''}
        }
        document.documentElement.dataset.sheetTheme = preference;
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
  }],
  optimizeDeps: {
    include: [
      // Keep MUI theme and menu contexts shared across lazy routes in development.
      '@mui/material/styles', '@mui/material/Button', '@mui/material/Menu', '@mui/material/MenuItem',
      'pdfmake/build/pdfmake', 'pdfmake/build/vfs_fonts',
    ],
  },
  build: {
    rollupOptions: { output: { manualChunks: { react: ['react', 'react-dom/client'] } } },
  },
}))
