import {defineConfig} from '@playwright/test'

export default defineConfig({
  testDir:'tests/e2e',
  testMatch:['**/gm-*.paired.ts','**/gm-campaign-recovery.spec.ts','**/gm-player-casting.spec.ts'],
  outputDir:'node_modules/.cache/presentation-results',
  webServer:process.env.PAIR_BUILD ? undefined : {
    command:'node node_modules/vite/bin/vite.js preview apps/web --host 127.0.0.1 --port 4580 --strictPort',
    url:'http://127.0.0.1:4580',reuseExistingServer:false,
  }, workers:1, timeout:120_000, expect:{timeout:15_000},
  use:{
    baseURL:process.env.PAIR_BUILD?'http://127.0.0.1:4579':'http://127.0.0.1:4580', headless:false, serviceWorkers:'block',
    trace:'off', video:'off', screenshot:'only-on-failure',
    viewport:{width:1440,height:900},
    launchOptions:{executablePath:process.env.PRESENTATION_CHROME,
      args:['--enable-gpu','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']},
  },
})