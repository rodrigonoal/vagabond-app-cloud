import { chromium } from '@playwright/test'
import { preview } from 'vite'
import { mkdirSync, writeFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { sessionFixture } from './session-fixture.mjs'
import { gmBackup, gmStorageKey, readGmBackup } from '@vagabond/domain/gm-table'
import { selectionOptions } from '../tests/e2e/selection.ts'
import { generateGmTacticalDraft } from '@vagabond/domain/gm-tactical-draft'
import { gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'
import { enableGmAccount } from '../tests/e2e/account-navigation.ts'

const output = process.argv[2] || 'test-results/performance'
mkdirSync(output, { recursive: true })
const dist = resolve(process.env.MEASURE_DIST || 'apps/web/dist')
const files = readdirSync(dist, { recursive: true })
  .map((name) => statSync(join(dist, name)))
  .filter((s) => s.isFile())
const metrics = { bytes: files.reduce((n, f) => n + f.size, 0), files: files.length, start: [] }
const server = await preview({
  root: 'apps/web',
  build: { outDir: dist },
  preview: { host: '127.0.0.1', port: 4782, strictPort: true },
})
const browser = await chromium.launch({ args: ['--enable-precise-memory-info'] })
const baseURL = 'http://127.0.0.1:4782'
const viewport = { width: 1490, height: 1090 }
const lit = process.argv[3] === 'lit'
const rounds = process.env.SMOKE ? 2 : 20
const percentile = (a, p) => a.slice().sort((a, b) => a - b)[Math.ceil(p * a.length) - 1]
const summarize = (samples) => ({ median: percentile(samples, 0.5), p95: percentile(samples, 0.95) })
const save = () => writeFileSync(join(output, 'measurements.json'), JSON.stringify(metrics, null, 2))
try {
  for (let i = 0; i < (lit ? 0 : 5); i++) {
    const ctx = await browser.newContext({ baseURL, viewport })
    const page = await ctx.newPage()
    await page.route('**/api/v1/auth/config', (r) => r.fulfill({ json: { enabled: false } }))
    await page.addInitScript(() => {
      const watcher = new MutationObserver(() => {
        if (!document.querySelector('.character-heading')) return
        watcher.disconnect()
        requestAnimationFrame(() => setTimeout(() => (window.readyAt = performance.now()), 0))
      })
      watcher.observe(document, { subtree: true, childList: true })
    })
    await page.goto('/#ficha')
    await page.waitForFunction(() => window.readyAt)
    await page.waitForTimeout(600)
    const result = await page.evaluate(() => ({
      ready: window.readyAt,
      heap: performance.memory.usedJSHeapSize,
      js: performance
        .getEntriesByType('resource')
        .filter((r) => r.name.endsWith('.js'))
        .map((r) => [r.name.split('/').pop(), r.decodedBodySize]),
    }))
    result.bytes = result.js.reduce((n, r) => n + r[1], 0)
    metrics.start.push(result)
    if (i === 4) await page.screenshot({ path: join(output, 'sheet.png') })
    await ctx.close()
  }
  if (!lit) console.log('Sheet', summarize(metrics.start.map((r) => r.ready)), metrics.start[0].bytes)
  save()
  const ctx = await browser.newContext({ baseURL, viewport })
  await enableGmAccount(ctx)
  const { table, board, enemy } = sessionFixture(lit)
  metrics.lit = lit
  if (lit) {
    const barrel = board.tokens.find((t) => t.scenery === 'barrel')
    board.discoveries = [
      {
        id: 1,
        title: 'Offering',
        notes: 'GM_ONLY',
        host: barrel.id,
        kind: 'treasure',
        state: 'found',
        x: barrel.x,
        y: barrel.y,
        width: 1,
        height: 1,
      },
    ]
    const large = generateGmTacticalDraft(
      {
        seed: 32,
        heroes: table.heroes,
        size: 'large',
        mode: 'full',
        distance: 'standard',
        layout: { environment: 'woodlandCamp', ambient: 'dark' },
        manual: ['bandit', 'archer', 'thug'].map((profileId) => ({ profileId, copies: 4 })),
      },
      gmAreaCoverage,
    ).board
    if (!large) throw Error('Large encounter generation failed')
    metrics.tents = large.tokens.filter((t) => t.scenery === 'tent').length
    metrics.large = [large.columns, large.rows, large.enemies.length, large.tokens.length]
    table.sessions[0].nextEncounterId = 3
    table.sessions[0].encounters.push({ ...large, id: 2, name: 'Large' })
  }
  if (!readGmBackup(gmBackup(table))) throw Error('Invalid measured scene')
  board.notes = 'GM_ONLY'
  await ctx.addInitScript(
    ([key, data]) => {
      if (location.hash === '#gm') localStorage.setItem(key, data)
      window.sent = []
      const post = BroadcastChannel.prototype.postMessage
      BroadcastChannel.prototype.postMessage = function (data) {
        if (data.type === 'scene' || data.type === 'patch') window.sent.push(performance.timeOrigin + performance.now())
        post.call(this, data)
      }
    },
    [gmStorageKey, gmBackup(table)],
  )
  const gm = await ctx.newPage()
  gm.setDefaultTimeout(30000)
  const button = (page, name) => page.getByRole('button', { name, exact: true }).first()
  await gm.goto('/#gm')
  await button(gm, 'Diorama').click()
  const [view] = await Promise.all([ctx.waitForEvent('page'), button(gm, 'Exibir aos jogadores').click()])
  const selector = '[data-token="' + enemy.id + '"]'
  const actor = gm.locator('.gm-grid ' + selector)
  await view
    .locator('.gm-public-map ' + selector + ' canvas')
    .first()
    .waitFor()
  await actor.click()
  await view.waitForTimeout(600)
  await view.screenshot({ path: join(output, 'public.png') })
  await gm.screenshot({ path: join(output, 'desk.png') })
  await view.evaluate((sel) => {
    const actor = document.querySelector('.gm-public-map ' + sel)
    window.times = []
    window.redraws = 0
    const put = CanvasRenderingContext2D.prototype.putImageData
    CanvasRenderingContext2D.prototype.putImageData = function (...args) {
      window.redraws++
      return put.apply(this, args)
    }
    new MutationObserver(() => {
      const dom = performance.timeOrigin + performance.now()
      const paints = window.redraws
      requestAnimationFrame(() =>
        setTimeout(() => window.times.push({ dom, paint: performance.timeOrigin + performance.now(), paints }), 0),
      )
    }).observe(actor, { attributes: true, subtree: true, attributeFilter: ['data-x', 'data-facing', 'style'] })
  }, selector)
  for (const action of ['hp', 'turn', 'move']) {
    const samples = []
    metrics[action] = samples
    for (let i = 0; i < rounds + 4; i++) {
      await view.evaluate(() => {
        window.times = []
        window.redraws = 0
      })
      const start = await gm.evaluate(
        ([action, alt, sel]) => {
          const el =
            action === 'move'
              ? document.querySelector('.gm-grid ' + sel)
              : action === 'turn'
                ? document.querySelector('.gm-map-orientation [aria-label="Girar à direita"]')
                : document.querySelector('[aria-label="' + (alt ? 'Aumentar' : 'Reduzir') + ' PV em 1"]')
          if (!el || el.disabled) throw Error('Missing or disabled ' + action)
          window.sent = []
          const start = performance.timeOrigin + performance.now()
          if (action === 'move')
            el.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: alt ? 'ArrowRight' : 'ArrowLeft' }))
          else el.click()
          return start
        },
        [action, i % 2, selector],
      )
      await view.waitForFunction(() => window.times.length > 0, undefined, { timeout: 3000 })
      const { dom, paint, paints } = await view.evaluate(() => window.times[0])
      const sent = await gm.evaluate(() => window.sent[0])
      if (i >= 4) samples.push({ total: paint - start, publish: sent - start, receive: dom - sent, paints })
      await gm.waitForTimeout(100)
    }
    console.log(
      action,
      summarize(samples.map((s) => s.total)),
      summarize(samples.map((s) => s.publish)),
      summarize(samples.map((s) => s.paints)),
    )
    save()
  }
  if (lit) await measureLightingAndCamera(gm, view, board)
  await ctx.close()
  const local = await browser.newPage({ baseURL, viewport })
  await local.addInitScript(() => localStorage.setItem('gm-local-installed', '1'))
  await local.goto('/mesa-local/#gm-apresentacao/0123456789abcdef01234567')
  await local
    .locator('.gm-workspace, .gm-view-status, .gm-public-view, .gm-presentation')
    .first()
    .waitFor({ timeout: 3000 })
    .catch(() => {})
  metrics.privateDeskInPlayerWindow = !!(await local.locator('.gm-workspace').count())
  console.log('Private desk in offline presentation', metrics.privateDeskInPlayerWindow)
} finally {
  save()
  await browser.close()
  server.httpServer.close()
}

// Start at the GM's commit event. Wait for the corresponding public DOM
// change and one paint opportunity, excluding test-driver round trips.
async function measureLightingAndCamera(gm, view, board) {
  const button = (name, root = gm) => root.getByRole('button', { name, exact: true }).first()
  async function time(name, control, selector, count) {
    await view.evaluate(
      ([selector, count]) => {
        window.committed = undefined
        if (document.querySelectorAll(selector).length === count) throw Error('Already in target state ' + selector)
        const observer = new MutationObserver(() => {
          if (document.querySelectorAll(selector).length !== count) return
          observer.disconnect()
          requestAnimationFrame(() =>
            setTimeout(() => {
              window.committed = performance.timeOrigin + performance.now()
            }, 0),
          )
        })
        observer.observe(document.body, { childList: true, subtree: true, attributes: true })
      },
      [selector, count],
    )
    const start = await control.evaluate((el) => {
      const t = performance.timeOrigin + performance.now()
      el.click()
      return t
    })
    await view.waitForFunction(() => window.committed, undefined, { timeout: 8000 })
    const elapsed = (await view.evaluate(() => window.committed)) - start
    ;(metrics[name] ??= []).push(elapsed)
    await gm.waitForTimeout(100)
  }
  const action = async (name) => button(name).click()
  const pin = '.gm-public-map [data-discovery=treasure]'
  await action('Inspecionar mapa')
  await gm.locator('.gm-grid [data-token="' + board.discoveries[0].host + '"]').click()
  for (let i = 0; i < rounds; i++) {
    await time('reveal', button('Revelar', gm.locator('.gm-finds')), pin, 1)
    await time('hide', button('Ocultar', gm.locator('.gm-finds')), pin, 0)
  }
  await action('Fechar inspeção do mapa')
  console.log('reveal', summarize(metrics.reveal))
  save()
  const tool = gm.locator('.gm-source-tool')
  const orb = '.gm-public-map [data-light-icon=orb]'
  for (let i = 0; i < rounds; i++) {
    await action('Fonte de luz')
    await tool.locator('select').first().selectOption('p1')
    await tool.getByLabel('Fonte acesa').setChecked(i % 2 === 1)
    await time('light', button('Salvar luz'), orb, i % 2 === 0 ? 1 : 2)
  }
  console.log('light', summarize(metrics.light))
  save()
  const encounter = gm.getByRole('combobox', { name: 'Encontro', exact: true })
  for (let i = 0; i < rounds; i++) {
    const next = i % 2 === 0
    const options = await selectionOptions(encounter)
    await time(
      'switch',
      options.and(gm.locator('[data-option-id="' + (next ? 2 : 1) + '"]')),
      '.gm-public-map [data-prop=tent]',
      next ? metrics.tents : 0,
    )
    if (i === 0) {
      await view.locator('.gm-public-map [data-prop=tent]').first().waitFor()
      await view.evaluate(async () =>
        Promise.all([...document.querySelectorAll('.gm-public-map img')].map((img) => img.decode())),
      )
      await view.screenshot({ path: join(output, 'large.png') })
      metrics.frames = await view.evaluate(async () => {
        const grid = document.querySelector('.gm-public-map')
        const pan = grid.parentElement.parentElement
        const zoom = (plus) =>
          document.querySelector('[aria-label="' + (plus ? 'Aumentar' : 'Diminuir') + ' zoom"]').click()
        const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
        const sample = async (count, action) => {
          const start = await frame()
          let last = start
          for (let i = 0; i < count; i++) {
            action(i)
            last = await frame()
          }
          return (count * 1000) / (last - start)
        }
        for (let i = 0; i < 4; i++) {
          zoom(true)
          await frame()
        }
        const extent = pan.scrollWidth - pan.clientWidth
        if (!extent) throw Error('No scrollable area')
        const panFPS = await sample(90, (i) => {
          pan.scrollLeft = extent * (0.5 + 0.45 * Math.sin(i / 10))
        })
        const zoomFPS = await sample(24, (i) => zoom(i % 8 >= 4))
        return { panFPS, zoomFPS, extent }
      })
      console.log(metrics.large, metrics.frames)
    }
  }
  console.log('switch', summarize(metrics.switch))
  save()
}
