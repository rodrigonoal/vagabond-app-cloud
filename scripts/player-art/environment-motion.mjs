// Run via node --import tsx against either build. Identical disposable encounter and input cadence.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { resolve } from 'node:path'
import { mkdirSync, writeFileSync } from 'node:fs'
import { enableGmAccount } from '../../tests/e2e/account-navigation.ts'
import { initialGmTable, gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { gmPlaceSizedParticipant } from '@vagabond/domain/gm-size'
import { party } from '../../tests/fixtures/gm-expedition.ts'

const out = process.argv[2] || 'test-results-art/motion'
mkdirSync(out, { recursive: true })
const host = await preview({
  root: resolve('apps/web'),
  build: { outDir: resolve(process.env.MEASURE_DIST || 'apps/web/dist') },
  preview: { host: '127.0.0.1', port: 0 },
})
const browser = await chromium.launch({ args: ['--enable-precise-memory-info'] })
const table = initialGmTable()
table.heroes = party()
const room = table.sessions[0].encounters[0]
Object.assign(room, {
  heroIds: [1],
  surface: 'grass',
  columns: 12,
  rows: 9,
  lighting: { profile: 'forest', level: 'atmospheric', ambient: 'dim' },
})
const board = gmPlaceSizedParticipant(room, { type: 'hero', id: 1 }, { x: 2, y: 5 })
const actor = board.tokens[0]
actor.lights = [{ id: 'torch-basic', on: true }]
const prop = {
  kind: 'object',
  name: '',
  color: 'ink',
  symbol: 'box',
  publication: { visible: true, showTerrain: true },
}
board.tokens.push(
  { ...prop, id: 82, x: 5, y: 0, width: 2, height: 9, surface: 'water', terrain: 'water' },
  { ...prop, id: 83, x: 3, y: 2, scenery: 'oak' },
  { ...prop, id: 84, x: 8, y: 2, scenery: 'pine' },
  { ...prop, id: 85, x: 7, y: 7, scenery: 'log' },
)
board.relief = [{ x: 2, y: 2, level: -1, material: 'earth', walkable: true, rim: 'climb' }]
table.sessions[0].encounters[0] = board
const report = {}
function stats(values) {
  const samples = values.slice().sort((a, b) => a - b)
  return [
    samples.length,
    ...[0.5, 0.95, 1].map((q) => Math.round(samples[Math.ceil(q * samples.length) - 1] * 10) / 10),
  ]
}
try {
  const recording = !!process.env.GM_RECORD
  for (const mobile of recording ? [false] : [true, false]) {
    const ctx = await browser.newContext({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 840 },
      ...(recording && { recordVideo: { dir: out, size: { width: 1280, height: 840 } } }),
      isMobile: mobile,
      hasTouch: mobile,
      deviceScaleFactor: mobile ? 2 : 1,
    })
    await enableGmAccount(ctx)
    const page = await ctx.newPage()
    if (mobile) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: 4 })
    await page.addInitScript(
      ([k, v]) => {
        if (location.hash === '#gm') localStorage.setItem(k, v)
      },
      [gmStorageKey, gmBackup(table)],
    )
    await page.goto(host.resolvedUrls.local[0] + '#gm')
    const button = page.getByRole('button', { name: 'Diorama', exact: true }).first()
    await button.click({ timeout: 12000 })
    const marker = page.locator('.gm-grid [data-token="' + actor.id + '"]')
    await marker.locator('canvas.pixel-sprite').waitFor({ timeout: 10000 })
    await marker.focus()
    const name = mobile ? 'phone' : 'desktop'
    await page.waitForTimeout(600)
    await page.screenshot({ path: out + '/' + name + '.jpg' })
    if (recording) {
      await marker.click()
      const box = await page.locator('.gm-grid').boundingBox()
      for (const x of [9, 2]) {
        await page.mouse.click(box.x + ((x + 0.5) * box.width) / 12, box.y + (5.5 * box.height) / 9)
        await page.waitForTimeout(1400)
        if (+(await marker.getAttribute('data-x')) !== x) throw Error('Crossing did not commit')
      }
      await ctx.close()
      await page.video().saveAs(out + '/crossing.webm')
      continue
    }
    const metrics = await marker.evaluate(async (el) => {
      const resources = performance.getEntriesByType('resource').filter((r) => r.name.includes('/environment/'))
      const heap = () => performance.memory.usedJSHeapSize
      const startHeap = heap()
      const frames = [],
        commits = [],
        paints = []
      const frame = () => new Promise((r) => requestAnimationFrame(r))
      for (let j = 0; j < 11; j++) {
        const key = j % 2 ? 'ArrowLeft' : 'ArrowRight'
        const x = +el.dataset.x
        const tick = performance.now()
        let previous = tick
        const sample = async () => {
          await frame()
          const now = performance.now()
          if (j) frames.push(now - previous)
          previous = now
        }
        el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
        while (+el.dataset.x === x) {
          if (performance.now() - tick > 1500) throw Error('No keyboard commit')
          await sample()
        }
        if (j) commits.push(performance.now() - tick)
        await sample()
        if (j) paints.push(performance.now() - tick)
        while (performance.now() - tick < 320) await sample()
      }
      return {
        frames,
        commits,
        paints,
        startHeap,
        endHeap: heap(),
        resourceCount: resources.length,
        decodedBytes: resources.reduce((n, r) => n + r.decodedBodySize, 0),
        lastAsset: Math.round(Math.max(...resources.map((r) => r.responseEnd))),
      }
    })
    for (const k of ['commits', 'paints', 'frames']) metrics[k] = stats(metrics[k])
    report[name] = metrics
    console.log(name, metrics)
    writeFileSync(out + '/motion.json', JSON.stringify(report, null, 2))
    await ctx.close()
  }
} finally {
  await browser.close()
  host.httpServer.close()
}
