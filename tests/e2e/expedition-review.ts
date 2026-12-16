import { expect, type Page, type TestInfo } from '@playwright/test'
import { gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'
import { environmentRecipes, type recipeIds } from '@vagabond/domain/gm-environment-recipes'
import { generateGmTacticalDraft } from '@vagabond/domain/gm-tactical-draft'
import { gmBackup, gmStorageKey, type GmTable } from '@vagabond/domain/gm-table'

export function reviewBoard(table: GmTable, environment: typeof recipeIds[number], seed: number) {
  const draft = generateGmTacticalDraft({
    seed, heroes: table.heroes, size: 'medium', distance: 'standard', mode: 'full', layout: { environment },
    manual: ['bandit', 'archer', seed === 106 ? 'dragon-young' : 'thug'].map(profileId => ({ profileId, copies: 1 })),
  }, gmAreaCoverage)
  expect(draft.status, environment + ' ' + seed).toBe('ready')
  const board = { ...draft.board!, name: environment + ' ' + seed }
  return async (page: Page, info: TestInfo, populated: boolean) => {
    table.sessions[0].encounters[0] = populated
      ? board
      : { ...board, enemies: [], tokens: board.tokens.filter(t => t.kind === 'object') }
    const data = { key: gmStorageKey, value: gmBackup(table) }
    if (page.url() === 'about:blank') {
      await page.addInitScript(({ key, value }) => {
        if (location.pathname === '/gm' && !localStorage.getItem(key)) localStorage.setItem(key, value)
      }, data)
      await page.goto('/gm')
    } else {
      await page.evaluate(({ key, value }) => localStorage.setItem(key, value), data)
      await page.reload()
    }
    const grid = page.locator('.gm-grid')
    await expect(grid).toBeVisible({ timeout: 30000 })
    await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(populated ? 6 : 0, { timeout: 30000 })
    await page.getByRole('button', { name: 'Diorama', exact: true }).click()
    await page.getByRole('button', { name: 'Ajustar e centralizar mapa' }).click()
    await expect(grid).toHaveAttribute('data-diorama', /.+/)
    await expect(grid).toHaveAttribute('data-surface', environmentRecipes[environment].ground)
    await grid.locator('img').evaluateAll((imgs: HTMLImageElement[]) => Promise.all(imgs.map(el => el.decode())))
    const filename = environment + '-' + seed + (populated ? '' : '-empty') + '.png'
    await page.locator('.gm-map-scroll').screenshot({ path: info.outputPath(filename) })
  }
}
