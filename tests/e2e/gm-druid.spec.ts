import { optionValues, selectChoice, withSelectionOptions } from './selection'
import { expect, test } from '@playwright/test'
import { creatureVariants } from '@vagabond/rulebook/gm-creatures'
import { gmDruidForms } from '@vagabond/domain/gm-druid'
import { gmCreatureFootprint } from '@vagabond/domain/gm-size'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { presentationFixture } from '../fixtures/gm-presentation'
import { enableGmAccount } from './account-navigation'

test('exibe formas representativas do druida no mapa, no Tático e na apresentação', async ({ context, page }) => {
  await enableGmAccount(context)
  const { table, hero, encounter } = presentationFixture()
  Object.assign(hero, { name: 'Lua', heroClass: 'Druida', level: 10, conditions: ['sickened'] })
  table.heroes.push({ ...hero, id: 2, name: 'Jana', level: 1 })
  encounter.heroIds.push(2)
  encounter.columns = 18
  encounter.rows = 13
  encounter.tokens[0].x = 8
  encounter.tokens[0].y = 6
  Object.assign(encounter.tokens[1], { x: 9, y: 6 })
  encounter.enemies[0].profileId = 'archer'
  await page.addInitScript(({ stored, key }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, stored)
  }, { stored: gmBackup(table), key: gmStorageKey })
  await page.goto('/')
  await page.getByRole('link', { name: 'Mesa', exact: true }).click()
  const panel = page.getByRole('region', { name: 'Participante selecionado' })
  const changeForm = panel.getByRole('button', { name: 'Mudar de forma', exact: true })
  await page.getByRole('button', { name: 'Jana', exact: true }).click()
  await changeForm.click()
  const firstLevel = page.getByRole('dialog', { name: 'Mudar de forma' })
  const options = firstLevel.getByLabel('Forma da fera')
  expect((await optionValues(options)).filter(Boolean).sort())
    .toEqual(gmDruidForms(table.heroes[1]).map(({ id }) => id).sort())
  await firstLevel.getByRole('button', { name: 'Fechar' }).click()
  await page.getByRole('button', { name: 'Lua', exact: true }).click()
  await expect(changeForm).toBeVisible()
  const map = page.getByRole('region', { name: 'Grade de combate' })
  const marker = map.locator('[data-token="1"]')
  const presentation = context.waitForEvent('page')
  await page.getByRole('button', { name: 'Exibir aos jogadores', exact: true }).click()
  const display = await presentation
  await page.bringToFront()

  const allForms = gmDruidForms(hero)
  const profiles = ['bee-giant', 'badger', 'dog', 'bear', 'bat-giant', 'frog-toad', 'lizard-giant-draco', 'whale-killer']
    .map((id) => allForms.find((profile) => profile.id === id)!)
  for (const profile of profiles) {
    for (const [variant, details] of creatureVariants(profile).entries()) {
      await test.step(`${profile.name} · ${details.size}`, async () => {
        await changeForm.click()
        const dialog = page.getByRole('dialog', { name: 'Mudar de forma' })
        const choices = dialog.getByLabel('Forma da fera')
        if (profile === profiles[0]) {
          expect((await optionValues(choices)).filter((id) => id && id !== 'original').sort())
            .toEqual(allForms.map(({ id }) => id).sort())
        }
        await selectChoice(choices, profile.id)
        if (profile.id === 'dog') await selectChoice(dialog.getByLabel('Variante'), String(variant))
        await dialog.getByRole('button', { name: 'Assumir forma' }).click()
        await expect(dialog).toBeHidden()
        await expect(marker).toHaveAccessibleName(new RegExp(`^Lua · ${profile.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} ·`))
        if (profile.id === 'bee-giant') {
          await page.getByRole('button', { name: 'Diorama', exact: true }).first().click()
          await expect(marker.locator('.gm-marker-caption')).toHaveText('Lua')
          await expect(marker).toHaveAccessibleName(/^Lua · Abelha gigante ·/)
          await page.getByRole('button', { name: 'Tática', exact: true }).first().click()
        }
        const footprint = gmCreatureFootprint({ profileId: profile.id, variant })!
        if (footprint.footprint) await expect(marker).toHaveAttribute('data-occupied', String(footprint.footprint.count))
        else await expect(marker).not.toHaveAttribute('data-occupied', /./)
        await expect(panel.getByLabel('Pontos de vida')).toHaveText('4/8')
        await expect(panel.getByText('Armadura', { exact: true }).first().locator('..')).toContainText(String(profile.armor))
        await withSelectionOptions(panel.getByLabel('Ação para consultar'), (options) => expect(options.and(options.page().locator("[data-option-id^=\"beast-\"]")).first()).toHaveAttribute('data-option-id', /beast-/))
      })
    }
  }
  const last = profiles.at(-1)!
  await expect(display.getByRole('img', { name: new RegExp(`^Lua · ${last.name} ·`) })).toBeVisible()
  await page.reload()
  await expect(marker).toHaveAccessibleName(new RegExp(`^Lua · ${last.name} ·`))
  await marker.click()
  await changeForm.click()
  const dialog = page.getByRole('dialog', { name: 'Mudar de forma' })
  await selectChoice(dialog.getByLabel('Forma da fera'), 'original')
  await dialog.getByRole('button', { name: 'Voltar à forma original' }).click()
  await expect(marker).toHaveAccessibleName(/^Lua · \d/)
  await expect(panel.getByLabel('Pontos de vida')).toHaveText('4/8')
})
