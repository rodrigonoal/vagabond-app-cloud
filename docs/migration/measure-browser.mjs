import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { performance } from 'node:perf_hooks'

const [, , url, output] = process.argv
if (!url || !output) throw new Error('Usage: node tests/performance/smoke.mjs URL OUTPUT_DIRECTORY')
await mkdir(output, { recursive: true })
const browser = await chromium.launch()
const results = []
const latencyMs = Number(process.env.VAGABOND_BENCH_LATENCY_MS ?? 0)
const scenarios = [
  { name: 'sheet', hash: '#ficha', ready: (page) => page.getByText('Novo Personagem', { exact: true }).first() },
  { name: 'player-guide', hash: '#guia', ready: (page) => page.locator('main h1').first() },
  { name: 'gm-desk', hash: '#gm', ready: (page) => page.getByRole('heading', { name: 'Mesa do Mestre', exact: true }).first() },
  { name: 'reference-mobile', hash: '#referencia', mobile: true, ready: (page) => page.locator('main h1').first() },
]

try {
  for (const { name, hash, ready, mobile } of scenarios) {
    for (let sample = 0; sample < 3; sample++) {
      const context = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 } })
      const page = await context.newPage()
      if (latencyMs) {
        const session = await context.newCDPSession(page)
        await session.send('Network.emulateNetworkConditions', {
          offline: false, latency: latencyMs, downloadThroughput: 1_500_000, uploadThroughput: 750_000,
        })
      }
      const start = performance.now()
      await page.goto(new URL(hash, url).href)
      await ready(page).waitFor({ state: 'visible', timeout: 15_000 })
      const readyMs = Math.round(performance.now() - start)
      const metrics = await page.evaluate(() => ({
        jsBytes: performance.getEntriesByType('resource').filter((entry) => new URL(entry.name).pathname.endsWith('.js'))
          .reduce((bytes, entry) => bytes + entry.decodedBodySize, 0),
        domElements: document.querySelectorAll('*').length,
      }))
      results.push({ name, readyMs, latencyMs, ...metrics })
      if (sample === 0) await page.screenshot({ path: output + '/' + name + '.png', animations: 'disabled' })
      await context.close()
    }
  }
  await writeFile(output + '/browser-metrics.json', JSON.stringify(results, null, 2) + '\n')
  console.log(JSON.stringify(results))
} finally {
  await browser.close()
}
