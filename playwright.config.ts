import { defineConfig, devices } from '@playwright/test'

const port = process.env.VAGABOND_E2E_PORT ?? '4187'
const local = 'http://127.0.0.1:' + port
const artifactRehearsal = Boolean(process.env.VAGABOND_VERCEL_ARTIFACT)

export default defineConfig({
  testDir: './tests/e2e',
  ...(artifactRehearsal ? { testMatch: '**/campaign-rehearsal.spec.ts' } : {}),
  workers: 2,
  timeout: 45_000,
  use: { baseURL: local, trace: 'retain-on-failure', ...devices['Desktop Chrome'] },
  webServer: artifactRehearsal ? undefined : {
    command: 'npm run start -- --host 127.0.0.1 --port ' + port + ' --strictPort',
    url: local,
    reuseExistingServer: false,
  },
})
