import { expect, test } from '@playwright/test'
import { enableGmAccount } from './account-navigation'
import { chooseCatalog } from './catalog'
import { initialDecisions } from '../../packages/domain/src/choices'
import { armorStyles, catalog, ratEars } from '../../packages/domain/src/appearance'
import { deriveCharacter } from '../../packages/domain/src/character'
import { gmBackup, gmHeroAppearance, gmStorageKey, initialGmTable } from '../../packages/domain/src/gm-table'
import { gmHeroCombat } from '../../packages/domain/src/gm-hero-combat'
import { buyer } from '../fixtures/purchases'
import { stage } from './gm-native'

const armorNames = ['Armadura leve', 'Armadura média', 'Armadura pesada']

// Opt in for a production review. Inspect real editor choices on both bases,
// then compare those exact native pixels to the saved party on the board.
for (const ancestry of process.env.VAGABOND_FACE_REVIEW?.split(',') ?? [])
  test('fitted portrait review in the editor and GM Desk ' + ancestry, async ({ page, context }, info) => {
    await enableGmAccount(context)
    await page.setViewportSize({ width: 1440, height: 1980 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/#ficha')
    await chooseCatalog(page, 'ancestry', ancestry)
    const table = initialGmTable()
    const board = table.sessions[0].encounters[0]
    table.heroes = []
    board.enemies = []
    board.heroIds = []
    board.tokens = []
    const editor = page.locator('.look-editor')
    const tab = async (name: string) => {
      const button = editor.getByRole('tab', { name, exact: true })
      if (await button.count()) await button.click()
    }
    const previews: string[] = []
    const columns = ancestry === 'lepus' ? 7 : 10
    const spaceRows = ancestry === 'ratman' || ancestry === 'lepus'
    for (const [j, gender] of (['masculine', 'feminine'] as const).entries()) {
      const identity = { ancestry, gender }
      const { options, defaults: starting } = catalog(identity)
      const defaults = { ...starting }
      await page
        .locator('.gender-choice')
        .getByText(j ? 'Feminino' : 'Masculino')
        .click()
      await page.getByRole('button', { name: /^(Adicionar|Editar) retrato$/ }).click()
      await page.getByRole('button', { name: 'Editar miniatura' }).click()
      await editor.getByRole('button', { name: 'Restaurar padrão' }).click()
      const preview = editor.locator('.look-preview canvas')
      const horn = options.hornShape?.findIndex((value) => value === process.env.VAGABOND_HORN_REVIEW)
      if (horn !== undefined && horn >= 0) {
        await tab('Detalhes')
        await editor.locator('button:has([data-crop="hornShape"])').nth(horn).click()
        defaults.hornShape = options.hornShape![horn]
      }
      if (ancestry === 'draken' && process.env.VAGABOND_HORN_REVIEW === 'forked') {
        await tab('Detalhes')
        await editor.getByRole('button', { name: 'Sem cauda' }).click()
        defaults.tailStyle = 'tailless'
      }
      if (ancestry === 'spark-kindled' && process.env.VAGABOND_PATCH_REVIEW) {
        await tab('Cabeça')
        await editor.locator('button:has([data-crop="detail"])').nth(options.detail.indexOf('eyepatch')).click()
        defaults.detail = 'eyepatch'
      }
      const beardOptions = options.beard
      const showBeards = beardOptions.length > 1
      const reviewSuits = process.env.VAGABOND_SUIT_REVIEW === '1'
      await tab(showBeards ? 'Rosto' : 'Cabeça')
      await editor.screenshot({ path: info.outputPath(ancestry, gender + '-editor.png') })
      for (const [h, hair] of options.hair.entries()) {
        await tab('Cabeça')
        await editor.locator('button:has([data-crop="hair"])').nth(h).click()
        if (ancestry === 'ratman') defaults.earShape = ratEars(hair)
        if (ancestry === 'lepus' && hair === 'hood') {
          await expect(editor.getByRole('button', { name: 'Capuz de patrulheiro' })).toHaveAttribute('aria-pressed', 'true')
          const flip = page.getByRole('button', { name: 'Inverter prévia' })
          await editor.screenshot({ path: info.outputPath(ancestry, gender + '-west.png') })
          await flip.click()
          await editor.screenshot({ path: info.outputPath(ancestry, gender + '-east.png') })
          await flip.click()
        }
        if (reviewSuits) {
          await tab('Roupa')
          // The editor groups armor after all civilian outfits, unlike the stored catalog.
          const armor = h % (armorStyles.length + 1) - 1
          const outfits = editor.getByRole('group', { name: 'Roupa', exact: true })
          defaults.outfit = armor < 0 ? options.outfit[0] : armorStyles[armor]
          const choice = armor < 0
            ? outfits.getByRole('button').first()
            : outfits.getByRole('button', { name: armorNames[armor], exact: true })
          await choice.click()
          await editor.screenshot({ path: info.outputPath(ancestry, gender + '-' + defaults.outfit + '.png') })
          await tab('Cabeça')
        }
        if (showBeards) await tab('Rosto')
        const variants = new Set<string>()
        for (const [b, beard] of beardOptions.entries()) {
          if (showBeards) await editor.locator('button:has([data-crop="beard"])').nth(b).click()
          const data = await preview.evaluate((element: HTMLCanvasElement) => element.toDataURL())
          previews.push(data)
          const pair = previews.length - 1
          variants.add(data)
          const appearance = { ...defaults, hair, beard }
          const sheet = deriveCharacter({ ...initialDecisions, ...identity, appearance, heroClass: 'hunter' })
          const i = h * beardOptions.length + b
          for (const [side, facing] of (['west', 'east'] as const).entries()) {
            const id = board.heroIds.length + 1
            table.heroes.push({
              id,
              name: gender + i + facing,
              ancestry,
              heroClass: 'hunter',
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
              color: 'blue',
              combat: gmHeroCombat(sheet),
            })
            board.heroIds.push(id)
            board.tokens.push({
              id,
              heroId: id,
              x: 1 + (pair % columns),
              // Keep tall ears inside the diorama screenshot as the board tilts.
              y: (1 + 2 * Math.floor(pair / columns) + side) * (spaceRows ? 2 : 1),
              name: '',
              facing,
              kind: 'hero',
              color: 'blue',
              symbol: 'initials',
            })
          }
        }
        expect(variants.size, hair).toBe(beardOptions.length)
      }
      await tab('Roupa')
      const poses = new Set<string>()
      for (const name of armorNames) {
        await editor
          .getByRole('group', { name: 'Roupa', exact: true })
          .getByTitle(name, { exact: true })
          .click()
        poses.add(await preview.evaluate((element: HTMLCanvasElement) => element.toDataURL()))
      }
      expect(poses.size).toBe(3)
      await page.getByRole('button', { name: 'Salvar retrato' }).click()
      await expect(editor).toHaveCount(0)
      const saved = await page
        .locator('.character-portrait-display canvas')
        .evaluate((element: HTMLCanvasElement) => element.toDataURL())
      expect(saved).toBe([...poses].at(-1))
    }
    board.rows = Math.max(board.rows, ...board.tokens.map(token => token.y + 2))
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
    const actorIds = board.tokens.map(({ id }) => id)
    await expect(stage(page)).toHaveAttribute('data-actor-ids', actorIds.join(','), { timeout: 15000 })
    await page
      .getByRole('button', { name: 'Restaurar zoom', exact: true })
      .first()
      .evaluate((el: HTMLElement) => el.click())
    await grid.screenshot({ path: info.outputPath(ancestry, 'gm.png') })
    // The native board renders a single scene. Inspect each actor's actual source
    // canvas before lighting and undo only the eastward mirror for comparison.
    const views = await grid.evaluate(async (element, ids) => {
      const modulePath = '/src/battlefield/scene.ts'
      const { actorBounds } = await import(modulePath)
      const boxes = actorBounds.get(element)
      return ids.map(id => {
        const canvas: HTMLCanvasElement | undefined = boxes?.get(id)?.hit?.canvas
        if (!canvas) throw new Error('Missing native portrait for token ' + id)
        const copy = document.createElement('canvas')
        copy.width = canvas.width
        copy.height = canvas.height
        const ctx = copy.getContext('2d')!
        if (id % 2 === 0) ctx.setTransform(-1, 0, 0, 1, copy.width, 0)
        ctx.drawImage(canvas, 0, 0)
        return { id, data: copy.toDataURL() }
      })
    }, actorIds)
    for (const { id, data } of views)
      expect(data === previews[Math.floor((id - 1) / 2)], ancestry + ' token ' + id).toBe(true)
    if (spaceRows) {
      await page.getByRole('button', { name: 'Diorama', exact: true }).click()
      await expect(grid).toHaveAttribute('data-diorama', 'true')
      await expect(stage(page)).toHaveAttribute('data-board', 'diorama')
      await expect(stage(page)).toHaveAttribute('data-actor-ids', actorIds.join(','))
      await grid.screenshot({ path: info.outputPath(ancestry, 'diorama.png') })
    }
  })

test('Ratazana keeps ear and hood choices when the Play Sheet reloads', async ({ page }, info) => {
  const identity = { ancestry: 'ratman', gender: 'feminine' } as const
  await page.addInitScript(choices => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, { ...buyer, ...identity, name: 'Rita', appearance: catalog(identity).defaults })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1440, height: 940 })
  await page.goto('/mesa-local/ficha')
  await page.locator('.sheet-mode').getByText('Editar').click()
  await page.getByRole('button', { name: /^(Adicionar|Editar) retrato$/ }).click()
  await page.getByRole('button', { name: 'Editar miniatura' }).click()
  const editor = page.locator('.look-editor')
  const preview = editor.locator('.look-preview canvas')
  await editor.getByRole('button', { name: 'Ladina encapuzada' }).click()
  const ears = editor.getByRole('group', { name: 'Orelhas', exact: true })
  const images = new Set<string>()
  for (const button of await ears.getByRole('button').all()) {
    await button.click()
    images.add(await preview.evaluate((el: HTMLCanvasElement) => el.toDataURL()))
  }
  expect(images.size).toBe(8)
  await ears.getByRole('button', { name: 'Com argola' }).click()
  const saved = await preview.evaluate((el: HTMLCanvasElement) => el.toDataURL())
  await editor.screenshot({ path: info.outputPath('hood-editor.png') })
  await page.setViewportSize({ width: 390, height: 850 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  await page.getByRole('dialog').screenshot({ path: info.outputPath('mobile.png') })
  await page.getByRole('button', { name: 'Salvar retrato' }).click()
  await page.locator('.sheet-mode').getByText(/Jogar/i).click()
  const sheet = page.locator('.character-heading-play')
  await expect(sheet).toBeVisible()
  await page.reload()
  await expect(sheet).toBeVisible()
  const play = page.locator('.character-portrait-display canvas')
  expect(await play.evaluate((el: HTMLCanvasElement) => el.toDataURL())).toBe(saved)
  await page.setViewportSize({ width: 1440, height: 940 })
  await sheet.screenshot({ path: info.outputPath('play.png') })
})
