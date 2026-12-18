import { chromium } from '@playwright/test'
import { existsSync, readFileSync } from 'node:fs'

const [url, version, name, channel] = process.argv.slice(2)
if (!url || !version || !name || !channel) {
  console.error('Usage: node scripts/verify-deployment.mjs <url> <version> <release-name> <channel>')
  process.exit(2)
}

const expected = `v${version} · ${name} · ${channel}`
let bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET
const localSecrets = new URL('../.env.release.local', import.meta.url)
if (!bypass && existsSync(localSecrets)) {
  bypass = readFileSync(localSecrets, 'utf8').split(/\r?\n/u).find((line) => line.startsWith('VERCEL_AUTOMATION_BYPASS_SECRET='))?.slice('VERCEL_AUTOMATION_BYPASS_SECRET='.length)
}
const browser = await chromium.launch({ headless: true })
const context = await browser.newContext(bypass ? { extraHTTPHeaders: { 'x-vercel-protection-bypass': bypass } } : {})
const page = await context.newPage()
const deadline = Date.now() + 15 * 60_000
let lastError = 'Deployment did not expose the expected release label.'
let verified = false
try {
  while (Date.now() < deadline) {
    try {
      await page.goto(new URL('/sobre', url).href, { waitUntil: 'domcontentloaded', timeout: 30_000 })
      await page.getByText(expected, { exact: true }).waitFor({ timeout: 15_000 })
      console.log(`Verified ${expected} at ${url}`)
      verified = true
      break
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error)
      console.log(`Waiting for ${expected}: ${lastError.split('\n')[0]}`)
      await new Promise((resolve) => setTimeout(resolve, 15_000))
    }
  }
  if (!verified) {
    console.error(`Deployment verification timed out: ${lastError}`)
    process.exitCode = 1
  }
} finally {
  await browser.close()
}
