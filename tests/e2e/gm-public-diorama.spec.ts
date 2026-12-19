import { test, expect } from '@playwright/test'
import type { Page, Locator } from '@playwright/test'
import { gmStorageKey, gmBackup, initialGmTable } from '@vagabond/domain/gm-table'
import { gmPlaceSizedParticipant } from '@vagabond/domain/gm-size'
import { addProfileEnemies } from '@vagabond/domain/gm-enemy-factory'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { tavernEncounter } from '../fixtures/legacy-tavern'
import { gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'
import { generateGmTacticalDraft } from '@vagabond/domain/gm-tactical-draft'
import { monsterPlate, monsterPose } from '../../apps/web/src/art/monster-render'
import { gmTurnToken } from '@vagabond/domain/gm-facing'
import { party } from '../fixtures/gm-expedition'
import { enableGmAccount } from './account-navigation'
import { savedGmTable } from './gm-workspace-navigation'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const pixels = (target: Locator) => target.locator('canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL())
async function alignment(marker: Locator, x: number, y: number) {
  const center = await marker.evaluate((m) => {
    const canvas = m.querySelector('canvas')!
    const ctx = canvas.getContext('2d')!
    const { width: w, height: h } = canvas
    const rgba = ctx.getImageData(0, 0, w, h).data
    let x = w,
      y = h,
      r = 0,
      b = 0
    for (let i = 0; i < w * h; i++)
      if (rgba[i * 4 + 3]) {
        x = Math.min(x, i % w)
        y = Math.min(y, Math.floor(i / w))
        r = Math.max(r, (i % w) + 1)
        b = Math.max(b, Math.floor(i / w) + 1)
      }
    const ink = canvas.getBoundingClientRect(),
      box = m.getBoundingClientRect()
    return [
      (ink.left + (ink.width * (x + r)) / (2 * w) - box.left) / box.width,
      (ink.top + (ink.height * (y + b)) / (2 * h) - box.top) / box.height,
      // Compare in CSS pixels, since auto height is rounded to a layout unit.
      Math.abs(ink.height - (ink.width * h) / w),
    ]
  })
  expect(center[0]).toBeCloseTo(x, 1)
  expect(center[1]).toBeCloseTo(y, 1)
  expect(center[2]).toBeLessThan(0.03)
}
test('legacy public diorama syncs art, facing, projection, damage and private visibility', async ({ page, context }, info) => {
  await enableGmAccount(context)
  const table = initialGmTable()
  table.heroes = party()
  Object.assign(table.heroes[2].combat!.sprite!, { armor: 'heavy', left: 'shield', right: 'sword' })
  const board = tavernEncounter(1, table.heroes, false)
  table.sessions[0].encounters[0] = board
  const rider = board.tokens.find((t) => t.heroId === 3)!
  // A saved north-facing rectangle. Existing maps may also have an east
  // facing on this same base. The renderer follows occupied cells in both.
  rider.facing = 'north'
  const enemy = board.tokens.find((t) => t.kind === 'enemy')!
  const secret = board.tokens.find((t) => t.kind === 'enemy' && t.id !== enemy.id)!
  secret.publication = { visible: false }
  board.enemies.find((t) => t.id === secret.enemyId)!.name = 'GM_SECRET'
  const first = board.enemies.find((t) => t.id === enemy.enemyId)!
  Object.assign(first, { hp: 7, maxHp: 12, name: 'Esqueleto 1', profileId: 'skeleton' })
  board.discoveries = [
    { id: 1, kind: 'trap', state: 'hidden', title: 'GM_SECRET', x: 2, y: 4, width: 1, height: 1, rule: 1 },
  ]
  const cabinet = board.tokens.find((t) => t.scenery === 'cabinet')!
  cabinet.publication = { visible: false }
  await context.addInitScript(
    ([key, data]) => {
      if (location.hash === '#gm') localStorage.setItem(key, data)
    },
    [gmStorageKey, gmBackup(table)],
  )
  await page.setViewportSize({ width: 1490, height: 1090 })
  await page.goto('/?battlefield=legacy#gm')
  await button(page, 'Diorama').click()
  const opened = context.waitForEvent('page')
  await button(page, 'Exibir aos jogadores').click()
  const viewer = await opened
  await viewer.setViewportSize({ width: 1360, height: 850 })
  const map = viewer.locator('.gm-public-map')
  await expect(map).toHaveAttribute('data-diorama', 'true')
  await expect(map.locator('.gm-public-marker > canvas.pixel-sprite')).toHaveCount(5)
  const desk = page.locator('.gm-map-scroll')
  const stage = viewer.locator('.gm-public-stage')
  for (const surface of [desk, stage]) await expect(surface.locator('.gm-surroundings')).toHaveCount(0)
  for (const surface of [desk, stage]) {
    const filters = await surface
      .locator('button:not([aria-pressed=true]):not([data-map-inspected=true]) > canvas.pixel-sprite')
      .evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).filter))
    expect(filters.length).toBeGreaterThan(0)
    expect(filters.join()).not.toContain('drop-shadow')
  }
  await expect(map.locator('[data-prop=counter]')).toHaveCount(3)
  await expect(map.locator('.gm-tavern-rug')).toBeVisible()
  await expect(map.locator('.gm-timber').first()).toBeVisible()
  await expect(map.locator('.gm-doorway[data-open]')).toBeVisible()
  await expect(map.locator('[data-prop=cabinet], .gm-find-pin, [data-token="' + secret.id + '"]')).toHaveCount(0)
  expect(await map.innerHTML()).not.toContain('GM_SECRET')
  const target = (p: Page, id: number) => p.locator('.gm-grid [data-token="' + id + '"]')
  const gm = target(page, rider.id),
    display = target(viewer, rider.id)
  await expect.poll(() => pixels(display)).toEqual(await pixels(gm))
  await alignment(display, 0.5, 0.5)
  await alignment(gm, 0.5, 0.5)
  const rival = target(viewer, enemy.id),
    bar = rival.locator('.gm-public-health > span')
  await expect(rival).toHaveAccessibleName('Esqueleto 1')
  await expect(rival).not.toContainText('PV')
  await button(viewer, 'Inspecionar mapa').click()
  const box = await rival.boundingBox()
  await viewer.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2)
  await expect(viewer.locator('.gm-map-inspector')).toBeVisible()
  expect(await viewer.locator('.gm-map-inspector').innerText()).not.toMatch(/7\s*\/\s*12|58%/)
  await button(viewer, 'Fechar inspeção do mapa').click()
  const fraction = () =>
    bar.evaluate((b) => b.getBoundingClientRect().width / b.parentElement!.getBoundingClientRect().width)
  await expect.poll(fraction).toBeCloseTo(7 / 12, 2)
  await viewer.screenshot({ path: info.outputPath('players.png') })
  await page.locator('.gm-map-scroll').screenshot({ path: info.outputPath('desk.png') })
  await target(page, enemy.id).click()
  await expect(page.getByLabel('Pontos de vida', { exact: true }).filter({ hasText: '7/12' }).first()).toBeVisible()
  await button(page, 'Reduzir PV em 1').first().click()
  await expect.poll(fraction).toBeCloseTo(0.5, 2)
  await button(page, 'Aumentar PV em 1').first().click()
  await expect.poll(fraction).toBeCloseTo(7 / 12, 2)
  await gm.click()
  for (const facing of ['east', 'south', 'west', 'north']) {
    await page.locator('.gm-map-orientation').getByRole('button', { name: 'Girar à direita' }).click()
    await expect(display).toHaveAttribute('data-facing', facing)
    await expect.poll(() => pixels(display)).toEqual(await pixels(gm))
    await alignment(display, 0.5, 0.5)
    await alignment(gm, 0.5, 0.5)
    if (facing === 'south') await viewer.screenshot({ path: info.outputPath('south.png') })
  }
  await gm.press('ArrowDown')
  await expect(display).toHaveAttribute('data-y', String(rider.y + 1))
  await button(viewer, 'Aumentar zoom').click()
  await alignment(display, 0.5, 0.5)
  await button(page, 'Tática').click()
  await expect(page.locator('.gm-grid')).not.toHaveAttribute('data-diorama', 'true')
  await gm.press('ArrowUp')
  await expect(display).toHaveAttribute('data-y', String(rider.y))
  await expect(map).toHaveAttribute('data-diorama', 'true')
  await expect(map.locator('.gm-timber').first()).toBeVisible()
  expect(await map.innerHTML()).not.toContain('GM_SECRET')
  await viewer.screenshot({ path: info.outputPath('tactical-players.png') })
  await alignment(display, 0.5, 0.5)
  const stored = (await savedGmTable(page))!.sessions[0].encounters[0]
  expect(gmFootprintCells(stored.tokens.find((t) => t.id === rider.id)!)).toHaveLength(2)
})
test('legacy horses keep their midpoint while serpents and dragons register their oriented bodies in both windows', async ({
  page,
  context,
}, info) => {
  await enableGmAccount(context)
  const table = initialGmTable()
  let board = table.sessions[0].encounters[0]
  Object.assign(board, { surface: 'grass', columns: 20, rows: 15 })
  for (const [id, x, y] of [
    ['horse-riding', 3, 4],
    ['sea-serpent', 8, 10],
    ['dragon-elder', 15, 5],
  ] as const) {
    board = addProfileEnemies(board, id, id, 1)
    board = gmPlaceSizedParticipant(board, { type: 'creature', id: board.enemies.at(-1)!.id }, { x, y })
  }
  table.sessions[0].encounters[0] = board
  await context.addInitScript(
    ([key, data]) => {
      if (location.hash === '#gm') localStorage.setItem(key, data)
    },
    [gmStorageKey, gmBackup(table)],
  )
  await page.setViewportSize({ width: 1490, height: 1090 })
  await page.goto('/?battlefield=legacy#gm')
  const opened = context.waitForEvent('page')
  await button(page, 'Exibir aos jogadores').click()
  const display = await opened
  await button(page, 'Diorama').click()
  await expect(display.locator('.gm-public-map')).toHaveAttribute('data-diorama', 'true')
  const check = async (token: (typeof board.tokens)[number]) => {
    const cells = gmFootprintCells(token)
    const x = cells.reduce((sum, c) => sum + c.x - token.x + 0.5, 0) / cells.length / token.width!
    const y = cells.reduce((sum, c) => sum + c.y - token.y + 0.5, 0) / cells.length / token.height!
    for (const window of [page, display]) {
      const marker = window.locator('.gm-grid [data-token="' + token.id + '"]')
      await expect(marker.locator('canvas')).toBeVisible()
      await expect(marker).toHaveAttribute('data-centered', 'true')
      const profile = board.enemies.find((e) => e.id === token.enemyId)!.profileId!
      const pose = monsterPose(profile, token.facing, token.height!, 0.58)
      await expect(marker.locator('canvas')).toHaveAttribute('data-art', monsterPlate(profile, token.facing) ?? profile)
      await alignment(marker, x, pose ? (pose.top + pose.bottom) / (2 * 0.58 * token.height!) : y)
      if (pose) {
        const scale = await marker.evaluate((m) => {
          const c = m.querySelector('canvas')!
          const b = m.getBoundingClientRect()
          return {
            height: c.getBoundingClientRect().height / b.height,
            ground: parseFloat(getComputedStyle(m, '::before').top) / b.height,
          }
        })
        expect(scale.height).toBeGreaterThan(0.85)
        expect(scale.ground).toBeGreaterThan(0)
        expect(scale.ground).toBeLessThanOrEqual(1)
      }
    }
  }
  for (const token of board.tokens) await check(token)
  await display.screenshot({ path: info.outputPath('creatures.png') })
  for (const token of board.tokens) {
    const expected = gmTurnToken(board, token, 1)
    await page.locator('.gm-grid [data-token="' + token.id + '"]').click()
    await page.locator('.gm-map-orientation').getByRole('button', { name: 'Girar à direita' }).click()
    await expect(display.locator('.gm-public-marker[data-token="' + token.id + '"]')).toHaveAttribute(
      'data-facing',
      expected.facing!,
    )
    await check(expected)
  }
  const serpent = display.locator('.gm-public-marker:has(canvas[data-art="facings/sea-serpent-north"])')
  await expect
    .poll(() =>
      serpent.evaluate((marker) => {
        const art = marker.querySelector('canvas')!.getBoundingClientRect()
        const label = marker.querySelector('.gm-public-marker-label')!.getBoundingClientRect()
        return Math.min(Math.abs(art.bottom - label.top), Math.abs(art.top - label.bottom))
      }),
    )
    .toBeLessThan(6)
  await display.screenshot({ path: info.outputPath('rotated.png') })
  const dragon = board.tokens[2]
  let moved = gmTurnToken(board, dragon, 1)
  await page.locator('.gm-grid [data-token="' + dragon.id + '"]').press('ArrowDown')
  await expect(display.locator('.gm-public-marker[data-token="' + dragon.id + '"]')).toHaveAttribute(
    'data-y',
    String(moved.y + 1),
  )
  moved = { ...moved, y: moved.y + 1, facing: 'south' }
  await check(moved)
  const actor = page.locator('.gm-grid [data-token="' + dragon.id + '"]')
  const original = { x: moved.x, y: moved.y }
  for (const [key, facing, dx, dy] of [
    ['ArrowLeft', 'west', -1, 0],
    ['ArrowUp', 'north', 0, -1],
    ['ArrowRight', 'east', 1, 0],
    ['ArrowDown', 'south', 0, 1],
  ] as const) {
    await actor.press(key)
    moved = { ...moved, facing, x: moved.x + dx, y: moved.y + dy }
    await expect(display.locator('.gm-public-marker[data-token="' + dragon.id + '"]')).toHaveAttribute('data-facing', facing)
    await check(moved)
    await expect(actor.locator('.gm-footprint-front, [data-front]')).toHaveCount(0)
  }
  expect(moved).toMatchObject(original)
  await button(display, 'Aumentar zoom').click()
  for (let turn = 0; turn < 3; turn++) {
    moved = gmTurnToken(board, moved, 1)
    await page.locator('.gm-map-orientation').getByRole('button', { name: 'Girar à direita' }).click()
    await check(moved)
  }
  expect(gmFootprintCells(moved)).toHaveLength(8)
})

test('legacy public floor, vegetation and material seams use the same projected geometry', async ({
  page,
  context,
}, info) => {
  await enableGmAccount(context)
  const table = initialGmTable()
  const draft = generateGmTacticalDraft(
    {
      mode: 'geometry',
      layout: { environment: 'woodlandCamp' },
      heroes: [],
      seed: 32,
      size: 'medium',
      distance: 'standard',
    },
    gmAreaCoverage,
  )
  const board = draft.board!
  table.sessions[0].encounters[0] = board
  board.discoveries = [
    { id: 1, title: 'Hidden loot', kind: 'treasure', state: 'hidden', width: 1, height: 1, x: 1, y: 2 },
    {
      id: 2,
      title: 'Public find',
      notes: 'GM_SECRET',
      kind: 'item',
      state: 'found',
      revealed: true,
      width: 1,
      height: 1,
      x: 3,
      y: 4,
    },
  ]
  await context.addInitScript(
    ([key, data]) => {
      if (location.hash === '#gm') localStorage.setItem(key, data)
    },
    [gmStorageKey, gmBackup(table)],
  )
  await page.setViewportSize({ width: 1490, height: 1090 })
  await page.goto('/?battlefield=legacy#gm')
  await button(page, 'Diorama').click()
  const opened = context.waitForEvent('page')
  await button(page, 'Exibir aos jogadores').click()
  const viewer = await opened
  const scene = viewer.locator('.gm-public-map')
  await expect(scene.locator('.gm-landscape')).toBeVisible()
  const desk = page.locator('.gm-map-scroll')
  const stage = viewer.locator('.gm-public-stage')
  const sizes = () =>
    Promise.all(
      [desk, stage].map((root) =>
        root.evaluate((node) => {
          const scroller = node.classList.contains('gm-public-stage') ? node.parentElement! : node
          const box = node.querySelector('.gm-grid')!.getBoundingClientRect()
          return [scroller.scrollWidth, scroller.scrollHeight, box.width, box.height]
        }),
      ),
    )
  for (const root of [desk, stage]) {
    const layer = root.locator('.gm-surroundings')
    await expect(layer).toHaveAttribute('data-kind', 'forest')
    await expect(layer).toHaveAttribute('aria-hidden', 'true')
    await expect(layer).toHaveCSS('pointer-events', 'none')
    await expect(root).toHaveCSS('background-image', 'none')
  }
  const exterior = (root: Locator) =>
    root.locator('.gm-surroundings image').evaluateAll((images) =>
      images.map((node) => ['href', 'x', 'y', 'width', 'height', 'transform'].map((key) => node.getAttribute(key))),
    )
  const layout = await exterior(desk)
  expect(layout.length).toBeGreaterThan(1)
  expect(await exterior(stage)).toEqual(layout)
  for (const root of [desk, stage]) {
    await expect(root.locator('.gm-distance-fade')).toHaveCSS('pointer-events', 'none')
    await expect(root.locator('.gm-landscape')).toHaveCSS('pointer-events', 'none')
    await expect(root.locator('.gm-surroundings :is(button, [tabindex], [data-token])')).toHaveCount(0)
    await expect(root.locator('[data-emitter][data-radius="30"]')).toHaveCount(2)
  }
  const before = await sizes()
  const labels = page.locator('.gm-map-label-options')
  await labels.locator('summary').click()
  const neutral = labels.getByRole('checkbox', { name: 'Fundo neutro no Diorama' })
  await neutral.check()
  for (const root of [desk, stage]) await expect(root.locator('.gm-surroundings')).toHaveCount(0)
  await labels.locator('summary').click()
  expect(await sizes()).toEqual(before)
  await labels.locator('summary').click()
  await neutral.uncheck()
  await expect(stage.locator('.gm-surroundings')).toHaveCount(1)
  await labels.locator('summary').click()
  expect(await sizes()).toEqual(before)
  expect(await exterior(stage)).toEqual(layout)
  expect(await exterior(desk)).toEqual(layout)
  const plates = (root: Locator) =>
    root.locator('[data-prop] img').evaluateAll((imgs) => imgs.map((img) => img.getAttribute('src')))
  expect(await plates(scene)).toEqual(await plates(page.locator('.gm-grid')))
  const paths = (root: Locator) =>
    root.locator('.gm-landscape path').evaluateAll((paths) => paths.map((p) => p.getAttribute('d')))
  expect(await paths(scene)).toEqual(await paths(page.locator('.gm-grid')))
  await expect(scene.locator('.gm-find-pin')).toHaveCount(1)
  await expect(scene.locator('.gm-find-pin')).toHaveAccessibleName('Public find')
  expect(await scene.innerHTML()).not.toMatch(/GM_SECRET|Hidden loot/)
  await viewer.screenshot({ path: info.outputPath('woodland.png') })
})

test('the public stage projects a hex grid and keeps odd rows registered without a Desk view switch', async ({
  page,
  context,
}, info) => {
  await enableGmAccount(context)
  const table = initialGmTable()
  table.heroes = party()
  const board = table.sessions[0].encounters[0]
  Object.assign(board, { columns: 12, rows: 9, heroIds: [1], grid: { mode: 'hex', hexKm: 1 } })
  const placed = gmPlaceSizedParticipant(board, { type: 'hero', id: 1 }, { x: 2, y: 3 })
  table.sessions[0].encounters[0] = placed
  await context.addInitScript(
    ([k, v]) => {
      if (location.hash === '#gm') localStorage.setItem(k, v)
    },
    [gmStorageKey, gmBackup(table)],
  )
  await page.goto('/#gm')
  const opened = context.waitForEvent('page')
  await button(page, 'Exibir aos jogadores').click()
  const pub = await opened
  const grid = pub.locator('.gm-public-map')
  await expect(grid).toHaveAttribute('data-diorama', 'true')
  const hexStage = 'canvas[data-battlefield=ready][data-board=hex]'
  await expect(page.locator(hexStage)).toBeVisible()
  await expect(grid.locator(hexStage)).toBeVisible()
  const marker = grid.locator('[data-token="' + placed.tokens[0].id + '"]')
  await expect(grid.locator(hexStage)).toHaveAttribute('data-actor-ids', String(placed.tokens[0].id))
  await expect(marker).toHaveAttribute('data-world-actor', 'true')
  const bounds = (await grid.boundingBox())!
  const rect = (await marker.boundingBox())!
  const cell = bounds.width / 12.5
  expect((rect.x + rect.width / 2 - bounds.x) / cell).toBeCloseTo(3, 1)
  expect((rect.y + rect.height / 2 - bounds.y) / cell).toBeCloseTo(
    (1 / Math.sqrt(3) + (3 * Math.sqrt(3)) / 2) * 0.58,
    1,
  )
  await button(pub, 'Inspecionar mapa').click()
  await pub.mouse.click(rect.x + rect.width / 2, rect.y + rect.height / 2)
  await expect(marker).toHaveAttribute('data-map-inspected', 'true')
  await pub.screenshot({ path: info.outputPath('hex.png') })
})

test('legacy track ends stay aligned on the Desk and public map through zoom changes', async ({ page, context }, info) => {
  await enableGmAccount(context)
  const table = initialGmTable()
  const board = generateGmTacticalDraft(
    {
      mode: 'geometry',
      layout: { environment: 'railStation' },
      heroes: [],
      seed: 32,
      size: 'medium',
      distance: 'standard',
    },
    gmAreaCoverage,
  ).board!
  table.sessions[0].encounters[0] = board
  await context.addInitScript(
    ([key, data]) => {
      if (location.hash === '#gm') localStorage.setItem(key, data)
    },
    [gmStorageKey, gmBackup(table)],
  )
  await page.setViewportSize({ width: 1490, height: 1090 })
  await page.goto('/?battlefield=legacy#gm')
  await button(page, 'Diorama').click()
  const opened = context.waitForEvent('page')
  await button(page, 'Exibir aos jogadores').click()
  const viewer = await opened
  const ends = board.tokens.filter(
    (t) => (t.scenery === 'tracks' || t.scenery === 'engine') && (t.x === 0 || t.x + (t.width ?? 1) === board.columns),
  )
  expect(ends.length).toBeGreaterThanOrEqual(2)
  for (const window of [page, viewer]) {
    const grid = window.locator('.gm-grid')
    const rails = grid.locator('.gm-surroundings [data-rail]')
    await expect(rails).toHaveCount(ends.length)
    for (let i = 0; i < 3; i++) {
      if (i) await button(window, window === viewer ? 'Aumentar zoom' : 'Diminuir zoom').click()
      for (const [index, token] of ends.entries()) {
        const track = grid.locator('[data-token="' + token.id + '"] .gm-deck')
        const rail = rails.nth(index)
        await expect(rail).toHaveAttribute('data-rail', String(token.y))
        const ref = await track.boundingBox(),
          edge = await rail.boundingBox()
        expect(Math.abs(ref!.y - edge!.y)).toBeLessThan(0.5)
        expect(Math.abs(ref!.height - edge!.height)).toBeLessThan(0.5)
      }
    }
    await window
      .locator(window === viewer ? '.gm-public-viewport' : '.gm-map-scroll')
      .screenshot({ path: info.outputPath(window === viewer ? 'player-station.png' : 'desk-station.png') })
  }
})
