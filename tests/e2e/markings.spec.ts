import { writeFileSync, mkdirSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { enableGmAccount } from './account-navigation'
import { initialDecisions, type Decisions } from '../../packages/domain/src/choices'
import { catalog, normalizeAppearance } from '../../packages/domain/src/appearance'
import { deriveCharacter } from '../../packages/domain/src/character'
import { gmBackup, gmHeroAppearance, gmStorageKey, gmLimits, initialGmTable } from '../../packages/domain/src/gm-table'
import { gmHeroCombat } from '../../packages/domain/src/gm-hero-combat'

for (const ancestry of process.env.VAGABOND_MARK_REVIEW?.split(',') ?? []) {
  test(
    'every hairstyle and marking in the editor and both GM facings for ' + ancestry,
    async ({ page, context }, info) => {
      await enableGmAccount(context)
      await page.setViewportSize({ width: 1820, height: 2020 })
      const table = initialGmTable()
      const board = table.sessions[0].encounters[0]
      table.heroes = []
      board.enemies = []
      board.heroIds = []
      board.tokens = []
      mkdirSync(info.outputPath(ancestry), { recursive: true })
      const saved: string[] = []
      await page.goto('/#ficha')
      board.columns = 14
      board.rows = 17
      let row = 0
      for (const [, gender] of (['masculine', 'feminine'] as const).entries()) {
        const base = { ancestry, gender }
        const { options, defaults } = catalog(base)
        const choices: Decisions = {
          ...initialDecisions,
          ...base,
          heroClass: 'hunter',
          ...(ancestry === 'harpy' && process.env.VAGABOND_PERCH && {
            purchases: [{ id: 'longsword', quantity: 1 }],
            weapons: [{item:'longsword', copy: 1, grip:'1h' as const,hand:'right' as const}],
          }),
          appearance: normalizeAppearance(base, { ...defaults, beard: 'none', detail: 'plain' }),
        }
        await page.evaluate(
          (state) => localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices: state })),
          choices,
        )
        await page.reload()
        await page.getByRole('button', { name: /^(Adicionar|Editar) retrato$/ }).click()
        await page.getByRole('button', { name: 'Editar miniatura' }).click()
        const editor = page.locator('.look-editor')
        const haircuts = editor.locator('[data-field="hair"] button')
        const details = editor.locator('[data-field="detail"] button')
        await expect(haircuts).toHaveCount(options.hair.length)
        await expect(details).toHaveCount(options.detail.length)
        const canvas = editor.locator('.look-preview canvas')
        for (const [style, hair] of options.hair.entries()) {
          await haircuts.nth(style).evaluate((b: HTMLElement) => b.click())
          await expect(haircuts.nth(style)).toHaveAttribute('aria-pressed', 'true')
          for (const [index, detail] of options.detail.entries()) {
            await details.nth(index).evaluate((b: HTMLElement) => b.click())
            await expect(details.nth(index)).toHaveAttribute('aria-pressed', 'true')
            const data = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL())
            saved.push(data)
            writeFileSync(
              info.outputPath(ancestry, row + '-' + index + '.png'),
              Buffer.from(data.split(',')[1], 'base64'),
            )
            const sheet = deriveCharacter({
              ...choices,
              appearance: normalizeAppearance(base, { ...defaults, hair, beard: 'none', detail }),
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
                x: 1 + index + 6 * side,
                y: 2 + row,
                name: '',
                facing,
                kind: 'hero',
                color: 'blue',
                symbol: 'initials',
              })
            }
          }
          if (style === options.hair.length - 1)
            await editor.screenshot({ path: info.outputPath(ancestry, gender + '.png') })
          row++
        }
        await page.getByRole('button', { name: 'Salvar retrato' }).click()
        await expect(editor).toHaveCount(0)
      }
      const batches = table.heroes.length > gmLimits.heroes ? ['west', 'east'] : ['both']
      for (const facing of batches) {
        const fixture = structuredClone(table)
        const encounter = fixture.sessions[0].encounters[0]
        if (facing !== 'both') {
          encounter.tokens = encounter.tokens.filter((t) => t.facing === facing)
          const included = new Set(encounter.tokens.map((t) => t.id))
          encounter.heroIds = encounter.heroIds.filter((id) => included.has(id))
          fixture.heroes = fixture.heroes.filter((h) => included.has(h.id))
        }
        await page.evaluate(
          ({ key, value }) => {
            localStorage.setItem(key, value)
            localStorage.setItem(
              'vagabond-gm-map-labels',
              JSON.stringify({ health: false, conditions: false, names: false }),
            )
          },
          { key: gmStorageKey, value: gmBackup(fixture) },
        )
        await page.goto('/#gm')
        if (facing === 'east') await page.reload()
        const grid = page.locator('.gm-grid')
        const canvases = grid.locator('canvas.pixel-sprite')
        await expect(canvases).toHaveCount(encounter.tokens.length, { timeout: 15000 })
        await page
          .getByRole('button', { name: 'Restaurar zoom', exact: true })
          .first()
          .evaluate((e: HTMLElement) => e.click())
        await grid.screenshot({ path: info.outputPath(ancestry, facing === 'both' ? 'gm.png' : facing + '.png') })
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
          }),
        )
        for (const { id, data } of result)
          expect(data === saved[Math.floor((id - 1) / 2)], ancestry + ' token ' + id).toBe(true)
      }
    },
  )
}
