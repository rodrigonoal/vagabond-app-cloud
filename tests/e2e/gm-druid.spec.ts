import { expect, test } from '@playwright/test'
import { creatureVariants } from '@vagabond/rulebook/gm-creatures'
import { gmDruidBeasts } from '@vagabond/domain/gm-druid'
import { gmCreatureFootprint } from '@vagabond/domain/gm-size'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { presentationFixture } from '../fixtures/gm-presentation'
import { enableGmAccount } from './account-navigation'

test('exibe cada forma do druida no mapa, no Tático e na apresentação', async ({ context, page }) => {
  test.setTimeout(180_000)
  await enableGmAccount(context)
  const { table, hero, encounter } = presentationFixture()
  Object.assign(hero, { name: 'Lua', heroClass: 'Druida', level: 10, conditions: ['sickened'] })
  encounter.columns = 18
  encounter.rows = 13
  encounter.tokens[0].x = 8
  encounter.tokens[0].y = 6
  await page.addInitScript(({ stored, key }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, stored)
  }, { stored: gmBackup(table), key: gmStorageKey })
  await page.goto('/')
  await page.getByRole('link', { name: 'Mesa', exact: true }).click()
  await page.getByRole('button', { name: 'Lua', exact: true }).click()
  const panel = page.getByRole('region', { name: 'Participante selecionado' })
  const formControl = panel.locator('details').filter({ has: page.getByText('Metamorfose', { exact: true }) }).first()
  await formControl.locator('summary').first().click()
  const map = page.getByRole('region', { name: 'Grade de combate' })
  const marker = map.locator('[data-token="1"]')
  const presentation = context.waitForEvent('page')
  await page.getByRole('button', { name: 'Exibir aos jogadores', exact: true }).click()
  const display = await presentation
  await page.bringToFront()

  for (const profile of gmDruidBeasts) {
    for (const [variant, details] of creatureVariants(profile).entries()) {
      await test.step(`${profile.name} · ${details.size}`, async () => {
        await formControl.getByRole('button', { name: 'Escolher forma', exact: true }).click()
        const dialog = page.getByRole('dialog', { name: 'Escolher forma' })
        const choices = dialog.getByLabel('Forma da fera')
        await choices.selectOption(profile.id)
        if (profile.id === 'dog') await dialog.getByLabel('Variante').selectOption(String(variant))
        await dialog.getByRole('button', { name: 'Assumir forma' }).click()
        await expect(dialog).toBeHidden()
        await expect(marker).toHaveAccessibleName(new RegExp(`^Lua · ${profile.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} ·`))
        const footprint = gmCreatureFootprint({ profileId: profile.id, variant })!
        if (footprint.footprint) await expect(marker).toHaveAttribute('data-occupied', String(footprint.footprint.count))
        else await expect(marker).not.toHaveAttribute('data-occupied', /./)
        await expect(panel.getByLabel('Pontos de vida')).toHaveText('4/8')
        await expect(panel.getByText('Armadura', { exact: true }).first().locator('..')).toContainText(String(profile.armor))
        await expect(panel.getByLabel('Ação para consultar').locator('option[value^="beast-"]').first()).toHaveAttribute('value', /beast-/)
      })
    }
  }
  const last = gmDruidBeasts.at(-1)!
  await expect(display.getByRole('img', { name: new RegExp(`^Lua · ${last.name} ·`) })).toBeVisible()
  await page.reload()
  await expect(marker).toHaveAccessibleName(new RegExp(`^Lua · ${last.name} ·`))
  await marker.click()
  await formControl.locator('summary').first().click()
  await formControl.getByRole('button', { name: 'Encerrar Metamorfose' }).click()
  await expect(marker).toHaveAccessibleName(/^Lua · \d/)
  await expect(panel.getByLabel('Pontos de vida')).toHaveText('4/8')
})
