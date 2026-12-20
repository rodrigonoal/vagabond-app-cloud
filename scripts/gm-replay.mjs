// Run with node --import tsx scripts/gm-replay.mjs [probe|short|soak] [seed]
import { selectChoice } from '../tests/e2e/selection.ts'
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { createServer, preview } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { platform, release } from 'node:os'
import { setTimeout as sleep } from 'node:timers/promises'
import { gmBackup, gmStorageKey, readGmBackup } from '@vagabond/domain/gm-table'
import { sessionFixture } from './session-fixture.mjs'

const mode = process.argv[2] ?? 'short'
const seed = Number(process.argv[3] ?? 731)
const port = mode === 'soak' ? 4818 : 4816
const dev = process.env.GM_DEV === '1'
const root = 'http://127.0.0.1:' + port
const path = 'test-results/movement/' + mode + '-' + seed
mkdirSync(path, { recursive: true })
const events = []
let checkpoint = 0
const report = {
  mode,
  seed,
  dev,
  sha: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  os: platform() + ' ' + release(),
  viewport: { width: 1440, height: 960 },
  started: Date.now(),
  events,
  counts: { valid: 0, rejected: 0, canceled: 0, switches: 0, failures: 0 },
}
let closing = false
let step = 'startup'
const record = (event, detail) => {
  events.push({ time: Date.now(), event, detail, step })
  if (events.length > 100) events.shift()
  writeFileSync(path + '/checkpoint-' + (++checkpoint % 2) + '.json', JSON.stringify(report))
}
let timer
const start = (name, ms = 15000) => {
  step = name
  record('start')
  clearTimeout(timer)
  timer = setTimeout(() => {
    report.counts.failures++
    record('watchdog')
    console.error('Timeout', step)
    process.exit(1)
  }, ms)
}
start('launch', 60000)
const address = { host: '127.0.0.1', port, strictPort: true }
const server = dev
  ? await (await createServer({ root: 'apps/web', server: address })).listen()
  : await preview({ root: 'apps/web', preview: address })
const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-gpu', '--enable-precise-memory-info', ...(platform() === 'win32' ? ['--use-angle=d3d11'] : [])],
})
report.browser = browser.version()
browser.on('disconnected', () => {
  if (!closing) record('disconnect')
})
const context = await browser.newContext({ viewport: report.viewport, hasTouch: true, serviceWorkers: 'block' })
context.setDefaultTimeout(12000)
context.on('page', (p) => {
  p.on('console', (m) => {
    if (m.type() === 'error') record('console', m.text().slice(0, 150))
  })
  p.on('pageerror', (error) => record('uncaught', error.name))
  p.on('crash', () => record('crash'))
  p.on('close', () => {
    if (!closing) record('close')
  })
  p.on('framenavigated', (f) => {
    if (f === p.mainFrame()) record('navigation', new URL(f.url()).pathname.split('/').slice(0, 3).join('/'))
  })
})
await context.route('**/*', (route) => {
  const url = new URL(route.request().url())
  if (['blob:', 'data:'].includes(url.protocol) || (url.origin === root && !url.pathname.startsWith('/api/')))
    return route.continue()
  console.log('blocked', url.origin, url.pathname.slice(0, 40))
  return route.abort()
})
await context.addInitScript(() => {
  window.gmTraceEnabled = true
})
if (mode === 'packets')
  await context.addInitScript(() => {
    const send = BroadcastChannel.prototype.postMessage
    BroadcastChannel.prototype.postMessage = function (data) {
      if (data?.type !== 'scene' && data?.type !== 'patch') return send.call(this, data)
      if (Reflect.get(window, 'muteDisplay')) return
      const copy = structuredClone(data)
      send.call(this, data)
      setTimeout(() => {
        try {
          send.call(this, copy)
        } catch {}
      }, 550)
    }
  })
const page = await context.newPage()
const canvas = 'canvas[data-engine=three3d][data-battlefield=ready][data-draws]'
const ready = async (p) => p.locator(canvas).first().waitFor({ timeout: 45000 })
let id, board, viewer
const marker = () => '.gm-grid [data-token="' + id + '"]'
const saved = () =>
  page.evaluate(
    ([key, id]) => {
      const table = JSON.parse(localStorage.getItem(key)).table
      const token = table.sessions[0].encounters[0].tokens.find((t) => t.id === id)
      return [token.x, token.y, token.movement]
    },
    [gmStorageKey, id],
  )
async function load(fixture) {
  start('load ' + fixture, 60000)
  const data = sessionFixture(fixture === 'lit')
  board = data.board
  const actor = board.tokens.find((t) => t.kind === 'hero')
  id = actor.id
  if (fixture === 'empty') {
    board.tokens = [actor]
    board.enemies = []
    delete board.prepared
    delete board.surface
  }
  data.table.sessions[0].encounters.push({ ...structuredClone(board), id: 2, name: 'Controle' })
  data.table.sessions[0].nextEncounterId = 3
  assert.ok(readGmBackup(gmBackup(data.table)))
  await page.goto(root + '/mesa-local/sobre')
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [gmStorageKey, gmBackup(data.table)])
  await page.goto(root + '/mesa-local/gm?gmTrace=1')
  await ready(page)
  report.device = await page.locator(canvas).evaluate((node) => {
    const gl = node.getContext('webgl2')
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    return {
      dpr: devicePixelRatio,
      backend: gl.getParameter(gl.VERSION),
      gpu: info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
    }
  })
  record('ready', await saved())
}
async function grab() {
  const [x, y, dx, dy] = await page.locator(marker()).evaluate(
    (node, [cols, rows]) => {
      const r = node.getBoundingClientRect(),
        g = node.closest('.gm-grid').getBoundingClientRect()
      return [r.x + r.width / 2, r.y + r.height * 0.55, g.width / cols, g.height / rows]
    },
    [board.columns, board.rows],
  )
  await page.mouse.move(x, y)
  await page.mouse.down()
  return (a, b, steps = 1) => page.mouse.move(x + a * dx, y + b * dy, { steps })
}
async function present() {
  start('presentation', 60000)
  ;[viewer] = await Promise.all([
    context.waitForEvent('page'),
    page.getByRole('button', { name: 'Exibir aos jogadores', exact: true }).first().click(),
  ])
  await sleep(3500)
  console.log(
    'viewer',
    await viewer.evaluate(() => [
      location.pathname,
      document.body.innerText.slice(0, 120),
      document.querySelector('[data-battlefield]')?.outerHTML.slice(0, 140),
    ]),
  )
  await ready(viewer)
  await page.bringToFront()
}
async function check(expected) {
  const selector = marker() + '[data-x="' + expected[0] + '"][data-y="' + expected[1] + '"]'
  await Promise.all(
    [page, viewer].filter(Boolean).map((p) => p.locator(selector).first().waitFor({ state: 'attached', timeout: 4500 })),
  )
  const stored = await saved()
  assert.deepEqual(stored.slice(0, 2), expected)
  assert.equal(await page.locator('[data-dragging]').count(), 0)
  return stored
}
async function swap(n) {
  start('scene ' + n, 30000)
  await selectChoice(page.getByRole('combobox', { name: 'Encontro', exact: true }), String(n))
  await ready(page)
  await ready(viewer)
  await page.locator('.MuiBackdrop-root:visible').first().waitFor({ state: 'hidden' })
  await sleep(350)
  report.counts.switches++
}
const stats = (p) =>
  p.evaluate(() => {
    const t = window.gmTrace()
    return { counts: t.counts, stats: t.stats, heap: performance.memory?.usedJSHeapSize, canvases: t.canvases }
  })
const samples = { frame: [], preview: [] }
function summary(list) {
  const sorted = [...list].sort((a, b) => a - b)
  return {
    n: list.length,
    p95: sorted[Math.ceil(list.length * 0.95) - 1],
    p99: sorted[Math.ceil(list.length * 0.99) - 1],
    max: sorted.at(-1),
  }
}
async function batch(total, duration) {
  const t0 = Date.now()
  const expected = (await saved()).slice(0, 2)
  const log = []
  report.batches ??= []
  const result = { total, initial: expected.slice(), log }
  report.batches.push(result)
  let last = (await page.evaluate(() => window.gmTrace().events.at(-1)?.at)) ?? 0
  let draws = (await stats(page)).counts.draws
  for (let i = 0; i < total || Date.now() - t0 < duration; i++) {
    const j = (i + seed) % 10
    const action = j === 0 ? 'reject' : j === 1 ? 'blur' : j === 2 ? 'Escape' : 'valid'
    start(i + ' ' + action)
    const dir = expected[0] === 5 ? 1 : -1
    const before = await stats(page)
    const move = await grab()
    if (j === 4) await move(0.35, -0.12)
    await move(action === 'reject' ? -12 : dir, 0, j % 3 === 0 ? 1 : 4)
    if (j % 3) await sleep(45)
    if (action === 'blur') await page.evaluate(() => window.dispatchEvent(new Event('blur')))
    if (action === 'Escape') await page.keyboard.press('Escape')
    await page.mouse.up()
    if (action === 'valid') expected[0] += dir
    await check(expected)
    const after = await stats(page)
    const delta = Number(action === 'valid')
    assert.equal(after.counts.saves - before.counts.saves, delta, 'unexpected local saves')
    assert.equal(after.counts.commits - before.counts.commits, delta, 'unexpected move requests')
    report.counts[delta ? 'valid' : action === 'reject' ? 'rejected' : 'canceled']++
    log.push([action, ...expected])
    if (log.length > 1500) log.shift()
    if (i === 9) result.warm = await Promise.all([stats(page), stats(viewer)])
    if (i % 20 === 19 || i === total - 1) {
      const t = await page.evaluate(() => window.gmTrace())
      for (const e of t.events) if (e.at > last && e.stage === 'submitted') samples.preview.push(e.ms)
      last = t.events.at(-1)?.at ?? last
      result.last = await Promise.all([stats(page), stats(viewer)])
      report.preview = summary(samples.preview)
      const elapsedFrames = t.counts.draws - draws
      samples.frame.push(...t.frames.slice(-elapsedFrames))
      draws = t.counts.draws
      report.frame = summary(samples.frame)
      result.ms = Date.now() - t0
      record('batch', i + 1)
      console.log(i + 1, report.counts, result.ms, report.preview)
    }
    if (i < total && duration) await sleep(Math.max(0, t0 + ((i + 1) * duration) / total - Date.now()))
  }
  start('final state')
  result.final = await check(expected)
  result.ms = Date.now() - t0
}
async function recover() {
  start('context reset', 30000)
  const before = await saved()
  const move = await grab()
  await move(1, 0, 3)
  await page.locator(canvas).evaluate((node) => {
    const ext = node.getContext('webgl2').getExtension('WEBGL_lose_context')
    if (!ext) throw Error('missing context loss extension')
    node.addEventListener('webglcontextlost', () => setTimeout(() => ext.restoreContext(), 300), { once: true })
    ext.loseContext()
  })
  await page.locator('[data-context=lost]').waitFor()
  await page.mouse.up()
  await page.locator('[data-context=lost]').waitFor({ state: 'detached' })
  await sleep(400)
  assert.deepEqual(await saved(), before)
  assert.equal(await page.locator('[data-dragging]').count(), 0)
  record('restored')
}
async function packets() {
  start('display reconnect', 40000)
  const dpr = await context.newCDPSession(viewer)
  await dpr.send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 840, deviceScaleFactor: 1.5, mobile: false })
  await viewer.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.evaluate(() => Reflect.set(window, 'muteDisplay', true))
  const move = await grab()
  await move(1, 0, 4)
  await page.mouse.up()
  assert.deepEqual((await saved()).slice(0, 2), [6, 6])
  await page.evaluate(() => Reflect.set(window, 'muteDisplay', false))
  await viewer.evaluate(() => {
    Reflect.deleteProperty(document, 'hidden')
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new Event('online'))
  })
  await check([6, 6])
  await batch(20, 0)
  await sleep(900)
  await check([6, 6])
  await viewer.reload()
  await ready(viewer)
  await check([6, 6])
  await dpr.detach()
}
async function control() {
  const session = await context.newCDPSession(page)
  await session.send('Performance.enable')
  const capture = async () => {
    const { metrics } = await session.send('Performance.getMetrics')
    return { snapshot: await stats(page), cpu: metrics.find((m) => m.name === 'TaskDuration').value }
  }
  start('stationary control', 45000)
  const initial = await capture()
  await sleep(30000)
  const idle = await capture()
  report.control = { initial, idle, frames: summary(await page.evaluate(() => window.gmTrace().frames)) }
  await batch(40, 30000)
  report.control.end = await capture()
  await session.detach()
}
async function probe() {
  for (const action of ['blur', 'Escape', 'cancel', 'release']) {
    start(action)
    const before = await saved()
    const move = await grab()
    await move(1, 0, 4)
    await sleep(100)
    const active = await page.locator('[data-dragging]').count()
    if (action === 'blur') await page.evaluate(() => window.dispatchEvent(new Event('blur')))
    if (action === 'Escape') await page.keyboard.press('Escape')
    if (action === 'cancel') await page.locator(marker()).dispatchEvent('pointercancel', { pointerId: 1 })
    await page.mouse.up()
    await sleep(150)
    const after = await saved()
    const result = { action, before, after, active, stuck: await page.locator('[data-dragging]').count() }
    console.log(result)
    record('result', result)
    if (!active || result.stuck || after[0] !== before[0] + Number(action === 'release')) report.counts.failures++
  }
}
try {
  await load(['soak', 'lit', 'control'].includes(mode) ? 'lit' : 'empty')
  console.log(report.browser, report.device)
  if (mode === 'probe') await probe()
  else {
    if (mode !== 'flat') await page.getByRole('button', { name: 'Diorama', exact: true }).first().click()
    await present()
    if (mode === 'control') await control()
    else if (mode === 'packets') await packets()
    else if (mode !== 'soak') {
      await recover()
      await batch(10, 0)
      for (let i = 0; i < (mode === 'switch' ? 25 : 1); i++) {
        await swap(2)
        await swap(1)
      }
      await batch(10, 0)
    } else await batch(1020, 1800000)
  }
  report.trace = await page.evaluate(() => window.gmTrace?.())
  if (events.some((e) => ['crash', 'disconnect', 'close', 'uncaught'].includes(e.event))) report.counts.failures++
  if (report.counts.failures) process.exitCode = 1
} catch (error) {
  report.counts.failures++
  console.error(step, error)
  console.log(
    'state',
    await saved().catch(() => null),
    await page.evaluate(() => window.gmTrace?.().events.slice(-7)).catch(() => null),
  )
  if (!page.isClosed())
    console.log(
      await page
        .evaluate(() => [
          document.body.innerText.slice(0, 200),
          document.querySelector('[data-battlefield]')?.outerHTML.slice(0, 260),
        ])
        .catch(() => null),
    )
  record('failure', error.name)
  process.exitCode = 1
} finally {
  closing = true
  report.elapsed = Date.now() - report.started
  record('end')
  writeFileSync(path + '/report.json', JSON.stringify(report, null, 2))
  console.log(report.counts, report.elapsed)
  await browser.close()
  await server?.close()
  clearTimeout(timer)
}
