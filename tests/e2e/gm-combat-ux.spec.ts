import { selectChoice } from './selection'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { gmBackup, gmHeroAppearance, gmStorageKey, initialGmTable } from '../../packages/domain/src/gm-table'
import type { GmEncounter, GmToken } from '../../packages/domain/src/gm-table'
import { enableGmAccount } from './account-navigation'
import { savedGmTable } from './gm-workspace-navigation'

test.beforeEach(({ context }) => enableGmAccount(context))

async function openBats(page: Page, withHeroes = false, change?: (encounter: GmEncounter) => void) {
  const table = initialGmTable()
  const encounter = table.sessions[0].encounters[0]
  encounter.enemies = [1, 2].map((id) => ({
    id, name: `Morcego gigante ${id}`, profileId: 'bat-giant', hp: 4, maxHp: 4, armor: 0, morale: 8, attacks: '', conditions: [],
  }))
  const appearance = { kind: 'enemy', color: 'red', symbol: 'skull' } satisfies Partial<GmToken>
  encounter.tokens = encounter.enemies.map(({ id }) => ({ ...appearance, id, name: '', enemyId: id, x: id, y: 1 }))
  encounter.tokens.push({ id: 3, name: 'Parede', kind: 'object', color: 'ink', symbol: 'wall', x: 5, y: 0, height: 9 })
  if (withHeroes) {
    table.heroes = ['Iara', 'Nilo'].map((name, index) => ({ id: index + 10, name, ancestry: '', heroClass: '', notes: '', archived: false,
      hp: 8, maxHp: 8, armor: 1, level: null, speed: index === 0 ? 12 : null,
      saves: { fortitude: 12, reflex: 13, will: 15 }, conditions: [], ...gmHeroAppearance(),
      ...(index === 0 && { cloudHeroId: '00000000-0000-4000-8000-000000000001', combat: { attacks: [{ names: ['Espada', 'Sword'], range: 5, damage: 'd6' }],
        spells: ['adhere'], perks: ['climber'], luck: 3, fatigue: 0, modes: ['climb'], modifiers: [] } }),
    }))
    encounter.heroIds = table.heroes.map(({ id }) => id)
    encounter.tokens.push(...table.heroes.map<GmToken>(({ id, color, symbol }, index) =>
      ({ id, heroId: id, name: '', color, symbol, kind: 'hero', x: index === 0 ? 1 : 7, y: 2 })))
  }
  change?.(encounter)
  await page.addInitScript(({ key, content }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, content)
  }, { key: gmStorageKey, content: gmBackup(table) })
  await page.setViewportSize({ width: 1440, height: 940 })
  await page.goto('/#gm')
}

test('captura a referência do fluxo de ataque físico', async ({ page }, testInfo) => {
  const phase = process.env.VAGABOND_COMBAT_PHASE ?? 'after'
  await openBats(page, true)
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  const start = Date.now()
  await page.locator('.gm-marker[data-token="1"]').click()
  const capture = async (label: string) => {
    await inspector.screenshot({ path: testInfo.outputPath(phase + '-' + label + '.png'), animations: 'disabled' })
  }
  await expect(inspector.getByRole('heading', { name: 'Morcego gigante 1' })).toBeVisible()
  const selectionMs = Date.now() - start
  await capture('acoes')
  const attackStart = Date.now()
  await inspector.getByRole('button', { name: 'Mordida', exact: true }).click()
  await inspector.getByRole('button', { name: 'Visar no mapa', exact: true }).click()
  await page.locator('.gm-marker[data-token="10"]').click()
  if (phase === 'before') await selectChoice(inspector.getByLabel('Resultado informado pelo jogador'), 'fail')
  else await inspector.getByRole('button', { name: 'Fracasso', exact: true }).click()
  await inspector.getByLabel('Dano bruto informado').fill('4')
  await selectChoice(inspector.getByRole('combobox', { name: 'Resultado secundário · Fortitude', exact: true }), 'fail')
  const confirm = inspector.getByRole('button', { name: 'Confirmar consequências' })
  await expect(confirm).toBeEnabled()
  const pendingMs = Date.now() - attackStart
  await capture('consequencias')
  const sizes = []
  for (const width of [320, 360, 420, 480]) {
    const metrics = await inspector.evaluate((element, width) => {
      element.style.inlineSize = width + 'px'
      const scroll = element.querySelector<HTMLElement>('.gm-inspector-body')!
      return { width, actual: element.clientWidth, vertical: scroll.scrollHeight - scroll.clientHeight,
        horizontal: scroll.scrollWidth - scroll.clientWidth }
    }, width)
    expect(metrics.horizontal).toBe(0)
    sizes.push(metrics)
    await capture(String(width))
  }
  await inspector.evaluate((element) => { element.style.inlineSize = '' })
  await confirm.click()
  await expect.poll(async () => (await savedGmTable(page)).heroes.find(({ id }) => id === 10)?.hp).toBe(5)
  await testInfo.attach(phase + '-combat', { body: JSON.stringify({ selectionMs, pendingMs, clicks: phase === 'before' ? 8 : 7, entries: 1, disclosures: 0, sizes }),
    contentType: 'application/json' })
})
test('usa o retrato autorizado da ficha na peça, com o nome abaixo do rosto', async ({ page }) => {
  const name = 'Iara'
  const portraitId = '00000000-0000-4000-8000-000000000001'
  const path = '/api/v1/heroes/' + portraitId + '/portrait?scope=table'
  const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==', 'base64')
  await page.route('**/heroes/*/portrait?scope=table', (route) => route.fulfill({
    status: 200, contentType: 'image/png', body: image,
  }))
  const requested = page.waitForRequest((request) => new URL(request.url()).pathname + new URL(request.url()).search === path)
  await openBats(page, true)
  const pawn = page.getByRole('button', { name: /^Iara · 2, 3/ })
  await requested
  const portrait = pawn.locator('.gm-map-portrait')
  await expect(portrait).toHaveAttribute('data-ready', 'true')
  await expect(portrait.getByText(name)).toBeVisible()
  const imageBox = (await portrait.locator('img').boundingBox())!
  const nameBox = (await portrait.getByText(name).boundingBox())!
  expect(nameBox.y).toBeGreaterThan(imageBox.y + imageBox.height / 2)
  await pawn.click()
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
  await expect(page.locator('.gm-marker[data-token="11"] .gm-map-portrait')).toHaveCount(0)

  await page.unroute('**/heroes/*/portrait?scope=table')
  await page.route('**/heroes/*/portrait?scope=table', (route) => route.fulfill({ status: 404 }))
  await page.reload()
  await expect(pawn).toBeVisible()
  await expect(pawn.locator('.gm-map-portrait')).toHaveCount(0)
})

test('recebe uma defesa bem-sucedida e descarta outro ataque sem aplicar efeitos', async ({ page }) => {
  await openBats(page, true)
  const enemy = page.locator('.gm-marker[data-token="1"]')
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  const choose = async () => {
    await inspector.getByRole('button', { name: 'Mordida', exact: true }).click()
    await selectChoice(inspector.getByLabel('Alvo escolhido pelo mestre'), 'hero-10')
    await expect(inspector.getByText('Reflexo · 13')).toBeVisible()
  }
  await enemy.click()
  await choose()
  await inspector.getByText('Ajustes da resolução', { exact: true }).click()
  await inspector.getByLabel('Modificador informado').fill('4')
  await inspector.getByLabel('Consequências especiais').fill('Somente para Iara')
  await selectChoice(inspector.getByLabel('Alvo escolhido pelo mestre'), 'hero-11')
  await expect(inspector.getByLabel('Modificador informado')).toHaveValue('0')
  await expect(inspector.getByLabel('Consequências especiais')).toHaveValue('')
  await inspector.getByText('Ajustes da resolução', { exact: true }).click()
  await expect(inspector.getByText('Alvo fora do alcance geométrico.')).toBeVisible()
  await selectChoice(inspector.getByLabel('Alvo escolhido pelo mestre'), 'hero-10')
  await inspector.getByRole('button', { name: 'Êxito', exact: true }).click()
  await expect(inspector.getByLabel('Dano bruto informado')).toBeHidden()
  await inspector.getByRole('button', { name: 'Confirmar consequências' }).click()
  await expect.poll(async () => (await savedGmTable(page)).heroes.find(({ id }) => id === 10)?.hp).toBe(8)
  await choose()
  await inspector.getByLabel('Valor d20 informado').fill('4')
  await inspector.getByRole('button', { name: 'Descartar resolução' }).click()
  await expect(inspector.getByLabel('Alvo escolhido pelo mestre')).toHaveCount(0)
  expect((await savedGmTable(page)).heroes.find(({ id }) => id === 10)?.hp).toBe(8)
})

test('resolve ataque à distância com d20 físico e restaura a dificuldade calculada', async ({ page }) => {
  await openBats(page, true, (encounter) => {
    Object.assign(encounter.enemies[0], { profileId: 'archer', name: 'Arqueiro' })
    Object.assign(encounter.tokens[0], { x: 3, y: 1 })
    Object.assign(encounter.tokens.find(({ heroId }) => heroId === 10)!, { x: 4, y: 2 })
  })
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  const pawn = page.locator('.gm-marker[data-token="1"]')
  await pawn.click()
  await pawn.press('ArrowDown')
  await expect(pawn).toHaveAttribute('data-y', '2')
  await selectChoice(inspector.getByLabel('Ação para consultar'), 'creature-0')
  await selectChoice(inspector.getByLabel('Alvo escolhido pelo mestre'), 'hero-10')
  await expect(inspector.getByText('Reflexo · 13')).toBeVisible()
  await inspector.getByText('Ajustes da resolução', { exact: true }).click()
  await inspector.getByLabel('Dificuldade da mesa').fill('15')
  await expect(inspector.getByText('Reflexo · 15')).toBeVisible()
  await inspector.getByRole('button', { name: 'Restaurar ajustes calculados' }).click()
  await expect(inspector.getByText('Reflexo · 13')).toBeVisible()
  await inspector.getByText('Ajustes da resolução', { exact: true }).click()
  await inspector.getByLabel('Valor d20 informado').fill('5')
  await inspector.getByLabel('Dano bruto informado').fill('5')
  await expect(inspector.getByText('Fracasso · 4 de dano final', { exact: true })).toBeVisible()
  const before = await savedGmTable(page)
  expect(before.heroes.find(({ id }) => id === 10)?.hp).toBe(8)
  await inspector.getByRole('button', { name: 'Confirmar consequências' }).click()
  await expect.poll(async () => (await savedGmTable(page)).heroes.find(({ id }) => id === 10)?.hp).toBe(4)
  await pawn.press('ArrowUp')
  await expect(pawn).toHaveAttribute('data-y', '1')
})

test('mede recarga, estado e ajustes no painel de combate', async ({ page }, testInfo) => {
  const phase = process.env.VAGABOND_COMBAT_PHASE ?? 'after'
  await openBats(page, true, (encounter) => {
    Object.assign(encounter.enemies[0], { profileId: 'slug-giant', name: 'Lesma', recharges: [{ action: 'creature-0', die: 4 }] })
  })
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await page.getByRole('article', { name: 'Lesma' }).getByRole('button', { name: 'Lesma' }).click()
  const reloadStart = Date.now()
  if (phase === 'before') {
    await inspector.getByText('Recargas', { exact: true }).click()
    await expect(inspector.getByText('Ação em recarga', { exact: true })).toBeVisible()
    await inspector.getByText('Recargas', { exact: true }).click()
  } else {
    await inspector.getByLabel('Ação para consultar').click()
    await expect(page.getByRole('option', { name: /em recarga/i })).toBeVisible()
    await page.keyboard.press('Escape')
  }
  const rechargeMs = Date.now() - reloadStart
  const conditionStart = Date.now()
  await selectChoice(inspector.getByLabel('Adicionar estado'), 'burning')
  await expect(inspector.getByLabel('Estados ativos')).toContainText('Em Chamas')
  await inspector.getByRole('button', { name: 'Retirar Em Chamas' }).click()
  await expect(inspector.getByLabel('Estados ativos')).toHaveCount(0)
  const conditionMs = Date.now() - conditionStart
  await selectChoice(inspector.getByLabel('Ação para consultar'), 'creature-1')
  await selectChoice(inspector.getByLabel('Alvo escolhido pelo mestre'), 'hero-10')
  const adjustmentsStart = Date.now()
  await inspector.getByText('Ajustes da resolução', { exact: true }).click()
  await expect(inspector.getByLabel('Dificuldade da mesa')).toBeVisible()
  const adjustmentsMs = Date.now() - adjustmentsStart
  await testInfo.attach(phase + '-secondary', { body: JSON.stringify({ rechargeMs, conditionMs, adjustmentsMs }), contentType: 'application/json' })
})

test('registra uma ação de adjudicação manual com estado e sem rolagem obrigatória', async ({ page }) => {
  await openBats(page, true, (encounter) => {
    Object.assign(encounter.enemies[0], { profileId: undefined, name: 'Oponente', attacks: 'Empurrão' })
  })
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await page.locator('.gm-marker[data-token="1"]').click()
  await selectChoice(inspector.getByLabel('Ação para consultar'), 'manual')
  await selectChoice(inspector.getByLabel('Alvo escolhido pelo mestre'), 'hero-10')
  await expect(inspector.getByText('Adjudicação do mestre')).toBeVisible()
  await expect(inspector.getByLabel('Valor d20 informado')).toBeHidden()
  await inspector.getByRole('button', { name: 'Fracasso', exact: true }).click()
  await inspector.getByText('Ajustes da resolução', { exact: true }).click()
  await selectChoice(inspector.getByLabel('Estado confirmado'), 'prone')
  await expect(inspector.getByText(/Fracasso · 0 de dano final · Caído/)).toBeVisible()
  await inspector.getByRole('button', { name: 'Confirmar consequências' }).click()
  await expect.poll(async () => (await savedGmTable(page)).heroes.find(({ id }) => id === 10)?.conditions).toContain('prone')
})
