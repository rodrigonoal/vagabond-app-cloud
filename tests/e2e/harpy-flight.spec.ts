import { expect, test } from '@playwright/test'
import { enableGmAccount } from './account-navigation'
import { presentationFixture } from '../fixtures/gm-presentation'
import { initialDecisions, type Decisions } from '../../packages/domain/src/choices'
import { catalog } from '../../packages/domain/src/appearance'
import { deriveCharacter } from '../../packages/domain/src/character'
import { gmBackup, gmStorageKey, initialGmTable } from '../../packages/domain/src/gm-table'
import { gmHeroCombat } from '../../packages/domain/src/gm-hero-combat'

function harpy(gender: 'masculine' | 'feminine', planted: boolean): Decisions {
  const identity = { ancestry: 'harpy', gender } as const
  return {
    ...initialDecisions,
    ...identity,
    heroClass: 'hunter',
    appearance: { ...catalog(identity).defaults, outfit: 'laurewind' },
    purchases: [{ id: 'longsword', quantity: 1 }],
    weapons: planted ? [{ item: 'longsword', copy: 1, hand: 'right', grip: '1h' }] : [],
  }
}

test('Harpy flight keeps the same portrait scale in a narrow and a wide editor', async ({ page }, info) => {
  await page.goto('/#ficha')
  const heights: number[] = []
  for (const planted of [false, true]) {
    await page.evaluate(
      (choices) => localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices })),
      harpy('masculine', planted)
    )
    await page.setViewportSize({ width: 1440, height: 980 })
    await page.reload()
    await page.getByRole('button', { name: /^(Adicionar|Editar) retrato$/ }).click()
    await page.getByRole('button', { name: 'Editar miniatura' }).click()
    const editor = page.locator('.look-editor')
    const preview = editor.locator('.look-stage canvas')
    await expect(preview).toBeVisible()
    for (const [i, viewport] of [
      { width: 1440, height: 980 },
      { width: 390, height: 844 },
      { width: 320, height: 680 },
    ].entries()) {
      await page.setViewportSize(viewport)
      await editor.screenshot({
        animations: 'disabled',
        path: info.outputPath('editor-' + i + '-' + Number(planted) + '.png'),
      })
      if (i === 0) {
        await editor.getByRole('tab', { name: 'Roupa', exact: true }).click()
        await editor.screenshot({
          animations: 'disabled',
          path: info.outputPath('outfits-' + Number(planted) + '.png'),
        })
        await editor.getByRole('tab', { name: 'Cabeça', exact: true }).click()
      }
      const box = await preview.boundingBox()
      const parent = await editor.locator('.look-stage').boundingBox()
      expect(box!.x).toBeGreaterThanOrEqual(parent!.x - 1)
      expect(box!.x + box!.width).toBeLessThanOrEqual(parent!.x + parent!.width + 1)
      expect(box!.height).toBeLessThanOrEqual(parent!.height + 1)
      if (!planted) heights.push(box!.height)
      else expect(Math.abs(box!.height - heights[i])).toBeLessThan(1)
      expect(await preview.evaluate((c: HTMLCanvasElement) => c.width)).toBe(planted ? 96 : 120)
    }
  }
})

test('wingtips can cross the grid without intercepting the next token', async ({ page, context }, info) => {
  await enableGmAccount(context)
  await page.setViewportSize({ width: 1610, height: 1160 })
  const table = initialGmTable()
  const board = table.sessions[0].encounters[0]
  const { hero, creature } = presentationFixture()
  table.heroes = []
  board.heroIds = []
  board.tokens = []
  board.enemies = []
  board.columns = 11
  board.rows = 8
  for (const [row, gender] of (['masculine', 'feminine'] as const).entries()) {
    for (const [column, facing] of (['west', 'east'] as const).entries()) {
      const x = 2 + column * 5,
        y = 2 + row * 3
      for (const planted of [false, true]) {
        const id = table.heroes.length + 1
        const combat = gmHeroCombat(deriveCharacter(harpy(gender, planted)))
        table.heroes.push({ ...hero, id, name: 'Harpy ' + id, ancestry: 'harpy', conditions: [], combat })
        board.heroIds.push(id)
        board.tokens.push({
          id,
          heroId: id,
          kind: 'hero',
          name: '',
          color: 'blue',
          symbol: 'initials',
          x: x + Number(planted),
          y,
          facing,
        })
      }
      const id = 21 + board.enemies.length
      board.enemies.push({ ...creature, id, name: '', conditions: [], profileId: 'goblin' })
      board.tokens.push({
        id,
        enemyId: id,
        kind: 'enemy',
        color: 'red',
        name: '',
        symbol: 'skull',
        x: x - 1,
        y,
        facing,
        publication: { visible: true },
      })
    }
  }
  await page.addInitScript(
    ({ key, value }) => {
      localStorage.setItem(key, value)
      localStorage.setItem(
        'vagabond-gm-map-labels',
        JSON.stringify({ health: false, conditions: false, names: false })
      )
      localStorage.setItem(
        'vagabond-gm-presentation-settings',
        JSON.stringify({ names: false, heroHealth: false, healthBars: false })
      )
    },
    { key: gmStorageKey, value: gmBackup(table) }
  )
  await page.goto('/#gm')
  const grid = page.locator('.gm-grid')
  await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(12)
  await page
    .getByRole('button', { name: 'Restaurar zoom', exact: true })
    .first()
    .evaluate((el: HTMLElement) => el.click())
  const opening = context.waitForEvent('page')
  await page.getByRole('button', { name: 'Exibir aos jogadores', exact: true }).click()
  const audience = await opening
  for (const mode of ['tactical', 'diorama']) {
    if (mode === 'diorama') await page.getByRole('button', { name: 'Diorama', exact: true }).click()
    for (const display of [page, audience]) {
      const area = display.locator('.gm-grid')
      await expect(area.locator('canvas.pixel-sprite')).toHaveCount(12)
      if (mode === 'diorama') await expect(area).toHaveAttribute('data-diorama', /.*/)
      await area.screenshot({
        path: info.outputPath(mode + (display === page ? '-gm' : '-audience') + '.png'),
      })
      const metrics = await area.evaluate((element) => {
        const measure = (id: number) => {
          const marker = element.querySelector<HTMLElement>('[data-token="' + id + '"]')!
          const sprite = marker.querySelector('canvas')!
          const cell = marker.getBoundingClientRect(),
            box = sprite.getBoundingClientRect()
          const shadow = getComputedStyle(marker, '::before')
          return {
            width: cell.width,
            height: cell.height,
            w: box.width,
            h: box.height,
            pixels: sprite.width,
            center: box.x + box.width / 2 - cell.x - cell.width / 2,
            bottom: box.bottom - cell.bottom,
            pointer: getComputedStyle(sprite).pointerEvents,
            shadow: [shadow.width, shadow.height, shadow.top],
          }
        }
        return [1, 3, 5, 7].map((id) => [measure(id), measure(id + 1)])
      })
      for (const [f, g] of metrics) {
        expect([f.pixels, g.pixels]).toEqual([120, 96])
        expect(f.width).toBeCloseTo(g.width, 1)
        expect(f.height).toBeCloseTo(g.height, 1)
        expect(f.w).toBeGreaterThan(f.width)
        expect(f.w / f.pixels).toBeCloseTo(g.w / g.pixels, 2)
        expect(f.h).toBeCloseTo(g.h, 1)
        expect(f.bottom).toBeCloseTo(g.bottom, 1)
        expect(Math.abs(f.center)).toBeLessThan(1)
        expect(f.pointer).toBe('none')
        expect(f.shadow).toEqual(g.shadow)
      }
    }
    const token = (id: number) => grid.locator('.gm-marker[data-token="' + id + '"]')
    await page.bringToFront()
    for (const id of [1, 21, 2]) {
      const marker = token(id)
      const box = await marker.boundingBox()
      const x = id === 21 ? box!.width - 3 : id === 2 ? 3 : box!.width / 2
      await page.mouse.click(box!.x + x, box!.y + box!.height / 2)
      await expect(marker).toHaveAttribute('aria-pressed', 'true')
    }
    await page.keyboard.press('Escape')
  }
})
