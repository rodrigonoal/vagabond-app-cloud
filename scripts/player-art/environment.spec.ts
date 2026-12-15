// Run from tests/e2e in a disposable copy of gm-table-diorama with the
// current portrait code installed. The environment is independent of preview.
import { expect, test } from '@playwright/test'
import { catalog } from '../../packages/domain/src/appearance'
import { gmRepresentativeHeroes } from '../../packages/domain/src/gm-generation-party'
import { gmBackup, gmStorageKey, initialGmTable } from '../../packages/domain/src/gm-table'
import { generateGmTacticalDraft } from '../../packages/domain/src/gm-tactical-draft'
import { gmAreaCoverage } from '../../packages/domain/src/gm-area-geometry'
import { enableGmAccount } from './account-navigation'

for (const ancestry of process.env.VAGABOND_FACE_REVIEW?.split(',') ?? []) {
  test('map lighting ' + ancestry, async ({ page, context }, info) => {
    await enableGmAccount(context)
    await page.setViewportSize({ width: 1720, height: 1180 })
    await page.goto('/')
    for (const [scene, environment] of (['tavern', 'field', 'cave'] as const).entries()) {
      const table = initialGmTable()
      table.heroes = gmRepresentativeHeroes()
      for (const [i, hero] of table.heroes.entries()) {
        const sprite = hero.combat!.sprite!
        sprite.ancestry = ancestry
        sprite.gender = i === 1 ? 'feminine' : 'masculine'
        const { options: o, defaults } = catalog(sprite)
        sprite.appearance = {
          ...defaults,
          ...(o.wingColor && { wingColor: i === 1 ? 'ice' as const : 'jade' as const }),
          outfit: o.outfit[4 + i],
          skin: i === 1 ? o.skin.at(-1)! : o.skin[0],
          hair: o.hair[(scene + i) % o.hair.length],
          beard: o.beard[(scene + i + 1) % o.beard.length],
          detail: o.detail[1 + (scene + i) % (o.detail.length - 1)],
        }
      }
      const draft = generateGmTacticalDraft({
        seed: 7, heroes: table.heroes, size: 'medium', distance: 'standard', mode: 'full',
        layout: { environment }, manual: ['bandit','archer','thug'].map(profileId => ({ profileId, copies: 1 })),
      }, gmAreaCoverage)
      expect(draft.status).toBe('ready')
      table.sessions[0].encounters[0] = {
        ...draft.board!, name: environment,
        surface: (['wood', 'snow', 'stone'] as const)[scene],
      }
      await page.evaluate(({ key, value, mode }) => {
        localStorage.setItem(key, value)
        localStorage.setItem('vagabond-color-mode', mode)
        localStorage.setItem('vagabond-gm-map-labels', JSON.stringify({ health: false, conditions: false, names: false }))
      }, { key: gmStorageKey, value: gmBackup(table), mode: scene === 2 ? 'dark' : 'light' })
      if (scene === 0) await page.goto('/#gm')
      await page.reload()
      const grid = page.locator('.gm-grid')
      const actors = grid.locator('canvas.pixel-sprite')
      await expect(actors).toHaveCount(6, { timeout: 20000 })
      if (await grid.getAttribute('data-diorama') === 'true')
        await page.getByRole('button', { name: 'Tática', exact: true }).click()
      const pixels = () => actors.evaluateAll((els: HTMLCanvasElement[]) => els.map(el => el.toDataURL()))
      const flat = await pixels()
      await page.getByRole('button', { name: 'Diorama', exact: true }).click()
      await expect(grid).toHaveAttribute('data-diorama', 'true')
      await page.getByRole('button', { name: 'Ajustar e centralizar mapa' }).click()
      await grid.locator('img').evaluateAll((els: HTMLImageElement[]) => Promise.all(els.map(el => el.decode())))
      await page.evaluate(() => document.fonts.ready)
      expect(await pixels()).toEqual(flat)
      await page.locator('.gm-map-scroll').screenshot({ path: info.outputPath(ancestry, environment + '.png') })
    }
  })
}
