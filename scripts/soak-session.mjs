import { chromium } from '@playwright/test'
import { preview } from 'vite'
import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { sessionFixture } from './session-fixture.mjs'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'

const duration = Number(process.argv[2] ?? 120) * 60_000
if (!Number.isFinite(duration) || duration <= 0) throw Error('Expected a positive duration in minutes')
const report = process.argv[3] ?? 'test-results/soak-' + Date.now() + '.jsonl'
mkdirSync(dirname(report), { recursive: true })
const lit = process.argv[4] === 'lit'
const port = lit ? 4785 : 4784
const server = await preview({ root: 'apps/web', preview: { host: '127.0.0.1', port, strictPort: true } })
const browser = await chromium.launch({ args: ['--enable-precise-memory-info'] })
const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:' + port, viewport: { width: 1490, height: 1090 } })
const errors = []
ctx.on('weberror', (err) => errors.push(err.error().message))
const record = (data) => appendFileSync(report, JSON.stringify({ at: Date.now(), ...data }) + '\n')
try {
  const gm = await ctx.newPage()
  const { table, enemy } = sessionFixture(lit)
  const marker = '[data-token="' + enemy.id + '"]'
  await gm.goto('/sobre')
  await gm.evaluate(([key, data]) => localStorage.setItem(key, data), [gmStorageKey, gmBackup(table)])
  const button = (name) => gm.getByRole('button', { name, exact: true }).first()
  await button('Instalar mesa offline').click()
  const launch = gm.getByRole('link', { name: 'Abrir mesa local offline' })
  await launch.waitFor({ timeout: 90000 })
  await ctx.setOffline(true)
  ctx.on('request', (r) => {
    if (new URL(r.url()).pathname.startsWith('/api/')) errors.push('backend request')
  })
  await launch.click()
  await button('Diorama').click()
  await gm.locator('.gm-grid ' + marker).click()
  const stats = async (page) => {
    const session = await ctx.newCDPSession(page)
    try {
      await session.send('HeapProfiler.collectGarbage')
      const heap = await session.send('Runtime.getHeapUsage')
      return { bytes: heap.usedSize, ...(await session.send('Memory.getDOMCounters')) }
    } finally {
      await session.detach()
    }
  }
  const start = Date.now()
  let view
  for (let i = 0; ; i++) {
    if (i % 40 === 0) {
      if (view) await view.close()
      ;[view] = await Promise.all([ctx.waitForEvent('page'), button('Exibir aos jogadores').click()])
      await view
        .locator('.gm-public-map ' + marker + ' canvas')
        .first()
        .waitFor()
      if (lit) await view.locator('.gm-public-map [data-surface-lit]').first().waitFor({ state: 'attached' })
    }
    const token = view.locator('.gm-public-map ' + marker)
    const bar = token.locator('.gm-public-health span').first()
    const old = [
      await bar.getAttribute('style'),
      await token.getAttribute('data-x'),
      await token.getAttribute('data-facing'),
    ]
    const times = []
    for (const [j, action] of ['hp', 'move', 'turn'].entries()) {
      const t = performance.now()
      await gm.evaluate(
        ([action, alt, sel]) => {
          if (action === 'move')
            document
              .querySelector('.gm-grid ' + sel)
              .dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: alt ? 'ArrowRight' : 'ArrowLeft' }))
          else if (action === 'turn')
            document.querySelector('.gm-map-orientation [aria-label="Girar à direita"]').click()
          else document.querySelector('[aria-label="' + (alt ? 'Aumentar' : 'Reduzir') + ' PV em 1"]').click()
        },
        [action, i % 2, marker],
      )
      await view.waitForFunction(
        ([sel, j, old]) => {
          const token = document.querySelector('.gm-public-map ' + sel)
          return (
            (j
              ? token.getAttribute(j === 1 ? 'data-x' : 'data-facing')
              : token.querySelector('.gm-public-health span').getAttribute('style')) !== old
          )
        },
        [marker, j, old[j]],
      )
      times.push(performance.now() - t)
    }
    const elapsed = Date.now() - start
    const sample = i % 10 === 0 || elapsed >= duration
    record({ i, elapsed, times, errors, ...(sample && { gm: await stats(gm), player: await stats(view) }) })
    if (errors.length) throw Error(errors.join(', '))
    if (elapsed >= duration) break
    await gm.waitForTimeout(Math.min(15_000, duration - elapsed))
  }
} catch (error) {
  record({ error: String(error), errors })
  throw error
} finally {
  await browser.close()
  server.httpServer.close()
}
