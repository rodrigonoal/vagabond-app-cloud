import { expectChoice, selectChoice } from './selection'
import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import type { Guides } from '../../apps/web/src/battlefield/tactical'
import { gmBackup, gmHeroAppearance, gmStorageKey, initialGmTable } from '../../packages/domain/src/gm-table'
import type { GmEncounter, GmToken } from '../../packages/domain/src/gm-table'
import { gmParseFootprint, gmRotateFootprint } from '../../packages/domain/src/gm-footprint'
import { enableGmAccount } from './account-navigation'
import { savedGmTable } from './gm-workspace-navigation'
import { stage } from './gm-native'

test.beforeEach(({ context }) => enableGmAccount(context))

type Field = 'movement' | 'range' | 'blocked' | 'cover' | 'highlights'
const flanks = (page:Page) => stage(page).evaluate(canvas=>{
  const guides:Guides = Reflect.get(canvas,'battlefieldGuides')
  return guides.threats.map(({target,change})=>[target.id,change ?? 'active'])
})
const cellsFor = (page:Page, field:Field) => stage(page).evaluate((canvas,key)=>{
  const guides:Guides = Reflect.get(canvas,'battlefieldGuides')
  return (guides[key] ?? []).map(({x,y})=>[x,y])
},field)
const containsCell = (page:Page,field:Field,x:number,y:number) => expect.poll(async()=>
  (await cellsFor(page,field)).some(([column,row])=>column===x && row===y),{message:`${field} at ${x},${y}`})

const manage = (inspector: Locator) => inspector.getByRole('tab', { name: 'Gerenciar', exact: true }).click()
const tactical = (inspector: Locator) => inspector.getByRole('tab', { name: 'Tático', exact: true }).click()
async function showMovement(inspector: Locator) {
  const movement = inspector.locator('.gm-movement-panel')
  if (await movement.getAttribute('open') === null) await movement.locator(':scope > summary').click()
}

// With one legal recipient the GM now gets a prefilled draft. To exercise
// manual targeting, put Nilo within the same reach as Iara.
function twoBiteTargets(encounter: GmEncounter) {
  Object.assign(encounter.tokens.find(token => token.heroId === 11)!, { x: 0, y: 1 })
}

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
  await expect(page.locator('.gm-grid')).toBeVisible({timeout:15_000})
}

test('Meu turno consulta o herói selecionado sem alterar o encontro', async ({page})=>{
  await openBats(page,true)
  await page.locator('.gm-grid [data-token="10"]').click()
  const before=await savedGmTable(page)
  await page.locator('.gm-turn-bar').getByRole('button',{name:'Meu turno'}).click()
  const turn=page.getByRole('dialog',{name:'Meu turno · Iara'})
  await expect(turn.getByRole('combobox')).toHaveCount(2)
  await selectChoice(turn.locator('#turn-move'), 'move')
  await selectChoice(turn.locator('#turn-action'), 'attack')
  await expect(turn.locator('#turn-move')).toContainText('12 m')
  await expectChoice(turn.locator('#turn-action'), 'attack')
  await page.keyboard.press('Escape')
  expect(await savedGmTable(page)).toEqual(before)
})

test('prévia de flanqueamento não altera a posição e acompanha a confirmação', async ({ page }) => {
  await openBats(page, true)
  const grid = page.locator('.gm-grid')
  const hero = grid.locator('[data-token="10"]')
  await expect.poll(()=>flanks(page)).toContainEqual([10,'active'])
  await hero.click()
  await expect(grid.locator('[data-threatening]')).toHaveCount(2)
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await showMovement(inspector)
  await inspector.getByRole('button', { name: 'Medir destino' }).click()
  const box = (await grid.boundingBox())!
  const destination = { x: (box.width * 3.5) / 12, y: (box.height * 4.5) / 9 }
  await grid.click({ position: destination })
  await expect.poll(()=>flanks(page)).toContainEqual([10,'break'])
  await expect(hero).toHaveAttribute('data-x', '1')
  expect((await savedGmTable(page))?.sessions[0].encounters[0].tokens.find((t) => t.id === 10)?.x).toBe(1)
  await inspector.getByRole('button', { name: 'Medir destino' }).click()
  await grid.click({ position: destination })
  await expect(hero).toHaveAttribute('data-x', '3')
  await page.mouse.move(0, 0)
  await expect.poll(()=>flanks(page)).toEqual([])
})

test('arrastar prevê o flanco nos dois sentidos e cancelar preserva a mesa', async ({ page }) => {
  await openBats(page, true, (encounter) => {
    encounter.tokens = encounter.tokens.map((p) =>
      p.id === 10 ? { ...p, x: 3, y: 4 } : p.id === 11 ? { ...p, x: 1, y: 0 } : p,
    )
  })
  const grid = page.locator('.gm-grid')
  const hero = grid.locator('[data-token="10"]')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(()=>flanks(page)).toEqual([[11,'active']])
  await expect(stage(page)).toHaveCSS('animation-name', 'none')
  await hero.click()
  const box = (await grid.boundingBox())!
  const start = (await hero.boundingBox())!
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + (box.width * 1.5) / 12, box.y + (box.height * 2.5) / 9, { steps: 6 })
  await expect.poll(()=>flanks(page)).toContainEqual([10,'self'])
  await expect.poll(()=>flanks(page)).toContainEqual([1,'gain'])
  expect((await savedGmTable(page))?.sessions[0].encounters[0].tokens.find((t) => t.id === 10)?.x).toBe(3)
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await page.mouse.move(0, 0)
  await expect(hero).toHaveAttribute('data-x', '3')
  await expect.poll(()=>flanks(page)).toEqual([[11,'active']])
})

test('mede o destino dos morcegos gigantes sem mover marcadores', async ({ page }) => {
  await openBats(page)
  const bat = page.locator('.gm-marker[data-token="1"]')
  await bat.click()
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await expect(inspector.locator('.gm-movement-panel > summary')).not.toHaveText(/\d+ m/)
  await showMovement(inspector)
  const grid = page.locator('.gm-grid')
  await expect.poll(()=>cellsFor(page,'movement')).not.toHaveLength(0)
  await inspector.getByRole('button', { name: 'Medir destino' }).click()
  await showMovement(inspector)
  await page.locator('.gm-marker[data-token="2"]').click()
  await expect(inspector.getByText('2 m · 1 quadrado', { exact: true })).toBeVisible()
  await expect(bat).toHaveAttribute('data-x', '1')
  await expect(page.locator('.gm-marker[data-token="2"]')).toHaveAttribute('data-x', '2')
  await inspector.getByRole('button', { name: 'Medir destino' }).click()
  await showMovement(inspector)
  await inspector.getByLabel('Mostrar alcance teórico').uncheck()
  await expect.poll(()=>cellsFor(page,'movement')).toHaveLength(0)
  await bat.press('ArrowDown')
  await expect(bat).toHaveAttribute('data-y', '2')
})

test('realça o alcance de ataques e Conjuração sem escolher nem deslocar alvos', async ({ page }) => {
  await openBats(page, true)
  const hero = page.locator('.gm-marker[data-token="10"]')
  const bat = page.locator('.gm-marker[data-token="1"]')
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await hero.click()
  const selection = inspector.getByLabel('Ação para consultar')
  await selectChoice(selection, 'weapon-0')
  await expect(bat).toHaveAttribute('data-tactical-target', 'true')
  await expect(bat).toHaveAttribute('aria-pressed', 'false')
  await inspector.getByText('Regras e alcance atual', { exact: true }).click()
  await expect.poll(()=>cellsFor(page,'range')).toHaveLength(9)
  await expect(inspector.getByText('Alvos geométricos nas posições atuais.', { exact: false })).toBeVisible()
  await selectChoice(selection, 'spell-adhere')
  await page.getByRole('button',{name:'Ajustes do feitiço'}).click()
  await selectChoice(inspector.getByLabel('Método de entrega'), 'cone')
  await inspector.getByRole('button', { name: 'Medir direção da área' }).click()
  await bat.click()
  await containsCell(page,'range',1,1).toBe(true)
  await containsCell(page,'range',1,3).toBe(false)
  await expect(hero).toHaveAttribute('data-y', '2')
  await expect(bat).toHaveAttribute('data-y', '1')
  await expect(bat).toHaveAttribute('aria-pressed', 'false')
  // Spell adjustments reopen the inspector after the quick cast panel unmounts it.
  await inspector.getByText('Regras e alcance atual', { exact: true }).click()
  await expect(inspector.getByText('Alvos geométricos nas posições atuais.', { exact: false })).toBeVisible()
})

test('compartilha apenas a área escolhida da magia com a apresentação', async ({ context, page }) => {
  await openBats(page, true)
  const opened = context.waitForEvent('page')
  await page.getByRole('button', { name: 'Exibir aos jogadores', exact: true }).click()
  const display = await opened
  await expect(display.getByRole('img', { name: 'Iara · 8/8 PV', exact: true })).toBeVisible()
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await page.locator('.gm-marker[data-token="10"]').click()
  const selection = inspector.getByLabel('Ação para consultar')
  const share = inspector.getByRole('button', { name: 'Mostrar área aos jogadores' })
  const publicCells = () => cellsFor(display,'highlights')
  await selectChoice(selection, 'spell-adhere')
  await page.getByRole('button',{name:'Ajustes do feitiço'}).click()
  const delivery = inspector.getByLabel('Método de entrega')
  await selectChoice(delivery, 'cone')
  await expect(share).toHaveCount(0)
  await inspector.getByRole('button', { name: 'Medir direção da área' }).click()
  await page.locator('.gm-marker[data-token="1"]').click()
  await expect.poll(()=>cellsFor(page,'range')).not.toHaveLength(0)
  await expect.poll(publicCells).toHaveLength(0)
  const expected=await cellsFor(page,'range')
  await share.click()
  await expect(display.locator('.gm-public-action-area > span')).toHaveCount(0)
  await expect.poll(publicCells).toEqual(expected)
  await display.reload()
  await expect.poll(publicCells).toEqual(expected)

  await page.locator('summary[aria-label="Visibilidade da apresentação"]').click()
  const publicAreas = page.getByRole('checkbox', { name: 'Áreas de magia públicas' })
  await publicAreas.uncheck()
  await expect.poll(publicCells).toHaveLength(0)
  await publicAreas.check()
  await expect.poll(publicCells).toEqual(expected)
  await page.locator('summary[aria-label="Visibilidade da apresentação"]').click()
  await inspector.getByRole('button', { name: 'Ocultar área dos jogadores' }).click()
  await expect.poll(publicCells).toHaveLength(0)
  await share.click()
  await expect.poll(publicCells).toEqual(expected)
  await selectChoice(delivery, 'remote')
  await expect.poll(publicCells).toHaveLength(0)
})

test('mantém PV, DV, Armadura, Moral e estados no Tático e atualiza os jogadores', async ({ context, page }) => {
  await openBats(page, false, (encounter) => {
    Object.assign(encounter.enemies[0], {
      armor: 2, conditions: ['burning'], effects: [{ id: 1, name: 'Chama alquímica', timing: 'round', remaining: 2 }],
    })
  })
  await page.locator('.gm-marker[data-token="1"]').click()
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await expect(inspector.getByRole('tab', { name: 'Tático' })).toHaveAttribute('aria-selected', 'true')
  await expect(inspector.getByLabel('Pontos de vida')).toHaveText('4/4')
  const stats = inspector.locator('.gm-inspector-combat')
  await expect(stats).toHaveText('PV4/4Armadura2DV1Moral8')
  await expect(inspector.getByRole('button', { name: 'Em Chamas', exact: true })).toBeVisible()
  await expect(inspector.getByLabel('Ação para consultar')).toBeVisible()

  const opened = context.waitForEvent('page')
  await page.getByRole('button', { name: 'Exibir aos jogadores', exact: true }).click()
  const display = await opened
  const bat = display.getByRole('img', { name: /^Morcego gigante 1(?: ·|$)/ })
  await expect(bat).toHaveAccessibleName('Morcego gigante 1 · Em Chamas · Chama alquímica · 2 intervalos')
  await expect(bat.locator('.gm-public-health')).toBeVisible()
  const reduceHp = inspector.getByRole('button', { name: 'Reduzir PV em 1' })
  await reduceHp.click()
  await reduceHp.click()
  await expect(inspector.getByLabel('Pontos de vida')).toHaveText('2/4')
  await expect.poll(() => bat.locator('.gm-public-health > span').evaluate(node => (node as HTMLElement).style.width)).toBe('50%')
  await expect(bat.getByText('2/4 PV', { exact: true })).toHaveCount(0)
  await inspector.getByText('Efeitos temporários', { exact: true }).click()
  await inspector.getByRole('button', { name: 'Confirmar um intervalo' }).click()
  await expect(bat.getByText('Chama alquímica · 1 intervalo', { exact: true })).toBeVisible()
  await inspector.getByRole('button', { name: 'Encerrar efeito' }).click()
  await expect(bat).toHaveAccessibleName('Morcego gigante 1 · Em Chamas')
  await inspector.getByRole('button', { name: 'Retirar Em Chamas' }).click()
  await expect(bat).toHaveAccessibleName('Morcego gigante 1')
  await inspector.getByRole('button', { name: 'Registrar efeito' }).click()
  const effect = page.getByRole('dialog', { name: 'Registrar efeito' })
  await effect.getByLabel('Nome do efeito').fill('Névoa')
  await selectChoice(effect.getByLabel('Como termina'), 'intervals')
  await effect.getByLabel('Intervalos restantes').fill('3')
  await effect.getByRole('button', { name: 'Confirmar efeito' }).click()
  await expect(bat.getByText('Névoa · 3 intervalos', { exact: true })).toBeVisible()
})

test('preenche o alcance da Lesma gigante desde a ocupação atual e usa a mesma área para marcar alvos', async ({ page }) => {
  await openBats(page, false, (encounter) => {
    encounter.columns = 20
    encounter.rows = 16
    Object.assign(encounter.enemies[0], { profileId: 'slug-giant', name: 'Lesma gigante' })
    Object.assign(encounter.tokens[0], { x: 5, y: 4, width: 4, height: 2 })
    Object.assign(encounter.tokens[1], { x: 14, y: 2, width: 1, height: 4, side: 'party' })
    encounter.tokens.push({ id: 4, x: 14, y: 0, name: 'Fora do alcance', kind: 'enemy', color: 'red', symbol: 'skull' })
  })
  const slug = page.locator('.gm-marker[data-token="1"]')
  const target = page.locator('.gm-marker[data-token="2"]')
  const corner = page.locator('.gm-marker[data-token="4"]')
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  const rangeAt = (x: number, y: number) => containsCell(page,'range',x,y)
  await slug.click()
  await selectChoice(inspector.getByLabel('Ação para consultar'), 'creature-0')
  await rangeAt(14, 5).toBe(true)
  await rangeAt(14, 0).toBe(false)
  await expect(target).toHaveAttribute('data-tactical-target', 'true')
  await expect(corner).not.toHaveAttribute('data-tactical-target', 'true')
  await page.getByRole('group', { name: 'Girar participante' }).getByRole('button', { name: 'Girar à esquerda', exact: true }).click()
  await rangeAt(14, 5).toBe(false)
  await rangeAt(7, 0).toBe(true)
  await expect(target).not.toHaveAttribute('data-tactical-target', 'true')
  await inspector.getByRole('button', { name: 'Descartar resolução' }).click()
  await inspector.getByRole('button',{name:'Exceção de alcance ou alvo'}).click()
  await selectChoice(inspector.getByLabel('Ação para consultar'), 'creature-1')
  await rangeAt(8, 3).toBe(true)
  await rangeAt(9, 3).toBe(false)
})

test('mantém o mapa e a resolução comum acessíveis sem rolar a 1366 × 768', async ({ page }) => {
  await openBats(page, true, (encounter) => {
    Object.assign(encounter.enemies[0], { profileId: 'alligator-crocodile-giant', name: 'Crocodilo Gigante' })
    Object.assign(encounter.tokens[0], { x: 2, y: 2, width: 4, height: 2 })
  })
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.reload()
  await page.locator('.gm-marker[data-token="1"]').click()
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  const map = page.getByRole('region', { name: 'Grade de combate' })
  const [player] = await Promise.all([page.context().waitForEvent('page'),
    page.getByRole('button', { name: 'Exibir aos jogadores' }).click()])
  await player.locator('.gm-public-map [data-token="10"]').waitFor()
  await expect(stage(player)).toBeVisible()
  await player.evaluate(() => {
    document.addEventListener('battlefield-impact',event=>{
      const {attacker,targets,result}=(event as CustomEvent).detail
      document.body.dataset.attack=[attacker,targets.join(','),result].join('/')
    },true)
  })
  const before = await map.boundingBox()
  await selectChoice(inspector.getByLabel('Ação para consultar'), 'creature-0')
  await expect(page.locator('.gm-map-scroll[data-targeting]')).toBeVisible()
  await page.locator('.gm-marker[data-token="10"]').click()
  await inspector.getByLabel('Valor d20 informado').fill('9')
  await expect(inspector.getByLabel('Dano bruto informado')).toHaveValue(/^\d+$/)
  const confirm = inspector.getByRole('button', { name: 'Confirmar consequências' })
  await expect(confirm).toBeEnabled()
  await expect(confirm).toBeInViewport({ ratio: 1 })
  await expect(inspector.getByRole('heading', { name: 'Crocodilo Gigante' })).toBeInViewport({ ratio: 1 })
  expect(await inspector.locator('.gm-inspector-body').evaluate((body) => body.scrollTop)).toBe(0)
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
  expect(await map.boundingBox()).toEqual(before)
  await expect(player.locator('body')).not.toHaveAttribute('data-attack', /.+/)
  await confirm.click()
  await expect(stage(player)).toHaveAttribute('data-effects','true')
  await expect(player.locator('body')).toHaveAttribute('data-attack', '1/10/damage')
  await page.getByRole('article', { name: 'Iara' }).getByRole('button', { name: 'Iara', exact: true }).click()
  await expect(inspector.getByLabel('Pontos de vida')).toHaveText('0/8')
})

test('considera voo, terreno, condições e retoma o movimento registrado', async ({ page }) => {
  await openBats(page)
  const bat = page.locator('.gm-marker[data-token="1"]')
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await bat.click()
  await showMovement(inspector)
  await selectChoice(inspector.getByLabel('Tipo de movimento'), 'fly')
  await expectChoice(inspector.getByLabel('Tipo de movimento'), 'fly')
  await expect(inspector.locator('.gm-movement-mode')).toBeHidden()
  await containsCell(page,'movement',1,6).toBe(true)
  await containsCell(page,'movement',6,1).toBe(false)

  await manage(inspector)
  await inspector.getByLabel('Acompanhar movimento').check()
  await bat.press('ArrowDown')
  await expect(inspector.getByText('Restante · 22 m · 11 quadrados', { exact: false })).toBeVisible()
  await selectChoice(inspector.getByLabel('Classificar movimento no mapa'), 'forced')
  await bat.press('ArrowRight')
  await expect(bat).toHaveAttribute('data-x', '2')
  await expect(inspector.getByText('Restante · 22 m · 11 quadrados', { exact: false })).toBeVisible()

  await page.reload()
  await bat.click()
  await showMovement(inspector)
  await expectChoice(inspector.getByLabel('Tipo de movimento'), 'fly')
  await manage(inspector)
  await expect(inspector.getByLabel('Acompanhar movimento')).toBeChecked()
  await expect(inspector.getByText('Restante · 22 m · 11 quadrados', { exact: false })).toBeVisible()
  await tactical(inspector)
  await selectChoice(inspector.getByLabel('Adicionar estado'), 'restrained')
  await expect.poll(()=>cellsFor(page,'movement')).toHaveLength(0)
  await expect(inspector.locator('.gm-movement-panel > summary')).not.toHaveText(/\d+ m/)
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
  await expect(inspector.getByText('Teste do jogador', { exact: true }).locator('..')).toContainText('Reflexo')
  await inspector.getByRole('button', { name: 'Mordida', exact: true }).click()
  await expectChoice(inspector.getByLabel('Alvo escolhido pelo mestre'), 'hero-10')
  await expect(page.locator('.gm-map-scroll[data-targeting]')).toBeFocused()
  // The compact layout restores focus to the target when reopening its inspector.
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Cancelar seleção de alvo', exact: true }).click()
  await expect(inspector.getByLabel('Alvo escolhido pelo mestre')).toBeFocused()
  await page.setViewportSize({ width: 1440, height: 940 })
  await inspector.getByRole('button', { name: 'Descartar resolução' }).click()
  const reduceHp = inspector.getByRole('button', { name: 'Reduzir PV em 1' })
  await reduceHp.click()
  await reduceHp.click()
  await expect(inspector.getByText('Com metade dos PV ou menos.', { exact: false })).toBeVisible()
  await expect(bat).toHaveAttribute('data-y', '1')
  await selectChoice(inspector.getByLabel('Adicionar estado'), 'incapacitated')
  await expect(inspector.getByText('Sem Ação disponível devido aos PV ou estados atuais.', { exact: true })).toBeVisible()
  await expect(bat).toHaveAttribute('data-y', '1')
})

test('mantém a sequência da oposição e o encerramento sob controle do mestre', async ({ page }) => {
  await openBats(page, true)
  await expect(page.getByText('Inimigos por agir · 2', { exact: true })).toBeVisible()
  const second = page.getByRole('article', { name: 'Morcego gigante 2', exact: true })
  await second.getByRole('button', { name: 'Morcego gigante 2', exact: true }).click()
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await expect(inspector.getByRole('heading', { name: 'Morcego gigante 2', exact: true })).toBeVisible()
  const actionTaken = inspector.getByRole('button', { name: 'Ação realizada', exact: true })
  await actionTaken.click()
  await expect(actionTaken).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Inimigos por agir · 1', { exact: true })).toBeVisible()
  await expect(page.getByRole('article', { name: 'Morcego gigante 1', exact: true })).toBeVisible()
  await expect(page.locator('.gm-marker[data-token="2"]')).toHaveAttribute('data-x', '2')
  await page.getByLabel('Assistência tática', { exact: true }).uncheck()
  await expect(page.getByText('Inimigos por agir · 1', { exact: true })).toHaveCount(0)
  await expect.poll(()=>cellsFor(page,'movement')).toHaveLength(0)
  await page.locator('.gm-marker[data-token="2"]').press('ArrowDown')
  await expect(page.locator('.gm-marker[data-token="2"]')).toHaveAttribute('data-y', '2')
})

test('retoma o resultado informado pelos jogadores e aplica consequências em uma confirmação', async ({ page }) => {
  await openBats(page, true, twoBiteTargets)
  const bat = page.locator('.gm-marker[data-token="1"]')
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await bat.click()
  await inspector.getByRole('button', { name: 'Mordida', exact: true }).click()
  const target = inspector.getByLabel('Alvo escolhido pelo mestre')
  await expectChoice(target, '')
  await expect(page.locator('.gm-map-scroll[data-targeting]')).toBeVisible()
  await page.locator('.gm-marker[data-token="10"]').click()
  await expectChoice(target, 'hero-10')
  await expect(inspector.locator('.gm-resolution-flow .gm-flank-note')).toContainText('Vulnerável · +2 de dano por ataque · Morcego gigante 1, Morcego gigante 2')
  await inspector.getByRole('button', { name: 'Fracasso', exact: true }).click()
  await inspector.getByText('Ajustes da resolução', { exact: true }).click()
  await inspector.getByLabel('Jogador informou uso de Sorte').check()
  await inspector.getByRole('button', { name: 'Abrir dados de dano' }).click()
  const roller = page.getByRole('dialog', { name: 'Rolar dados' })
  await expect(roller.getByRole('button', { name: 'd4', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await roller.getByRole('button', { name: 'Fechar rolador' }).click()
  await inspector.getByText('Ajustes da resolução', { exact: true }).click()
  await inspector.getByLabel('Dano bruto informado').fill('4')
  await selectChoice(inspector.getByRole('combobox', { name: 'Resultado secundário · Fortitude', exact: true }), 'fail')
  await expect(inspector.getByText('Fracasso · 5 de dano final · Enjoado', { exact: true })).toBeVisible()
  await expect.poll(async () => (await savedGmTable(page))?.heroes.find(({ id }) => id === 10)?.hp).toBe(8)
  await page.locator('.gm-marker[data-token="2"]').click()
  await expect(target).toHaveCount(0)
  await bat.click()
  await expectChoice(target, 'hero-10')
  await page.reload()
  await bat.click()
  await expectChoice(target, 'hero-10')
  await expect(inspector.getByText('Fracasso · 5 de dano final · Enjoado', { exact: true })).toBeVisible()
  await inspector.getByRole('button', { name: 'Confirmar consequências' }).click()
  await expect(inspector.getByRole('button', { name: 'Ação realizada', exact: true })).toHaveAttribute('aria-pressed', 'false')
  await expect(bat).toHaveAttribute('data-y', '1')
  const round = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).table.sessions[0].encounters[0].time.round, gmStorageKey)
  expect(round).toBe(0)
  await page.locator('.gm-marker[data-token="10"]').click()
  await expect(inspector.getByLabel('Pontos de vida')).toHaveText('3/8')
  await expect(inspector.getByLabel('Estados ativos')).toContainText('Enjoado')
  await inspector.getByText('Efeitos temporários', { exact: true }).click()
  const effect = inspector.getByRole('article', { name: 'Enjoado', exact: true })
  await expect(effect).toContainText('Dia')
  await expect(effect).toContainText('Cd6')
  await effect.getByLabel('Face registrada').fill('1')
  await effect.getByRole('button', { name: 'Confirmar Dado Regressivo' }).click()
  await expect(effect).toContainText('Cd4')
  await expect(inspector.getByLabel('Estados ativos')).toContainText('Enjoado')
  await effect.getByLabel('Face registrada').fill('1')
  await effect.getByRole('button', { name: 'Confirmar Dado Regressivo' }).click()
  await expect(effect).toHaveCount(0)
  await expect(inspector.getByLabel('Estados ativos')).toHaveCount(0)
})

test('confirma Moral e recarga separadamente e permite ajustar uma ficha simplificada', async ({ page }) => {
  await openBats(page, true, (encounter) => {
    encounter.enemies[0] = { ...encounter.enemies[0], name: 'Lesma', profileId: 'slug-giant', hp: 1, group: 'A' }
    encounter.enemies[1] = { ...encounter.enemies[1], name: 'Urso', profileId: 'bear', group: 'B' }
  })
  const slug = page.locator('.gm-marker[data-token="1"]')
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await slug.click()
  await inspector.locator('.gm-inspector-section > summary').filter({ hasText: 'Teste pendente' }).click()
  await expect(inspector.getByText('Abaixo da metade dos PV · Lesma', { exact: true })).toBeVisible()
  await inspector.getByLabel('Total de Moral em 2d6').fill('10')
  await inspector.getByRole('button', { name: 'Confirmar Moral', exact: true }).click()
  await expect(inspector.getByText('10 / 8 · Fugir ou se render', { exact: true })).toBeVisible()
  await expect(slug).toHaveAttribute('data-x', '1')
  await inspector.getByText('Recargas', { exact: true }).click()
  await inspector.getByRole('button', { name: 'Registrar uso e recarga', exact: true }).click()
  await expect(inspector.getByText('Ação em recarga', { exact: true })).toBeVisible()
  await inspector.getByLabel('Face registrada').fill('1')
  await inspector.getByRole('button', { name: 'Confirmar Dado Regressivo' }).click()
  await expect(inspector.getByText('Ação em recarga', { exact: true })).toHaveCount(0)
  await page.locator('.gm-marker[data-token="2"]').click()
  await expect(inspector.getByText('Vanguarda', { exact: true })).toBeVisible()
  await expect(inspector.getByRole('button', { name: 'Sequência', exact: true })).toBeVisible()

  await page.locator('.gm-marker[data-token="11"]').click()
  await manage(inspector)
  await inspector.getByText('Ajustar velocidades', { exact: true }).click()
  await inspector.getByLabel('Velocidade em metros', { exact: true }).fill('8')
  await inspector.getByRole('button', { name: 'Salvar velocidade' }).click()
  await tactical(inspector)
  await expect.poll(async()=>(await savedGmTable(page))?.sessions[0].encounters[0].tokens.find(token=>token.id===11)?.speeds?.walk).toBe(20)
  await expect(inspector.locator('.gm-movement-panel > summary')).toHaveText('Movimento')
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
  const cells = crocodile.locator('.gm-footprint-cell')
  await expect(cells).toHaveCount(8)
  await expect(crocodile.locator('.gm-footprint-front, [data-front]')).toHaveCount(0)
  const corner = crocodile.locator('.gm-footprint-cell[data-x="0"][data-y="0"]')
  expect(await corner.evaluate((cell) => {
    const bounds = cell.getBoundingClientRect()
    return parseFloat(getComputedStyle(cell, '::before').borderTopLeftRadius) > 0 &&
      document.elementFromPoint(bounds.left + 1, bounds.top + 1) === cell
  })).toBe(true)
  await manage(inspector)
  await expect(inspector.getByText('Enorme · 8 quadrados ocupados · 4 × 2', { exact: true })).toBeVisible()
  await page.reload()
  await crocodile.click()
  await manage(inspector)
  await expect(inspector.getByText('Enorme · 8 quadrados ocupados · 4 × 2', { exact: true })).toBeVisible()
  await expect(crocodile).toHaveAttribute('data-x', '8')
  await expect(crocodile).toHaveAttribute('data-facing', 'west')
  await expect(inspector.getByText('Centro do movimento · 10,5 × 8,5', { exact: true })).toBeVisible()
  await page.getByRole('group', { name: 'Girar participante' }).getByRole('button', { name: 'Girar à direita', exact: true }).click()
  await expect(crocodile).toHaveAttribute('data-facing', 'west')
  await grid.click({ position: { x: cell * 7.5, y: cell * 4.5 } })
  // This placement crosses the wall and needs a deliberate GM override.
  await expect(crocodile).toHaveAttribute('data-x', '8')
  await page.getByRole('button', { name: 'Continuar mesmo assim' }).click()
  await expect(inspector.getByText('Centro do movimento · 7,5 × 4,5', { exact: true })).toBeVisible()
  await expect(crocodile).toHaveAttribute('data-facing', 'north')
  await expect(inspector.getByText('Enorme · 8 quadrados ocupados · 4 × 2', { exact: true })).toBeVisible()
  await page.getByRole('group', { name: 'Girar participante' }).getByRole('button', { name: 'Girar à direita', exact: true }).click()
  await expect(crocodile).toHaveAttribute('data-facing', 'east')
  await expect(inspector.getByText('Centro do movimento · 7,5 × 4,5', { exact: true })).toBeVisible()
  await expect(inspector.getByText('Enorme · 8 quadrados ocupados · 2 × 4', { exact: true })).toBeVisible()
  await expect(cells).toHaveCount(8)
  await expect(crocodile.locator('.gm-footprint-front, [data-front]')).toHaveCount(0)
  await expect.poll(()=>cellsFor(page,'movement')).not.toHaveLength(0)
  expect((await cellsFor(page,'movement')).every(point=>point.every(Number.isInteger))).toBe(true)
  await page.reload()
  await expect(crocodile).toHaveAttribute('data-facing', 'east')
})

test('revê uma ocupação salva e mantém a mesma frente para mestre e jogadores ao girar', async ({ context, page }) => {
  await openBats(page, false, (encounter) => {
    Object.assign(encounter.enemies[0], { profileId: 'alligator-crocodile-giant', name: 'Crocodilo Gigante' })
    const previous = gmParseFootprint('####..\n..####', 8, 30, 'long')!
    Object.assign(encounter.tokens[0], { ...gmRotateFootprint(previous, -1), x: 5, y: 2, facing: 'north', publication: { visible: true } })
  })
  const marker = page.locator('.gm-marker[data-token="1"]')
  await marker.locator('.gm-footprint-cell').first().click()
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await manage(inspector)
  await expect(inspector.getByText('Enorme · 8 quadrados ocupados · 2 × 6', { exact: true })).toBeVisible()
  await inspector.getByRole('button', { name: /Aplicar ocupação sugerida/ }).click()
  await expect(inspector.getByText('Enorme · 8 quadrados ocupados · 2 × 4', { exact: true })).toBeVisible()
  await expect(marker).toHaveAttribute('data-facing', 'north')
  await expect(marker.locator('.gm-footprint-front, [data-front]')).toHaveCount(0)
  await expect(marker.locator('.gm-footprint-cell')).toHaveCount(8)
  await inspector.getByRole('button', { name: 'Editar marcador', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: /Editar marcador/i })
  await selectChoice(dialog.getByLabel('Silhueta da ocupação'), 'custom')
  const pattern = dialog.getByLabel('Células da silhueta')
  const save = dialog.getByRole('button', { name: 'Salvar', exact: true })
  await pattern.fill('###\n#.#\n###')
  await expect(save).toBeDisabled()
  await pattern.fill('#...\n####\n###.')
  await save.click()
  await expect(marker.locator('.gm-footprint-cell')).toHaveCount(8)
  await expect(marker.locator('.gm-footprint-cell[data-x="3"][data-y="0"]')).toHaveCount(0)
  expect(await marker.evaluate((button) => {
    const box = button.getBoundingClientRect()
    const size = box.width / 4
    return document.elementFromPoint(box.x + size * 3.5, box.y + size / 2)?.closest('.gm-marker') === button
  })).toBe(false)
  const opened = context.waitForEvent('page')
  await page.getByRole('button', { name: 'Exibir aos jogadores', exact: true }).click()
  const display = await opened
  const published = display.getByRole('img', { name: 'Crocodilo Gigante', exact: true })
  await expect(published.locator('.gm-footprint-cell')).toHaveCount(8)
  await expect(published.locator('.gm-footprint-front')).toHaveCount(0)
  await expect(published).toHaveAccessibleDescription('Frente: Norte')
  await page.getByRole('group', { name: 'Girar participante' }).getByRole('button', { name: 'Girar à direita', exact: true }).click()
  await expect(published.locator('.gm-footprint-cell[data-x="2"][data-y="0"]')).toBeVisible()
  await expect(published.locator('.gm-footprint-cell[data-x="2"][data-y="3"]')).toHaveCount(0)
  await expect(marker.locator('.gm-footprint-front')).toHaveCount(0)
  await expect(published.locator('.gm-footprint-front, [data-front]')).toHaveCount(0)
  await expect(published).toHaveAccessibleDescription('Frente: Leste')
  await expect(inspector.getByRole('button', { name: /Aplicar ocupação sugerida/ })).toHaveCount(0)
  await expect(display.getByText('Crocodilo Gigante', { exact: true })).toBeVisible()
})

test('preserva a posição, a frente e a contagem de um dragão já salvo', async ({ page }) => {
  await openBats(page, false, (encounter) => {
    Object.assign(encounter.enemies[0], { profileId: 'dragon-elder', name: 'Dragão Venerável' })
    const saved = gmParseFootprint('.#.\n###\n###\n.##', 9, 30, 'winged')!
    Object.assign(encounter.tokens[0], { ...gmRotateFootprint(saved, -1), x: 3, y: 3, facing: 'west' })
  })
  const marker = page.locator('.gm-marker[data-token="1"]')
  const cells = marker.locator('.gm-footprint-cell')
  await expect(marker).toHaveAttribute('data-x', '3', { timeout: 15_000 })
  await expect(marker).toHaveAttribute('data-y', '3')
  await expect(marker).toHaveAttribute('data-facing', 'west')
  await expect(cells).toHaveCount(9)
  await cells.first().click()
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await manage(inspector)
  await expect(marker).toHaveAttribute('data-x', '3')
  await expect(marker).toHaveAttribute('data-y', '3')
  await expect(cells).toHaveCount(9)
  await inspector.getByRole('button', { name: /Aplicar ocupação sugerida/ }).click()
  await expect(marker).toHaveAttribute('data-facing', 'west')
  await expect(cells).toHaveCount(9)
  await page.reload()
  await expect(marker).toHaveAttribute('data-facing', 'west')
  await expect(cells).toHaveCount(9)
})

test('desenha alcance e movimento a partir da silhueta ocupada, inclusive nas reentrâncias', async ({ page }) => {
  await openBats(page, false, (encounter) => {
    const crocodile = encounter.enemies[0]
    // The test shape starts at x=5. Do not embed its tail in the fixture wall.
    encounter.tokens = encounter.tokens.filter(token => token.symbol !== 'wall')
    Object.assign(crocodile, { name: 'Crocodilo Gigante', profileId: 'alligator-crocodile-giant' })
    Object.assign(encounter.tokens[0], { ...gmParseFootprint('#####\n.###.', 8, 30)!, x: 5, y: 4, speeds: { walk: 5 } })
    Object.assign(encounter.tokens[1], { x: 4, y: 6 })
    encounter.tokens.push({ id: 4, name: 'Ao lado da cauda', side: 'party', kind: 'enemy', color: 'red', symbol: 'skull', x: 5, y: 6 })
  })
  const marker = page.locator('.gm-marker[data-token="1"]')
  await marker.locator('.gm-footprint-cell[data-x="2"][data-y="0"]').click()
  await containsCell(page,'movement',6,6).toBe(true)
  await containsCell(page,'movement',5,6).toBe(false)
  await selectChoice(page.getByRole('region', { name: 'Participante selecionado' }).getByLabel('Ação para consultar'), 'creature-0')
  await containsCell(page,'range',5,6).toBe(true)
  await containsCell(page,'range',4,6).toBe(false)
  await expect(page.locator('.gm-marker[data-token="4"]')).toHaveAttribute('data-tactical-target', 'true')
  await expect(page.locator('.gm-marker[data-token="2"]')).not.toHaveAttribute('data-tactical-target', 'true')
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
  await expect(inspector.getByText('Flanqueado', { exact: true }).first()).toBeVisible()
  await expect(page.locator('.gm-turn-bar')).not.toContainText('Flanqueado')
  await inspector.getByText('Motivo, requisitos e efeitos', { exact: true }).click()
  await expect(inspector.getByText('Confirme visibilidade, cobertura, audição e demais requisitos.', { exact: true })).toBeVisible()
  await showMovement(inspector)
  await expect(inspector.getByLabel('Mostrar alcance teórico')).toBeVisible()
  await manage(inspector)
  await expect(page.locator('.gm-turn-bar')).toContainText('Flanqueado')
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
  await manage(inspector)
  await inspector.getByLabel('Acompanhar movimento').check()
  const cell = (await grid.boundingBox())!.width / 12
  for (const column of [2, 3, 4, 5]) {
    await grid.click({ position: { x: cell * (column + .5), y: cell * (column + .5) } })
    await expect(hero).toHaveAttribute('data-x', String(column))
  }
  await expect(inspector.getByText('Restante · 0,69 m · 0,34 quadrados', { exact: false })).toBeVisible()
  await expect.poll(()=>cellsFor(page,'movement')).toHaveLength(1)
  await grid.click({ position: { x: cell * 6.5, y: cell * 6.5 } })
  await expect(hero).toHaveAttribute('data-x', '6')
  await expect(inspector.getByText('Limite de movimento excedido.', { exact: true })).toBeVisible()
})

test('a parede impede a expansão da peça 4 × 2 atrás do obstáculo', async ({ page }) => {
  await openBats(page, false, (encounter) => {
    encounter.tokens = [
      { ...encounter.tokens[0]!, x: 2, y: 4, width: 4, height: 2, speeds: { walk: 15 } },
      { id: 3, name: 'Parede', kind: 'object', color: 'ink', symbol: 'wall', x: 7, y: 4 },
    ]
  })
  await page.locator('.gm-grid .gm-marker[data-token="1"]').click()
  await containsCell(page,'movement',6,4).toBe(true)
  await containsCell(page,'movement',7,4).toBe(false)
  await containsCell(page,'movement',8,4).toBe(false)
})

test('preenche a expansão euclidiana da peça 4 × 2 e gira a área junto com ela', async ({ page }) => {
  await openBats(page, false, (encounter) => {
    encounter.tokens = [
      { ...encounter.tokens[0]!, x: 2, y: 4, width: 4, height: 2, speeds: { walk: 15 } },
    ]
  })
  const grid = page.locator('.gm-grid')
  const creature = grid.locator('.gm-marker[data-token="1"]')
  await creature.click()
  await manage(page.getByRole('region', { name: 'Participante selecionado' }))
  await page.getByLabel('Acompanhar movimento').check()
  const at = (x: number, y: number) => containsCell(page,'movement',x,y)
  await at(8, 4).toBe(true)
  await at(8, 3).toBe(false)
  await at(7, 4).toBe(true)
  await at(2, 8).toBe(true)
  await expect(grid.locator('.gm-move-destination, .gm-token-center, .gm-move-preview')).toHaveCount(0)
  const cell = (await grid.boundingBox())!.width / 12
  expect(await grid.evaluate(element=>parseFloat(getComputedStyle(element).getPropertyValue('--gm-cell')))).toBeCloseTo(cell, 0)
  expect((await grid.boundingBox())!.height/9).toBeCloseTo(cell,0)
  await grid.hover({ position: { x: cell * 2.5, y: cell * 8.5 } })
  await expect(creature).toHaveAttribute('data-y', '4')
  const orientation = page.getByRole('group', { name: 'Girar participante', exact: true })
  await orientation.getByRole('button', { name: 'Girar à direita', exact: true }).click()
  await expect(orientation.getByLabel('Frente', { exact: true })).toHaveText('Sul')
  await expect(creature).toHaveAttribute('data-facing', 'south')
  await at(8, 4).toBe(false)
  await at(4, 0).toBe(true)
  await orientation.getByRole('button', { name: 'Girar à esquerda', exact: true }).click()
  await grid.click({ position: { x: cell * 4.5, y: cell * 8.5 } })
  await expect(creature).toHaveAttribute('data-x', '2')
  await expect(creature).toHaveAttribute('data-y', '7')
  await expect(page.getByText('Restante · 0 m · 0 quadrados', { exact: false })).toBeVisible()
})

test.describe('assistência tática no celular', () => {
  test.use({ hasTouch: true })

  test('mantém o giro acessível e leva a Ação escolhida ao teste do jogador', async ({ page }) => {
    await openBats(page, true, twoBiteTargets)
    await page.setViewportSize({ width: 390, height: 844 })
    const bat = page.locator('.gm-marker[data-token="1"]')
    const inspector = page.getByRole('region', { name: 'Participante selecionado' })
    await bat.tap()
    await inspector.getByRole('button', { name: 'Fechar inspetor', exact: true }).tap()
    const tools = page.getByRole('button', { name: 'Ferramentas do mapa', exact: true })
    await tools.tap()
    const orientation = page.getByRole('group', { name: 'Girar participante' })
    await orientation.getByRole('button', { name: 'Girar à direita' }).tap()
    await expect(orientation.getByLabel('Frente', { exact: true })).toHaveText('Leste')
    await expect(bat).toHaveAttribute('data-y', '1')
    await tools.tap()
    await page.getByRole('button', { name: 'Inspetor', exact: true }).tap()
    await inspector.getByRole('button', { name: 'Ampliar inspetor', exact: true }).tap()
    await inspector.getByRole('button', { name: 'Mordida', exact: true }).tap()
    const target = inspector.getByLabel('Alvo escolhido pelo mestre')
    await expect(page.locator('.gm-map-scroll[data-targeting]')).toBeVisible()
    await expect(inspector).toBeHidden()
    await page.getByRole('button', { name: 'Cancelar seleção de alvo', exact: true }).tap()
    await expect(target).toBeFocused()
    await inspector.getByRole('button', { name: 'Visar no mapa', exact: true }).tap()
    await page.locator('.gm-marker[data-token="10"]').tap()
    await expect(inspector).toBeVisible()
    await expect(target).toHaveText('Iara')
    await expect(inspector.getByText('Peça ao jogador', { exact: true })).toBeInViewport()
    await expect(inspector.getByText('Reflexo · 13', { exact: true })).toBeInViewport()
  })
})

test('contar turno preserva o saldo individual entre ações, trocas e recarga', async ({ page }, info) => {
  await openBats(page, true, (board) => {
    board.tokens[0].speeds = { walk: 10 }
    board.tokens[0].movementMode = 'walk'
  })
  const hero = page.locator('.gm-marker[data-token="10"]')
  const bat = page.locator('.gm-marker[data-token="1"]')
  const bar = page.locator('.gm-turn-bar')
  await page.locator('.gm-round-controls').getByRole('button', { name: 'Contar turno' }).click()
  await hero.click()
  await hero.press('ArrowDown')
  await expect(bar).toContainText('Restam 10 m / 12 m')
  await bat.click()
  await bat.press('ArrowUp')
  const action = page
    .getByRole('region', { name: 'Participante selecionado' })
    .getByRole('button', { name: 'Ação realizada', exact: true })
  await action.click()
  await hero.click()
  await expect(bar).toContainText('Restam 10 m / 12 m')
  await hero.press('ArrowDown')
  await expect(bar).toContainText('Restam 8 m / 12 m')
  await bat.click()
  await expect(bar).toContainText('Restam 2 m / 4 m')
  await bat.press('ArrowDown')
  await expect(bar).toContainText('Restam 0 m / 4 m')
  await bat.press('ArrowDown')
  await expect(bat).toHaveAttribute('data-y', '1')
  await page.reload()
  await hero.click()
  await expect(bar).toContainText('Restam 8 m / 12 m')
  await page.screenshot({ path: info.outputPath('saldo.png') })
  await bar.getByRole('button', { name: /Nova rodada/ }).click()
  await expect(bar).toContainText('Restam 12 m / 12 m')
  await bat.click()
  await expect(action).toHaveAttribute('aria-pressed', 'false')
  await expect(bar).toContainText('Restam 4 m / 4 m')
})

test('mostra alcance remoto, barreiras e cobertura no diorama', async ({ page }, info) => {
  await openBats(page, true, (board) => {
    board.surface = 'grass'
    board.tokens.push({
      id: 20,
      name: 'Banco',
      kind: 'object',
      color: 'ink',
      symbol: 'box',
      mapRole: 'obstacle',
      x: 2,
      y: 4,
    })
  })
  await page.getByRole('button', { name: 'Diorama', exact: true }).click()
  await expect(page.getByLabel('Iluminação', { exact: true })).toHaveValue('atmospheric')
  await page.locator('.gm-marker[data-token="10"]').click()
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await selectChoice(inspector.getByLabel('Ação para consultar'), 'spell-adhere')
  await page.getByRole('button',{name:'Ajustes do feitiço'}).click()
  await containsCell(page,'range',4,2).toBe(true)
  await containsCell(page,'blocked',7,2).toBe(true)
  await containsCell(page,'cover',3,6).toBe(true)
  await expect.poll(()=>cellsFor(page,'movement')).toHaveLength(0)
  await expect(inspector.getByText(/Linha de visão bloqueada.*Nilo/)).toBeVisible()
  await page.screenshot({ path: info.outputPath('alcance.png') })
})

test('equipar altera a cópia da mesa, a miniatura e as ações', async ({ page }, info) => {
  await openBats(page, true)
  const hero = page.locator('.gm-marker[data-token="10"]')
  await hero.click()
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await inspector.getByRole('button', { name: 'Equipar', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: /Equipar/ })
  for (const id of ['torch-basic', 'dagger', 'light-armor']) {
    await dialog.getByLabel('Adicionar ao inventário da mesa').selectOption(id)
    await dialog.getByRole('button', { name: 'Adicionar', exact: true }).click()
  }
  await dialog.getByLabel('Mão direita').selectOption('weapon:dagger|1|1h')
  await dialog.getByLabel('Mão esquerda').selectOption('light:torch-basic')
  await dialog.getByRole('combobox', { name: 'Armadura', exact: true }).selectOption('light-armor')
  await page.screenshot({ path: info.outputPath('equipar.png') })
  await dialog.getByRole('button', { name: 'Aplicar na mesa' }).click()
  await expect(dialog).toHaveCount(0)
  await page.reload()
  await hero.click()
  const saved = (await savedGmTable(page))!.heroes[0]
  expect(saved.combat?.sprite).toMatchObject({ left: 'torch', right: 'knife', armor: 'light' })
  expect(saved.combat?.heldLights).toEqual([{ id: 'torch-basic', slot: 'left' }])
  expect(saved.combat?.attacks.some((a) => a.names[1] === 'Dagger')).toBe(true)
  expect(saved.combat?.spells).toEqual(['adhere'])
  await inspector.getByRole('button', { name: 'Equipar', exact: true }).click()
  await expect(dialog.getByLabel('Mão direita')).toHaveValue('weapon:dagger|1|1h')
  await dialog.getByLabel('Mão esquerda').selectOption('')
  await dialog.getByRole('button', { name: 'Aplicar na mesa' }).click()
  await expect.poll(async () => (await savedGmTable(page))?.heroes[0].combat?.heldLights).toEqual([])
})

test('o arqueiro vê o bloqueio e pode alternar entre a ação e o movimento', async ({ page }) => {
  await openBats(page, true, (board) => {
    board.enemies[0].profileId = 'archer'
  })
  await page.locator('.gm-marker[data-token="1"]').click()
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await selectChoice(inspector.getByLabel('Ação para consultar'), 'creature-0')
  await containsCell(page,'blocked',7,2).toBe(true)
  await expect(page.locator('.gm-marker[data-token="11"]')).not.toHaveAttribute('data-tactical-target', 'true')
  await expect(page.locator('.gm-marker[data-token="10"]')).toHaveAttribute('data-tactical-target', 'true')
  const toggle = page.locator('.gm-turn-bar').getByRole('button', { name: /Arco longo/ })
  await expect(toggle).toBeDisabled()
  await page.getByRole('button', { name: 'Cancelar seleção de alvo', exact: true }).click()
  await toggle.click()
  await expect.poll(()=>cellsFor(page,'blocked')).toHaveLength(0)
  await expect.poll(()=>cellsFor(page,'movement')).not.toHaveLength(0)
  await toggle.click()
  await expect.poll(()=>cellsFor(page,'blocked')).not.toHaveLength(0)
})

test('contagem e equipamento cabem no celular', async ({ page }, info) => {
  await openBats(page, true)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Contar turno' }).click()
  await page.locator('.gm-marker[data-token="10"]').click()
  await expect(page.locator('.gm-turn-balance')).toBeInViewport()
  await page.getByRole('button', { name: 'Equipar', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: /Equipar/ })
  await expect(dialog.getByRole('button', { name: 'Aplicar na mesa' })).toBeInViewport()
  expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThan(2)
  await page.screenshot({ animations: 'disabled', path: info.outputPath('mobile-kit.png') })
})
