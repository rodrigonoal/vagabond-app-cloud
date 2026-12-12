import { selectChoice } from './selection'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { buyCreationItem, catalogEntry, catalogTrigger, chooseCatalog, inspectCatalogEntry, openCatalog, openCreationShop, reasonTraining, shopItem } from './catalog'
import { downloadCharacter, expectSheetExport } from './export'
import { buyer } from '../fixtures/purchases'

const scores = { might: 4, dexterity: 6, awareness: 6, reason: 3, presence: 3, luck: 4 }

async function base(page: Page, ancestry: string, heroClass: string) {
  await chooseCatalog(page, 'ancestry', ancestry)
  await chooseCatalog(page, 'heroClass', heroClass)
  await selectChoice(page.locator('#array'), '2')
  for (const [stat, score] of Object.entries(scores)) await selectChoice(page.locator(`#${stat}`), String(score))
}

async function pick(page: Page, id: string, value: string) {
  await chooseCatalog(page, id, value)
  await expect(page.locator(`#${id}`)).toHaveAttribute('data-selected-id', value)
}

test.beforeEach(async ({ page }) => { await page.goto('/') })

test('preserva a escolha élfica aplicável após mudar a classe e o parecer de redundância', async ({ page }) => {
  await base(page, 'elf', 'druid')
  await reasonTraining(page, 'medicine').check()
  await reasonTraining(page, 'leadership').check()
  await reasonTraining(page, 'brawl').check()
  await pick(page, 'perk-initial', 'pack-mule')
  await pick(page, 'spell-class-1', 'ward')
  await pick(page, 'spell-elf', 'polymorph')
  await selectChoice(page.locator('#spell-overlap'), 'elf-replacement')
  await pick(page, 'spell-elf-replacement', 'burn')
  await expect(page.locator('#spell-elf > details')).toHaveCount(0)
  await expect(catalogTrigger(page, 'spell-elf-replacement')).toContainText('Combustão')
  await expect(page.locator('#magia .known-spells > details summary')).toContainText('Metamorfose')
  await expectSheetExport(page)

  await chooseCatalog(page, 'heroClass', 'rogue')
  await expect(page.locator('#spell-elf')).toHaveAttribute('data-selected-id', 'burn')
  await expect(page.locator('#spell-overlap')).toHaveCount(0)
  await expect(page.locator('#spell-class-1')).toHaveCount(0)
  await selectChoice(page.locator('#elfSkill'), 'arcana')
  const download = await downloadCharacter(page)
  const data = JSON.parse(await readFile(await download.path(), 'utf8'))
  expect(data.magia.feiticos.map(({ id }: { id: string }) => id)).toEqual(['burn'])
  expect(data.magia.feiticos[0].conjuracoes[0]).toMatchObject({ id: 'arcana', discount: 1 })
})

test('refaz a concessão de classe mantendo feitiços escolhidos e expondo vagas em aberto', async ({ page }) => {
  await base(page, 'elf', 'druid')
  await pick(page, 'spell-class-1', 'ward')
  await pick(page, 'spell-elf', 'polymorph')
  await selectChoice(page.locator('#spell-overlap'), 'class-replacement')
  await pick(page, 'spell-class-replacement', 'burn')
  await expect(catalogTrigger(page, 'spell-elf')).toContainText('Metamorfose')
  await expect(page.locator('#magia .known-spells')).toHaveCount(0)

  await chooseCatalog(page, 'heroClass', 'wizard')
  await expect(page.locator('#spell-elf')).toHaveAttribute('data-selected-id', 'polymorph')
  await expect(page.locator('#spell-class-1')).toHaveAttribute('data-selected-id', 'ward')
  await expect(page.locator('#spell-class-2')).toHaveAttribute('data-selected-id', 'burn')
  await expect(page.locator('#spell-class-3')).toHaveAttribute('data-selected-id', '')
  await expect(page.locator('#spell-class-4')).toHaveAttribute('data-selected-id', '')
  await expect(page.locator('#spell-overlap')).toHaveCount(0)
  await expectSheetExport(page, false)
})

test('o pacote de Nobre inclui uma caixa de balas sem pedir decisão', async ({ page }) => {
  await base(page, 'dwarf', 'rogue')
  await pick(page, 'pack', 'noble')
  await page.getByRole('checkbox', { name: 'Equipar · Mochila', exact: true }).check()
  await expect(page.getByLabel('Ocupação da mochila · decisão da mesa')).toHaveCount(0)
  await expect(page.locator('#noble-ammo')).toHaveCount(0)
  const ammo = page.locator('#buy-bullet-box')
  await expect(ammo.locator('summary')).toContainText(/1 × Caixa de balas.*1 esp\./i)
  await ammo.locator('summary').first().click()
  await expect(ammo.getByRole('spinbutton', { name: 'Quantidade deixada fora da carga' })).toHaveCount(0)
})

test('mantém o feitiço conhecido ao ganhar a concessão obrigatória e libera a vaga anterior', async ({ page }) => {
  await base(page, 'dwarf', 'wizard')
  await pick(page, 'spell-class-1', 'polymorph')
  await pick(page, 'spell-class-2', 'burn')
  await pick(page, 'spell-class-3', 'ward')
  await chooseCatalog(page, 'heroClass', 'druid')
  await expect(page.locator('#spell-class-1')).toHaveAttribute('data-selected-id', 'burn')
  await expect(page.locator('#magia .known-spells > details')).toHaveCount(1)
  await expect(page.locator('.known-spells')).toContainText('Metamorfose')
  await expect(catalogTrigger(page, 'spell-class-1')).toContainText('Combustão')
  await expect(page.locator('.creation-progress .field-issues .error a[href^="#spell-"]')).toHaveCount(0)
  await expect(page.getByRole('status').filter({ hasText: /escolhas retiradas/i })).toContainText('Escudo Arcano')
  await page.getByRole('button', { name: 'Desfazer' }).press('Enter')
  await expect(page.locator('#heroClass')).toBeFocused()
  await expect(catalogTrigger(page, 'heroClass')).toHaveText('Mago')
  await expect(page.locator('#spell-class-1')).toHaveAttribute('data-selected-id', 'polymorph')
  await expect(page.locator('#spell-class-3')).toHaveAttribute('data-selected-id', 'ward')
  await expect(page.getByRole('button', { name: 'Jogar', exact: true })).toBeDisabled()
  await page.reload()
  await expect(catalogTrigger(page, 'heroClass')).toHaveText('Mago')
  await expect(page.locator('#spell-class-3')).toHaveAttribute('data-selected-id', 'ward')
})

test('retira só a habilidade incompatível ao trocar de classe e permite desfazer', async ({ page }) => {
  await base(page, 'dwarf', 'rogue')
  await reasonTraining(page, 'detect').check()
  await reasonTraining(page, 'survival').check()
  await pick(page, 'perk-initial', 'ambusher')
  await expectSheetExport(page)

  await chooseCatalog(page, 'heroClass', 'vanguard')
  await expectSheetExport(page, false)
  await expect(page.locator('#perk-initial')).toHaveAttribute('data-selected-id', '')
  await expect(page.locator('#skill-training-count')).toHaveText('2/2 Treinamentos escolhidos')
  await expect(reasonTraining(page, 'survival')).toBeChecked()
  await expect(page.getByRole('status').filter({ hasText: /escolhas retiradas/i })).toContainText('De Botuca')
  await page.getByRole('button', { name: 'Desfazer' }).click()
  await expect(page.locator('#perk-initial')).toHaveAttribute('data-selected-id', 'ambusher')
  await expectSheetExport(page)
})

test('retira habilidade sem a escolha final quando a troca de classe remove o treino exigido', async ({ page }) => {
  await chooseCatalog(page, 'ancestry', 'dwarf')
  await chooseCatalog(page, 'heroClass', 'wizard')
  await pick(page, 'perk-initial', 'magical-secret')
  await expect(reasonTraining(page, 'arcana')).toBeChecked()

  await chooseCatalog(page, 'heroClass', 'magus')
  await expect(page.locator('#perk-initial')).toHaveAttribute('data-selected-id', 'magical-secret')
  await expect(reasonTraining(page, 'arcana')).toBeChecked()

  await chooseCatalog(page, 'heroClass', 'vanguard')
  await expect(reasonTraining(page, 'arcana')).not.toBeChecked()
  await expect(page.locator('#perk-initial')).toHaveAttribute('data-selected-id', '')
  await expect(page.locator('.creation-progress .field-issues .error a[href="#perk-initial"]')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('#perk-initial')).toHaveAttribute('data-selected-id', '')
})

test('mostra avisos repetidos no rodapé sem mover a ficha e expira o mais recente', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  const level = page.getByRole('button', { name: 'Editar nível', exact: true })
  const select = page.getByLabel('Nível do personagem')
  const setLevel = async (value: string) => {
    await level.click()
    await selectChoice(select, value)
    await expect(select).toBeHidden()
  }
  const notice = page.getByRole('status').filter({ hasText: 'níveis acima do selecionado' })
  const identityTop = () => page.locator('#identidade').evaluate((element) => element.getBoundingClientRect().top + window.scrollY)
  await setLevel('4')
  const originalTop = await identityTop()
  await page.clock.install()

  await setLevel('3')
  await expect(notice).toBeInViewport({ ratio: 1 })
  await expect(notice.getByRole('button', { name: 'Desfazer' })).toBeVisible()
  expect(await identityTop()).toBeCloseTo(originalTop)
  const bounds = (await notice.boundingBox())!
  expect(bounds.y + bounds.height).toBeGreaterThanOrEqual(770)
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(800)

  await page.clock.runFor(3000)
  await setLevel('2')
  await page.clock.runFor(3000)
  await expect(notice).toBeVisible()
  await page.clock.runFor(2500)
  await expect(notice).toBeHidden()
  await expect(page.getByRole('button', { name: 'Desfazer' })).toHaveCount(0)
  expect(await identityTop()).toBeCloseTo(originalTop)

  await setLevel('1')
  await expect(notice).toBeVisible()
  await page.evaluate(() => { location.hash = 'sobre' })
  await expect(page.locator('#identidade')).toBeHidden()
  await page.evaluate(() => { location.hash = 'ficha' })
  await expect(page.locator('#identidade')).toBeVisible()
  await expect(notice).toHaveCount(0)
})

test('reabre o talento de avanço ao perder um treino de classe, sem desfazer o nível', async ({ page }) => {
  const draft = {
    ...buyer, heroClass: 'rogue', trainings: { 0: 'brawl', 1: 'survival' },
    progress: { xp: 3, milestones: 0, advances: [
      { method: 'manual', choices: { stat: 'luck' } },
      { method: 'manual', choices: { perk: { id: 'ambusher' } } },
    ] },
  }
  await page.evaluate((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
  }, draft)
  await page.reload()
  await expectSheetExport(page)
  await chooseCatalog(page, 'heroClass', 'vanguard')
  await expect(page.getByRole('status').filter({ hasText: /escolhas retiradas/i })).toContainText('De Botuca')
  await page.reload()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices)
  expect(saved.progress.advances.map(({ choices }: { choices: object }) => choices)).toEqual([{ stat: 'luck' }, {}])
  expect(saved.perks.initial).toEqual({ id: 'pack-mule' })
  await expect(reasonTraining(page, 'survival')).toBeChecked()
})

test('retira a habilidade que perde o requisito de atributo e conserva seu treino', async ({ page }) => {
  await base(page, 'human', 'vanguard')
  await selectChoice(page.locator('#potential'), 'awareness')
  await reasonTraining(page, 'detect').check()
  await pick(page, 'perk-initial', 'situational-awareness')
  await selectChoice(page.locator('#potential'), 'reason')
  await expect(page.locator('#perk-initial')).toHaveAttribute('data-selected-id', '')
  await expect(reasonTraining(page, 'detect')).toBeChecked()
  await expect(page.locator('#skill-training-count')).toHaveText('1/3 Treinamentos escolhidos')
})

test('preserva o talento extra entre duas classes quando ele é elegível para a nova concessão', async ({ page }) => {
  await base(page, 'dwarf', 'fighter')
  await pick(page, 'perk-class-fighter', 'bravado')
  await chooseCatalog(page, 'heroClass', 'bard')
  await expect(page.locator('#perk-class-bard')).toHaveAttribute('data-selected-id', 'bravado')
  await expect(page.locator('.creation-progress .field-issues .error a[href^="#perk-"]')).toHaveCount(0)
  await chooseCatalog(page, 'heroClass', 'witch')
  await expect(page.locator('#perk-class-witch')).toHaveAttribute('data-selected-id', '')
  await expect(page.getByRole('status').filter({ hasText: /escolhas retiradas/i })).toContainText('Duelista')
})

test('troca o pacote inicial diretamente pelo seletor', async ({ page }) => {
  await pick(page, 'pack', 'noble')
  const pack = page.locator('#pack')
  await expect(pack.getByRole('searchbox', { includeHidden: true })).toHaveCount(0)
  await expect(pack).toHaveAttribute('data-selected-id', 'noble')
  const menu = await openCatalog(page, 'pack')
  const labelsFor = (id: string) => catalogEntry(menu, id).locator('.reference-card-read').getByRole('img')
    .evaluateAll((icons) => icons.map((icon) => icon.getAttribute('aria-label')))
  expect(await labelsFor('knight')).toEqual(['Armas Brancas', 'Escudo', 'Armadura pesada'])
  expect(await labelsFor('sentinel')).toEqual(['Escudo', 'Armadura pesada'])
  expect(await labelsFor('monk')).toEqual(['Armas de Acuidade', 'Armas de Briga', 'Armadura leve'])
  expect(await labelsFor('watchman')).toEqual(['Armas Brancas', 'Armas de Pontaria', 'Armadura média'])
  expect(await labelsFor('fortune-teller')).toEqual(['Armas de Acuidade', 'Foco de Conjuração', 'Armadura leve', 'Baralho'])
  expect(await labelsFor('mage')).toEqual(['Foco de Conjuração', 'Ferramentas ou materiais de Ofício'])
  expect(await labelsFor('cook')).toEqual(['Ferramentas ou materiais de Ofício'])
  const iconFor = (id: string, label: string) => catalogEntry(menu, id).locator('.reference-card-read').getByRole('img', { name: label })
  await expect(iconFor('courtesan', 'Kit de maquiagem').locator('svg.lucide-drama')).toBeVisible()
  await expect(iconFor('spy', 'Kit de maquiagem').locator('svg.lucide-drama')).toBeVisible()
  for (const pack of ['fortune-teller', 'hermit', 'charlatan', 'conman']) {
    await expect(iconFor(pack, 'Baralho').locator('svg.lucide-card-deck')).toBeVisible()
  }
  await expect(iconFor('cook', 'Baralho')).toHaveCount(0)
  const themedColor = (token: string) => menu.evaluate((dialog, token) => {
    const sample = document.createElement('span')
    sample.style.color = 'var(' + token + ')'
    dialog.append(sample)
    const color = getComputedStyle(sample).color
    sample.remove()
    return color
  }, token)
  await expect(iconFor('courtesan', 'Kit de maquiagem')).toHaveCSS('color', await themedColor('--markerMagic'))
  await expect(iconFor('fortune-teller', 'Foco de Conjuração')).toHaveCSS('color', await themedColor('--c-reason'))
  await expect(menu.locator('svg.lucide-shirt')).toHaveCount(await menu.getByRole('img', { name: /Armadura / }).count())
  await expect(iconFor('sentinel', 'Armadura pesada')).toHaveCSS('color', await themedColor('--markerFinesse'))
  await expect(iconFor('sentinel', 'Escudo')).toHaveCSS('color', await themedColor('--markerFinesse'))
  await expect(iconFor('watchman', 'Armadura média')).toHaveCSS('color', await themedColor('--markerMediumArmor'))
  await expect(iconFor('fortune-teller', 'Armadura leve')).toHaveCSS('color', await themedColor('--olive'))
  await menu.locator('[data-choice-id="astronomer"]').locator('.reference-card-choose').click()
  await expect(pack).toHaveAttribute('data-selected-id', 'astronomer')
  await expect(catalogTrigger(page, 'pack').getByText('Astrônomo', { exact: true })).toBeVisible()
  await expect(catalogTrigger(page, 'pack').locator('.reference-marker-pack-identity')).toBeVisible()
  for (const [id, label] of [['astronomer', 'Foco de Conjuração'], ['courtesan', 'Kit de maquiagem'], ['hermit', 'Baralho']]) {
    const chosen = await inspectCatalogEntry(page, 'pack', id)
    await expect(chosen.locator('.reference-detail-markers')).toContainText(label)
    await page.keyboard.press('Escape')
  }
  for (const [id, contents] of [
    ['alchemist', /10 × Materiais de Fabricação \(10 p cada · 1 o no total\)/i],
    ['cook', /10 × Ingredientes de Cozinha \(10 p cada · 1 o no total\)/i],
  ] as const) {
    await pick(page, 'pack', id)
    const details = await inspectCatalogEntry(page, 'pack', id)
    await expect(details.getByText(contents)).toBeVisible()
    await page.keyboard.press('Escape')
  }
})

test('adapta os ícones de armas do pacote aos atributos e treinamentos da ficha', async ({ page }) => {
  await base(page, 'dwarf', 'wizard')
  await pick(page, 'pack', 'conman')
  const melee = 'Armas Brancas'
  const finesse = 'Armas de Acuidade'
  const brawl = 'Armas de Briga'
  const markers = async () => (await inspectCatalogEntry(page, 'pack', 'conman')).locator('.reference-detail-markers')
  let summary = await markers()
  await expect(summary).toContainText(finesse)
  await expect(summary).not.toContainText(melee)
  await page.keyboard.press('Escape')

  await reasonTraining(page, 'melee').check()
  summary = await markers()
  await expect(summary).toContainText(melee)
  await expect(summary).not.toContainText(finesse)
  await page.keyboard.press('Escape')

  await reasonTraining(page, 'brawl').check()
  await pick(page, 'pack', 'monk')
  const monk = (await inspectCatalogEntry(page, 'pack', 'monk')).locator('.reference-detail-markers')
  await expect(monk).toContainText(melee)
  await expect(monk).toContainText(brawl)
  await expect(monk).not.toContainText(finesse)
  await page.keyboard.press('Escape')

  await selectChoice(page.locator('#reason'), '')
  await selectChoice(page.locator('#might'), '3')
  await selectChoice(page.locator('#reason'), '4')
  await reasonTraining(page, 'brawl').check()
  const menu = await openCatalog(page, 'pack')
  const option = (id: string) => catalogEntry(menu, id).locator('.reference-card-read')
  await expect(option('conman').getByRole('img', { name: finesse })).toBeVisible()
  await expect(option('conman').getByRole('img', { name: melee })).toHaveCount(0)
  await expect(option('monk').getByRole('img', { name: brawl })).toBeVisible()
  await expect(option('monk').getByRole('img', { name: finesse })).toBeVisible()
  await expect(option('monk').getByRole('img', { name: melee })).toHaveCount(0)
})

test('recalcula o saldo e mantém a arma comprada ao trocar de pacote', async ({ page }) => {
  await base(page, 'dwarf', 'rogue')
  await pick(page, 'pack', 'brawler')
  const armor = page.getByRole('checkbox', { name: 'Equipar · Armadura Média', exact: true })
  const dagger = page.getByRole('checkbox', { name: 'Equipar · Adaga · Mão esquerda', exact: true })
  await armor.check()
  await buyCreationItem(page, 'dagger')
  await dagger.check()
  await expect(page.locator('#balance')).toHaveText('1 o 36 p')

  await pick(page, 'pack', 'courtesan')
  await expect(page.locator('#balance')).toHaveText('1 o 53 p')
  await expect(armor).toHaveCount(0)
  await expect(dagger).toBeChecked()
  await expect(page.locator('#buy-caestus')).toHaveCount(0)
  await expect(page.locator('#buy-dagger summary').first()).toContainText('3 × Adaga')
})

test('mantém a altura da loja com muitas, poucas ou nenhuma opção', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 768 })
  await base(page, 'dwarf', 'rogue')
  const shop = await openCreationShop(page)
  const box = () => shop.evaluate((dialog) => dialog.getBoundingClientRect().height)
  const height = await box()
  expect(height).toBeGreaterThanOrEqual(600)
  expect(height).toBeLessThanOrEqual(640)
  const list = shop.getByRole('list')
  expect(await list.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true)
  await shop.getByRole('button', { name: 'Armaduras', exact: true }).click()
  await expect(list.getByRole('listitem')).toHaveCount(3)
  expect(await box()).toBe(height)
  await shop.getByRole('searchbox').fill('nenhuma-correspondencia')
  await expect(shop.getByText('Nenhum item encontrado.')).toBeVisible()
  await expect(shop.getByRole('button', { name: 'Concluir' })).toBeInViewport()
  expect(await box()).toBe(height)
})

test('compra cinco punhados de ingredientes em Editar', async ({ page }) => {
  await base(page, 'dwarf', 'rogue')
  const balance = page.locator('#balance')
  await expect(balance).toHaveText('2 o 85 p')
  const shop = await openCreationShop(page)
  await shop.getByRole('searchbox').fill('ingredientes')
  const row = shopItem(shop, 'ingredients')
  await row.getByRole('button', { expanded: false }).click()
  await row.getByRole('spinbutton', { name: 'Punhados' }).fill('10')
  await expect(row.locator('.inventory-shop-item small').first()).toHaveText('Equipamentos · 1 espaço')
  await row.getByRole('spinbutton', { name: 'Punhados' }).fill('5')
  await expect(row.locator('.inventory-shop-item small').first()).toHaveText('Equipamentos · 0 espaços')
  await expect(row).toContainText('50 p')
  await row.getByRole('button', { name: /^Comprar/ }).click()
  await expect(shop.getByRole('status')).toContainText('Compra registrada')
  await shop.getByRole('button', { name: 'Concluir' }).click()
  await expect(page.locator('#compras').getByRole('button', { name: 'Loja' })).toBeFocused()
  await expect(balance).toHaveText('2 o 35 p')
  const lot = page.locator('[id="buy-ingredients:1000"]')
  await expect(lot.locator('summary')).toContainText('0 esp.')
  await lot.locator('summary').click()
  await expect(lot.getByText('Total pago · 50 p')).toBeVisible()
  await expect(lot.getByLabel('Espaços por unidade · decisão da mesa')).toHaveCount(0)
})

test('compra e retira baldes de 5 cobres sem confirmar o preço', async ({ page }) => {
  await base(page, 'dwarf', 'rogue')
  await reasonTraining(page, 'detect').check()
  await reasonTraining(page, 'survival').check()
  await pick(page, 'perk-initial', 'ambusher')
  await expect(page.locator('#balance')).toHaveText('2 o 85 p')
  const shop = await openCreationShop(page)
  const row = shopItem(shop, 'bucket')
  await row.getByRole('button', { expanded: false }).click()
  await expect(row.getByLabel('Preço do balde · decisão da mesa')).toHaveCount(0)
  await row.getByRole('button', { name: 'Aumentar · Quantidade', exact: true }).click()
  await expect(row.getByRole('spinbutton', { name: 'Quantidade', exact: true })).toHaveValue('2')
  await expect(row).toContainText('10 c')
  await row.getByRole('button', { name: /^Comprar/ }).click()
  await shop.getByRole('button', { name: 'Concluir' }).click()
  await expectSheetExport(page)
  await expect(page.locator('#balance')).toHaveText('2 o 84 p 90 c')
  const bucket = page.locator('#buy-bucket')
  const summary = bucket.locator('summary').first()
  await expect(summary).toContainText('2 × Balde')
  await expect(summary).toContainText('2 esp.')
  await summary.click()
  await bucket.getByRole('button', { name: 'Remover compra inteira' }).click()
  await expect(bucket).toHaveCount(0)
  await expectSheetExport(page)
  await expect(page.locator('#balance')).toHaveText('2 o 85 p')
})
