import { expectChoice, selectChoice } from './selection'
import { expect, test } from '@playwright/test'
import { inspectCatalogEntry } from './catalog'
import { buyer } from '../fixtures/purchases'
import { enableGmAccount } from './account-navigation'
import { closeSessionTools, openSessionTool } from './gm-workspace-navigation'

test('consulta e filtra rolagens só por Ação explícita e expira resultados sem consultar a rede', async ({ context, page }) => {
  await enableGmAccount(context)
  const player = '00000000-0000-4000-8000-000000000022'
  const hero = '00000000-0000-4000-8000-000000000033'
  const requests: string[] = []
  await page.route(/\/api\/v1\/dice\/rolls(?:\?|$)/, (route) => {
    const url = new URL(route.request().url())
    requests.push(url.searchParams.toString())
    const asOf = '2026-12-07T18:00:00Z'
    if (requests.length === 3) return route.fulfill({ status: 503, json: { error: { code: 'UNAVAILABLE' } } })
    return route.fulfill({ json: {
      asOf, next: null, players: [{ id: player, name: 'dona-da-ficha' }], heroes: [{ id: hero, name: 'Lyria' }],
      entries: [{ id: hero, userId: player, username: 'dona-da-ficha', heroId: hero, heroName: 'Lyria',
        createdAt: '2026-12-06T18:00:02Z', result: { groups: [
          { sides: 20, dice: [[7], [18]] }, { sides: 6, dice: [[6, 6, 2], [6, 3]] }, { sides: 66, dice: [[4, 5]] },
        ], capped: false } }],
    } })
  })
  await page.goto('/#gm')
  await page.getByRole('heading', { name: 'Mesa do Mestre', level: 1 }).waitFor({ timeout: 20_000 })
  await page.clock.install({ time: new Date('2026-12-07T18:00:00Z') })
  const map = page.locator('.gm-map-region')
  const mapBefore = (await map.boundingBox())!
  const tools = await openSessionTool(page, 'Rolagens')
  const panel = tools.getByRole('region', { name: 'Rolagens', exact: true })
  const toggle = panel.getByRole('button', { name: 'Rolagens', exact: true })
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  expect(requests).toEqual([])
  await toggle.click()
  await expect(panel.getByRole('listitem')).toContainText('Lyria')
  const faces = ['7', '18', '6 + 6 + 2 = 14', '6 + 3 = 9', '45']
  await expect(panel.locator('.quick-dice-result-die')).toHaveText(faces)
  await expect(panel.locator('.quick-dice-chip[data-total]')).toHaveCount(0)
  const filter = panel.getByRole('combobox', { name: 'Filtrar rolagens' })
  await selectChoice(filter, 'hero:' + hero)
  await expect.poll(() => requests).toEqual(['', 'hero=' + hero])
  await panel.getByRole('button', { name: 'Atualizar rolagens' }).click()
  await expect(panel.getByRole('status')).toContainText('Falha ao atualizar')
  await expectChoice(filter, 'hero:' + hero)
  await expect(panel.locator('.quick-dice-result-die')).toHaveText(faces)
  await page.clock.fastForward(2500)
  await expect(panel.getByRole('listitem')).toHaveCount(0)
  await toggle.click()
  await closeSessionTools(page)
  const mapAfter = (await map.boundingBox())!
  expect([mapAfter.width, mapAfter.height]).toEqual([mapBefore.width, mapBefore.height])
  await page.clock.fastForward(60_000)
  expect(requests).toEqual(['', 'hero=' + hero, 'hero=' + hero])
})

test('rola dados autenticados e mostra só o resultado mais recente sem alterar a sessão', async ({ context, page }) => {
  await enableGmAccount(context)
  let rolled = 0
  await page.route('**/api/v1/dice/roll', async (route) => {
    const request = route.request()
    expect(request.headers()['idempotency-key']).toMatch(/^[a-f0-9-]{36}$/)
    expect(request.postDataJSON()).toEqual({ pool: [{ sides: 6, count: 2 }, { sides: 20, count: 1 }] })
    rolled++
    if (rolled === 3) return route.fulfill({ status: 503, json: { error: { code: 'UNAVAILABLE' } } })
    return route.fulfill({ json: { createdAt: new Date().toISOString(), result: {
      groups: [{ sides: 6, dice: rolled === 1 ? [[4], [2]] : [[6], [1]] }, { sides: 20, dice: [[18]] }], capped: false,
    } } })
  })
  await page.addInitScript(() => { Math.random = () => 0.125 })
  await page.goto('/#gm')
  const toolbar = page.locator('.gm-toolbar')
  await expect(toolbar).toBeVisible()
  for (const pair of await toolbar.locator('.gm-session-control').all()) {
    const alignment = await pair.evaluate((element) => {
      const input = element.querySelector('.choice-control')!.getBoundingClientRect()
      const menu = element.querySelector('summary')!.getBoundingClientRect()
      return menu.bottom - input.bottom
    })
    expect(alignment).toBeCloseTo(0)
  }
  const before = await page.evaluate(() => localStorage.getItem('vagabond-gm-table'))
  const launcher = page.getByRole('button', { name: 'Rolador de dados' })
  await launcher.click()
  const panel = page.getByRole('dialog', { name: 'Rolar dados', exact: true })
  await expect(panel.getByRole('button', { name: 'Fechar rolador' })).toBeFocused()
  const roll = panel.getByRole('button', { name: 'Rolar dados', exact: true })
  await expect(panel.getByRole('button', { name: 'd20', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(roll).toBeEnabled()
  await panel.getByRole('button', { name: 'd6', exact: true }).click()
  await panel.getByRole('button', { name: 'Aumentar quantidade de d6' }).click()
  await roll.click()
  const result = panel.getByRole('status', { name: '', exact: true }).last()
  await expect(result.locator('.quick-dice-result-die')).toHaveText(['18', '4', '2'])
  await roll.click()
  await expect(result.locator('.quick-dice-result-die')).toHaveText(['18', '6', '1'])
  await expect(result).not.toContainText('Total')
  await expect(panel.getByText('Últimas rolagens', { exact: true })).toHaveCount(0)
  await expect(panel.getByRole('button', { name: 'Desvantagem', exact: true })).toHaveAttribute('aria-pressed', 'false')
  await roll.click()
  await expect(result.locator('.quick-dice-result-die')).toHaveText(['3', '1', '1'])
  await expect(result).toContainText('Rolagem local, sem registro na nuvem.')
  expect(rolled).toBe(3)
  const rollHelp = page.getByRole('tooltip').filter({ hasText: '24 horas' })
  await expect(rollHelp).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(rollHelp).toBeHidden()
  await expect(panel).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect(launcher).toBeFocused()
  expect(await page.evaluate(() => localStorage.getItem('vagabond-gm-table'))).toEqual(before)
  await launcher.click()
  await expect(panel.locator('.quick-dice-result-die')).toHaveText(['3', '1', '1'])
  await page.getByRole('heading', { name: 'Mesa do Mestre', exact: true }).click()
  await expect(panel).toBeHidden()
})

test.describe('rolador no celular', () => {
  test.use({ viewport: { width: 320, height: 740 }, hasTouch: true, isMobile: true })

  test('mostra o rolador só na ficha de jogo e identifica Homebrew nas regras da escolha', async ({ page }) => {
    await page.addInitScript((choices) => {
      if (!localStorage.getItem('vagabond-character-draft')) {
        localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
      }
    }, { ...buyer, perks: { initial: { id: 'natural-instinct' } } })
    await page.goto('/')
    const launcher = page.getByRole('button', { name: 'Rolador de dados' })
    await expect(launcher).toHaveCount(0)
    const perk = await inspectCatalogEntry(page, 'perk-initial', 'natural-instinct')
    await expect(perk.getByRole('img', { name: 'Homebrew' })).toBeVisible()
    await expect(perk.getByRole('heading', { name: 'Instinto Natural' })).toBeVisible()
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Jogar', exact: true }).tap()
    await launcher.tap()
    const panel = page.getByRole('dialog', { name: 'Rolar dados', exact: true })
    await panel.getByRole('button', { name: 'd8', exact: true }).tap()
    await panel.getByRole('button', { name: 'Dado explosivo d8' }).tap()
    await panel.getByRole('button', { name: /^Ajustar explosão d8/ }).tap()
    const start = panel.getByRole('combobox', { name: 'd8 explode de' })
    const end = panel.getByRole('combobox', { name: 'd8 explode até' })
    await expectChoice(start, '8')
    await selectChoice(start, '6')
    await expectChoice(end, '8')
    await page.evaluate(() => {
      const draws = [0.7, 0.94, 0.25, 0.5]
      Math.random = () => draws.shift() ?? 0
    })
    await panel.getByRole('button', { name: 'Rolar dados', exact: true }).tap()
    await expect(panel.locator('.quick-dice-result-die')).toHaveText(['11', '6 + 8 + 3 = 17'])
    await expect(panel.locator('.quick-dice-chip[data-total]')).toHaveCount(0)
    await expect(panel).toBeInViewport({ ratio: 1 })
    await expect(launcher).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    await panel.getByRole('button', { name: 'Fechar rolador' }).tap()
    await page.getByRole('button', { name: 'Editar', exact: true }).tap()
    await expect(launcher).toHaveCount(0)
    await expect(panel).toHaveCount(0)
  })
})
