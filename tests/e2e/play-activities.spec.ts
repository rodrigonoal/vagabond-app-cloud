import { test, expect } from '@playwright/test'
import { switchNavigationLanguage } from './account-navigation'
import { expectChoice, selectChoice } from './selection'
import { advancedPlayClass } from '../fixtures/class-play'

test('Recall swaps once, previews repeated Fatigue, and can undo the whole latest swap', async ({ page }) => {
  const hero = advancedPlayClass('wizard', 1)
  await page.addInitScript(
    (hero) => {
      localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices: hero }))
    },
    {
      ...hero,
      perks: { initial: { id: 'esoteric-recall' } },
      tracking: { ...hero.tracking, fatigue: 1, counters: { study: 2 } },
    },
  )
  await page.goto('/#ficha')
  const study = page.locator('#recursos-jogo .play-recovery-actions button').first()
  const modal = page.getByRole('dialog', { name: 'Estudar' })
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices)
  const pick = async (spell: string) => {
    await study.click()
    await modal.getByRole('button', { name: 'Repertório flexível' }).click()
    await selectChoice(modal.locator('#study-source'), 'spell/class-2')
    await modal.locator('.catalog-chooser-trigger').click()
    await page.locator('[data-choice-id=' + spell + '] .reference-card-choose').click()
  }
  const confirm = modal.getByRole('button', { name: 'Confirmar troca' })
  await pick('tempo')
  await confirm.click()
  await expect.poll(async () => (await saved()).spells['class-2']).toBe('tempo')
  await pick('freeze')
  await expect(confirm).toBeDisabled()
  await modal.getByRole('checkbox').check()
  await confirm.click()
  await expect.poll(async () => (await saved()).tracking.fatigue).toBe(2)
  await study.click()
  await modal.getByRole('button', { name: 'Desfazer última alteração' }).click()
  await modal.getByRole('button', { name: 'Confirmar correção' }).click()
  await expect.poll(async () => (await saved()).tracking.fatigue).toBe(1)
  expect((await saved()).spells['class-2']).toBe('tempo')
  expect((await saved()).progress.revisions).toHaveLength(1)
  expect((await saved()).tracking.counters.study).toBe(2)
})

for (const [width, theme, english] of [
  [320, 'dark', true],
  [1440, 'light', false],
] as const) {
  test('offline Study, My turn and Rest ' + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 820 })
    const hero = advancedPlayClass('wizard', 6)
    await page.addInitScript(
      ({ theme, hero }) => {
        localStorage.setItem('vagabond-color-mode', theme)
        if (!localStorage.getItem('vagabond-character-draft'))
          localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices: hero }))
      },
      { theme, hero: { ...hero, tracking: { ...hero.tracking, temporarySpells: ['guide'], counters: { study: 1 } } } },
    )
    await page.goto('/#ficha')
    if (english) {
      await expect(page.locator('.masthead-toggle')).toBeVisible()
      await switchNavigationLanguage(page)
    }
    const t = (pt: string, en: string) => (english ? en : pt)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const dialog = page.getByRole('dialog')
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices)
    const study = page.locator('#recursos-jogo').getByRole('button', { name: t('Estudar', 'Study') })
    await expect(study).toBeVisible()
    await page.context().setOffline(true)
    const before = await saved()
    await button(t('Meu turno', 'My turn')).click()
    await expect(dialog.getByRole('combobox')).toHaveCount(2)
    await expect(dialog.locator('details, p')).toHaveCount(0)
    await selectChoice(dialog.locator('#turn-move'), 'move')
    await selectChoice(dialog.locator('#turn-action'), 'prepare')
    await expectChoice(dialog.locator('#turn-move'), 'move')
    await expectChoice(dialog.locator('#turn-action'), 'prepare')
    await dialog.screenshot({ animations: 'disabled', path: info.outputPath('turn.png') })
    await page.keyboard.press('Escape')
    expect(await saved()).toEqual(before)
    await button(t('Meu turno', 'My turn')).click()
    await expectChoice(dialog.locator('#turn-move'), 'move')
    await expectChoice(dialog.locator('#turn-action'), 'prepare')
    await page.keyboard.press('Escape')
    await study.click()
    await expect(dialog).toContainText('1 → 3')
    await expect(dialog).toContainText(t('Rato de biblioteca', 'Bookworm'))
    await dialog.screenshot({ animations: 'disabled', path: info.outputPath('study.png') })
    await button(t('Cancelar', 'Cancel')).click()
    expect(await saved()).toEqual(before)
    await study.click()
    await selectChoice(dialog.locator('#study-source'), 'spell/class-2')
    await dialog.locator('#study-spell .catalog-chooser-trigger').click()
    await page.locator('[data-choice-id=tempo] .reference-card-choose').click()
    await expect(dialog).toContainText('1 → 3')
    await button(t('Confirmar estudo', 'Confirm Study')).evaluate((element) => {
      ;(element as HTMLButtonElement).click()
      ;(element as HTMLButtonElement).click()
    })
    await expect.poll(async () => (await saved()).tracking.counters.study).toBe(3)
    expect((await saved()).progress.revisions).toHaveLength(1)
    expect((await saved()).spells['class-2']).toBe('tempo')
    await study.click()
    await button(t('Dados', 'Dice')).click()
    await expect(dialog).toContainText('3 → 2')
    await button(t('Confirmar', 'Confirm')).click()
    await expect.poll(async () => (await saved()).tracking.counters.study).toBe(2)
    await page.locator('#recursos-jogo .play-recovery-actions button').last().click()
    await dialog.screenshot({ animations: 'disabled', path: info.outputPath('rest.png') })
    await button(t('Confirmar Descanso', 'Confirm Rest')).click()
    await expect.poll(async () => (await saved()).tracking.hp).toBeGreaterThan(4)
    expect((await saved()).tracking.temporarySpells).toEqual(['guide'])
    await page.context().setOffline(false)
    await page.reload()
    await expect(page.locator('#play-study-value')).toHaveText('2')
    expect((await saved()).spells['class-2']).toBe('tempo')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  })
}
