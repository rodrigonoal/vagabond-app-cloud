import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { buyCreationItem, chooseCatalog, openCatalog, openCreationShop, reasonTraining, shopItem } from './catalog'
import { downloadCharacter } from './export'
import { buyer } from '../fixtures/purchases'

const scores = { might: 4, dexterity: 6, awareness: 6, reason: 3, presence: 3, luck: 4 }

async function base(page: Page, ancestry: string, heroClass: string) {
  await chooseCatalog(page, 'ancestry', ancestry)
  await chooseCatalog(page, 'heroClass', heroClass)
  await page.locator('#array').selectOption('2')
  for (const [stat, score] of Object.entries(scores)) await page.locator(`#${stat}`).selectOption(String(score))
}

async function pick(page: Page, id: string, value: string) {
  await chooseCatalog(page, id, value)
  await expect(page.locator(`#${id}`)).toHaveAttribute('data-selected-id', value)
}

test.beforeEach(async ({ page }) => { await page.goto('/') })

test('preserva a escolha élfica aplicável após mudar a classe e o parecer de redundância', async ({ page }) => {
  await base(page, 'elf', 'druid')
  await page.locator('#ancestryTraining').selectOption('medicine')
  await reasonTraining(page, 'leadership').check()
  await reasonTraining(page, 'brawl').check()
  await pick(page, 'perk-initial', 'pack-mule')
  await pick(page, 'spell-class-1', 'ward')
  await pick(page, 'spell-elf', 'polymorph')
  await page.locator('#spell-overlap').selectOption('elf-replacement')
  await pick(page, 'spell-elf-replacement', 'burn')
  await expect(page.locator('#spell-elf > details')).toHaveCount(0)
  await expect(page.locator('#spell-elf-replacement > details summary')).toContainText('Combustão')
  await expect(page.locator('#magia .known-spells > details summary')).toContainText('Metamorfose')
  await expect(page.getByRole('button', { name: /^Exportar ficha/ })).toBeEnabled()

  await chooseCatalog(page, 'heroClass', 'rogue')
  await expect(page.locator('#spell-elf')).toHaveAttribute('data-selected-id', 'burn')
  await expect(page.locator('#spell-overlap')).toHaveCount(0)
  await expect(page.locator('#spell-class-1')).toHaveCount(0)
  await page.locator('#elfSkill').selectOption('arcana')
  const button = page.getByRole('button', { name: /^Exportar ficha/ })
  await expect(button).toBeEnabled()
  const download = await downloadCharacter(page)
  const data = JSON.parse(await readFile(await download.path(), 'utf8'))
  expect(data.magia.feiticos.map(({ id }: { id: string }) => id)).toEqual(['burn'])
  expect(data.magia.feiticos[0].conjuracoes[0]).toMatchObject({ id: 'arcana', discount: 1 })
})

test('refaz a concessão de classe mantendo feitiços escolhidos e expondo vagas em aberto', async ({ page }) => {
  await base(page, 'elf', 'druid')
  await pick(page, 'spell-class-1', 'ward')
  await pick(page, 'spell-elf', 'polymorph')
  await page.locator('#spell-overlap').selectOption('class-replacement')
  await pick(page, 'spell-class-replacement', 'burn')
  await expect(page.locator('#spell-elf > details summary')).toContainText('Metamorfose')
  await expect(page.locator('#magia .known-spells')).toHaveCount(0)

  await chooseCatalog(page, 'heroClass', 'wizard')
  await expect(page.locator('#spell-elf')).toHaveAttribute('data-selected-id', 'polymorph')
  await expect(page.locator('#spell-class-1')).toHaveAttribute('data-selected-id', 'ward')
  await expect(page.locator('#spell-class-2')).toHaveAttribute('data-selected-id', 'burn')
  await expect(page.locator('#spell-class-3')).toHaveAttribute('data-selected-id', '')
  await expect(page.locator('#spell-class-4')).toHaveAttribute('data-selected-id', '')
  await expect(page.locator('#spell-overlap')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^Exportar ficha/ })).toBeDisabled()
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
  await expect(page.locator('#spell-class-1 > details summary')).toContainText('Combustão')
  await expect(page.locator('.creation-progress .field-issues .error a[href^="#spell-"]')).toHaveCount(0)
  await expect(page.getByRole('status').filter({ hasText: /escolhas retiradas/i })).toContainText('Escudo Arcano')
  await page.getByRole('button', { name: 'Desfazer' }).press('Enter')
  await expect(page.locator('#heroClass')).toBeFocused()
  await expect(page.locator('#heroClass')).toHaveText('Mago')
  await expect(page.locator('#spell-class-1')).toHaveAttribute('data-selected-id', 'polymorph')
  await expect(page.locator('#spell-class-3')).toHaveAttribute('data-selected-id', 'ward')
  await expect(page.getByRole('button', { name: 'Jogar', exact: true })).toBeDisabled()
  await page.reload()
  await expect(page.locator('#heroClass')).toHaveText('Mago')
  await expect(page.locator('#spell-class-3')).toHaveAttribute('data-selected-id', 'ward')
})

test('retira só a habilidade incompatível ao trocar de classe e permite desfazer', async ({ page }) => {
  await base(page, 'dwarf', 'rogue')
  await reasonTraining(page, 'detect').check()
  await reasonTraining(page, 'survival').check()
  await pick(page, 'perk-initial', 'ambusher')
  const exportButton = page.getByRole('button', { name: /^Exportar ficha/ })
  await expect(exportButton).toBeEnabled()

  await chooseCatalog(page, 'heroClass', 'vanguard')
  await expect(exportButton).toBeDisabled()
  await expect(page.locator('#perk-initial')).toHaveAttribute('data-selected-id', '')
  await expect(page.locator('#skill-training-count')).toHaveText('2/2 Treinamentos escolhidos')
  await expect(reasonTraining(page, 'survival')).toBeChecked()
  await expect(page.getByRole('status').filter({ hasText: /escolhas retiradas/i })).toContainText('De Botuca')
  await page.getByRole('button', { name: 'Desfazer' }).click()
  await expect(page.locator('#perk-initial')).toHaveAttribute('data-selected-id', 'ambusher')
  await expect(exportButton).toBeEnabled()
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
    await select.selectOption(value)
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
  await expect(page.getByRole('button', { name: /^Exportar ficha/ })).toBeEnabled()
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
  await page.locator('#potential').selectOption('awareness')
  await reasonTraining(page, 'detect').check()
  await pick(page, 'perk-initial', 'situational-awareness')
  await page.locator('#potential').selectOption('reason')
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
  const labelsFor = (id: string) => menu.locator(`[data-option-id="${id}"]`).getByRole('img')
    .evaluateAll((icons) => icons.map((icon) => icon.getAttribute('aria-label')))
  expect(await labelsFor('knight')).toEqual(['Armas Brancas', 'Escudo', 'Armadura pesada'])
  expect(await labelsFor('sentinel')).toEqual(['Escudo', 'Armadura pesada'])
  expect(await labelsFor('monk')).toEqual(['Armas de Acuidade', 'Armas de Briga', 'Armadura leve'])
  expect(await labelsFor('watchman')).toEqual(['Armas Brancas', 'Armas de Pontaria', 'Armadura média'])
  expect(await labelsFor('fortune-teller')).toEqual(['Armas de Acuidade', 'Foco de Conjuração', 'Armadura leve', 'Baralho'])
  expect(await labelsFor('mage')).toEqual(['Foco de Conjuração', 'Ferramentas ou materiais de Ofício'])
  expect(await labelsFor('cook')).toEqual(['Ferramentas ou materiais de Ofício'])
  const iconFor = (id: string, label: string) => menu.locator(`[data-option-id="${id}"]`).getByRole('img', { name: label })
  await expect(iconFor('courtesan', 'Kit de maquiagem').locator('svg.lucide-drama')).toBeVisible()
  await expect(iconFor('spy', 'Kit de maquiagem').locator('svg.lucide-drama')).toBeVisible()
  for (const pack of ['fortune-teller', 'hermit', 'charlatan', 'conman']) {
    await expect(iconFor(pack, 'Baralho').locator('svg.lucide-card-deck')).toBeVisible()
  }
  await expect(iconFor('cook', 'Baralho')).toHaveCount(0)
  const colorOf = (id: string, label: string) => iconFor(id, label).evaluate((icon) => getComputedStyle(icon).color)
  expect(await colorOf('courtesan', 'Kit de maquiagem')).toBe(await colorOf('fortune-teller', 'Foco de Conjuração'))
  await expect(menu.locator('svg.lucide-shirt')).toHaveCount(await menu.getByRole('img', { name: /Armadura / }).count())
  expect(await colorOf('sentinel', 'Armadura pesada')).toBe(await colorOf('sentinel', 'Escudo'))
  expect(await colorOf('watchman', 'Armadura média')).toBe('rgb(98, 98, 98)')
  expect(await colorOf('fortune-teller', 'Armadura leve')).toBe('rgb(131, 70, 32)')
  await menu.locator('[data-option-id="astronomer"]').click()
  await expect(pack).toHaveAttribute('data-selected-id', 'astronomer')
  await expect(pack.getByRole('combobox')).toHaveText('Astrônomo')
  await expect(pack.getByRole('combobox').getByRole('img')).toHaveCount(0)
  await expect(pack.locator('summary').getByRole('img', { name: 'Foco de Conjuração' })).toBeVisible()
  await pick(page, 'pack', 'courtesan')
  await expect(pack.getByRole('combobox').getByRole('img')).toHaveCount(0)
  await expect(pack.locator('summary').getByRole('img', { name: 'Kit de maquiagem' })).toBeVisible()
  await pick(page, 'pack', 'hermit')
  await expect(pack.getByRole('combobox').getByRole('img')).toHaveCount(0)
  await expect(pack.locator('summary').getByRole('img', { name: 'Baralho' })).toBeVisible()
  for (const [id, contents] of [
    ['alchemist', /10 × Materiais de Fabricação \(10 p cada · 1 o no total\)/i],
    ['cook', /10 × Ingredientes de Cozinha \(10 p cada · 1 o no total\)/i],
  ] as const) {
    await pick(page, 'pack', id)
    const details = pack.locator('details').first()
    if (!await details.evaluate((element) => element.hasAttribute('open'))) await details.locator('summary').click()
    await expect(details.getByText(contents)).toBeVisible()
  }
})

test('adapta os ícones de armas do pacote aos atributos e treinamentos da ficha', async ({ page }) => {
  await base(page, 'dwarf', 'wizard')
  await pick(page, 'pack', 'conman')
  const pack = page.locator('#pack')
  const combobox = pack.getByRole('combobox')
  const summary = pack.locator('summary').first()
  const melee = 'Armas Brancas'
  const finesse = 'Armas de Acuidade'
  const brawl = 'Armas de Briga'
  await expect(combobox.getByRole('img')).toHaveCount(0)
  await expect(summary.getByRole('img', { name: finesse })).toBeVisible()
  await expect(summary.getByRole('img', { name: melee })).toHaveCount(0)

  await reasonTraining(page, 'melee').check()
  await expect(summary.getByRole('img', { name: melee })).toBeVisible()
  await expect(summary.getByRole('img', { name: finesse })).toHaveCount(0)

  await reasonTraining(page, 'brawl').check()
  await pick(page, 'pack', 'monk')
  await expect(combobox.getByRole('img')).toHaveCount(0)
  await expect(summary.getByRole('img', { name: melee })).toBeVisible()
  await expect(summary.getByRole('img', { name: brawl })).toBeVisible()
  await expect(summary.getByRole('img', { name: finesse })).toHaveCount(0)

  await page.locator('#reason').selectOption('')
  await page.locator('#might').selectOption('3')
  await page.locator('#reason').selectOption('4')
  const menu = await openCatalog(page, 'pack')
  const option = (id: string) => menu.locator(`[data-option-id="${id}"]`)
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
  await expect(page.locator('#balance')).toHaveText('2 o 50 p')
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
  const shop = await openCreationShop(page)
  const row = shopItem(shop, 'bucket')
  await row.getByRole('button', { expanded: false }).click()
  await expect(row.getByLabel('Preço do balde · decisão da mesa')).toHaveCount(0)
  await row.getByRole('button', { name: 'Aumentar · Quantidade', exact: true }).click()
  await expect(row.getByRole('spinbutton', { name: 'Quantidade', exact: true })).toHaveValue('2')
  await expect(row).toContainText('10 c')
  await row.getByRole('button', { name: /^Comprar/ }).click()
  await shop.getByRole('button', { name: 'Concluir' }).click()
  const exportButton = page.getByRole('button', { name: /^Exportar ficha/ })
  await expect(exportButton).toBeEnabled()
  await expect(page.locator('#balance')).toHaveText('2 o 99 p 90 c')
  const bucket = page.locator('#buy-bucket')
  const summary = bucket.locator('summary').first()
  await expect(summary).toContainText('2 × Balde')
  await expect(summary).toContainText('2 esp.')
  await summary.click()
  await bucket.getByRole('button', { name: 'Remover compra inteira' }).click()
  await expect(bucket).toHaveCount(0)
  await expect(exportButton).toBeEnabled()
  await expect(page.locator('#balance')).toHaveText('3 o')
})
