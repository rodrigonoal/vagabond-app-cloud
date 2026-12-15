import { expect, test } from '@playwright/test'
import { enableGmAccount } from './account-navigation'
import { chooseCatalog } from './catalog'
import { initialDecisions } from '../../packages/domain/src/choices'
import { catalog } from '../../packages/domain/src/appearance'
import { deriveCharacter } from '../../packages/domain/src/character'
import { gmBackup, gmHeroAppearance, gmStorageKey, initialGmTable } from '../../packages/domain/src/gm-table'
import { gmHeroCombat } from '../../packages/domain/src/gm-hero-combat'

// Opt in for a production review. Inspect real editor choices on both bases,
// then compare those exact native pixels to the saved party on the board.
for (const ancestry of process.env.VAGABOND_FACE_REVIEW?.split(',') ?? [])
  test('fitted portrait review in the editor and GM Desk ' + ancestry, async ({ page, context }, info) => {
    await enableGmAccount(context)
    await page.setViewportSize({ width: 1440, height: 1980 })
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
      if (options.wingColor) {
        await tab('Detalhes')
        const feathers = editor.locator('[data-field="wingColor"]')
        const choose = feathers.locator('button').nth(options.wingColor.indexOf('azure'))
        const pixels = () => preview.evaluate((el: HTMLCanvasElement) => el.toDataURL())
        const linked = await pixels()
        await choose.click()
        expect(await pixels()).not.toBe(linked)
        const match = feathers.getByRole('button', { name: 'Igual ao cabelo' })
        expect(await match.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)).toBe(true)
        await match.click()
        expect(await pixels()).toBe(linked)
        await choose.click()
        defaults.wingColor = 'azure'
        await editor.screenshot({ path: info.outputPath(ancestry, gender + '-wings.png') })
        await tab('Cabeça')
      }
      const beardOptions = options.beard
      const showBeards = beardOptions.length > 1
      const reviewSuits = process.env.VAGABOND_SUIT_REVIEW === '1'
      await tab(showBeards ? 'Rosto' : 'Cabeça')
      await editor.screenshot({ path: info.outputPath(ancestry, gender + '-editor.png') })
      for (const [h, hair] of options.hair.entries()) {
        await tab('Cabeça')
        await editor.locator('button:has([data-crop="hair"])').nth(h).click()
        if (reviewSuits) {
          await tab('Roupa')
          const index = h % 4 === 0 ? 0 : 3 + (h % 4)
          defaults.outfit = options.outfit[index]
          await editor.locator('button:has([data-crop="outfit"])').nth(index).click()
          await editor.screenshot({ path: info.outputPath(ancestry, gender + '-' + defaults.outfit + '.png') })
          await tab('Cabeça')
        }
        if (showBeards) await tab('Rosto')
        const variants = new Set<string>()
        for (const [b, beard] of beardOptions.entries()) {
          if (showBeards) await editor.locator('button:has([data-crop="beard"])').nth(b).click()
          const data = await preview.evaluate((element: HTMLCanvasElement) => element.toDataURL())
          previews.push(data)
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
              x: 1 + (i % 10),
              y: 1 + j * 6 + 2 * Math.floor(i / 10) + side,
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
      for (const name of ['Armadura leve', 'Armadura média', 'Armadura pesada']) {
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
    const canvases = grid.locator('canvas.pixel-sprite')
    await expect(canvases).toHaveCount(previews.length * 2, { timeout: 15000 })
    await page
      .getByRole('button', { name: 'Restaurar zoom', exact: true })
      .first()
      .evaluate((el: HTMLElement) => el.click())
    await page.setViewportSize({ width: 1440, height: 1040 })
    await grid.screenshot({ path: info.outputPath(ancestry, 'gm.png') })
    const views = await canvases.evaluateAll((sprites: HTMLCanvasElement[]) =>
      sprites.map((canvas) => {
        const token = canvas.closest('[data-token]')!
        const id = Number(token.getAttribute('data-token'))
        const copy = document.createElement('canvas')
        copy.width = canvas.width
        copy.height = canvas.height
        const ctx = copy.getContext('2d')!
        if (id % 2 === 0) ctx.setTransform(-1, 0, 0, 1, copy.width, 0)
        ctx.drawImage(canvas, 0, 0)
        return { id, data: copy.toDataURL() }
      })
    )
    for (const { id, data } of views)
      expect(data === previews[Math.floor((id - 1) / 2)], ancestry + ' token ' + id).toBe(true)
  })
