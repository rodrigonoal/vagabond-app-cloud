import { expect, test } from '@playwright/test'
import { enableGmAccount } from './account-navigation'
import { initialDecisions, type Decisions } from '../../packages/domain/src/choices'
import { armorStyles, catalog, normalizeAppearance } from '../../packages/domain/src/appearance'
import { deriveCharacter } from '../../packages/domain/src/character'
import { gmBackup, gmHeroAppearance, gmStorageKey, initialGmTable } from '../../packages/domain/src/gm-table'
import { gmHeroCombat } from '../../packages/domain/src/gm-hero-combat'

for (const ancestry of process.env.VAGABOND_BODY_REVIEW?.split(',') ?? []) {
  test('every outfit in the editor and both GM facings for ' + ancestry, async ({ page, context }, info) => {
    await enableGmAccount(context)
    await page.setViewportSize({ width: 1550, height: 1100 })
    const table = initialGmTable()
    const board = table.sessions[0].encounters[0]
    table.heroes = []
    board.enemies = []
    board.heroIds = []
    board.tokens = []
    const saved: string[] = []
    await page.goto('/#ficha')
    for (const [row, gender] of (['masculine', 'feminine'] as const).entries()) {
      const base = { ancestry, gender }
      const { options, defaults } = catalog(base)
      const clothes = options.outfit
        .filter((v) => !armorStyles.some((armor) => v === armor))
        .concat(...armorStyles)
      const choices: Decisions = {
        ...initialDecisions,
        ...base,
        heroClass: 'hunter',
        appearance: normalizeAppearance(base, { ...defaults, beard: 'none', detail: 'plain' }),
      }
      await page.evaluate(
        (state) =>
          localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices: state })),
        choices
      )
      await page.reload()
      await page.getByRole('button', { name: /^(Adicionar|Editar) retrato$/ }).click()
      await page.getByRole('button', { name: 'Editar miniatura' }).click()
      const editor = page.locator('.look-editor')
      await editor.getByRole('tab', { name: 'Roupa', exact: true }).click()
      const buttons = editor.locator('[data-field="outfit"] button')
      await expect(buttons).toHaveCount(clothes.length)
      const labels = await buttons.evaluateAll((items) => items.map((item) => item.getAttribute('title')))
      expect(labels.slice(-3)).toEqual(['Armadura leve', 'Armadura média', 'Armadura pesada'])
      const canvas = editor.locator('.look-preview canvas')
      const sample = process.env.VAGABOND_BASE_WARDROBE ? clothes.filter(c => c !== 'laurewind') : clothes
      for (const [index, outfit] of sample.entries()) {
        const button = buttons.nth(clothes.indexOf(outfit))
        await button.click()
        await expect(button).toHaveAttribute('aria-pressed', 'true')
        saved.push(await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL()))
        await canvas.screenshot({ path: info.outputPath(ancestry, gender + '-' + index + '.png') })
        if (index === 0) await editor.screenshot({ path: info.outputPath(ancestry, gender + '.png') })
        const sheet = deriveCharacter({
          ...choices,
          appearance: normalizeAppearance(base, { ...choices.appearance, outfit }),
        })
        for (const [side, facing] of (['west', 'east'] as const).entries()) {
          const id = board.heroIds.length + 1
          table.heroes.push({
            id,
            name: 'Review ' + id,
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
            x: 1 + index,
            y: 1 + 2 * row + side,
            name: '',
            facing,
            kind: 'hero',
            color: 'blue',
            symbol: 'initials',
          })
        }
      }
      await page.getByRole('button', { name: 'Salvar retrato' }).click()
      await expect(editor).toHaveCount(0)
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
    await expect(canvases).toHaveCount(saved.length * 2, { timeout: 15000 })
    await page
      .getByRole('button', { name: 'Restaurar zoom', exact: true })
      .first()
      .evaluate((e: HTMLElement) => e.click())
    await grid.screenshot({ path: info.outputPath(ancestry, 'gm.png') })
    const result = await canvases.evaluateAll((sprites: HTMLCanvasElement[]) =>
      sprites.map((canvas) => {
        const id = Number(canvas.closest('[data-token]')!.getAttribute('data-token'))
        const copy = document.createElement('canvas')
        copy.width = canvas.width
        copy.height = canvas.height
        const ctx = copy.getContext('2d')!
        if (id % 2 === 0) ctx.setTransform(-1, 0, 0, 1, copy.width, 0)
        ctx.drawImage(canvas, 0, 0)
        return { id, data: copy.toDataURL() }
      })
    )
    for (const { id, data } of result)
      expect(data === saved[Math.floor((id - 1) / 2)], ancestry + ' token ' + id).toBe(true)
  })
}
