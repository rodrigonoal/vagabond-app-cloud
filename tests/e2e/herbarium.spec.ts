import { expect, test } from '@playwright/test'
import { advancedPlayClass } from '../fixtures/class-play'
import { closeNavigation, enableGmAccount, openNavigation, switchNavigationLanguage } from './account-navigation'
import { referenceLabels, referencePages, gmLibraryPages } from '../../apps/web/src/sheet/reference-routes'

for (const [width, height] of [[1440, 900], [768, 1024], [320, 800]] as const) {
  test.describe('Herbarium · ' + width + ' px', () => {
    test.use({ viewport: { width, height }, hasTouch: width < 1000, isMobile: width < 1000, reducedMotion: 'reduce' })

    test('mantém a ficha, a Conjuração e os catálogos nos dois idiomas', async ({ context, page }, info) => {
      await enableGmAccount(context)
      await page.addInitScript((hero) => {
        if (!localStorage.getItem('vagabond-character-draft')) {
          const tracking = { ...hero.tracking, wildShape: 'cat', concentration: ['polymorph'], fatigue: 2, conditions: [{ id: 'prone', note: '' }] }
          localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices: { ...hero, tracking } }))
        }
      }, advancedPlayClass('druid', 1))
      await page.goto('/?odyssey=night#ficha')

      await expect(page.locator('.masthead')).toBeVisible()
      await openNavigation(page)
      await page.getByRole('button', { name: 'Tema Herbarium' }).click()
      await closeNavigation(page)
      await expect(page.locator('html')).toHaveAttribute('data-sheet-theme', 'herbarium')

      for (const language of ['pt', 'en'] as const) {
        const english = language === 'en'
        if (english) await switchNavigationLanguage(page)
        await expect(page.locator('html')).toHaveAttribute('lang', english ? 'en' : 'pt-BR')
        await page.evaluate(() => { location.hash = 'ficha' })
        await expect(page.locator('#forma-selvagem-jogo')).toBeVisible()
        const open = page.getByRole('button', { name: english ? 'Open spell calculator' : 'Abrir calculadora de magia' })
        await open.click()
        const calculator = page.getByRole('dialog', { name: english ? 'Spell Calculator' : 'Calculadora de Magia' })
        await expect(calculator.getByRole('combobox', { name: english ? 'Spell' : 'Feitiço', exact: true })).toBeVisible()
        const bounds = (await calculator.boundingBox())!
        expect(bounds.y + bounds.height).toBeLessThanOrEqual(height)
        if (process.env.UI_THEME_REVIEW === '1') {
          await page.screenshot({ path: info.outputPath('calculadora-' + language + '.png'), animations: 'disabled' })
        }
        await page.keyboard.press('Escape')

        for (const [category, route] of Object.entries(referencePages) as [keyof typeof referencePages, string][]) {
          await page.evaluate((hash) => { location.hash = hash }, route)
          await expect(page.getByRole('heading', { level: 1, name: referenceLabels[category][english ? 1 : 0], exact: true })).toBeVisible()
          expect(await page.locator('html').evaluate((root) => root.scrollWidth)).toBe(width)
        }
      }

      for (const route of Object.values(gmLibraryPages)) {
        await page.evaluate((hash) => { location.hash = hash }, route)
        if (route === gmLibraryPages.guide) {
          await expect(page.getByRole('heading', { level: 1, name: 'GM Guide' })).toBeVisible()
        } else {
          const tabs = page.getByRole('navigation', { name: 'GM catalogs' })
          await expect(tabs.locator('a[aria-current=page]')).toHaveAttribute('href', '#' + route)
        }
      }
      await page.evaluate(() => { location.hash = 'herois' })
      await expect(page.locator('#heroes-heading')).toBeVisible()
      await page.evaluate(() => { location.hash = 'gm' })
      await expect(page.locator('.gm-board').first()).toBeAttached()
      expect(await page.locator('html').evaluate((root) => root.scrollWidth)).toBe(width)
    })
  })
}
