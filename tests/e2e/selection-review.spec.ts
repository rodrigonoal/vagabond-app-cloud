import { join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { advancedPlayClass } from '../fixtures/class-play'
import { closeNavigation } from './account-navigation'
import { expectChoice, selectChoice, selectionOptions } from './selection'

const reviewDir = process.env.VAGABOND_SELECTION_REVIEW
const route = '/#ficha'

async function capture(page: Page, name: string) {
  if (reviewDir) await page.screenshot({ path: join(reviewDir, `${name}.png`), animations: 'disabled' })
}

for (const { layout, width, height, touch, english, mode } of [
  { layout: 'desktop', width: 1440, height: 900, touch: false, english: false, mode: 'light' },
  { layout: 'tablet', width: 768, height: 850, touch: true, english: false, mode: 'dark' },
  { layout: 'mobile', width: 390, height: 650, touch: true, english: true, mode: 'dark' },
] as const) {
  test.describe(layout, () => {
    test.use({ viewport: { width, height }, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce' })

    test('abre listas compactas, semânticas e pesquisáveis dentro da área visível', async ({ context, page }) => {
      await context.addInitScript((theme) => localStorage.setItem('vagabond-color-mode', theme), mode)
      const localized = (pt: string, en: string) => english ? en : pt
      const setEnglish = async () => {
        if (!english) return
        await page.locator('.masthead-toggle').waitFor()
        if (await page.getByRole('button', { name: 'Open menu', exact: true }).isVisible()) return
        await page.getByRole('button', { name: 'Abrir menu', exact: true }).click()
        await page.getByRole('button', { name: 'EN — English' }).click()
        await closeNavigation(page)
      }
      await page.goto(route)
      await setEnglish()
      await selectChoice(page.locator('#array'), '7')
      const stat = page.locator('#might')
      await stat.press('Enter')
      const numeric = await selectionOptions(stat)
      expect(await numeric.count()).toBe(4)
      await expect(numeric.and(page.locator('[data-option-id=""]')).locator('.choice-check')).toBeVisible()
      await page.keyboard.press('End')
      await expect(numeric.and(page.locator('[data-option-id="2"]'))).toBeFocused()
      await capture(page, `${layout}-${mode}-numeric`)
      await page.keyboard.press('Enter')
      await expectChoice(stat, '2')
      await expect(stat).toBeFocused()
      await stat.press('Enter')
      await page.keyboard.press('Escape')
      await expect(stat).toBeFocused()

      if (layout === 'desktop') {
        await page.locator('#ancestry .catalog-chooser-trigger').click()
        await page.locator('[data-choice-id="human"] .reference-card-choose').click()
        await page.locator('#heroClass .catalog-chooser-trigger').click()
        await page.locator('[data-choice-id="wizard"] .reference-card-choose').click()
        await page.locator('#spell-class-1 .catalog-chooser-trigger').click()
        const catalog = page.locator('.catalog-chooser-dialog').getByRole('dialog')
        await catalog.getByRole('button', { name: 'Dano', exact: true }).click()
        await page.getByRole('menuitemcheckbox', { name: /^Ácido/ }).click()
        await page.keyboard.press('Escape')
        await catalog.getByRole('button', { name: 'Função', exact: true }).click()
        const selected = page.getByRole('menuitemcheckbox', { name: /^Destruição/ })
        await selected.click()
        await expect(selected).toHaveAttribute('aria-checked', 'true')
        await capture(page, 'desktop-light-multiselect')
        await page.keyboard.press('Escape')
        await catalog.getByRole('button', { name: 'Fechar', exact: true }).click()
      }

      await page.evaluate((choices) => {
        localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
      }, advancedPlayClass('wizard', 10))
      await page.reload()
      await setEnglish()
      const calculator = page.locator('#magia-jogo').getByRole('button', { name: localized('Conjurar', 'Cast'), exact: true })
      if (touch) {
        const jump = page.getByRole('combobox', { name: localized('Ir para seção', 'Jump to section'), exact: true })
        const jumpOptions = await selectionOptions(jump)
        await expect(jumpOptions.and(page.locator('[data-option-id=""]'))).toBeDisabled()
        await capture(page, `${layout}-${mode}-disabled`)
        await page.keyboard.press('Escape')
      }
      await calculator.click()
      const dialog = page.getByRole('dialog', { name: localized('Conjurar', 'Cast'), exact: true })
      await dialog.getByRole('checkbox', { name: localized('Incluir feitiços do Arquimago', 'Include Archwizard spells') }).check()
      const search = dialog.getByRole('searchbox', { name: localized('Buscar feitiços', 'Search spells') })
      const list = dialog.locator('.casting-spell-list')
      await expect(list.getByRole('button')).toHaveCount(5)
      await expect(dialog.getByRole('button', { name: localized('Próximos feitiços', 'Next spells') })).toBeVisible()
      if (layout === 'tablet') await capture(page, 'tablet-dark-long-list')
      if (layout === 'mobile') await page.setViewportSize({ width, height: 430 })
      await search.fill(localized('congelar', 'freeze'))
      const match = list.locator('[data-spell-id=freeze]')
      await expect(match).toBeVisible()
      await expect(match.locator('.rule-markers svg')).not.toHaveCount(0)
      await capture(page, `${layout}-${mode}-search-dialog`)
      await search.press('Tab')
      await expect(match).toBeFocused()
      await match.press('Enter')
      await expect(match).toHaveAttribute('aria-pressed', 'true')
      await expect(dialog).toBeVisible()
    })
  })
}
