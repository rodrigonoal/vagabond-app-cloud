import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { gmBackup, gmHeroAppearance, gmStorageKey, initialGmTable } from '../../packages/domain/src/gm-table'
import type { GmEncounter, GmToken } from '../../packages/domain/src/gm-table'
import { enableGmAccount } from './account-navigation'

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

test('mede o destino dos morcegos gigantes sem mover marcadores', async ({ page }) => {
  await openBats(page)
  const bat = page.locator('.gm-marker[data-token="1"]')
  await bat.click()
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await expect(inspector.getByText('Movimento · 4 m · 2 quadrados', { exact: true })).toBeVisible()
  const grid = page.locator('.gm-grid')
  await expect(grid.locator('[data-tactical="movement"]')).not.toHaveCount(0)
  await inspector.getByRole('button', { name: 'Medir destino' }).click()
  await page.locator('.gm-marker[data-token="2"]').click()
  await expect(inspector.getByText('2 m · 1 quadrado', { exact: true })).toBeVisible()
  await expect(bat).toHaveAttribute('data-x', '1')
  await expect(page.locator('.gm-marker[data-token="2"]')).toHaveAttribute('data-x', '2')
  await inspector.getByRole('button', { name: 'Medir destino' }).click()
  await inspector.getByLabel('Mostrar alcance teórico').uncheck()
  await expect(grid.locator('[data-tactical="movement"]')).toHaveCount(0)
  await bat.press('ArrowDown')
  await expect(bat).toHaveAttribute('data-y', '2')
})

test('realça o alcance de ataques e conjuração sem escolher nem deslocar alvos', async ({ page }) => {
  await openBats(page, true)
  const hero = page.locator('.gm-marker[data-token="10"]')
  const bat = page.locator('.gm-marker[data-token="1"]')
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await hero.click()
  const selection = inspector.getByLabel('Ação para consultar')
  await selection.selectOption('weapon-0')
  await expect(bat).toHaveAttribute('data-tactical-target', 'true')
  await expect(bat).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('[data-tactical="range"]')).toHaveCount(9)
  await selection.selectOption('spell-adhere')
  await inspector.getByLabel('Método de entrega').selectOption('cone')
  await inspector.getByRole('button', { name: 'Medir direção da área' }).click()
  await bat.click()
  await expect(page.locator('.gm-map-area[data-variant="preview"][data-tool="cone"]')).toBeVisible()
  await expect(hero).toHaveAttribute('data-y', '2')
  await expect(bat).toHaveAttribute('data-y', '1')
  await expect(bat).toHaveAttribute('aria-pressed', 'false')
  await expect(inspector.getByText('Alvos geométricos nas posições atuais.', { exact: false })).toBeVisible()
})

test('considera voo, terreno, condições e retoma o movimento registrado', async ({ page }) => {
  await openBats(page)
  const bat = page.locator('.gm-marker[data-token="1"]')
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await bat.click()
  await inspector.getByLabel('Tipo de movimento').selectOption('fly')
  await expect(inspector.getByText('Movimento · 24 m · 12 quadrados', { exact: true })).toBeVisible()
  const highlighted = page.locator('[data-tactical="movement"]')
  await expect(page.locator('[data-tactical="movement"][data-x="6"][data-y="1"]')).toBeVisible()

  await inspector.getByLabel('Acompanhar movimento').check()
  await bat.press('ArrowDown')
  await expect(inspector.getByText('Restante · 22 m · 11 quadrados', { exact: false })).toBeVisible()
  await inspector.getByLabel('Classificar movimento no mapa').selectOption('forced')
  await bat.press('ArrowRight')
  await expect(bat).toHaveAttribute('data-x', '2')
  await expect(inspector.getByText('Restante · 22 m · 11 quadrados', { exact: false })).toBeVisible()

  await page.reload()
  await bat.click()
  await expect(inspector.getByLabel('Tipo de movimento')).toHaveValue('fly')
  await expect(inspector.getByLabel('Acompanhar movimento')).toBeChecked()
  await expect(inspector.getByText('Restante · 22 m · 11 quadrados', { exact: false })).toBeVisible()
  await inspector.getByLabel('Adicionar estado').selectOption('restrained')
  await expect(highlighted).toHaveCount(0)
  await expect(inspector.getByText('Movimento · 0 m · 0 quadrados', { exact: true })).toBeVisible()
  await expect(bat).toHaveAttribute('data-x', '2')
})

test('recomenda a prioridade do perfil e muda a zona no limiar de PV', async ({ page }) => {
  await openBats(page, true)
  const bat = page.locator('.gm-marker[data-token="1"]')
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await bat.click()
  await expect(inspector.getByText('Linha intermediária', { exact: true })).toBeVisible()
  await expect(inspector.getByRole('button', { name: 'Mordida', exact: true })).toBeVisible()
  await expect(inspector.getByText('Alvos potenciais', { exact: true }).locator('..')).toContainText('Iara')
  await expect(inspector.getByText('Teste do jogador', { exact: true }).locator('..')).toContainText('Reflexos')
  await inspector.getByRole('button', { name: 'Mordida', exact: true }).click()
  await expect(inspector.getByLabel('Ação para consultar')).toHaveValue('creature-0')
  await inspector.getByLabel('PV a ajustar').fill('2')
  await inspector.getByRole('button', { name: 'Dano', exact: true }).click()
  await expect(inspector.getByText('Com metade dos PV ou menos.', { exact: false })).toBeVisible()
  await expect(bat).toHaveAttribute('data-y', '1')
  await inspector.getByLabel('Adicionar estado').selectOption('incapacitated')
  await expect(inspector.getByText('Sem ação disponível devido aos PV ou estados atuais.', { exact: true })).toBeVisible()
  await expect(bat).toHaveAttribute('data-y', '1')
})

test('mantém a sequência da oposição e o encerramento sob controle do mestre', async ({ page }) => {
  await openBats(page, true)
  await page.getByText('Turno dos inimigos · 2', { exact: true }).click()
  const second = page.getByRole('article', { name: 'Turno de Morcego gigante 2', exact: true })
  await second.getByRole('button', { name: 'Mordida', exact: true }).click()
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await expect(inspector.getByRole('heading', { name: 'Morcego gigante 2', exact: true })).toBeVisible()
  await second.getByRole('button', { name: 'Marcar ação realizada' }).click()
  await expect(second).toHaveCount(0)
  await expect(page.getByRole('article', { name: 'Turno de Morcego gigante 1', exact: true })).toBeVisible()
  await expect(page.locator('.gm-marker[data-token="2"]')).toHaveAttribute('data-x', '2')
  await page.getByLabel('Assistência tática', { exact: true }).uncheck()
  await expect(page.getByText('Turno dos inimigos · 1', { exact: true })).toHaveCount(0)
  await expect(page.locator('[data-tactical="movement"]')).toHaveCount(0)
  await page.locator('.gm-marker[data-token="2"]').press('ArrowDown')
  await expect(page.locator('.gm-marker[data-token="2"]')).toHaveAttribute('data-y', '2')
})

test('retoma o resultado informado pelos jogadores e aplica consequências em uma confirmação', async ({ page }) => {
  await openBats(page, true)
  const bat = page.locator('.gm-marker[data-token="1"]')
  const hero = page.getByRole('article', { name: 'Iara', exact: true })
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await bat.click()
  await inspector.getByRole('button', { name: 'Mordida', exact: true }).click()
  await inspector.getByRole('button', { name: 'Preparar Mordida', exact: true }).click()
  const target = inspector.getByLabel('Alvo escolhido pelo mestre')
  await expect(target).toHaveValue('')
  await target.selectOption('hero-10')
  await inspector.getByLabel('Resultado informado pelo jogador').selectOption('fail')
  await inspector.getByLabel('Jogador informou uso de Sorte').check()
  await inspector.getByRole('button', { name: 'Abrir dados de dano' }).click()
  const roller = page.getByRole('dialog', { name: 'Rolar dados' })
  await expect(roller.getByRole('button', { name: 'd4', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await roller.getByRole('button', { name: 'Fechar rolador' }).click()
  await inspector.getByLabel('Dano bruto informado').fill('4')
  await inspector.getByRole('combobox', { name: 'Resultado secundário · Fortitude', exact: true }).selectOption('fail')
  await expect(inspector.getByText('Fracasso · 3 de dano final · Enjoado', { exact: true })).toBeVisible()
  await expect(hero.getByLabel('Pontos de vida')).toHaveText('8/8')
  await page.reload()
  await bat.click()
  await expect(target).toHaveValue('hero-10')
  await expect(inspector.getByText('Fracasso · 3 de dano final · Enjoado', { exact: true })).toBeVisible()
  await inspector.getByRole('button', { name: 'Confirmar consequências' }).click()
  await expect(hero.getByLabel('Pontos de vida')).toHaveText('5/8')
  await expect(hero.getByLabel('Estados ativos')).toContainText('Enjoado')
  await expect(page.getByRole('article', { name: 'Morcego gigante 1', exact: true })
    .getByRole('button', { name: 'Ação realizada', exact: true })).toHaveAttribute('aria-pressed', 'false')
  await expect(bat).toHaveAttribute('data-y', '1')
  const round = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).table.sessions[0].encounters[0].time.round, gmStorageKey)
  expect(round).toBe(0)
  await page.locator('.gm-marker[data-token="10"]').click()
  await inspector.getByText('Moral, recargas e efeitos', { exact: true }).click()
  await inspector.getByText('Efeitos temporários · 1', { exact: true }).click()
  const effect = inspector.getByRole('article', { name: 'Enjoado', exact: true })
  await expect(effect).toContainText('Dia')
  await expect(effect).toContainText('Cd6')
  await effect.getByLabel('Face registrada').fill('1')
  await effect.getByRole('button', { name: 'Confirmar dado regressivo' }).click()
  await expect(effect).toContainText('Cd4')
  await expect(hero.getByLabel('Estados ativos')).toContainText('Enjoado')
  await effect.getByLabel('Face registrada').fill('1')
  await effect.getByRole('button', { name: 'Confirmar dado regressivo' }).click()
  await expect(effect).toHaveCount(0)
  await expect(hero.getByLabel('Estados ativos')).toHaveCount(0)
})

test('confirma Moral e recarga separadamente e permite ajustar uma ficha simplificada', async ({ page }) => {
  await openBats(page, true, (encounter) => {
    encounter.enemies[0] = { ...encounter.enemies[0], name: 'Lesma', profileId: 'slug-giant', hp: 2, group: 'A' }
    encounter.enemies[1] = { ...encounter.enemies[1], name: 'Urso', profileId: 'bear', group: 'B' }
  })
  const slug = page.locator('.gm-marker[data-token="1"]')
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await slug.click()
  await inspector.getByText('Moral, recargas e efeitos', { exact: true }).click()
  await inspector.getByText('Moral · 1', { exact: true }).click()
  await expect(inspector.getByText('Metade dos PV ou menos · Lesma', { exact: true })).toBeVisible()
  await inspector.getByLabel('Total de Moral em 2d6').fill('10')
  await inspector.getByRole('button', { name: 'Confirmar Moral', exact: true }).click()
  await expect(inspector.getByText('10 / 8 · Fugir ou se render', { exact: true })).toBeVisible()
  await expect(slug).toHaveAttribute('data-x', '1')
  await inspector.getByText('Recargas', { exact: true }).click()
  await inspector.getByRole('button', { name: 'Registrar uso e recarga', exact: true }).click()
  await expect(inspector.getByText('Ação em recarga', { exact: true })).toBeVisible()
  await inspector.getByLabel('Face registrada').fill('1')
  await inspector.getByRole('button', { name: 'Confirmar dado regressivo' }).click()
  await expect(inspector.getByText('Ação em recarga', { exact: true })).toHaveCount(0)
  await page.locator('.gm-marker[data-token="2"]').click()
  await expect(inspector.getByText('Vanguarda', { exact: true })).toBeVisible()
  await expect(inspector.getByRole('button', { name: 'Sequência', exact: true })).toBeVisible()

  await page.locator('.gm-marker[data-token="11"]').click()
  await inspector.getByText('Ajustar velocidades', { exact: true }).click()
  await inspector.getByLabel('Velocidade em metros', { exact: true }).fill('8')
  await inspector.getByRole('button', { name: 'Salvar velocidade' }).click()
  await expect(inspector.getByText('Movimento · 8 m · 4 quadrados', { exact: true })).toBeVisible()
})

test('posiciona uma criatura Enorme junto à borda, com a ocupação inferida do perfil', async ({ page }) => {
  await openBats(page, true, (encounter) => {
    encounter.enemies[0] = { ...encounter.enemies[0], name: 'Crocodilo enorme', profileId: 'alligator-crocodile-giant' }
    encounter.tokens = encounter.tokens.filter(({ enemyId }) => enemyId !== 1)
  })
  await page.getByRole('article', { name: 'Crocodilo enorme', exact: true }).getByRole('button', { name: 'Crocodilo enorme', exact: true }).click()
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await inspector.getByRole('button', { name: 'Colocar no mapa', exact: true }).click()
  const grid = page.locator('.gm-grid')
  const cell = (await grid.boundingBox())!.width / 12
  await grid.click({ position: { x: cell * 11.5, y: cell * 8.5 } })
  const crocodile = grid.getByRole('button', { name: /^Crocodilo enorme ·/ })
  await expect(crocodile).toHaveAttribute('data-x', '8')
  await expect(crocodile).toHaveAttribute('data-y', '7')
  await expect(inspector.getByText('Enorme · 4 × 2 quadrados', { exact: true })).toBeVisible()
  await page.reload()
  await crocodile.click()
  await expect(inspector.getByText('Enorme · 4 × 2 quadrados', { exact: true })).toBeVisible()
  await expect(crocodile).toHaveAttribute('data-x', '8')
  await expect(crocodile).toHaveAttribute('data-facing', 'east')
  await expect(inspector.getByText('Centro do movimento · 10,5 × 8,5', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Girar à direita', exact: true }).click()
  await expect(crocodile).toHaveAttribute('data-facing', 'east')
  await grid.click({ position: { x: cell * 7.5, y: cell * 4.5 } })
  const center = inspector.getByText('Centro do movimento · 7,5 × 4,5', { exact: true })
  await expect(center).toBeVisible()
  await page.getByRole('button', { name: 'Girar à direita', exact: true }).click()
  await expect(crocodile).toHaveAttribute('data-facing', 'south')
  await expect(center).toBeVisible()
  await expect(inspector.getByText('Enorme · 2 × 4 quadrados', { exact: true })).toBeVisible()
  await expect(grid.locator('[data-tactical="movement"]').first()).toBeVisible()
  expect(await grid.locator('[data-tactical="movement"]').evaluateAll((cells) => cells.every((cell) => {
    const size = parseFloat(getComputedStyle(cell.parentElement!).getPropertyValue('--gm-cell'))
    const geometry = getComputedStyle(cell)
    const column = parseFloat(geometry.left) / size
    const row = parseFloat(geometry.top) / size
    return Math.abs(column - Math.round(column)) < .001 && Math.abs(row - Math.round(row)) < .001
  }))).toBe(true)
  await page.reload()
  await expect(crocodile).toHaveAttribute('data-facing', 'south')
})

test('indica flanqueamento pela ocupação e mantém a interpretação da imagem com o mestre', async ({ page }) => {
  const underlay = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 120
    canvas.height = 90
    const context = canvas.getContext('2d')!
    context.fillStyle = '#ddd'
    context.fillRect(0, 0, 120, 90)
    context.fillStyle = '#111'
    context.fillRect(16, 0, 4, 90)
    return canvas.toDataURL()
  })
  await openBats(page, true, (encounter) => {
    encounter.tokens = encounter.tokens.filter(({ id }) => id !== 3).map((token) => token.heroId === 11 ? { ...token, x: 2, y: 0 } : token)
    encounter.underlay = { src: underlay, x: 0, y: 0, width: 12, height: 9, scale: 100 }
  })
  const bat = page.locator('.gm-marker[data-token="1"]')
  await bat.click()
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await expect(inspector.getByText('Possível flanqueamento.', { exact: false })).toBeVisible()
  await inspector.getByText('Motivo, requisitos e efeitos', { exact: true }).click()
  await expect(inspector.getByText('Confirme visibilidade, cobertura, audição e demais requisitos.', { exact: true })).toBeVisible()
  await expect(inspector.getByText('Confira paredes, obstáculos e terreno na mesa.', { exact: true })).toBeVisible()
  await expect(page.locator('.gm-marker[data-token="11"]')).toHaveAttribute('data-x', '2')
  await expect(bat).toHaveAttribute('data-y', '1')
})

test('desconta as diagonais exatas e avisa quando o mestre excede os 12 metros', async ({ page }) => {
  await openBats(page, true, (encounter) => {
    encounter.tokens = encounter.tokens.filter(({ id }) => id !== 3).map((token) =>
      token.heroId === 10 ? { ...token, x: 1, y: 1 } : token.enemyId ? { ...token, x: 9 + token.id, y: 0 } : token)
  })
  const grid = page.locator('.gm-grid')
  const hero = page.locator('.gm-marker[data-token="10"]')
  await hero.click()
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await inspector.getByLabel('Acompanhar movimento').check()
  const cell = (await grid.boundingBox())!.width / 12
  for (const column of [2, 3, 4, 5]) {
    await grid.click({ position: { x: cell * (column + .5), y: cell * (column + .5) } })
    await expect(hero).toHaveAttribute('data-x', String(column))
  }
  await expect(inspector.getByText('Restante · 0,69 m · 0,34 quadrados', { exact: false })).toBeVisible()
  await expect(grid.locator('[data-tactical="movement"]')).toHaveCount(1)
  await grid.click({ position: { x: cell * 6.5, y: cell * 6.5 } })
  await expect(hero).toHaveAttribute('data-x', '6')
  await expect(inspector.getByText('Limite de movimento excedido.', { exact: true })).toBeVisible()
})

test('preenche a expansão euclidiana da peça 4 × 2 e gira a área junto com ela', async ({ page }) => {
  await openBats(page, false, (encounter) => {
    encounter.tokens = [
      { ...encounter.tokens[0]!, x: 2, y: 4, width: 4, height: 2, speeds: { walk: 15 } },
      { id: 3, name: 'Parede', kind: 'object', color: 'ink', symbol: 'wall', x: 7, y: 4 },
    ]
  })
  const grid = page.locator('.gm-grid')
  const creature = grid.locator('.gm-marker[data-token="1"]')
  await creature.click()
  await page.getByLabel('Acompanhar movimento').check()
  const at = (x: number, y: number) => grid.locator(`[data-tactical="movement"][data-x="${x}"][data-y="${y}"]`)
  await expect(at(8, 4)).toBeVisible()
  await expect(at(8, 3)).toHaveCount(0)
  await expect(at(7, 4)).toBeVisible()
  await expect(at(2, 8)).toBeVisible()
  await expect(grid.locator('.gm-move-destination, .gm-token-center, .gm-move-preview')).toHaveCount(0)
  const cell = (await grid.boundingBox())!.width / 12
  const bounds = (await at(8, 4).boundingBox())!
  expect(bounds.width).toBeCloseTo(cell, 0)
  expect(bounds.height).toBeCloseTo(cell, 0)
  await grid.hover({ position: { x: cell * 2.5, y: cell * 8.5 } })
  await expect(creature).toHaveAttribute('data-y', '4')
  const orientation = page.getByRole('group', { name: 'Girar participante', exact: true })
  await orientation.getByRole('button', { name: 'Girar à direita', exact: true }).click()
  await expect(orientation.getByLabel('Frente', { exact: true })).toHaveText('Sul')
  await expect(creature).toHaveAttribute('data-facing', 'south')
  await expect(at(8, 4)).toHaveCount(0)
  await expect(at(4, 0)).toBeVisible()
  await orientation.getByRole('button', { name: 'Girar à esquerda', exact: true }).click()
  await grid.click({ position: { x: cell * 4.5, y: cell * 8.5 } })
  await expect(creature).toHaveAttribute('data-x', '2')
  await expect(creature).toHaveAttribute('data-y', '7')
  await expect(page.getByText('Restante · 0 m · 0 quadrados', { exact: false })).toBeVisible()
})

test.describe('assistência tática no celular', () => {
  test.use({ hasTouch: true })

  test('mantém o giro acessível e leva a ação escolhida ao teste do jogador', async ({ page }) => {
    await openBats(page, true)
    await page.setViewportSize({ width: 390, height: 844 })
    const bat = page.locator('.gm-marker[data-token="1"]')
    const inspector = page.getByRole('region', { name: 'Participante selecionado' })
    await bat.tap()
    const orientation = page.getByRole('group', { name: 'Girar participante' })
    await orientation.getByRole('button', { name: 'Girar à direita' }).tap()
    await expect(orientation.getByLabel('Frente', { exact: true })).toHaveText('Leste')
    await expect(bat).toHaveAttribute('data-y', '1')
    await inspector.getByRole('button', { name: 'Fechar inspetor' }).tap()
    await page.getByRole('button', { name: 'Ir ao turno dos inimigos' }).tap()
    const turn = page.getByRole('article', { name: 'Turno de Morcego gigante 1' })
    await turn.getByRole('button', { name: 'Mordida', exact: true }).tap()
    await expect(inspector.getByText('Resolução assistida', { exact: true })).toBeFocused()
    await inspector.getByRole('button', { name: 'Preparar Mordida', exact: true }).tap()
    const target = inspector.getByLabel('Alvo escolhido pelo mestre')
    await expect(target).toHaveValue('')
    await target.selectOption({ label: 'Iara' })
    await expect(inspector.getByText('Peça ao jogador', { exact: true })).toBeInViewport()
    await expect(inspector.getByText('Reflexos · 13', { exact: true })).toBeInViewport()
  })
})
