import { defineConfig, devices } from '@playwright/test'

const port = process.env.VAGABOND_E2E_PORT ?? '4187'
const local = 'http://127.0.0.1:' + port
const artifactRehearsal = Boolean(process.env.VAGABOND_VERCEL_ARTIFACT)
const hostedRehearsal = Boolean(process.env.VAGABOND_REHEARSAL_URL)
const rehearsalOnly = artifactRehearsal || hostedRehearsal
const offlineLeague = process.env.VAGABOND_TEST_OFFLINE_LEAGUE === '1' || process.env.npm_lifecycle_event === 'test:offline:league'
const offline = process.env.VAGABOND_TEST_OFFLINE === '1' || process.env.npm_lifecycle_event === 'test:offline'
const preview = offline || offlineLeague || process.env.VAGABOND_TEST_PREVIEW === '1'
const leagueOutput = '../../node_modules/.cache/league-test'
const server = offlineLeague
  ? `vite build apps/web --mode league-test --outDir ${leagueOutput} --emptyOutDir && vite preview apps/web --outDir ${leagueOutput}`
  : preview ? 'npm run preview --' : 'npm run start --'

export default defineConfig({
  testDir: './tests/e2e',
  ...(rehearsalOnly ? { testMatch: '**/campaign-rehearsal.spec.ts' }
    : offlineLeague ? { testMatch: '**/ruinous-league-party.spec.ts' }
    : offline ? { testMatch: '**/local-offline.spec.ts' } : { testIgnore: '**/local-offline.spec.ts' }),
  workers: 2,
  timeout: 45_000,
  use: {
    baseURL: local, trace: hostedRehearsal ? 'off' : 'retain-on-failure', ...devices['Desktop Chrome'],
    ...(hostedRehearsal ? { actionTimeout: 15_000, navigationTimeout: 25_000 } : {}),
  },
  webServer: rehearsalOnly ? undefined : {
    command: server + ' --host 127.0.0.1 --port ' + port + ' --strictPort',
    env: { VITE_SOLO_TEST_DICE: 'true' },
    url: local,
    reuseExistingServer: false,
  },
})
