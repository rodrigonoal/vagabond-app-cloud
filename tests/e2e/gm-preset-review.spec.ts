import { expect, test } from '@playwright/test'
import { gmAreaCoverage } from '../../packages/domain/src/gm-area-geometry'
import { gmRepresentativeHeroes } from '../../packages/domain/src/gm-generation-party'
import { gmBackup, gmStorageKey, initialGmTable } from '../../packages/domain/src/gm-table'
import { generateGmTacticalDraft } from '../../packages/domain/src/gm-tactical-draft'
import { enableGmAccount } from './account-navigation'

const environments = ['room','dungeon','crypt','cave','clearing','forest','road',
  'camp','tavern','warehouse','ruins','market','crossing'] as const

// Opt-in contact sheets from the real GM Desk, including its saved-map loader.
test.describe('environment production', () => {
  test.skip(!process.env.GM_ART_REVIEW, 'Run with GM_ART_REVIEW=1 for the visual review')
  test.describe.configure({ mode: 'parallel' })
  for (const environment of environments) test(environment, async ({ context, page }, info) => {
    test.setTimeout(180000)
    await enableGmAccount(context)
    await page.setViewportSize({width: 1440, height: 1180})
    const table = initialGmTable()
    table.heroes = gmRepresentativeHeroes()
    await page.goto('/#gm')
    for (const seed of [63, 117]) for (const size of ['small','medium','large'] as const) {
      const draft = generateGmTacticalDraft({ seed, size, mode: 'full', distance: 'standard', heroes: table.heroes,
        layout: { environment }, manual: [{profileId: 'bear', copies: 1, variant: 0}, {profileId:'wolf',copies:1,variant:0}] }, gmAreaCoverage)
      expect(draft.board, size + ' ' + seed).toBeDefined()
      table.sessions[0].encounters[0] = draft.board!
      await page.evaluate(({key, value, theme}) => {
        localStorage.setItem(key, value)
        localStorage.setItem('vagabond-color-mode', theme)
      }, {key:gmStorageKey, value:gmBackup(table), theme: seed === 63 ? 'light' : 'dark'})
      await page.reload()
      const grid = page.locator('.gm-grid')
      await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(5, {timeout: 20000})
      await grid.locator('img').evaluateAll((images: HTMLImageElement[]) => Promise.all(images.map(image => image.decode())))
      await grid.screenshot({path:info.outputPath(environment+'-'+size+'-'+seed+'.png')})
    }
  })
})
