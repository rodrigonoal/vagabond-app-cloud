import { expect, test } from '@playwright/test'
import { advancedPlayClass } from '../fixtures/class-play'
import { selectChoice } from './selection'

for (const width of [1440, 390]) {
  test(`explains and corrects Play sheet changes at ${width}px`, async ({ browser }, testInfo) => {
    const mobile = width === 390
    const context = await browser.newContext({ viewport: { width, height: mobile ? 844 : 900 }, hasTouch: mobile, isMobile: mobile })
    try {
      const page = await context.newPage()
      const hero = advancedPlayClass('wizard', 1)
      await page.addInitScript((choices) => {
        const key = 'vagabond-character-draft'
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
      }, {
        ...hero, name: 'Lia', purchases: [{ id: 'dagger', quantity: 1 }, { id: 'trinket', quantity: 1 }],
        weapons: [{ item: 'dagger', copy: 1, grip: '1h', hand: 'left' }],
        tracking: { ...hero.tracking, hp: 3, fatigue: 4, concentration: ['ward'] },
      })
      await page.goto('/#ficha')
      if (mobile) {
        const jump = page.getByRole('combobox', { name: 'Ir para seção' })
        await selectChoice(jump, 'concentracao-jogo')
        await expect(page.getByRole('heading', { name: 'Concentração', exact: true })).toBeFocused()
        await selectChoice(jump, 'pericias-jogo')
        await page.getByText('Todas as perícias', { exact: true }).tap()
      }
      const detect = page.locator('#pericias-jogo').getByRole('button', { name: /Detecção/ })
      if (mobile) await detect.tap()
      else await detect.press('Enter')
      const help = page.getByRole('tooltip')
      await expect(help).toContainText('Percepção 6')
      await expect(help.getByText(/iguale ou supere/i)).toHaveCount(0)
      await page.screenshot({ path: testInfo.outputPath('skill.png'), animations: 'disabled' })
      await page.keyboard.press('Escape')
      await expect(page.getByRole('button', { name: 'Usar perícias' })).toHaveCount(0)
      const guide = page.getByRole('button', { name: 'Explorar e viajar' })
      await guide.click()
      const guideDialog = page.getByRole('dialog', { name: /Explorar e viajar/i })
      await expect(guideDialog.locator('details[open]')).toHaveCount(0)
      await guideDialog.getByText('Exploração', { exact: true }).click()
      await guideDialog.getByText('Procurar', { exact: true }).click()
      await expect(guideDialog.getByText(/Passe uma Cena procurando/i)).toBeVisible()
      await guideDialog.getByText('Viagem', { exact: true }).click()
      await expect(guideDialog.getByText(/Passe uma Cena procurando/i)).toBeHidden()
      await guideDialog.getByText(/limite antes do descanso/i).click()
      await expect(guideDialog.getByText(/viajar por duas Jornadas/i)).toBeVisible()
      await page.screenshot({ path: testInfo.outputPath('travel.png'), animations: 'disabled' })
      await guideDialog.getByRole('button', { name: 'Fechar' }).click()
      await expect(guide).toBeFocused()

      const spells = page.locator('#magia-jogo')
      await spells.locator('summary').first().click()
      await expect(spells.locator('.known-spells').getByRole('button', { name: /^Conjurar/i })).toHaveCount(0)
      await spells.getByRole('button', { name: 'Por que não posso conjurar?' }).click()
      const equipment = page.getByRole('dialog', { name: 'Equipamento em Mãos' })
      await expect(equipment.getByText(/libere as duas mãos/)).toBeVisible()
      await equipment.getByRole('checkbox', { name: 'Equipar · Foco · Mão direita' }).check()
      await equipment.getByRole('button', { name: 'Fechar' }).click()
      const cast = spells.getByRole('button', { name: 'Conjurar', exact: true })
      const castIcon = cast.locator('svg.lucide-sparkles')
      const manaIcon = page.locator('.play-metric.metric-mana dt > svg')
      await expect(cast).toBeEnabled()
      await expect(castIcon).toBeVisible()
      await expect(cast).toHaveCSS('color', await manaIcon.evaluate((icon) => getComputedStyle(icon).color))
      await expect(castIcon).toHaveCSS('color', await manaIcon.evaluate((icon) => getComputedStyle(icon).color))
      if (!mobile) {
        await page.getByRole('button', { name: 'Tema escuro', exact: true }).click()
        await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
        await expect(cast).toHaveCSS('color', await manaIcon.evaluate((icon) => getComputedStyle(icon).color))
        await expect(castIcon).toHaveCSS('color', await manaIcon.evaluate((icon) => getComputedStyle(icon).color))
        await page.getByRole('button', { name: 'Tema claro', exact: true }).click()
      }
      await page.getByRole('button', { name: 'Trocar equipamento em mãos' }).click()
      await expect(equipment.getByRole('checkbox', { name: 'Equipar · Foco · Mão direita' })).toBeChecked()
      await equipment.getByRole('button', { name: 'Fechar' }).click()

      await page.getByRole('button', { name: 'Descansar', exact: true }).click()
      await page.getByRole('button', { name: 'Tomar fôlego' }).click()
      const breather = page.getByRole('dialog', { name: 'Descanso' })
      await expect(breather).toContainText('Uma vez a cada 6 horas')
      await expect(breather.getByRole('definition')).toHaveText('3 → 4')
      await page.screenshot({ path: testInfo.outputPath('recovery.png'), animations: 'disabled' })
      await breather.getByRole('button', { name: 'Fechar' }).click()
      await expect(page.locator('#play-hp-value')).toHaveText('3 / 4')
      await page.getByRole('button', { name: 'Aumentar · Fadiga' }).click()
      const fatigue = page.getByRole('dialog', { name: /Atingir 5 de Fadiga/i })
      await expect(fatigue).toContainText('3/4 → 0/0')
      await page.screenshot({ path: testInfo.outputPath('fatigue.png'), animations: 'disabled' })
      await fatigue.getByRole('button', { name: 'Confirmar Fadiga 5' }).click()
      await page.getByRole('button', { name: 'Diminuir · Sorte' }).click()
      await page.getByRole('button', { name: 'Desfazer Fadiga 5' }).click()
      await expect(page.locator('#play-hp-value')).toHaveText('3 / 4')
      await expect(page.locator('#play-luck-value')).toHaveText('3 / 4')

      const conditions = page.locator('#estados-jogo')
      await conditions.getByRole('button', { name: 'Adicionar estados' }).click()
      const picker = page.getByRole('dialog')
      await picker.getByRole('checkbox', { name: 'Incapacitado', exact: true }).check()
      await picker.getByRole('button', { name: 'Adicionar', exact: true }).click()
      await expect(spells.getByText('Incapacitado: não pode agir nem conjurar.', { exact: false })).toBeVisible()
      await spells.getByRole('button', { name: 'Ver Estados' }).click()
      await expect(conditions.getByRole('heading', { name: 'Estados', exact: true })).toBeFocused()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    } finally { await context.close() }
  })
}
