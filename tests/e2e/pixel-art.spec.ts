import { chooseCatalog } from './catalog'
import { gmCreatureFootprint } from '../../packages/domain/src/gm-size'
import { presentationFixture } from '../fixtures/gm-presentation'
import { buyer } from '../fixtures/purchases'
import { expect, test } from '@playwright/test'
import type { Locator } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { gmBackup, gmHeroAppearance, gmStorageKey, initialGmTable } from '../../packages/domain/src/gm-table'
import { gmParseFootprint } from '../../packages/domain/src/gm-footprint'
import { initialDecisions } from '../../packages/domain/src/choices'
import { deriveCharacter } from '../../packages/domain/src/character'
import { gmHeroCombat } from '../../packages/domain/src/gm-hero-combat'
import { normalizeAppearance } from '../../packages/domain/src/appearance'
import { readCharacterBackup } from '../../packages/domain/src/backup'
import { enableGmAccount } from './account-navigation'
import { downloadCharacter, openSheetFiles } from './export'

const raster = (locator: Locator) => locator.evaluate((element: HTMLCanvasElement) => element.toDataURL())
function party() {
  const table = initialGmTable()
  const encounter = table.sessions[0].encounters[0]
  encounter.enemies = [
    'goblin',
    'skeleton',
    'wolf',
    'bat',
    'dragon-young',
    'spider-giant',
    'bandit',
    'alligator-crocodile-giant',
    'alligator-crocodile',
  ].map((profileId, i) => ({
    id: i + 1,
    name: profileId,
    profileId,
    hp: 3,
    maxHp: 5,
    armor: 0,
    morale: 8,
    attacks: '',
    conditions: [],
  }))
  encounter.tokens = encounter.enemies.map(({ id }) => ({
    id,
    enemyId: id,
    x: id + Number(id > 5),
    y: 4,
    name: '',
    kind: 'enemy',
    symbol: 'skull',
    color: 'red',
    ...(id === 5 && { width: 2, height: 2 }),
    ...(id === 8 && { x: 2, y: 6, facing: 'east', ...gmParseFootprint('####\n####', 8, 20, 'elongated') }),
    ...(id === 9 && { x: 7, y: 6, facing: 'east', ...gmParseFootprint('##', 2, 20, 'elongated') }),
  }))
  table.heroes = ['barbarian', 'rogue', 'hunter', 'luminary', 'sorcerer'].map((heroClass, index) => {
    const ancestry = ['elf', 'orc', 'lepus', 'dwarf', 'draken'][index]
    const item = ['staff', 'longbow', 'dagger', 'battleaxe', 'longsword'][index]
    const sheet = deriveCharacter({
      ...initialDecisions,
      heroClass,
      ancestry,
      gender: index % 2 ? 'masculine' : 'feminine',
      appearance: normalizeAppearance(
        { ancestry },
        {
          outfit: ['robe', 'court', 'mantle', 'vest', 'scarf'][index],
          fabric: ['plum', 'rose', 'teal', 'sun', 'indigo'][index],
        }
      ),
      purchases: [
        { id: item, quantity: 1 },
        { id: 'shield', quantity: 1 },
      ],
      weapons: [
        { item, copy: 1, grip: index < 2 ? '2h' : '1h', hand: 'right' },
        ...(index === 4 ? [{ item: 'shield', copy: 1, grip: '1h' as const, hand: 'left' as const }] : []),
      ],
    })
    expect(sheet.sprite.right).toBeTruthy()
    return {
      id: index + 10,
      name: ['Ada', 'Sol', 'Pip', 'Rui', 'Kit'][index],
      ancestry,
      heroClass,
      notes: '',
      archived: false,
      hp: 6,
      maxHp: 8,
      armor: 1,
      level: 1,
      speed: 12,
      saves: { fortitude: 12, reflex: 13, will: 15 },
      conditions: [],
      ...gmHeroAppearance(),
      color: 'blue' as const,
      combat: gmHeroCombat(sheet),
    }
  })
  encounter.heroIds = table.heroes.map((h) => h.id)
  for (const hero of table.heroes)
    encounter.tokens.push({
      id: hero.id,
      heroId: hero.id,
      x: hero.id - 9,
      y: 3,
      name: '',
      kind: 'hero',
      symbol: hero.symbol,
      color: hero.color,
    })
  return table
}
test('pixel art encounter', async ({ page, context }, info) => {
  await enableGmAccount(context)
  const table = party()
  await page.addInitScript(
    ({ key, content }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, content)
      localStorage.setItem('vagabond-gm-map-labels', JSON.stringify({ sprites: false }))
    },
    { key: gmStorageKey, content: gmBackup(table) }
  )
  await page.setViewportSize({ width: 1440, height: 940 })
  await page.goto('/#gm')
  const grid = page.locator('.gm-grid')
  await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(14, { timeout: 15000 })
  const giant = grid.locator('[data-token="8"] canvas')
  await expect(giant).toHaveAttribute('data-art', 'alligator-crocodile-giant')
  expect(await giant.evaluate((c: HTMLCanvasElement) => c.width > 400 && c.width > 2 * c.height)).toBe(true)
  expect(await raster(giant)).not.toEqual(await raster(grid.locator('[data-token="9"] canvas')))
  const heroes = grid.locator('[data-kind=hero] canvas')
  expect(
    new Set(await heroes.evaluateAll((els: HTMLCanvasElement[]) => els.map((el) => el.toDataURL()))).size
  ).toBe(5)
  await grid.screenshot({ path: info.outputPath('grid.png') })
  await grid.locator('[data-token="10"]').click()
  const marker = grid.locator('[data-token="10"]')
  const canvas = marker.locator('canvas')
  const west = await raster(canvas)
  const east = await canvas.evaluate((source: HTMLCanvasElement) => {
    const dest = document.createElement('canvas')
    dest.width = source.width
    dest.height = source.height
    const ctx = dest.getContext('2d')!
    ctx.translate(source.width, 0)
    ctx.scale(-1, 1)
    ctx.drawImage(source, 0, 0)
    return dest.toDataURL()
  })
  expect(east).not.toEqual(west)
  const label = await marker.textContent()
  for (const direction of ['east', 'south', 'west', 'north']) {
    await page.locator('.gm-map-orientation:visible button').last().click()
    await expect(marker).toHaveAttribute('data-facing', direction)
    await expect.poll(() => raster(canvas)).toBe(direction === 'east' || direction === 'south' ? east : west)
    expect(await marker.textContent()).toEqual(label)
    await expect(marker).toHaveAttribute('data-x', '1')
    await expect(marker).toHaveAttribute('data-y', '3')
  }
  const labels = page.locator('.gm-map-label-options:visible').first()
  await labels.locator('summary').click()
  await expect(labels.getByLabel('Pixel art')).toHaveCount(0)
  const art = await grid.locator('.gm-marker:has(> canvas)').evaluateAll((buttons) =>
    buttons.map((button) => {
      const sprite = button.querySelector('canvas')!
      const rect = sprite.getBoundingClientRect()
      const cells = [...button.querySelectorAll('.gm-footprint-cell')]
      return {
        transparent:
          getComputedStyle(button).backgroundColor === 'rgba(0, 0, 0, 0)' &&
          getComputedStyle(button).borderWidth === '0px',
        ratioError: Math.abs(rect.width - (rect.height * sprite.width) / sprite.height),
        cells: cells.every((cell) => getComputedStyle(cell, '::before').content === 'none'),
      }
    })
  )
  expect(art).toHaveLength(14)
  expect(art.every((x) => x.transparent && x.cells && x.ratioError < 0.1)).toBe(true)
  await page.reload()
  await expect(grid.locator('[data-token="10"]')).toHaveAttribute('data-x', '1')
  await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(14)
})

test('pixel art tracks both hands and restores the original on mobile', async ({ page }, info) => {
  const choices = {
    ...buyer,
    appearance: normalizeAppearance(buyer, { outfit: 'robe', fabric: 'rose' }),
    purchases: [{ id: 'dagger', quantity: 1 }],
    tracking: { hp: 3 },
  }
  await page.addInitScript((state) => {
    localStorage.setItem('vagabond-color-mode', 'dark')
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices: state }))
  }, choices)
  await page.setViewportSize({ width: 390, height: 850 })
  await page.goto('/#ficha')
  const sprite = page.locator('.character-name-line canvas')
  const original = await raster(sprite)
  const inventory = page.locator('#equipamento-jogo')
  await inventory.locator('summary').first().click()
  const left = inventory.getByRole('checkbox', { name: 'Equipar · Adaga · Mão esquerda' })
  const right = inventory.getByRole('checkbox', { name: 'Equipar · Adaga · Mão direita' })
  await left.check()
  const equipped = await raster(sprite)
  expect(equipped).not.toBe(original)
  await right.check()
  expect(await raster(sprite)).not.toBe(equipped)
  await page.locator('.character-heading-play').screenshot({ path: info.outputPath('mobile-gear.png') })
  await right.uncheck()
  expect(await raster(sprite)).toBe(original)
})

test('legacy import through customization, export and GM snapshot', async ({ page, context }, info) => {
  await enableGmAccount(context)
  await page.goto('/#ficha')
  await openSheetFiles(page)
  await page.getByRole('button', { name: 'Importar ficha', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Importar Ficha' })
  await dialog.getByLabel('Arquivo JSON da ficha').setInputFiles('docs/example-hazel.json')
  await dialog.getByRole('button', { name: 'Confirmar importação' }).click()
  const play = page.locator('.character-name-line canvas')
  const original = await raster(play)
  const draft = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices)
  expect((await draft()).appearance).toBeUndefined()
  await page.locator('.sheet-mode').getByText('Editar').click()
  const editor = page.locator('.look-editor')
  await editor.locator('summary').click()
  await editor.getByRole('group', { name: 'Cor do cabelo' }).getByTitle('Jade').click()
  await editor.getByTitle('Túnica').click()
  for (const name of ['Tranças', 'Cheia', 'Jade', 'Túnica'])
    await expect(editor.getByTitle(name, { exact: true })).toHaveAttribute('aria-pressed', 'true')
  const saved = await raster(editor.locator('summary canvas'))
  expect(saved).not.toEqual(original)
  await page.setViewportSize({ width: 1440, height: 1200 })
  await editor.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await editor.screenshot({ path: info.outputPath('editor.png') })
  await page.setViewportSize({ width: 390, height: 850 })
  await editor.screenshot({ path: info.outputPath('mobile.png') })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  await page.locator('.sheet-mode').getByText(/Jogar/i).click()
  const save = page.getByRole('dialog', { name: /Salvar alterações/i })
  await save.getByRole('button', { name: /Salvar/ }).click()
  await expect(play).toBeVisible()
  await page.reload()
  expect(await raster(play)).toBe(saved)
  await page.setViewportSize({ width: 1440, height: 940 })
  await page.locator('.character-heading-play').screenshot({ path: info.outputPath('play.png') })
  const file = await downloadCharacter(page)
  const imported = readCharacterBackup(await readFile(await file.path(), 'utf8'))
  if (!('backup' in imported)) throw Error(JSON.stringify(imported))
  const table = party()
  table.heroes[0].combat = gmHeroCombat(imported.backup.character)
  await page.evaluate(({ key, value }) => localStorage.setItem(key, value), {
    key: gmStorageKey,
    value: gmBackup(table),
  })
  await page.setViewportSize({ width: 1440, height: 940 })
  await page.goto('/#gm')
  expect(await raster(page.locator('.gm-marker[data-token="10"] canvas'))).toBe(saved)
})

test('pixel art editor applies base compatibility and keeps compatible fields', async ({ page }, info) => {
  await page.goto('/#ficha')
  await chooseCatalog(page, 'ancestry', 'human')
  const editor = page.locator('.look-editor')
  await editor.locator('summary').click()
  const beard = editor.getByRole('group', { name: 'Barba', exact: true })
  await beard.getByTitle('Cheia').click()
  await editor.getByTitle('Casaco').click()
  await editor.getByTitle('Curto').click()
  await page.locator('.gender-choice').getByText('Feminino').click()
  await expect(beard).toHaveCount(0)
  await chooseCatalog(page, 'ancestry', 'elf')
  await expect(beard).toHaveCount(0)
  for (const name of ['Casaco', 'Curto'])
    await expect(editor.getByTitle(name)).toHaveAttribute('aria-pressed', 'true')
  await page.setViewportSize({ width: 390, height: 850 })
  await editor.evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }))
  await page.screenshot({ path: info.outputPath('elf-mobile.png') })
  await page.locator('.gender-choice').getByText('Masculino').click()
  await chooseCatalog(page, 'ancestry', 'human')
  await expect(beard.getByTitle('Sem barba')).toHaveAttribute('aria-pressed', 'true')
  await chooseCatalog(page, 'ancestry', 'golem')
  await expect(beard).toHaveCount(0)
  await expect(editor.getByRole('group', { name: /cabelo/i })).toHaveCount(0)
  await editor.getByText('Sortear').click()
  await expect(editor.getByRole('group', { name: 'Material' })).toBeVisible()
  await expect(editor.getByRole('group', { name: /cabelo/i })).toHaveCount(0)
})

test('Draken horn and tail swatches independently update the miniature', async ({ page }, info) => {
  await page.goto('/#ficha')
  await chooseCatalog(page, 'ancestry', 'draken')
  const editor = page.locator('.look-editor')
  await editor.locator('summary').click()
  const preview = editor.locator('summary canvas')
  const original = await raster(preview)
  const horns = editor.getByRole('group', { name: 'Cor dos chifres' })
  const tail = editor.getByRole('group', { name: 'Cor da cauda' })
  await horns.getByTitle('Ameixa').click()
  const tinted = await raster(preview)
  expect(tinted).not.toEqual(original)
  await tail.getByTitle('Gelo').click()
  expect(await raster(preview)).not.toEqual(tinted)
  await expect(horns.getByTitle('Ameixa')).toHaveAttribute('aria-pressed', 'true')
  await page.setViewportSize({ width: 1440, height: 1280 })
  await editor.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await editor.screenshot({ path: info.outputPath('draken.png') })
  await tail.getByTitle('Elemento').click()
  expect(await raster(preview)).toEqual(tinted)
  await editor.getByRole('button', { name: 'Restaurar padrão' }).click()
  expect(await raster(preview)).toEqual(original)
})

test('transparent miniature hit areas still select and drag a group', async ({ page, context }, info) => {
  await enableGmAccount(context)
  const table = party()
  const encounter = table.sessions[0].encounters[0]
  delete encounter.enemies[6].profileId
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
    key: gmStorageKey,
    value: gmBackup(table),
  })
  await page.setViewportSize({ width: 1440, height: 940 })
  await page.goto('/#gm')
  const grid = page.locator('.gm-grid')
  const marker = (id: number) => grid.locator('[data-token="' + id + '"]')
  await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(13, { timeout: 15000 })
  await expect(marker(7).locator('canvas')).toHaveCount(0)
  expect(await marker(7).evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)')
  await marker(10).click({ position: { x: 2, y: 2 } })
  await marker(11).click({ modifiers: ['Shift'], position: { x: 2, y: 2 } })
  for (const id of [10, 11]) await expect(marker(id)).toHaveAttribute('aria-pressed', 'true')
  await grid.screenshot({ path: info.outputPath('group.png') })
  const box = (await marker(10).boundingBox())!
  await page.mouse.move(box.x + 3, box.y + 3)
  await page.mouse.down()
  await page.mouse.move(box.x + 3, box.y + 3 - box.height, { steps: 10 })
  await page.mouse.up()
  for (const id of [10, 11]) await expect(marker(id)).toHaveAttribute('data-y', '2')
  await expect(marker(12)).toHaveAttribute('data-y', '3')
  await expect(marker(8).locator('.gm-footprint-cell')).toHaveCount(8)
  await marker(8)
    .locator('.gm-footprint-cell')
    .first()
    .click({ position: { x: 2, y: 2 } })
  await expect(marker(8)).toHaveAttribute('aria-pressed', 'true')
  await grid.screenshot({ path: info.outputPath('footprint.png') })
})

for (const theme of ['light', 'dark'])
  test('mixed miniatures on terrain ' + theme, async ({ page, context }, info) => {
    await enableGmAccount(context)
    const table = party()
    const map = table.sessions[0].encounters[0]
    const positions = [
      [6, 3],
      [7, 4],
      [8, 4],
      [9, 4],
      [6, 1],
      [9, 2],
      [5, 4],
      [1, 5],
      [6, 6],
    ]
    for (const [i, enemy] of map.enemies.entries()) {
      const [x, y] = positions[i]
      const profileId = enemy.profileId!
      enemy.name = [
        'Goblin',
        'Ossos',
        'Lobo',
        'Morcego',
        'Dragão jovem',
        'Aranha',
        'Bandido',
        'Crocodilo Gigante',
        'Crocodilo',
      ][i]
      map.tokens[i] = {
        ...map.tokens[i],
        ...gmCreatureFootprint({ profileId }),
        x,
        y,
        facing: i % 2 ? 'east' : 'west',
      }
    }
    map.enemies[0].conditions = ['burning']
    table.heroes[2].conditions = ['prone']
    map.tokens.push({
      id: 15,
      kind: 'object',
      name: '',
      symbol: 'wall',
      color: 'ink',
      terrain: 'wall',
      x: 0,
      y: 2,
      width: 1,
      height: 3,
    })
    if (theme === 'light') map.underlay = presentationFixture().encounter.underlay
    await page.addInitScript(
      ({ key, value, theme }) => {
        localStorage.setItem('vagabond-color-mode', theme)
        localStorage.setItem('vagabond-gm-map-labels', JSON.stringify({ health: true, conditions: true }))
        localStorage.setItem(key, value)
      },
      { key: gmStorageKey, value: gmBackup(table), theme }
    )
    const grid = page.locator('.gm-grid')
    for (const [width, height] of [
      [1520, 1140],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height })
      await page.goto('/#gm')
      await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(14, { timeout: 20000 })
      await expect(grid.locator('[data-token="8"] canvas')).toHaveAttribute(
        'data-art',
        'alligator-crocodile-giant'
      )
      const bars = grid.locator('.gm-marker-health')
      await expect(bars).toHaveCount(14)
      const offsets = await bars.evaluateAll((els) =>
        els.map((el) => ({
          id: el.closest('.gm-marker')!.getAttribute('data-token'),
          delta: el.getBoundingClientRect().top - el.closest('.gm-marker')!.getBoundingClientRect().top,
          top: getComputedStyle(el).top,
          parent: el.parentElement!.className,
        }))
      )
      expect.soft(offsets.filter((x) => Math.abs(x.delta) >= 1)).toEqual([])
      await expect(grid.locator('.gm-map-conditions')).toHaveCount(2)
      await expect(page.locator('html')).toHaveCSS('color-scheme', theme)
      await page
        .getByRole('button', { name: 'Ajustar e centralizar mapa' })
        .first()
        .evaluate((el: HTMLElement) => el.click())
      await page.evaluate(() => document.fonts.ready)
      await grid.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      await grid.screenshot({ path: info.outputPath(theme + '-' + width + '.png') })
      if (width === 390) await page.screenshot({ path: info.outputPath(theme + '-mobile.png') })
    }
  })
