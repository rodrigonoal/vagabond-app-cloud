import { chooseCatalog } from './catalog'
import { travelers } from '../fixtures/travelers'
import { gmCreatureFootprint, gmPlaceSizedParticipant } from '../../packages/domain/src/gm-size'
import { presentationFixture } from '../fixtures/gm-presentation'
import { buyer } from '../fixtures/purchases'
import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { gmBackup, gmHeroAppearance, gmStorageKey, initialGmTable } from '../../packages/domain/src/gm-table'
import { gmParseFootprint } from '../../packages/domain/src/gm-footprint'
import { initialDecisions } from '../../packages/domain/src/choices'
import { deriveCharacter } from '../../packages/domain/src/character'
import { gmHeroCombat } from '../../packages/domain/src/gm-hero-combat'
import { catalog, normalizeAppearance } from '../../packages/domain/src/appearance'
import { readCharacterBackup, validateBackupChoices } from '../../packages/domain/src/backup'
import { enableGmAccount } from './account-navigation'
import { downloadCharacter, openSheetFiles } from './export'

async function openMiniature(page: Page) {
  await page.getByRole('button', { name: /^(Adicionar|Editar) retrato$/ }).click()
  await page.getByRole('button', { name: 'Editar miniatura' }).click()
  await expect(page.locator('.look-editor')).toBeVisible()
}

async function saveMiniature(page: Page) {
  await page.getByRole('button', { name: 'Salvar retrato' }).click()
  await expect(page.locator('.look-editor')).toHaveCount(0)
}

async function openCategory(editor: Locator, name: string) {
  await editor.getByRole('tab', { name, exact: true }).click()
}

// The canvas may be intact while the button clips the horn tips.
async function checkHornSamples(editor: Locator) {
  const samples = editor.locator('[data-crop="hornShape"] canvas')
  await expect(samples).toHaveCount(3)
  const clipped = await samples.evaluateAll((canvases: HTMLCanvasElement[]) =>
    canvases.map((canvas) => {
      const frame = canvas.closest('.look-sample')!.getBoundingClientRect()
      const box = canvas.getBoundingClientRect()
      const { width, height } = canvas
      const { data } = canvas.getContext('2d')!.getImageData(0, 0, width, height)
      for (let i = 0; i < width * height; i++) {
        if (!data[i * 4 + 3]) continue
        const x = box.left + ((i % width) + 0.5) * box.width / width
        const y = box.top + (Math.floor(i / width) + 0.5) * box.height / height
        if (x < frame.left || x > frame.right || y < frame.top || y > frame.bottom) return true
      }
      return false
    })
  )
  expect(clipped).toEqual([false, false, false])
}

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
  const sprite = page.locator('.character-portrait-display canvas')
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
  await dialog.getByLabel('Arquivo JSON da ficha').setInputFiles('tests/fixtures/example-hazel.json')
  await dialog.getByRole('button', { name: 'Confirmar importação' }).click()
  const play = page.locator('.character-portrait-display canvas')
  await expect(page.locator('.character-heading canvas')).toHaveCount(1)
  const original = await raster(play)
  const draft = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices)
  expect((await draft()).appearance).toBeUndefined()
  await page.locator('.sheet-mode').getByText('Editar').click()
  const editor = page.locator('.look-editor')
  await openMiniature(page)
  await expect(editor.getByTitle('Bifurcada', { exact: true })).toHaveAttribute('aria-pressed', 'true')
  await editor.getByRole('group', { name: 'Cor do cabelo' }).getByTitle('Jade').click()
  await openCategory(editor, 'Roupa')
  await editor.getByTitle('Túnica').click()
  await expect(editor.getByTitle('Túnica', { exact: true })).toHaveAttribute('aria-pressed', 'true')
  await openCategory(editor, 'Cabeça')
  await expect(editor.getByRole('group', { name: 'Cor do cabelo' }).getByTitle('Jade')).toHaveAttribute('aria-pressed', 'true')
  await expect(editor.getByTitle('Tranças', { exact: true })).toHaveAttribute('aria-pressed', 'true')
  const saved = await raster(editor.locator('.look-preview canvas'))
  expect(saved).not.toEqual(original)
  await page.setViewportSize({ width: 1440, height: 1200 })
  await editor.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await page.getByRole('dialog').screenshot({ path: info.outputPath('editor.png') })
  await page.setViewportSize({ width: 390, height: 850 })
  await page.getByRole('dialog').screenshot({ path: info.outputPath('mobile.png') })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  await saveMiniature(page)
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
  const stage=page.locator('.gm-grid canvas[data-engine=three3d][data-battlefield=ready]')
  await expect(stage).toHaveAttribute('data-actor-ids',/(^|,)10(,|$)/,{timeout:20000})
  const portrait=await stage.evaluate(node=>Reflect.get(node,'battlefieldPortrait')(10))
  expect(portrait===saved).toBe(true)
})

test('pixel art editor isolates each ancestry and gender and restores only its own choices', async ({ page }, info) => {
  await page.goto('/#ficha')
  await chooseCatalog(page, 'ancestry', 'human')
  const editor = page.locator('.look-editor')
  await openMiniature(page)
  const beard = editor.getByRole('group', { name: 'Barba', exact: true })
  await beard.getByTitle('Cheia').click()
  await openCategory(editor, 'Roupa')
  await editor.getByTitle('Casaco').click()
  await openCategory(editor, 'Cabeça')
  await editor.getByTitle('Curto').click()
  const preview = editor.locator('.look-preview canvas')
  const eyes = editor.getByRole('group', { name: 'Olhos', exact: true })
  await eyes.getByTitle('Preto').click()
  await openCategory(editor, 'Roupa')
  await editor.getByRole('button', { name: 'Original', exact: true }).click()
  const human = await raster(preview)
  await saveMiniature(page)
  await page.locator('.gender-choice').getByText('Feminino').click()
  await openMiniature(page)
  const fresh = async () => {
    const first = await raster(preview)
    await editor.getByRole('button', { name: 'Restaurar padrão' }).click()
    expect(await raster(preview)).toEqual(first)
    expect(first).not.toEqual(human)
  }
  await fresh()
  await eyes.getByTitle('Lima').click()
  const woman = await raster(preview)
  await saveMiniature(page)
  await chooseCatalog(page, 'ancestry', 'elf')
  await openMiniature(page)
  await expect(beard).toHaveCount(0)
  await fresh()
  await expect(eyes.getByTitle('Lima')).toHaveAttribute('aria-pressed', 'false')
  await page.setViewportSize({ width: 390, height: 850 })
  await editor.evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }))
  await page.screenshot({ path: info.outputPath('elf-mobile.png') })
  await page.keyboard.press('Escape')
  await chooseCatalog(page, 'ancestry', 'human')
  await openMiniature(page)
  expect(await raster(preview)).toEqual(woman)
  await page.keyboard.press('Escape')
  await page.locator('.gender-choice').getByText('Masculino').click()
  await openMiniature(page)
  expect(await raster(preview)).toEqual(human)
  await expect(beard.getByTitle('Cheia')).toHaveAttribute('aria-pressed', 'true')
  await openCategory(editor, 'Roupa')
  await expect(editor.getByRole('button', { name: 'Original', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await chooseCatalog(page, 'ancestry', 'golem')
  await openMiniature(page)
  await expect(beard).toHaveCount(0)
  await expect(editor.getByRole('group', { name: /cabelo/i })).toHaveCount(0)
  await editor.getByText('Sortear').click()
  await expect(editor.getByRole('group', { name: 'Material' })).toBeVisible()
  await expect(editor.getByRole('group', { name: /cabelo/i })).toHaveCount(0)
})

for (const ancestry of ['centaur', 'dwarf', 'draken', 'fiend', 'orc']) {
  test(`miniature tabs fit the viewport for ${ancestry}`, async ({ page }) => {
    await page.goto('/#ficha')
    await chooseCatalog(page, 'ancestry', ancestry)
    // The feminine Draken has an extra hairstyle and coat. The other bases have facial hair.
    if (ancestry === 'draken') await page.locator('.gender-choice').getByText('Feminino').click()
    await openMiniature(page)
    const dialog = page.getByRole('dialog')
    const editor = dialog.locator('.look-editor')
    const tabs = editor.getByRole('tablist')
    const categories = ['Cabeça', 'Roupa']
    if (ancestry === 'draken' || ancestry === 'fiend') categories.push('Detalhes')
    await expect(tabs.getByRole('tab')).toHaveText(categories)
    await expect(editor.getByRole('group', { name: 'Marcas' })).toBeVisible()
    await openCategory(editor, 'Roupa')
    const activeTab = tabs.getByRole('tab', { selected: true })
    await expect(activeTab).toHaveCSS('outline-style', 'none')
    await activeTab.press('ArrowLeft')
    await expect(activeTab).toHaveAccessibleName('Cabeça')
    await expect(activeTab).toHaveCSS('outline-style', 'dashed')
    await page.evaluate(() => document.fonts.ready)
    const save = dialog.getByRole('button', { name: 'Salvar retrato' })
    await expect(save).toBeDisabled()
    await editor.getByRole('group', { name: 'Olhos' }).locator('button[aria-pressed=false]').first().click()
    if (ancestry === 'dwarf') await editor.getByTitle('Curta e densa').click()
    await expect(save).toBeEnabled()
    await expect(save).toContainClass('MuiButton-contained MuiButton-colorPrimary')
    for (const [width, height] of [[1280, 720], [768, 1024], [390, 844], [360, 640], [320, 568], [844, 390], [640, 360]]) {
      await page.setViewportSize({ width, height })
      await expect.poll(() => editor.evaluate((el) => {
        const preview = el.querySelector('.look-preview')!.getBoundingClientRect()
        const tabs = el.querySelector('[role=tablist]')!.getBoundingClientRect()
        if (preview.right <= tabs.left + 1) return 'beside'
        if (preview.bottom <= tabs.top + 1 && Math.abs(tabs.width - el.clientWidth) <= 1) return 'above'
      })).toBe(width <= 390 ? 'above' : 'beside')
      const dialogHeight = await dialog.evaluate(el => el.clientHeight)
      for (const category of categories) {
        await openCategory(editor, category)
        const panel = editor.getByRole('tabpanel', { name: category })
        await expect(panel).toBeVisible()
        await expect(dialog).toHaveJSProperty('clientHeight', dialogHeight)
        if (category === 'Cabeça') {
          const groups = panel.getByRole('group')
          await expect(groups.first()).toHaveAccessibleName('Cabelo')
          await expect(groups.nth(1)).toHaveAccessibleName(ancestry === 'centaur' ? 'Crina e pelagem' : 'Cor do cabelo')
          const hair = (await groups.first().boundingBox())!
          const dye = (await groups.nth(1).boundingBox())!
          expect(dye.x).toBeCloseTo(hair.x, 0)
          expect(dye.y).toBeGreaterThan(hair.y)
        }
        if (category === 'Roupa') {
          await expect(panel.getByRole('button', { name: 'Original' })).toBeVisible()
          await panel.locator('[data-field=outfit] button[title^=Laurewind]').click()
          await expect(panel.getByRole('group', {name:'Cor secundária'})).toBeVisible()
        }
        if (category === 'Detalhes' && ancestry === 'fiend') await checkHornSamples(editor)
        const overflow = await dialog.evaluate((root) =>
          [root, ...root.querySelectorAll('.MuiDialogContent-root, .look-editor, .look-preview, .look-controls, .look-options, .look-row')]
            .filter(el => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)
            .map(el => el.className)
        )
        expect(overflow, `${width} × ${height} / ${category}`).toEqual([])
      }
      await expect(editor.locator('.look-preview canvas')).toBeInViewport({ ratio: 1 })
      for (const name of ['Sortear', 'Restaurar padrão', 'Salvar retrato'])
        await expect(dialog.getByRole('button', { name })).toBeInViewport({ ratio: 1 })
    }
  })
}

test.describe('touch miniature editor', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })

  test('keeps touch choices reachable and supports undo, redo and preview-only flipping', async ({ page }) => {
    await page.goto('/#ficha')
    await chooseCatalog(page, 'ancestry', 'draken')
    await page.getByRole('button', { name: 'Adicionar retrato' }).tap()
    const dialog = page.getByRole('dialog')
    const preview = dialog.locator('.look-preview canvas')
    const save = dialog.getByRole('button', { name: 'Salvar retrato' })
    const undo = dialog.getByRole('button', { name: 'Desfazer alteração' })
    const redo = dialog.getByRole('button', { name: 'Refazer alteração' })
    const original = await raster(preview)
    for (const [width, height] of [[320, 568], [568, 320], [640, 360], [844, 390], [390, 844]]) {
      await page.setViewportSize({ width, height })
      for (const name of ['Cabeça', 'Roupa', 'Detalhes']) {
        await dialog.getByRole('tab', { name }).tap()
        await expect(preview).toBeInViewport({ ratio: 1 })
        await expect(save).toBeInViewport({ ratio: 1 })
        const panel = dialog.getByRole('tabpanel', { name })
        expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
        expect(await dialog.locator('button:visible').evaluateAll(buttons => buttons
          .filter(button => button.getBoundingClientRect().width < 44 || button.getBoundingClientRect().height < 44)
          .map(button => button.outerHTML.slice(0, 100)))).toEqual([])
      }
    }
    await dialog.getByTitle('Sem cauda').tap()
    const edited = await raster(preview)
    expect(edited).not.toEqual(original)
    await dialog.getByRole('button', { name: 'Sortear' }).tap()
    await undo.tap()
    expect(await raster(preview)).toEqual(edited)
    await undo.tap()
    expect(await raster(preview)).toEqual(original)
    await expect(save).toBeDisabled()
    await redo.tap()
    expect(await raster(preview)).toEqual(edited)
    await dialog.getByRole('button', { name: 'Restaurar padrão' }).tap()
    await expect(redo).toBeDisabled()
    expect(await raster(preview)).toEqual(original)
    await undo.tap()
    await dialog.getByRole('button', { name: 'Inverter prévia' }).tap()
    expect(await raster(preview)).not.toEqual(edited)
    await save.tap()
    await expect(dialog).toBeHidden()
    await page.getByRole('button', { name: 'Adicionar retrato' }).tap()
    expect(await raster(preview)).toEqual(edited)
    await expect(undo).toBeDisabled()
  })
})

test('only miniature choices scroll on a very short screen and keyboard tabs keep the draft', async ({ page }) => {
  await page.goto('/#ficha')
  await chooseCatalog(page, 'ancestry', 'dwarf')
  await openMiniature(page)
  await page.setViewportSize({ width: 320, height: 480 })
  const editor = page.locator('.look-editor')
  await editor.getByRole('group', { name: 'Cor do cabelo' }).getByTitle('Jade').click()
  await editor.getByRole('tab', { name: 'Cabeça' }).press('ArrowRight')
  const panel = editor.getByRole('tabpanel', { name: 'Roupa' })
  await panel.getByRole('button', { name: 'Original' }).click()
  expect(await panel.evaluate(el => el.scrollTop)).toBeGreaterThan(0)
  await expect(editor.locator('.look-preview canvas')).toBeInViewport({ ratio: 1 })
  await expect(editor.locator('.look-actions')).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('button', { name: 'Salvar retrato' })).toBeInViewport({ ratio: 1 })
  await editor.getByRole('tab', { name: 'Roupa' }).press('ArrowLeft')
  await expect(editor.getByRole('group', { name: 'Cor do cabelo' }).getByTitle('Jade')).toHaveAttribute('aria-pressed', 'true')
})

test('Draken horn and tail swatches independently update the miniature', async ({ page }, info) => {
  await page.goto('/#ficha')
  await chooseCatalog(page, 'ancestry', 'draken')
  const editor = page.locator('.look-editor')
  await openMiniature(page)
  const preview = editor.locator('.look-preview canvas')
  const original = await raster(preview)
  const horns = editor.getByRole('group', { name: 'Cor dos chifres' })
  const tail = editor.getByRole('group', { name: 'Cor da cauda' })
  await openCategory(editor, 'Detalhes')
  await horns.getByTitle('Ameixa').click()
  const tinted = await raster(preview)
  expect(tinted).not.toEqual(original)
  await expect(tail.getByTitle('Gelo')).toHaveAttribute('aria-pressed', 'true')
  await tail.getByTitle('Elemento').click()
  expect(await raster(preview)).not.toEqual(tinted)
  await openCategory(editor, 'Cabeça')
  await openCategory(editor, 'Detalhes')
  await expect(horns.getByTitle('Ameixa')).toHaveAttribute('aria-pressed', 'true')
  await page.setViewportSize({ width: 1440, height: 1280 })
  await editor.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await page.getByRole('dialog').screenshot({ path: info.outputPath('draken.png') })
  const changedTail = await raster(preview)
  const spines = editor.getByRole('group', { name: 'Espinhos da cauda' })
  await spines.getByTitle('Ameixa').click()
  expect(await raster(preview)).not.toEqual(changedTail)
  await spines.getByTitle('Gelo').click()
  await tail.getByTitle('Gelo').click()
  expect(await raster(preview)).toEqual(tinted)
  await checkHornSamples(editor)
  await editor.getByTitle('Enrolados').click()
  const ram = await raster(preview)
  expect(ram).not.toEqual(tinted)
  await editor.getByTitle('Bifurcados').click()
  const fork = await raster(preview)
  expect(fork).not.toEqual(ram)
  await editor.getByTitle('Sem cauda').click()
  await expect(tail).toHaveCount(0)
  await expect(spines).toHaveCount(0)
  const hidden = await raster(preview)
  expect(hidden).not.toEqual(fork)
  await saveMiniature(page)
  await page.reload()
  await openMiniature(page)
  expect(await raster(preview)).toEqual(hidden)
  await openCategory(editor, 'Detalhes')
  await editor.getByTitle('Com cauda').click()
  expect(await raster(preview)).toEqual(fork)
  await editor.getByRole('button', { name: 'Restaurar padrão' }).click()
  expect(await raster(preview)).toEqual(original)
})

test('Kobold and Human scarf accents persist after saving the miniature', async ({ page }, info) => {
  await page.goto('/#ficha')
  const editor = page.locator('.look-editor')
  const preview = editor.locator('.look-preview canvas')
  const accent = editor.getByRole('group', { name: 'Acabamento', exact: true })
  for (const ancestry of ['kobold', 'human']) {
    await chooseCatalog(page, 'ancestry', ancestry)
    await openMiniature(page)
    await editor.getByRole('button', { name: 'Restaurar padrão' }).click()
    await openCategory(editor, 'Roupa')
    await editor.getByRole('group', { name: 'Roupa', exact: true }).getByTitle('Lenço', { exact: true }).click()
    await accent.getByTitle('Carmesim').click()
    const red = await raster(preview)
    await accent.getByTitle('Gelo').click()
    const ice = await raster(preview)
    expect(ice).not.toEqual(red)
    await preview.screenshot({ path: info.outputPath(ancestry + '-scarf.png') })
    await saveMiniature(page)
    await page.reload()
    await openMiniature(page)
    await openCategory(editor, 'Roupa')
    await expect(accent.getByTitle('Gelo')).toHaveAttribute('aria-pressed', 'true')
    expect(await raster(preview)).toEqual(ice)
    await page.keyboard.press('Escape')
  }
})

test('Infernal colors, horn styles and Raijin lightning persist independently', async ({ page }) => {
  await page.goto('/#ficha')
  const editor = page.locator('.look-editor')
  for (const { ancestry, choices } of [
    { ancestry: 'fiend', choices: [
      ['Detalhes', 'Formato dos chifres', 'Enrolados'], ['Detalhes', 'Cor dos chifres', 'Gelo'], ['Cabeça', 'Pele', 'Ameixa'],
      ['Cabeça', 'Olhos', 'Sol'], ['Roupa', 'Acabamento', 'Jade'],
    ] },
    { ancestry: 'spark-kindled', choices: [
      ['Detalhes', 'Cor dos raios', 'Carmesim'], ['Roupa', 'Acabamento', 'Gelo'],
    ] },
  ]) {
    await chooseCatalog(page, 'ancestry', ancestry)
    await openMiniature(page)
    await editor.getByRole('button', { name: 'Restaurar padrão' }).click()
    const preview = editor.locator('.look-preview canvas')
    let last = await raster(preview)
    for (const [category, name, title] of choices) {
      await openCategory(editor, category)
      if (name === 'Formato dos chifres') await checkHornSamples(editor)
      await editor.getByRole('group', { name, exact: true }).getByTitle(title, { exact: true }).click()
      const current = await raster(preview)
      expect(current).not.toEqual(last)
      last = current
    }
    await saveMiniature(page)
    await openMiniature(page)
    expect(await raster(preview)).toEqual(last)
    for (const [category, name, title] of choices) {
      await openCategory(editor, category)
      await expect(editor.getByRole('group', { name, exact: true }).getByTitle(title)).toHaveAttribute('aria-pressed', 'true')
    }
    await page.keyboard.press('Escape')
  }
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

test('pixel art keeps feet and hit areas stable in a crowded encounter', async ({ page, context }, info) => {
  await enableGmAccount(context)
  const table = party()
  const map = table.sessions[0].encounters[0]
  const bases = table.heroes
  const cuts = [
    ['orc', 'masculine', 'buzz', 'braids'],
    ['orc', 'feminine', 'crop', 'crest'],
    ['lepus', 'masculine', 'sides', 'tuft'],
    ['elf', 'masculine', 'crop', 'tied'],
    ['spark-kindled', 'feminine', 'tied', 'crop'],
    ['draken', 'feminine', 'crop', 'tied'],
    ['orc', 'masculine', 'bare', 'crest'],
    ['human', 'feminine', 'curls', 'tied'],
  ] as const
  table.heroes = cuts.flatMap(([ancestry, gender, short, tall], i) =>
    [short, tall].map((hair, j) => {
      const base = bases[i % bases.length]
      const sprite = {
        ancestry,
        gender,
        appearance: normalizeAppearance({ ancestry, gender }, { hair, outfit: 'medium-armor' }),
        ...(i > 3 ? { right: 'sword' as const, left: 'shield' as const } : {}),
      }
      expect(sprite.appearance.hair).toBe(hair)
      return {
        ...base,
        id: 10 + i * 2 + j,
        name: base.name + (j + 1),
        ancestry,
        conditions: i === 1 ? ['sickened' as const] : [],
        combat: { ...base.combat!, sprite },
      }
    })
  )
  map.heroIds = table.heroes.map((h) => h.id)
  map.tokens = map.tokens.filter((t) => !t.heroId)
  map.tokens.push(
    ...table.heroes.map(({ id, symbol, color }, i) => ({
      id,
      heroId: id,
      symbol,
      color,
      x: 1 + (i % 8),
      y: 2 + Math.floor(i / 8),
      name: '',
      kind: 'hero' as const,
      facing: i % 2 ? ('west' as const) : ('east' as const),
    }))
  )
  await page.addInitScript(
    ({ key, content }) => {
      localStorage.setItem(key, content)
      localStorage.setItem(
        'vagabond-gm-map-labels',
        JSON.stringify({ health: true, conditions: true, names: true })
      )
    },
    { key: gmStorageKey, content: gmBackup(table) }
  )
  await page.setViewportSize({ width: 1640, height: 1000 })
  await page.goto('/#gm')
  const grid = page.locator('.gm-grid')
  const players = grid.locator('.gm-marker[data-kind=hero]')
  await expect(players.locator('canvas[data-grounded]')).toHaveCount(16, { timeout: 15000 })
  await expect(players.locator('.gm-map-conditions')).toHaveCount(2)
  await expect(players.locator('.gm-marker-health')).toHaveCount(16)
  const zoom = page.getByRole('button', { name: 'Restaurar zoom', exact: true }).first()
  await zoom.evaluate((b: HTMLElement) => b.click())
  const selected = grid.locator('[data-token="13"]')
  await selected.click()
  await expect(selected).toHaveAttribute('aria-pressed', 'true')
  for (const percent of [100, 125, 75]) {
    if (percent !== 100)
      for (let i = 0; i < (percent === 125 ? 1 : 2); i++)
        await page
          .getByRole('button', { name: percent === 125 ? 'Aumentar zoom' : 'Diminuir zoom', exact: true })
          .first()
          .evaluate((b: HTMLElement) => b.click())
    await expect(zoom).toContainText(percent + '%')
    await grid.screenshot({ path: info.outputPath('crowd-' + percent + '.png') })
    const figures = await players.evaluateAll((nodes) =>
      nodes.map((el) => {
        const c = el.querySelector('canvas')!,
          box = el.getBoundingClientRect(),
          r = c.getBoundingClientRect()
        const data = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
        let bottom = 0,
          top = c.height
        for (let k = 3; k < data.length; k += 4)
          if (data[k]) {
            const y = Math.floor((k >> 2) / c.width)
            top = Math.min(top, y)
            bottom = Math.max(bottom, y + 1)
          }
        return {
          scale: r.width / box.width,
          foot: (r.top + (r.height * 116) / c.height - box.top) / box.height,
          lowest: (r.top + (r.height * bottom) / c.height - box.top) / box.height,
          high: (box.top - r.top - (r.height * top) / c.height) / box.height,
          facing: el.getAttribute('data-facing'),
          passthrough: getComputedStyle(c).pointerEvents === 'none',
          ratio: r.width / r.height,
        }
      })
    )
    expect(figures.some((f) => f.high > 0.1)).toBe(true)
    expect(new Set(figures.map((f) => f.facing))).toEqual(new Set(['east', 'west']))
    for (const f of figures) {
      expect(f.scale).toBeCloseTo(1.06, 2)
      expect(f.foot).toBeCloseTo(0.98, 2)
      expect(f.lowest).toBeLessThan(1.02)
      expect(f.high).toBeLessThan(0.3)
      expect(f.passthrough).toBe(true)
      expect(f.ratio).toBeCloseTo(0.8, 2)
    }
  }
  await grid.locator('[data-token="21"]').click()
  await expect(grid.locator('[data-token="21"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(selected).toHaveAttribute('data-x', '4')
  await expect(selected).toHaveAttribute('data-y', '2')
})

test('pixel art saves the long orc braid, cosmetic armor and linked kobold scales', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1440, height: 1120 })
  await page.goto('/#ficha')
  const editor = page.locator('.look-editor')
  const preview = editor.locator('.look-preview canvas')
  const pick = async (name: string) => editor.getByTitle(name, { exact: true }).click()
  await chooseCatalog(page, 'ancestry', 'orc')
  await openMiniature(page)
  await openCategory(editor, 'Cabeça')
  await pick('Raspado')
  const before = await raster(preview)
  await pick('Tranças')
  const braid = await raster(preview)
  expect(braid).not.toEqual(before)
  await openCategory(editor, 'Roupa')
  await pick('Armadura pesada')
  const armored = await raster(preview)
  expect(armored).not.toEqual(braid)
  await page.getByRole('dialog').screenshot({ path: info.outputPath('editor-orc.png') })
  await saveMiniature(page)
  await page.reload()
  await openMiniature(page)
  await openCategory(editor, 'Roupa')
  await expect(editor.getByTitle('Armadura pesada', { exact: true })).toHaveAttribute('aria-pressed', 'true')
  await openCategory(editor, 'Cabeça')
  await expect(editor.getByTitle('Tranças', { exact: true })).toHaveAttribute('aria-pressed', 'true')
  expect(await raster(preview)).toEqual(armored)
  await page.keyboard.press('Escape')
  await chooseCatalog(page, 'ancestry', 'kobold')
  await openMiniature(page)
  const tail = editor.getByRole('group', { name: 'Cor da cauda' })
  await expect(tail).toHaveCount(0)
  const scales = editor.getByRole('group', { name: 'Escamas', exact: true })
  const same = await raster(preview)
  await scales.getByTitle('Azul', { exact: true }).click()
  const blue = await raster(preview)
  expect(blue).not.toEqual(same)
  await page.getByRole('dialog').screenshot({ path: info.outputPath('editor-kobold.png') })
  await saveMiniature(page)
  await page.reload()
  await openMiniature(page)
  await expect(tail).toHaveCount(0)
  expect(await raster(preview)).toEqual(blue)
})

test('pixel art keeps the party readable alongside giant monsters', async ({ page, context }, info) => {
  await enableGmAccount(context)
  const table = party()
  const map = table.sessions[0].encounters[0]
  const lineup = [
    ['dragon-ancient', 0, 0],
    ['zombie-dragon', 4, 0],
    ['kraken', 8, 0],
    ['giant', 0, 6],
    ['skeleton-giant', 3, 6],
    ['troll', 6, 6],
    ['alligator-crocodile-giant', 8, 6],
  ] as const
  map.columns = 13
  map.rows = 9
  map.enemies = lineup.map(([profileId], i) => ({ ...map.enemies[i], profileId, name: '' }))
  map.tokens = map.tokens.filter((t) => t.heroId)
  map.tokens.forEach((hero, i) => {
    hero.x = 1 + 2 * i
    hero.y = 5
  })
  lineup.forEach(([profileId, x, y], i) => {
    const id = map.enemies[i].id
    map.tokens.push({
      id,
      enemyId: id,
      x,
      y,
      ...gmCreatureFootprint({ profileId }),
      facing: i % 2 ? 'east' : 'west',
      kind: 'enemy',
      symbol: 'skull',
      color: 'red',
      name: '',
    })
  })
  await page.addInitScript(
    ({ key, content }) => {
      localStorage.setItem(key, content)
      localStorage.setItem(
        'vagabond-gm-map-labels',
        JSON.stringify({ health: false, conditions: false, names: false })
      )
    },
    { key: gmStorageKey, content: gmBackup(table) }
  )
  await page.setViewportSize({ width: 1760, height: 1450 })
  await page.goto('/#gm')
  const grid = page.locator('.gm-grid')
  await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(lineup.length + table.heroes.length, {
    timeout: 15000,
  })
  await page
    .getByRole('button', { name: 'Restaurar zoom', exact: true })
    .first()
    .evaluate((el: HTMLElement) => el.click())
  for (const zoom of [100, 75]) {
    if (zoom === 75)
      await page
        .getByRole('button', { name: 'Diminuir zoom', exact: true })
        .first()
        .evaluate((el: HTMLElement) => el.click())
    await expect(page.getByRole('button', { name: 'Restaurar zoom', exact: true }).first()).toContainText(
      zoom + '%'
    )
    await grid.screenshot({ path: info.outputPath('scale-' + zoom + '.png') })
  }
})

// Opt in per production review. Use the same portrait editor, persisted GM
// document and map controls used by players. No artist-only rendering path.
const reviewAncestry = process.env.VAGABOND_ART_CASE
for (const ancestry of reviewAncestry?.split(',') ?? [])
  test('ancestry art review in the editor and GM Desk ' + ancestry, async ({ page, context }, info) => {
    await enableGmAccount(context)
    await page.setViewportSize({ width: 1440, height: 1980 })
    await page.goto('/#ficha')
    await chooseCatalog(page, 'ancestry', ancestry)
    const table = party()
    const originals = table.heroes
    table.heroes = []
    const board = table.sessions[0].encounters[0]
    board.enemies = []
    board.heroIds = []
    board.tokens = []
    for (const [j, gender] of (['masculine', 'feminine'] as const).entries()) {
      const identity = { ancestry, gender }
      const { options, defaults } = catalog(identity)
      await page
        .locator('.gender-choice')
        .getByText(j ? 'Feminino' : 'Masculino')
        .click()
      await openMiniature(page)
      const editor = page.locator('.look-editor')
      const preview = editor.locator('.look-preview canvas')
      const outfit = editor.getByRole('group', { name: 'Roupa', exact: true })
      await editor.getByRole('button', { name: 'Restaurar padrão' }).click()
      const initial = await raster(preview)
      await editor.screenshot({ path: info.outputPath(ancestry, gender + '-editor.png') })
      if (ancestry === 'fiend') {
        const hair = editor.getByRole('group', { name: 'Cabelo', exact: true })
        for (const button of await hair.getByRole('button').all()) {
          await button.click()
          await openCategory(editor, 'Detalhes')
          await checkHornSamples(editor)
          await openCategory(editor, 'Cabeça')
        }
        await editor.getByRole('button', { name: 'Restaurar padrão' }).click()
      }
      const poses = new Set<string>()
      await openCategory(editor, 'Roupa')
      for (const label of ['Armadura leve', 'Armadura média', 'Armadura pesada']) {
        await outfit.getByTitle(label, { exact: true }).click()
        poses.add(await raster(preview))
      }
      expect(poses.size).toBe(3)
      // Some defaults already wear heavy armor. Save a distinct choice to
      // exercise the editor round trip for them too.
      if (defaults.outfit === 'heavy-armor')
        await outfit.getByTitle('Armadura leve', { exact: true }).click()
      const saved = await raster(preview)
      expect(saved).not.toEqual(initial)
      await saveMiniature(page)
      expect(await raster(page.locator('.character-portrait-display canvas'))).toBe(saved)
      for (const [i, outfit] of options.outfit.entries()) {
        const hero = originals[i % originals.length]
        const hair = options.hair[i % options.hair.length]
        const appearance = { ...defaults, hair, outfit, beard: options.beard[i % options.beard.length] }
        const ref = travelers.find((t) => t.ancestry === ancestry && t.gender === gender && i === 7)
        const sprite = { ...identity, appearance: ref?.appearance ?? appearance }
        for (const [side, facing] of (['west', 'east'] as const).entries()) {
          const id = 1 + board.heroIds.length
          table.heroes.push({
            ...hero,
            id,
            ancestry,
            name: gender + i + facing,
            combat: { ...hero.combat!, sprite },
          })
          board.heroIds.push(id)
          board.tokens.push({
            id,
            heroId: id,
            x: 1 + i,
            y: 1 + j * 3 + side,
            name: '',
            facing,
            kind: 'hero',
            color: hero.color!,
            symbol: hero.symbol,
          })
        }
      }
    }
    await page.evaluate(
      ({ key, value }) => {
        localStorage.setItem(key, value)
        localStorage.setItem(
          'vagabond-gm-map-labels',
          JSON.stringify({ health: false, conditions: false, names: false })
        )
      },
      { key: gmStorageKey, value: gmBackup(table) }
    )
    await page.goto('/#gm')
    const grid = page.locator('.gm-grid')
    await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(board.tokens.length, { timeout: 15000 })
    await page
      .getByRole('button', { name: 'Restaurar zoom', exact: true })
      .first()
      .evaluate((el: HTMLElement) => el.click())
    await page.setViewportSize({ width: 1440, height: 1040 })
    await grid.screenshot({ path: info.outputPath(ancestry, 'gm.png') })
  })
test('builds the five travelers and Liz in the portrait editor and places their saved miniatures on the GM map', async ({
  page,
  context,
}, info) => {
  test.setTimeout(150000)
  await enableGmAccount(context)
  await page.setViewportSize({ width: 1550, height: 1090 })
  await page.goto('/#ficha')
  const table = party()
  let encounter = table.sessions[0].encounters[0]
  const editor = page.locator('.look-editor')
  for (const [i, { ancestry, gender, choices, appearance }] of travelers.entries()) {
    await chooseCatalog(page, 'ancestry', ancestry)
    await page
      .locator('.gender-choice')
      .getByText(gender === 'feminine' ? 'Feminino' : 'Masculino')
      .click()
    await expect(editor).toHaveCount(0)
    await openMiniature(page)
    const groups = [
      ['Cabeça', 'Pele'],
      ['Cabeça', ancestry === 'goblin' ? 'Capuz e cabelo' : 'Cabelo'],
      ['Cabeça', 'Cor do cabelo'],
      ['Cabeça', 'Marcas'],
      ['Roupa', 'Roupa'],
      ['Roupa', 'Tecido'],
      ['Cabeça', 'Olhos'],
      ['Detalhes', 'Cor dos chifres'],
      ['Detalhes', 'Cor da cauda'],
    ]
    for (const [index, name] of choices.entries()) {
      const [category, group] = groups[index]
      await openCategory(editor, category)
      const button = editor
        .getByRole('group', { name: group, exact: true })
        .getByTitle(name, { exact: true })
      await button.click()
      await expect(button).toHaveAttribute('aria-pressed', 'true')
    }
    const preview = editor.locator('.look-preview canvas')
    // Liz combines ordinary swatches with the two illustrated pieces.
    await openCategory(editor, 'Roupa')
    const trim = editor.getByRole('group', { name: 'Acabamento' })
    const custom = 'trimColor' in appearance
    if (custom) await trim.getByTitle('Cobre', { exact: true }).click()
    else await trim.getByRole('button', { name: 'Original' }).click()
    await preview.screenshot({ path: info.outputPath(custom ? 'liz.png' : ancestry + '.png') })
    const saved = await raster(preview)
    await saveMiniature(page)
    await page.reload()
    await openMiniature(page)
    expect(await raster(preview)).toBe(saved)
    await page.keyboard.press('Escape')
    const draft = await page.evaluate(
      () => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices
    )
    const state = validateBackupChoices(draft)!
    expect(state).toMatchObject({ ancestry, gender, appearance })
    expect(state.appearance).toEqual(appearance)
    const hero = table.heroes[i],
      id = 15 + i
    const sheet = deriveCharacter({
      ...state,
      heroClass: hero.heroClass,
      ...(ancestry === 'goblin' && {
        purchases: [{ id: 'staff', quantity: 1 }],
        weapons: [{ item: 'staff', copy: 1, grip: '2h', hand: 'right' }],
      }),
    })
    if (ancestry === 'goblin') expect(sheet.sprite.right).toBe('staff')
    table.heroes.push({
      ...hero,
      id,
      name: ancestry,
      ancestry,
      combat: { ...hero.combat!, sprite: sheet.sprite },
    })
    encounter.heroIds.push(id)
    encounter = gmPlaceSizedParticipant(encounter, { type: 'hero', id }, { x: 1 + i, y: 1 })
  }
  table.sessions[0].encounters[0] = encounter
  await page.evaluate(
    ({ key, value }) => {
      localStorage.setItem(key, value)
      localStorage.setItem(
        'vagabond-gm-map-labels',
        JSON.stringify({ health: false, conditions: false, names: false })
      )
    },
    { key: gmStorageKey, value: gmBackup(table) }
  )
  await page.goto('/#gm')
  const grid = page.locator('.gm-grid')
  await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(14 + travelers.length, { timeout: 15000 })
  for (let i = 0; i < travelers.length; i++)
    await expect(grid.locator('[data-token="' + (15 + i) + '"]')).toHaveAttribute('data-facing', 'east')
  await page
    .getByRole('button', { name: 'Restaurar zoom', exact: true })
    .first()
    .evaluate((el: HTMLElement) => el.click())
  await grid.screenshot({ path: info.outputPath('travelers.png') })
})
