import { expect, test, type Locator } from '@playwright/test'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { gmSharedSheetContext } from '@vagabond/domain/gm-hero-combat'
import { gmBackup, gmHeroAppearance, gmStorageKey, initialGmTable, newEncounter } from '@vagabond/domain/gm-table'
import {
  gmPresentationChannel,
  initialGmPresentationSettings,
  projectGmScene,
} from '@vagabond/domain/gm-presentation'
import { advancedPlayClass } from '../fixtures/class-play'
import { selectChoice } from './selection'

function party() {
  const table = initialGmTable()
  const board = newEncounter(1, 'Pátio')
  table.sessions[0].encounters = [board]
  board.columns = 13
  board.rows = 8
  board.surface = 'stone'
  const choices: Decisions = {
    ...advancedPlayClass('barbarian', 1),
    name: 'Íris',
    ancestry: 'harpy',
    gender: 'feminine',
    ancestryCastSkill: 'performance',
    resistance: '',
    purchases: [{ id: 'handaxe', quantity: 2 }],
    weapons: [
      { item: 'handaxe', copy: 1, grip: '1h', hand: 'left' },
      { item: 'handaxe', copy: 2, grip: '1h', hand: 'right' },
    ],
    tracking: { concentration: ['ability-harpy-flight'] },
  }
  const sheet = deriveCharacter(choices)
  const { combat } = gmSharedSheetContext(sheet, choices.tracking, choices)
  expect(combat.sprite).toMatchObject({ left: 'axe', right: 'axe' })
  expect(combat.modes).toContain('fly')
  table.heroes = []
  for (const [i, facing] of (['west', 'east'] as const).entries()) {
    for (const [j, movementMode] of (['walk', 'fly'] as const).entries()) {
      for (const [k, item] of (
        [{}, { left: 'axe', right: 'axe' }, { right: 'bow', both: true }] as const
      ).entries()) {
        const id = 6 * j + 3 * i + k + 1
        table.heroes.push({
          id,
          name: 'Íris ' + id,
          ancestry: 'Harpia',
          heroClass: 'Bárbaro',
          speed: 10,
          conditions: [],
          level: 1,
          hp: 8,
          maxHp: 8,
          armor: 0,
          saves: { fortitude: 12, reflex: 13, will: 15 },
          notes: '',
          archived: false,
          ...gmHeroAppearance(),
          combat: { ...combat, sprite: { ancestry: 'harpy', gender: 'feminine', ...item } },
        })
        board.heroIds.push(id)
        board.tokens.push({
          id,
          heroId: id,
          x: 1 + 2 * (i * 3 + k),
          y: 2 + j * 3,
          facing,
          movementMode,
          name: '',
          kind: 'hero',
          color: 'blue',
          symbol: 'initials',
          publication: { visible: true },
        })
      }
    }
  }
  return { table, board, choices }
}

const image = (el: Locator) => el.evaluate((c: HTMLCanvasElement) => c.toDataURL())

test('Harpy editor is landed while a focused Play Sheet is airborne', async ({ page }, info) => {
  const { choices } = party()
  await page.setViewportSize({ width: 1400, height: 940 })
  await page.addInitScript(
    (c) => localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices: c })),
    choices
  )
  await page.goto('/mesa-local/ficha')
  await page.locator('.character-portrait-button').click()
  await page.getByRole('button', { name: 'Editar miniatura' }).click()
  const preview = page.locator('.look-preview canvas')
  await expect(preview).toBeVisible()
  await expect(preview).not.toHaveAttribute('data-flight')
  const west = await image(preview)
  const stage = page.locator('.look-stage')
  await stage.screenshot({ path: info.outputPath('editor-west.png') })
  await page.getByRole('button', { name: 'Inverter prévia' }).click()
  await expect.poll(() => image(preview)).not.toBe(west)
  await stage.screenshot({ path: info.outputPath('editor-east.png') })
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Jogar', exact: true }).click()
  const portrait = page.locator('.character-portrait-display')
  const canvas = portrait.locator('canvas.pixel-sprite')
  await expect(canvas).toHaveAttribute('data-flight', 'true')
  await canvas.screenshot({ path: info.outputPath('air.png') })
  await page.getByRole('button', { name: /Encerrar concentração em Voo de Harpia/i }).click()
  await expect(canvas).not.toHaveAttribute('data-flight')
  expect((await image(canvas)) === west).toBe(true)
  await canvas.screenshot({ path: info.outputPath('ground.png') })
})

test('GM and audience follow the Harpy movement selector even when hands change', async ({
  page,
  context,
}, info) => {
  test.setTimeout(120000)
  const { table } = party()
  await page.setViewportSize({ width: 1680, height: 1050 })
  await page.addInitScript(
    ([k, v]) => {
      localStorage.setItem(k, v)
      localStorage.setItem(
        'vagabond-gm-map-labels',
        JSON.stringify({ health: false, names: false, conditions: false })
      )
    },
    [gmStorageKey, gmBackup(table)]
  )
  await page.goto('/mesa-local/gm')
  await page.getByRole('button', { name: 'Diorama', exact: true }).first().click()
  const map = page.locator('.gm-grid').first()
  await expect(map.locator('canvas.pixel-sprite')).toHaveCount(12)
  const next = context.waitForEvent('page')
  await page.getByRole('button', { name: 'Exibir aos jogadores' }).click()
  const audience = await next
  await audience.setViewportSize({ width: 1200, height: 840 })
  const projection = audience.locator('.gm-public-map')
  for (const [name, grid] of [
    ['gm', map],
    ['audience', projection],
  ] as const) {
    await expect(grid.locator('canvas.pixel-sprite[data-flight]')).toHaveCount(6)
    await expect(grid.locator('[data-airborne] canvas.pixel-sprite[data-flight]')).toHaveCount(6)
    await grid.screenshot({ path: info.outputPath(name + '.png'), animations: 'disabled' })
  }
  const actor = (grid: Locator, id: number) => grid.locator('[data-token="' + id + '"] canvas.pixel-sprite')
  for (let id = 1; id <= 12; id++)
    expect((await image(actor(map, id))) === (await image(actor(projection, id))), String(id)).toBe(true)
  const hero = map.locator('[data-token="2"]')
  await hero.click()
  const toggle = page.locator('.gm-movement-panel > summary').first()
  await toggle.click()
  const selector = page.getByRole('combobox', { name: 'Tipo de movimento' })
  await selectChoice(selector, 'fly')
  for (const grid of [map, projection]) {
    await expect(actor(grid, 2)).toHaveAttribute('data-flight', 'true')
    expect((await image(actor(grid, 2))) === (await image(actor(grid, 8)))).toBe(true)
  }
  await page.getByRole('button', { name: 'Equipar', exact: true }).first().click()
  const kit = page.locator('.gm-kit')
  await expect(kit.locator('canvas.pixel-sprite')).toHaveAttribute('data-flight', 'true')
  await kit.getByLabel('Mão direita').selectOption('')
  await kit.getByLabel('Mão esquerda').selectOption('')
  await kit.getByRole('button', { name: 'Aplicar na mesa' }).click()
  for (const grid of [map, projection]) {
    await expect.poll(async () => (await image(actor(grid, 2))) === (await image(actor(grid, 7)))).toBe(true)
    await expect(actor(grid, 2)).toHaveAttribute('data-flight', 'true')
  }
  if (!(await selector.isVisible())) await toggle.click()
  await selectChoice(selector, 'walk')
  for (const grid of [map, projection]) {
    await expect(actor(grid, 2)).not.toHaveAttribute('data-flight')
    expect((await image(actor(grid, 2))) === (await image(actor(grid, 1)))).toBe(true)
  }
})

test('Harpy fists, both axe hands and bow remain airborne during an attack and return to idle', async ({
  page,
}, info) => {
  const { table, board } = party()
  board.tokens.push({
    id: 99,
    kind: 'npc',
    symbol: 'skull',
    name: '',
    color: 'red',
    x: 6,
    y: 0,
    publication: { visible: true },
  })
  const scene = projectGmScene(
    { encounter: board, heroes: table.heroes },
    { ...initialGmPresentationSettings, names: false, heroHealth: false, healthBars: false },
    'pt'
  )
  const key = 'e'.repeat(24)
  await page.setViewportSize({ width: 1200, height: 840 })
  await page.addInitScript((k) => {
    window.name = 'vagabond-player-view-' + k
  }, key)
  await page.goto('/gm-apresentacao')
  const grid = page.locator('.gm-public-map')
  const send = async (batch: object[]) =>
    page.evaluate(
      ([k, events]) => {
        const bc = new BroadcastChannel(k)
        for (const payload of events) bc.postMessage(payload)
        bc.close()
      },
      [gmPresentationChannel(key), batch] as const
    )
  await expect(async () => {
    await send([{ type: 'scene', scene, revision: 1 }])
    await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(12, { timeout: 500 })
  }).toPass({ timeout: 30000 })
  await page.waitForTimeout(330)
  const snapshot = () =>
    grid
      .locator('canvas.pixel-sprite')
      .evaluateAll((nodes) => nodes.map((el) => (el as HTMLCanvasElement).toDataURL()))
  const original = await snapshot()
  await grid.screenshot({ path: info.outputPath('idle.png') })
  const start = new Date('2026-01-02T03:04:05')
  await page.clock.install({ time: start })
  await page.clock.pauseAt(new Date(start.getTime() + 1000))
  await send(
    table.heroes.map(({ id }, index) => ({
      type: 'impact',
      revision: 1,
      sequence: index + 1,
      attacker: id,
      targets: [99],
      result: 'damage',
      damageType: 'slash',
      gesture: ['bow', 'fist', 'swing'][id % 3],
      hand: id === 2 || id === 8 ? 'left' : 'right',
    }))
  )
  await expect(grid.locator('.gm-impact[data-attacker="12"]')).toHaveCount(1)
  await page.clock.runFor(120)
  await expect(grid.locator('[data-gesture]')).toHaveCount(12)
  await expect(grid.locator('[data-airborne] .gm-gesture-arm')).toHaveCount(6)
  await grid.screenshot({ path: info.outputPath('contact.png') })
  await page.clock.runFor(350)
  await expect(grid.locator('[data-gesture]')).toHaveCount(0)
  expect(await snapshot()).toEqual(original)
  await page.clock.resume()
})
