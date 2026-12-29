import { test, expect } from '@playwright/test'
import { enableGmAccount } from './account-navigation'
import { initialGmTable, gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { gmPlaceSizedParticipant } from '@vagabond/domain/gm-size'
import { party } from '../fixtures/gm-expedition'

test.use({
  viewport: { width: 1280, height: 840 },
  reducedMotion: 'no-preference',
  ...(process.env.GM_RECORD ? { video: 'on' as const } : {}),
})
test('committed traversal follows the same route in both windows and respects reduced motion', async ({
  page,
  context,
}) => {
  await enableGmAccount(context)
  const table = initialGmTable()
  table.heroes = party()
  const room = table.sessions[0].encounters[0]
  Object.assign(room, {
    heroIds: [1],
    surface: 'grass',
    columns: 12,
    rows: 9,
    lighting: { profile: 'forest', level: 'atmospheric', ambient: 'lit' },
  })
  const board = gmPlaceSizedParticipant(room, { type: 'hero', id: 1 }, { x: 2, y: 5 })
  const actor = board.tokens[0]
  const prop = {
    kind: 'object',
    name: '',
    color: 'ink',
    symbol: 'box',
    publication: { visible: true, showTerrain: true },
  } as const
  board.tokens.push(
    { ...prop, id: 82, x: 5, y: 0, width: 2, height: 9, surface: 'water', terrain: 'water' },
    { ...prop, id: 83, x: 3, y: 2, scenery: 'oak' },
    { ...prop, id: 84, x: 8, y: 2, scenery: 'pine' },
    { ...prop, id: 85, x: 7, y: 7, scenery: 'log' },
  )
  table.sessions[0].encounters[0] = board
  await context.addInitScript(
    ([key, value]) => {
      if (location.hash === '#gm' && !localStorage.getItem(key)) localStorage.setItem(key, value)
    },
    [gmStorageKey, gmBackup(table)],
  )
  await page.goto('/#gm')
  await page.getByRole('button', { name: 'Diorama', exact: true }).click()
  const pop = context.waitForEvent('page')
  await page.getByRole('button', { name: 'Exibir aos jogadores', exact: true }).click()
  const pub = await pop
  const tempo = Number(process.env.GM_TEMPO) || 1
  const selector = '.gm-grid .gm-marker[data-token="' + actor.id + '"]'
  for (const p of [page, pub]) {
    await expect(p.locator('.gm-grid canvas[data-battlefield=ready]')).toHaveAttribute('data-actor-ids', String(actor.id))
    await p.locator(selector).waitFor()
    if (process.env.GM_TEMPO) await p.evaluate(value => document.documentElement.style.setProperty('--gm-tempo',String(value)),tempo)
    await p.evaluate((sel) => {
      const state = window as Window & { routes: number[][] }
      state.routes = []
      const animate = Element.prototype.animate
      Element.prototype.animate = function (keyframes, options) {
        if (this.matches(sel) && typeof options === 'object' && options.id === 'gm-traversal') {
          state.routes.push([Number(options.duration), Array.isArray(keyframes) ? keyframes.length : 0])
        }
        return animate.call(this, keyframes, options)
      }
    }, selector)
  }
  const count = async (p: typeof page) => p.evaluate(() => (window as Window & { routes: number[][] }).routes)
  const marker = page.locator(selector)
  await marker.click()
  const grid = page.locator('.gm-grid')
  const box = (await grid.boundingBox())!
  const go = async (x: number, y: number) =>
    page.mouse.click(box.x + ((x + 0.5) * box.width) / 12, box.y + ((y + 0.5) * box.height) / 9)
  await go(9, 5)
  for (const p of [page, pub]) {
    await expect(p.locator(selector)).toHaveAttribute('data-x', '9')
    await expect.poll(() => count(p)).toHaveLength(1)
    await expect(p.locator(selector)).toHaveAttribute('data-motion', 'Walk')
    const [[ms, keys]] = await count(p)
    expect(ms).toBeGreaterThan(650 * tempo)
    expect(keys).toBe(8)
  }
  expect(await count(pub)).toEqual(await count(page))
  await page.waitForTimeout(1250 * tempo)
  for (const view of [page, pub]) await expect(view.locator(selector)).not.toHaveAttribute('data-motion')
  await marker.press('ArrowDown')
  for (const p of [page, pub]) await expect.poll(() => count(p)).toHaveLength(2)
  await page.waitForTimeout(200)
  await go(2, 6)
  for (const p of [page, pub]) await expect.poll(() => count(p)).toHaveLength(3)
  await page.waitForTimeout(1250 * tempo)
  // The GM drags continuously, then the player follows the committed elbow.
  const dragPoint = async (x: number, y: number) =>
    page.mouse.move(box.x + ((x + 0.5) * box.width) / 12, box.y + ((y + 0.5) * box.height) / 9, { steps: 8 })
  await dragPoint(2, 6)
  await page.mouse.down()
  await dragPoint(2, 3)
  await dragPoint(4, 3)
  await expect.poll(() => grid.locator('canvas[data-battlefield]').evaluate(canvas =>
    Reflect.get(canvas, 'battlefieldGuides')?.path?.valid)).toBe(true)
  await page.mouse.up()
  await expect.poll(() => count(pub)).toHaveLength(4)
  expect((await count(pub))[3][1]).toBe(6)
  expect(await count(page)).toHaveLength(3)
  await page.waitForTimeout(900 * tempo)
  await dragPoint(4, 3)
  await page.mouse.down()
  await dragPoint(5, 3)
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await expect(marker).toHaveAttribute('data-x', '4')
  expect(await count(pub)).toHaveLength(4)
  for (const p of [page, pub]) await p.emulateMedia({ reducedMotion: 'reduce' })
  await marker.press('ArrowUp')
  for (const p of [page, pub]) {
    await expect(p.locator(selector)).toHaveAttribute('data-y', '2')
    expect(await count(p)).toHaveLength(p === pub ? 4 : 3)
  }
})
