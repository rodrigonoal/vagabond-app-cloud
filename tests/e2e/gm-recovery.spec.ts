import { enableGmAccount } from './account-navigation'
import { patchCloudDesk, splitCloudDesk } from '@vagabond/domain/gm-cloud'
import { test, expect, type Page } from '@playwright/test'
import { gmBackup, gmStorageKey, initialGmTable, readGmBackup } from '@vagabond/domain/gm-table'
import { clearAtmosphere } from '@vagabond/domain/gm-atmosphere'
import { party } from '../fixtures/gm-expedition'
import { tavernEncounter } from '../fixtures/legacy-tavern'
import { savedGmTable } from './gm-workspace-navigation'

test.use({
  viewport: { width: 1440, height: 960 },
  hasTouch: true,
  launchOptions: { channel: 'chromium', args: ['--enable-gpu'] },
})
const canvas = 'canvas[data-engine=three3d][data-battlefield=ready][data-draws]'
async function start(page: Page, scene: 'empty' | 'forest' | 'flight' | 'tavern' = 'empty') {
  const table = initialGmTable()
  table.heroes = party()
  const board = tavernEncounter(1, table.heroes, false)
  const hero = board.tokens.find((t) => t.kind === 'hero')!
  hero.movement = {
    enabled: true,
    origin: { x: hero.x, y: hero.y },
    spent: 0,
    traveled: 0,
    extra: 0,
    displacement: 'tactical',
  }
  if (scene === 'flight') {
    hero.width = hero.height = 2
    hero.movementMode = 'fly'
    hero.speeds = { fly: 60 }
  }
  if (scene === 'tavern') {
    board.tokens = [hero, ...board.tokens.filter((token) => token !== hero)]
  } else {
    board.tokens = [hero]
    board.enemies = []
  }
  delete board.prepared
  if (scene === 'forest' || scene === 'flight') {
    board.surface = 'water'
    board.lighting = { profile: 'forest', level: 'atmospheric', ambient: 'dim' }
    board.atmosphere = { ...clearAtmosphere, climate: 'rain', intensity: 70 }
    hero.lights = [{ id: 'torch-basic', on: true, slot: 'left' }]
    board.relief = Array.from({ length: 6 }, (_, i) => ({
      x: 4 + i,
      y: 6,
      walkable: true,
      level: i < 2 ? 0 : 1,
      material: 'bridge',
      rim: 'stairs',
    }))
  }
  table.sessions[0].encounters[0] = board
  const backup = gmBackup(table)
  expect(readGmBackup(backup)).toBeTruthy()
  await page.goto('/mesa-local/sobre')
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [gmStorageKey, backup])
  await page.goto('/mesa-local/gm?gmTrace=1')
  await page.locator(canvas).first().waitFor({ timeout: 40000 })
  const grid = page.locator('.gm-grid')
  const marker = grid.locator('[data-token="' + hero.id + '"]')
  const state = async () => (await savedGmTable(page))!.sessions[0].encounters[0].tokens[0]
  const bounds = (await grid.boundingBox())!
  const cell = bounds.width / board.columns
  async function grab() {
    const r = (await marker.boundingBox())!
    const x = r.x + r.width / 2,
      y = r.y + r.height * 0.55
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + cell, y, { steps: 5 })
  }
  return { marker, grid, cell, state, grab }
}

test('click, diagonal, undo, reload and explicit recovery of the prior local revision', async ({ page }) => {
  const { marker, grid, cell, state } = await start(page)
  const before = await state()
  await marker.click()
  await grid.click({ position: { x: 6.5 * cell, y: 7.5 * cell } })
  await expect(marker).toHaveAttribute('data-x', '6')
  const landed = await state()
  expect(landed.y).toBe(7)
  expect(landed.movement!.spent).toBeGreaterThan(0)
  await page.keyboard.press('Control+z')
  await expect.poll(state).toEqual(before)
  await page.keyboard.press('Control+Shift+z')
  await expect.poll(state).toEqual(landed)
  await page.reload()
  await expect(marker).toHaveAttribute('data-x', '6')
  expect(await state()).toEqual(landed)
  await marker.press('ArrowRight')
  await expect(marker).toHaveAttribute('data-x', '7')
  await page.evaluate((k) => localStorage.setItem(k, '{"broken":'), gmStorageKey)
  await page.reload()
  await page.getByRole('button', { name: 'Recuperar sessão', exact: true }).click()
  await expect.poll(state).toEqual(landed)
})

test('interrupted box selection ignores a late release and frees the next drag', async ({ page }) => {
  const { marker, grid, cell, state, grab } = await start(page)
  const before = await state()
  const sweep = async (interrupt: boolean) => {
    const r = (await grid.boundingBox())!
    await page.keyboard.down('Shift')
    await page.mouse.move(r.x + 3 * cell, r.y + 4 * cell)
    await page.mouse.down()
    await page.mouse.move(r.x + 7 * cell, r.y + 8 * cell, { steps: 4 })
    if (interrupt) await page.evaluate(() => window.dispatchEvent(new Event('blur')))
    await page.mouse.up()
    await page.keyboard.up('Shift')
  }
  await sweep(true)
  await expect(marker).toHaveAttribute('aria-pressed', 'false')
  expect(await state()).toEqual(before)
  await sweep(false)
  await expect(marker).toHaveAttribute('aria-pressed', 'true')
  await grab()
  await page.mouse.up()
  await expect(marker).toHaveAttribute('data-x', String(before.x + 1))
})

test('one touch owns the actor, a second cancels and late release cannot commit', async ({ page }) => {
  const { marker, cell, state } = await start(page)
  const before = await state()
  const cdp = await page.context().newCDPSession(page)
  const r = (await marker.boundingBox())!
  const p = { x: r.x + r.width / 2, y: r.y + r.height / 2, id: 1 }
  const move = { ...p, x: p.x + cell }
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: (typeof p)[]) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  await touch('touchStart', [p])
  await touch('touchMove', [move])
  await expect(marker).toHaveAttribute('data-dragging', 'true')
  await touch('touchStart', [move, { ...p, id: 2 }])
  await touch('touchEnd', [])
  await expect(marker).not.toHaveAttribute('data-dragging', 'true')
  expect(await state()).toEqual(before)
  await touch('touchStart', [p])
  await touch('touchMove', [move])
  await touch('touchEnd', [])
  await expect(marker).toHaveAttribute('data-x', '6')
})

test('resize, hidden document, focus and a failed WebGL draw leave the sheet usable', async ({ page }) => {
  const { marker, grab, state } = await start(page)
  const before = await state()
  for (const reason of ['resize', 'hidden', 'focus', 'outside', 'escape']) {
    await grab()
    if (reason === 'resize') await page.setViewportSize({ width: 1400, height: 920 })
    if (reason === 'escape') await page.keyboard.press('Escape')
    if (reason === 'outside') await page.mouse.move(1, 1)
    if (reason === 'hidden')
      await page.evaluate(() => {
        Object.defineProperty(document, 'hidden', { value: true, configurable: true })
        document.dispatchEvent(new Event('visibilitychange'))
        Reflect.deleteProperty(document, 'hidden')
        document.dispatchEvent(new Event('visibilitychange'))
      })
    if (reason === 'focus') await page.evaluate(() => window.dispatchEvent(new Event('blur')))
    await page.mouse.up()
    await expect(marker).not.toHaveAttribute('data-dragging', 'true')
    expect(await state()).toEqual(before)
  }
  await page.locator(canvas).evaluate((node: HTMLCanvasElement) => {
    const gl = node.getContext('webgl2')!
    gl.drawElements = gl.drawArrays = () => {
      throw Error('simulated draw failure')
    }
    window.dispatchEvent(new Event('resize'))
  })
  const retry = page.getByRole('button', { name: 'Reabrir com menos efeitos' })
  await expect(retry).toBeVisible()
  expect(await page.evaluate(() => Reflect.get(window, 'gmTrace')().counts)).toMatchObject({
    contexts: 0, observers: 0, listeners: 0, scheduled: 0,
  })
  await retry.click()
  await page.locator(canvas).first().waitFor()
  await marker.press('ArrowRight')
  await expect(marker).toHaveAttribute('data-x', '6')
  const counters = await page.evaluate(() => Reflect.get(window, 'gmTrace')().counts)
  expect(counters.contexts).toBe(1)
  expect(counters.observers).toBe(1)
})

test('bridge stairs, torch and rain with FX on and off, one undo per drop', async ({ page }) => {
  const { marker, grab, state } = await start(page, 'forest')
  const initial = await state()
  for (const quality of ['auto', 'off', 'auto']) {
    await page.evaluate((quality) => {
      const settings = { quality, motion: true, contrast: false, flashes: false }
      sessionStorage.setItem('vagabond-fx:' + location.pathname, JSON.stringify(settings))
    }, quality)
    await page.reload()
    await page.locator(canvas).first().waitFor({ timeout: 40000 })
    await grab()
    await page.mouse.up()
    await expect(marker).toHaveAttribute('data-x', '6')
    expect((await state()).movement!.spent).toBeGreaterThan(0)
    await page.keyboard.press('Control+z')
    await expect.poll(state).toEqual(initial)
  }
})

test('serializes a second move behind slow cloud acknowledgment and retries only the pending revision', async ({
  context,
  page,
}) => {
  await enableGmAccount(context)
  const id = '00000000-0000-4000-8000-000000000021'
  const campaign = {
    id,
    name: 'Teste descartável',
    description: '',
    role: 'owner',
    revision: 2,
    deletedAt: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  const table = initialGmTable()
  table.heroes = party()
  const board = tavernEncounter(1, table.heroes, false)
  table.sessions[0].encounters[0] = board
  const hero = board.tokens.find((t) => t.kind === 'hero')!
  let desk = splitCloudDesk(table)
  const revisions: number[] = []
  const keys: string[] = []
  let release!: () => void
  const paused = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/api/v1/campaigns**', async (route) => {
    const req = route.request()
    const path = new URL(req.url()).pathname
    if (path.endsWith('/campaigns')) return route.fulfill({ json: { items: [campaign], total: 1, limit: 20, offset: 0 } })
    if (path.endsWith('/desk')) return route.fulfill({ json: { campaign, desk } })
    if (req.method() !== 'PATCH') return route.fulfill({ json: { items: [] } })
    const data = req.postDataJSON()
    keys.push(req.headers()['idempotency-key'])
    revisions.push(data.revision)
    if (revisions.length === 1) await paused
    if (revisions.length === 2) return route.fulfill({ status: 503, json: { error: { code: 'UNAVAILABLE' } } })
    expect(data.revision).toBe(campaign.revision)
    desk = patchCloudDesk(desk, data.desk)
    campaign.revision++
    return route.fulfill({ json: campaign })
  })
  await page.goto('/gm')
  await page.getByRole('button', { name: 'Campanhas na nuvem' }).click()
  await page.getByRole('button', { name: 'Abrir mesa', exact: true }).click()
  const marker = page.locator('.gm-grid [data-token="' + hero.id + '"]')
  await expect(marker).toHaveAttribute('data-x', '5')
  const local = await page.evaluate((k) => localStorage.getItem(k), gmStorageKey)
  await marker.press('ArrowRight')
  await expect.poll(() => revisions.length).toBe(1)
  await marker.press('ArrowLeft')
  await expect(marker).toHaveAttribute('data-x', '5')
  await page.waitForTimeout(1700)
  expect(revisions).toEqual([2])
  release()
  await page.getByRole('button', { name: 'Tentar novamente', exact: true }).click()
  await expect.poll(() => campaign.revision, { timeout: 10000 }).toBe(4)
  expect(revisions).toEqual([2, 3, 3])
  expect(keys[1]).toBeTruthy()
  expect(keys[2]).toBe(keys[1])
  await expect(marker).toHaveAttribute('data-x', '5')
  expect(await page.evaluate((k) => localStorage.getItem(k), gmStorageKey)).toEqual(local)
})

test('small motions, a long diagonal and a scene exit never carry a gesture into the next action', async ({ page }) => {
  const { marker, cell, state, grab } = await start(page)
  const initial = await state()
  const center = async () => {
    const r = (await marker.boundingBox())!
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
  }
  for (const offset of [1, 3, -2, 0]) {
    // Selecting a participant can expand the toolbar and shift the grid.
    const { x, y } = await center()
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + offset, y)
    await page.mouse.up()
    expect(await state()).toEqual(initial)
  }
  const { x, y } = await center()
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + cell * 3, y - cell * 3, { steps: 10 })
  await page.mouse.up()
  await expect(marker).toHaveAttribute('data-x', '8')
  await expect(marker).toHaveAttribute('data-y', '3')
  await page.keyboard.press('Control+z')
  await expect.poll(state).toEqual(initial)
  await grab()
  await page.mouse.move(x - cell, y, { steps: 3 })
  await page.keyboard.press('Escape')
  await page.mouse.up()
  expect(await state()).toEqual(initial)
  await grab()
  await page.goto('/mesa-local/ficha')
  await page.mouse.up()
  await page.goto('/mesa-local/gm')
  await expect(marker).toHaveAttribute('data-x', '5')
  expect(await state()).toEqual(initial)
  await grab()
  await page.mouse.up()
  await expect(marker).toHaveAttribute('data-x', '6')
})

test('a flying two-cell actor keeps its footprint across dialog focus, zoom and a valid drag', async ({ page }) => {
  const { marker, state, grab } = await start(page, 'flight')
  const before = await state()
  await grab()
  await expect(marker).toHaveAttribute('data-dragging', 'true')
  await page.evaluate(() => {
    const dialog = document.createElement('dialog')
    document.body.append(dialog)
    dialog.showModal()
  })
  await expect(marker).not.toHaveAttribute('data-dragging', 'true')
  await page.mouse.up()
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog[open]')).toHaveCount(0)
  expect(await state()).toEqual(before)
  await grab()
  await expect(marker).toHaveAttribute('data-dragging', 'true')
  await page.mouse.wheel(0, -100)
  await expect(marker).not.toHaveAttribute('data-dragging', 'true')
  await page.mouse.up()
  expect(await state()).toEqual(before)
  await grab()
  await page.mouse.up()
  await expect(marker).toHaveAttribute('data-x', '6')
  expect(await state()).toMatchObject({ x: 6, y: 6, width: 2, height: 2, movementMode: 'fly' })
  await page.keyboard.press('Control+z')
  await expect.poll(state).toEqual(before)
})

test('upper, middle and lower picks keep the tavern actor in both scenery modes', async ({ page }) => {
  const { marker, state, cell } = await start(page, 'tavern')
  const snapshot = async () => (await savedGmTable(page))!.sessions[0].encounters[0].tokens
  const tokens = await snapshot()
  const toggle = page.locator('.gm-scenery-lock')
  for (const locked of [true, false]) {
    if (!locked) await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', String(locked))
    for (const height of [0.55, 0.25, 0.8]) {
      const r = (await marker.boundingBox())!
      const x = r.x + r.width / 2
      const y = r.y + r.height * height
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + cell, y, { steps: 4 })
      await expect(marker).toHaveAttribute('data-dragging', 'true')
      await page.mouse.up()
      await expect.poll(state).toMatchObject({ x: 6, y: 6 })
      expect((await snapshot()).slice(1)).toEqual(tokens.slice(1))
      await page.keyboard.press('Control+z')
      await expect.poll(snapshot).toEqual(tokens)
    }
  }
})
