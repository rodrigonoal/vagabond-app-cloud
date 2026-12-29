import { expect, test } from '@playwright/test'
import { leagueReferenceParty } from '../fixtures/league-reference-party'
import { buyer } from '../fixtures/purchases'

for (const [width, height] of [[1280, 720], [390, 844], [320, 568]]) {
  test('consulta a perícia, rola pelo valor e volta ao ataque em ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.addInitScript(choices => {
      localStorage.setItem('vagabond-color-mode', 'dark')
      localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
    }, { ...leagueReferenceParty()[1], tracking: { hp: 4, luck: 3 } })
    await page.goto('/ficha')
    if (width < 720) await page.locator('.play-skill-toggle summary').click()
    const row = page.locator('.play-skill-list li').filter({ has: page.locator('.skill-roll') }).first()
    const dice = page.locator('.quick-dice-panel')
    await row.locator('.play-skill-help').click()
    await expect(page.getByRole('tooltip').first()).toBeVisible()
    await expect(dice).toHaveCount(0)
    await page.keyboard.press('Escape')
    const roll = row.locator('.skill-roll')
    await roll.press('Enter')
    await expect(dice.locator('.quick-dice-result-die')).toHaveCount(1)
    await expect(dice.locator('.roll-context output')).toContainText('contra')
    await page.keyboard.press('Escape')
    await expect(roll).toBeFocused()
    const attack = page.locator('.play-attacks h3 .play-attack-roll').first()
    await attack.click()
    await expect(dice.locator('.quick-dice-result-die')).toHaveCount(0)
    await dice.locator('.quick-dice-roll').click()
    await expect(dice.locator('.roll-context')).toContainText('Adaga')
    await dice.getByRole('button', { name: 'Voltar à ficha' }).click()
    await expect(attack).toBeFocused()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  })
}

test('muda o tema em outra aba e a entrega pelo grimório sem perder o feitiço nem gastar Mana', async ({ page }) => {
  await page.addInitScript(choices => localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices })), {
    ...buyer, heroClass: 'wizard', trainings: { 0: 'brawl', 1: 'detect' },
    spells: { 'class-1': 'freeze', 'class-2': 'ward', 'class-3': 'enchant', 'class-4': 'gust' },
    tracking: { hp: 4, mana: 1, luck: 4 },
  })
  await page.goto('/ficha')
  await page.getByRole('button', { name: 'Grimório', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Conjurar' })
  await dialog.locator('[data-spell-id=freeze]').click()
  await dialog.locator('[data-delivery-id=cone]').click()
  await expect(dialog.locator('.casting-preview polygon')).toBeVisible()
  const settings = await page.context().newPage()
  await settings.goto('/ficha')
  await settings.getByRole('button', { name: 'Tema escuro', exact: true }).click()
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
  await settings.close()
  await expect(dialog.locator('.casting-preview polygon')).toBeVisible()
  await dialog.locator('[data-delivery-id=sphere]').click()
  await expect(dialog.locator('.casting-preview ellipse')).toBeVisible()
  await expect(dialog.locator('.casting-area')).toContainText('Congelar')
  await page.keyboard.press('Escape')
  await expect(page.locator('#play-mana-value')).toContainText('1 / 4')
})
