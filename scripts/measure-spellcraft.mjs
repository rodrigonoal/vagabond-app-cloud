import { chromium } from '@playwright/test'
import { preview } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { cpus, platform } from 'node:os'
import { sessionFixture } from './session-fixture.mjs'
import { gmStorageKey, gmBackup } from '@vagabond/domain/gm-table'
import { enableGmAccount } from '../tests/e2e/account-navigation.ts'

const output = process.argv[2] || 'test-results/spellcraft'
mkdirSync(output, { recursive: true })
const server = await preview({ root: 'apps/web', preview: { host: '127.0.0.1', port: 4782, strictPort: true } })
const browser = await chromium.launch({ args: ['--enable-precise-memory-info', '--enable-gpu', '--use-angle=metal'] })
try {
  const context = await browser.newContext({ baseURL: 'http://127.0.0.1:4782', viewport: { width: 1490, height: 1090 } })
  await enableGmAccount(context)
  const { table, board } = sessionFixture(true)
  const ids = board.tokens.filter(token => token.kind === 'hero' || token.kind === 'enemy').map(token => token.id)
  await context.addInitScript(([key, data]) => localStorage.setItem(key, data), [gmStorageKey, gmBackup(table)])
  const desk = await context.newPage()
  await desk.goto('/#gm')
  const button = name => desk.getByRole('button', { name, exact: true }).first()
  if (await button('Diorama').getAttribute('aria-pressed') !== 'true') await button('Diorama').click()
  const [player] = await Promise.all([context.waitForEvent('page'), button('Exibir aos jogadores').click()])
  const views = [desk, player]
  const measurements = await Promise.all(views.map(async (page, index) => {
    const selector = index ? '.gm-public-map' : '.gm-grid'
    const canvas = page.locator(selector + ' canvas[data-battlefield="ready"]').first()
    await canvas.waitFor()
    await page.waitForTimeout(900)
    const run = page.evaluate(async ([selector, rounds, ids]) => {
      const grid = document.querySelector(selector)
      const actors = ids.filter(id => grid.querySelector(`[data-token="${id}"]`))
      const frames = [], tasks = [], input = []
      const watcher = new PerformanceObserver(list => tasks.push(...list.getEntries().map(task => task.duration)))
      watcher.observe({ type: 'longtask' })
      let active = true
      let last = performance.now()
      const tick = time => {
        if (time > last) frames.push(time - last)
        last = time
        if (active) requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
      const heap = () => Math.round(performance.memory.usedJSHeapSize / 1048576)
      const before = heap()
      let playing = 0
      for (let round = 0; round < rounds; round++) {
        const visual = round % 2 ? 'zap' : 'burn'
        const detail = { attacker: actors[0], targets: actors.slice(1, round % 3 ? 2 : 9), gesture: 'cast',
          delivery: 'remote', visual, result: 'damage', damageType: visual === 'burn' ? 'fire' : 'shock' }
        grid.dispatchEvent(new CustomEvent('battlefield-impact', { detail, cancelable: true }))
        const start = performance.now()
        grid.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: 410, clientY: 390 }))
        await new Promise(resolve => requestAnimationFrame(resolve))
        input.push(performance.now() - start)
        await new Promise(resolve => setTimeout(resolve, 340))
        if (grid.querySelector('canvas[data-effects="true"]')) playing++
      }
      active = false
      watcher.disconnect()
      const stats = samples => {
        samples.sort((left, right) => left - right)
        return [0.5, 0.95, 0.99].map(percent => Math.round(samples[Math.ceil(samples.length * percent) - 1] * 10) / 10)
      }
      return { playing, actors: actors.length, frames: stats(frames), over33: frames.filter(time => time > 33.4).length,
        samples: frames.length, input: stats(input), tasks: tasks.length, heapMiB: [before, heap()] }
    }, [selector, Number(process.env.ROUNDS || 30), ids])
    await page.waitForTimeout(525)
    await canvas.screenshot({ path: `${output}/${index ? 'player' : 'desk'}.png` })
    return run
  }))
  const report = { cpu: cpus()[0].model, platform: platform(), browser: browser.version(), measurements }
  console.log(JSON.stringify(report))
  writeFileSync(`${output}/metrics.json`, JSON.stringify(report, null, 2))
  if (measurements.some(view => !view.playing)) throw Error('No combat frames observed')
} finally {
  await browser.close()
  await server.close()
}