import { selectChoice } from './selection'
import { expect, test } from '@playwright/test'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { presentationFixture } from '../fixtures/gm-presentation'

import { enableGmAccount } from './account-navigation'
import { closeSessionTools, openSessionTool } from './gm-workspace-navigation'

test.beforeEach(({ context }) => enableGmAccount(context))

test('mantém relógios por encontro e só divulga o relógio escolhido pelo mestre', async ({ context, page }) => {
  await page.addInitScript(({ stored, key }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, stored)
  }, { stored: gmBackup(presentationFixture().table, false), key: gmStorageKey })
  await page.goto('/#gm')
  await openSessionTool(page)
  const clockList = page.getByRole('region', { name: 'Relógios' })
  const createClock = async (name: string, reveal: boolean) => {
    await clockList.getByRole('button', { name: 'Relógio', exact: true }).click()
    const form = page.getByRole('dialog', { name: /Novo relógio/i })
    await form.getByLabel('Nome', { exact: true }).fill(name)
    await selectChoice(form.getByRole('combobox', { name: 'Escopo', exact: true }), 'encounter')
    await form.getByLabel('Segmentos', { exact: true }).fill('2')
    await form.getByLabel('Consequência ao completar').fill('Reforços chegam pela janela oculta')
    if (reveal) await form.getByRole('checkbox', { name: 'Mostrar relógio aos jogadores' }).check()
    await form.getByRole('button', { name: 'Salvar', exact: true }).click()
  }
  await createClock('Patrulha', true)
  await createClock('Ponte', false)
  const patrol = clockList.getByRole('article', { name: 'Patrulha', exact: true })
  await patrol.getByRole('button', { name: 'Avançar relógio', exact: true }).click()
  await patrol.getByRole('button', { name: 'Avançar relógio', exact: true }).click()
  await expect(patrol.getByLabel('Segmentos preenchidos')).toHaveText('2/2')
  await expect(patrol).toContainText('Completo')
  await expect(patrol).toContainText('Reforços chegam pela janela oculta')
  await patrol.getByRole('button', { name: 'Recuar relógio', exact: true }).click()
  await expect(patrol.getByLabel('Segmentos preenchidos')).toHaveText('1/2')
  await patrol.getByRole('button', { name: 'Editar relógio', exact: true }).click()
  await page.getByRole('dialog', { name: /Editar relógio/i }).getByRole('button', { name: 'Descer', exact: true }).click()
  await expect(clockList.getByRole('article').nth(0)).toHaveAccessibleName('Ponte')
  await expect(clockList.getByRole('article').nth(1)).toHaveAccessibleName('Patrulha')

  await closeSessionTools(page)
  const opened = context.waitForEvent('page')
  await page.getByRole('button', { name: 'Exibir aos jogadores', exact: true }).click()
  const display = await opened
  await expect(display.getByRole('progressbar', { name: 'Patrulha' })).toBeVisible()
  await expect(display.getByRole('progressbar', { name: 'Ponte' })).toHaveCount(0)
  await expect(display.locator('body')).not.toContainText('janela oculta')
  await openSessionTool(page)
  await patrol.getByRole('button', { name: 'Editar relógio', exact: true }).click()
  await page.getByRole('dialog', { name: /Editar relógio/i }).getByRole('button', { name: 'Duplicar relógio', exact: true }).click()
  await expect(clockList.getByRole('article', { name: 'Patrulha · Cópia', exact: true })).toBeVisible()
  await expect(display.getByRole('progressbar', { name: 'Patrulha · Cópia', exact: true })).toHaveCount(0)

  await closeSessionTools(page)
  await selectChoice(page.getByRole('combobox', { name: 'Encontro', exact: true }), '2')
  await openSessionTool(page)
  await expect(clockList.getByRole('article', { name: 'Patrulha', exact: true })).toHaveCount(0)
  await expect(display.getByRole('progressbar', { name: 'Patrulha', exact: true })).toHaveCount(0)
  await expect(clockList.getByRole('article', { name: 'Portão', exact: true })).toBeVisible()
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), gmStorageKey)
  expect(saved.table.sessions[0].time.round).toBe(0)
  expect(saved.table.sessions[0].encounters[0].enemies).toHaveLength(2)
})
