import { defineConfig, devices } from '@playwright/test'

const port = process.env.VAGABOND_E2E_PORT ?? '4187'
const local = 'http://127.0.0.1:' + port
const artifactRehearsal = Boolean(process.env.VAGABOND_VERCEL_ARTIFACT)
const hostedRehearsal = Boolean(process.env.VAGABOND_REHEARSAL_URL)
const rehearsalOnly = artifactRehearsal || hostedRehearsal

export default defineConfig({
  testDir: './tests/e2e',
  ...(rehearsalOnly ? { testMatch: '**/campaign-rehearsal.spec.ts' } : {}),
  workers: 2,
  timeout: 45_000,
  use: {
    baseURL: local, trace: hostedRehearsal ? 'off' : 'retain-on-failure', ...devices['Desktop Chrome'],
    ...(hostedRehearsal ? { actionTimeout: 15_000, navigationTimeout: 25_000 } : {}),
  },
  webServer: rehearsalOnly ? undefined : {
    command: 'npm run start -- --host 127.0.0.1 --port ' + port + ' --strictPort',
    env: { VITE_SOLO_TEST_DICE: 'true' },
    url: local,
    reuseExistingServer: false,
  },
})
