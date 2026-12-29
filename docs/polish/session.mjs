// Run from the repository root with Node 24 and a local web preview.
// node --import tsx docs/polish/session.mjs 4297 [--quick]
import { chromium } from 'playwright'
import { mkdirSync, appendFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { gmBackup, gmStorageKey, readGmBackup } from '@vagabond/domain/gm-table'
import { castFixture } from '../../tests/fixtures/gm-cast.ts'
import assert from 'node:assert/strict'

const port = Number(process.argv[2] || 4297)
const quick = process.argv.includes('--quick')
const moves = quick ? 10 : 100
const output = resolve('node_modules/.cache/polish', 'session-' + Date.now())
mkdirSync(output, { recursive: true })
console.log(output)
const log = (...row) => appendFileSync(resolve(output, 'steps.jsonl'), JSON.stringify(row) + '\n')

const { table, hero, encounter } = castFixture()
for (const enemy of encounter.enemies) enemy.hp = enemy.maxHp = 25
hero.mana = hero.maxMana = 20
hero.combat.spells.push('cure', 'burn')
encounter.tokens[0].publication = { visible: true, showConditions: true, showEffects: true }
const backup = gmBackup(table)
assert(readGmBackup(backup))

const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-precise-memory-info'] })
try {
  const context = await browser.newContext({
    baseURL: 'http://127.0.0.1:' + port,
    viewport: { width: 1366, height: 768 },
  })
  context.setDefaultTimeout(15500)
  const errors = []
  context.on('weberror', error => {
    errors.push(error.error().message)
    log('error', error.error().message)
  })
  await context.addInitScript(([key, data]) => {
    if (location.protocol === 'http:' && !localStorage.getItem(key)) localStorage.setItem(key, data)
  }, [gmStorageKey, backup])
  const gm = await context.newPage()
  const button = name => gm.getByRole('button', { name, exact: true }).first()
  const marker = id => gm.locator('.gm-grid button[data-token="' + id + '"]')
  const actor = marker(1)
  await gm.goto('/mesa-local/gm?gmTrace=1')
  await actor.waitFor({ timeout: 45000 })
  await button('Diorama').click()
  log(browser.version(), await gm.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2')
    const info = gl?.getExtension('WEBGL_debug_renderer_info')
    return info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL)
  }))

  async function openPlayer() {
    const [page] = await Promise.all([context.waitForEvent('page'), button('Exibir aos jogadores').click()])
    await page.locator('.gm-public-marker[data-token="1"]').waitFor({ state: 'attached', timeout: 45000 })
    await gm.bringToFront()
    return page
  }

  async function memory(page) {
    const client = await context.newCDPSession(page)
    try {
      await client.send('HeapProfiler.collectGarbage')
      const heap = await client.send('Runtime.getHeapUsage')
      return { heap: heap.usedSize, ...await client.send('Memory.getDOMCounters') }
    } finally {
      await client.detach()
    }
  }

  let player = await openPlayer()
  async function sample(index) {
    const trace = await gm.evaluate(() => {
      const { counts, stats, canvases, previewQueue, frames, latency } = window.gmTrace()
      const quantiles = values => {
        const sorted = [...values].sort((a, b) => a - b)
        return [sorted.length, sorted[Math.floor(.5 * sorted.length)], sorted[Math.floor(.95 * sorted.length)]]
      }
      return { counts, stats, canvases, previewQueue, frames: quantiles(frames), latency: quantiles(latency), scrollY }
    })
    log('sample', index, trace, await memory(gm), await memory(player))
  }

  async function move(i) {
    const dx = i % 2 ? -1 : 1
    const expected = dx > 0 ? 5 : 4
    await actor.scrollIntoViewIfNeeded()
    const box = await actor.boundingBox()
    const start = Date.now()
    if ([1, 3].includes(i % 5)) {
      await actor.press(dx > 0 ? 'ArrowRight' : 'ArrowLeft')
    } else {
      const x = box.x + box.width / 2
      const y = box.y + box.height / 2
      await gm.mouse.move(x, y)
      await gm.mouse.down()
      await gm.mouse.move(x + dx * box.width, y, { steps: 6 })
      await gm.mouse.up()
    }
    const position = '[data-token="1"][data-x="' + expected + '"]'
    await gm.locator('.gm-marker' + position).waitFor({ state: 'attached', timeout: 6000 })
    const local = Date.now() - start
    await player.locator('.gm-public-marker' + position).waitFor({ state: 'attached', timeout: 8000 })
    assert.equal(await player.locator('.gm-public-marker[data-token="6"]').count(), 0)
    log('move', i, local, Date.now() - start)
  }

  async function combat(i) {
    await actor.click()
    await button('Conjurar').click()
    await gm.locator('.gm-spell-list').getByRole('button', { name: 'Relâmpago' }).click()
    await marker(2).click()
    await player.locator('canvas[data-cast=ring]').waitFor({ state: 'attached' })
    if (i === 9 || i === 99) {
      await gm.screenshot({ path: resolve(output, 'preview' + i + '.png') })
      await player.screenshot({ path: resolve(output, 'player' + i + '.png') })
    }
    const hit = i % 20 === 9
    await gm.locator('.gm-cast [data-result=' + (hit ? 'pass' : 'fail') + ']').click()
    if (hit) {
      const damage = gm.locator('.gm-cast input[type=number]')
      await damage.fill('1')
      await damage.press('Enter')
    }
    await gm.locator('.gm-cast').waitFor({ state: 'detached' })
    const saved = readGmBackup(await gm.evaluate(key => localStorage.getItem(key), gmStorageKey))
    const hp = saved.sessions[0].encounters[0].enemies[0].hp
    log('cast', i, hp)
    assert.equal(hp, 25 - Math.ceil((i + 1) / 20))
    await actor.click()
    await button('Atacar').click()
    await marker(5).click()
    const attack = gm.locator('.gm-strike')
    await attack.getByRole('button', { name: 'Errou', exact: true }).click()
    await attack.getByRole('button', { name: /Confirmar ataque/ }).click()
    await button('Aumentar Rodada').click()
    log('attack-round', i)
  }

  const start = Date.now()
  await actor.click()
  await sample(0)
  for (let i = 0; i < moves; i++) {
    if (i === 50) {
      await player.close()
      player = await openPlayer()
    }
    if (i === 30 || i === 70) await player.reload()
    if (i === 20 || i === 60) await button('Tática').click()
    if (i === 40 || i === 80) await button('Diorama').click()
    if (i === 24 || i === 74 || (quick && i === 4)) {
      for (const id of [2, 1]) {
        await gm.locator('.gm-session-control [role=combobox]').nth(1).click()
        await gm.locator('[data-option-id="' + id + '"]').click()
        await gm.waitForTimeout(500)
      }
      log('scenes', i)
    }
    await move(i)
    if (i % 10 === 9) {
      await combat(i)
      await sample(i + 1)
    }
    // Pace the full run across 30 minutes, allowing for time spent on actions.
    await gm.waitForTimeout(quick ? 350 : Math.max(350, start + (i + 1) * 18000 - Date.now()))
  }
  await sample(moves)
  assert.deepEqual(errors, [])
  log('done', Date.now() - start)
} finally {
  await browser.close()
}
