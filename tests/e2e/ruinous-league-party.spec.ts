import { expect, test } from '@playwright/test'
import type { Page, Locator } from '@playwright/test'
import { newEncounter } from '@vagabond/domain/gm-table'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import { deriveCharacter } from '@vagabond/domain/character'
import { coin } from '@vagabond/domain/choices'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { serializeSheet } from '../../apps/web/src/export/sheet'
import { advanceLeagueBattle, beginLeagueBattle } from '../../apps/web/src/ruinous-league/combat-round'
import { advancedPlayClass } from '../fixtures/class-play'
import { readyParty } from '../../apps/web/src/ruinous-league/ready-party'
import { advanceExploration, enterExploration, readDungeonLayouts } from '../../apps/web/src/ruinous-league/exploration'
import layouts from '../../apps/web/src/ruinous-league/dungeon-layouts.json' with { type: 'json' }
import { stoneParty } from '../fixtures/league-stone'
import { reinforcementBattle, stickyBattle } from '../fixtures/league-reinforcements'
import { leagueReferenceParty } from '../fixtures/league-reference-party'
import { savedAcidTrapExploration, savedArrivalTrapExploration, savedContainerExploration, savedDailyExploration, savedExploration, savedFinaleExploration, savedFloorTrapExploration, savedFogExploration, savedFrontierExploration, savedGasTrapExploration, savedMerchantExploration, savedPatrolExploration, savedPitfallExploration, savedProceduralEncounterExploration, savedProceduralEventExploration, savedProceduralFinaleExploration, savedProceduralTrapExploration, savedSearchExploration, savedTrappedContainerExploration } from '../fixtures/league-exploration'
import { selectChoice } from './selection'
import type { Guides } from '../../apps/web/src/battlefield/tactical'

async function renderedCells(root: Locator, tone: string) {
  const stage = root.locator('canvas[data-battlefield=ready]')
  return stage.evaluate((element, key) => {
    const guides = (element as HTMLCanvasElement & { battlefieldGuides: Guides }).battlefieldGuides
    const cells = key === 'movement' || key === 'concealed' ? guides[key] :
      key.startsWith('flank:') ? guides.threats.find(group => group.target.id === Number(key.slice(6)))?.by :
      guides.highlights?.filter(point => point.tone === key)
    return (cells ?? []).map(({x,y}) => ({x,y}))
  }, tone)
}

function marks(root: Locator, tone: string) {
  return expect.poll(() => renderedCells(root, tone))
}
import { savedMimicBattle, savedProceduralContainerExploration, savedProceduralWaresExploration } from '../fixtures/league-exploration'
import { chooseCatalog } from './catalog'

const testInstalledLeague = process.env.VAGABOND_TEST_OFFLINE_LEAGUE === '1' || process.env.npm_lifecycle_event === 'test:offline:league'

// The installation toast expires while a longer expedition is still online.
async function waitForLeagueWorker(page: Page, timeout = 15_000) {
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller?.state), { timeout }).toBe('activated')
}

async function disconnectInstalledLeague(page: Page) {
  if (!testInstalledLeague) return
  await expect(page.getByText('Disponível offline.')).toBeVisible({ timeout: 15_000 })
  await waitForLeagueWorker(page)
  await page.context().setOffline(true)
}

// Fractional grid coordinates select the same square in either camera.
async function clickLeagueCell(grid: Locator, col:number, row:number) {
  const position=await grid.evaluate((el,[x,y])=>{
    const css=getComputedStyle(el)
    const cell=parseFloat(css.getPropertyValue('--gm-cell'))
    return {x:x*cell, y:y*cell*Number(css.getPropertyValue('--gm-pitch'))}
  },[col,row])
  await grid.click({position})
}

function savedCombatFixture(klass: 'vanguard' | 'wizard' = 'vanguard') {
  const hero = { id: 1, choices: { ...advancedPlayClass(klass, 1), name: 'Lia' } }
  const encounter = newEncounter(1, 'Pátio de verificação')
  encounter.heroIds = [hero.id]
  encounter.enemies = [{ id: 4, name: 'Sentinela', profileId: 'archer', hp: 12, maxHp: 12, armor: 1, morale: null, attacks: '', conditions: [] }]
  encounter.tokens = [
    { id: 1, name: 'Lia', heroId: hero.id, x: 1, y: 1, kind: 'hero', color: 'green', symbol: 'initials' },
    { id: 2, name: 'Sentinela', enemyId: 4, x: 2, y: 1, kind: 'enemy', color: 'red', symbol: 'skull' },
    { id: 3, name: 'Parede', x: 4, y: 1, kind: 'object', color: 'ink', symbol: 'wall', terrain: 'wall', height: 3 },
    { id: 4, name: 'Painel oculto', x: 4, y: 3, kind: 'object', color: 'ink', symbol: 'wall', publication: { visible: false } },
  ]
  const battle = beginLeagueBattle(encounter, [hero], 21)!
  return { version: 1, heroes: [hero], elapsedShifts: 2, distanceFromTown: 8, battle }
}

test.describe('Telecinese · trajetória no celular', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })

  test('arremessa até a primeira colisão, conserva a mira e o dado offline', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'kinesis' }
    const board = save.battle.encounter
    board.enemies[0].profileId = 'goblin'
    board.enemies.push({ ...board.enemies[0], id: 5, name: 'Guarda', profileId: 'archer' })
    board.tokens.push({ id: 8, enemyId: 5, name: 'Guarda', x: 2, y: 4, kind: 'enemy', symbol: 'skull', color: 'red' })
    save.battle = beginLeagueBattle(board, [hero], 10492)!
    await page.addInitScript(raw => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
    }, JSON.stringify(save))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const grid = page.locator('.gm-grid')
    await expect(grid.locator('canvas[data-battlefield=ready]')).toBeVisible()
    await page.locator('.league-cast-setup').getByText('Conjurar', { exact: true }).tap()
    await page.getByRole('combobox', { name: 'Feitiço' }).selectOption('kinesis')
    await page.getByRole('combobox', { name: 'Modo de Conjuração' }).selectOption('effect')
    const box = (await grid.boundingBox())!
    const point = (x: number, y: number) => page.touchscreen.tap(box.x + box.width * (x - .5) / 12, box.y + box.height * (y - .5) / 9)
    await point(6, 2)
    await expect(button('Preparar Conjuração')).toBeDisabled()
    await page.getByRole('combobox', { name: 'Limite do arremesso' }).selectOption('1')
    await expect(page.getByText('#4 → 4, 2 · Impacto com parede')).toBeInViewport()
    await expect(button('Preparar Conjuração')).toBeInViewport({ ratio: 1 })
    await point(3, 5)
    await expect(page.getByText('#4 → 3, 4 · Impacto com #5')).toBeInViewport()
    await button('Preparar Conjuração').tap()
    await button('Rolar Conjuração').tap()
    await button('Confirmar teste').tap()
    await expect(button('Aplicar Conjuração')).toBeInViewport()
    await page.reload()
    await expect(page.getByText('1d6 · #4 → 3, 4 · Impacto')).toBeVisible()
    await button('Aplicar Conjuração').tap()
    await expect(page.getByText('#4, #5 · 4 de dano por alvo')).toBeInViewport()
  })
})

for (const stopped of [true, false]) test('Contramágica · ' + (stopped ? 'interrompe a magia' : 'retoma a defesa'), async ({ page }) => {
  await page.setViewportSize(stopped ? { width: 1030, height: 720 } : { width: 360, height: 800 })
  const save = savedCombatFixture('wizard')
  const hero = save.heroes[0]
  hero.choices.spells = { ...hero.choices.spells, 'class-1': 'dispel' }
  hero.choices.perks = { initial: { id: 'counterspell' } }
  Object.assign(save.battle.encounter.enemies[0], { profileId: 'goblin', goblinRole: 'mage', name: 'Goblin Mago', hp: 6, maxHp: 6, armor: 0, morale: 7 })
  save.battle = beginLeagueBattle(save.battle.encounter, [hero], stopped ? 10492 : 21)!
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await expect(page.locator('.gm-grid canvas[data-battlefield=ready]')).toBeVisible()
  await button('Encerrar turno dos heróis').click()
  const reaction = page.getByRole('button', { name: /Contramágica · Lia/ })
  await expect(reaction).toBeInViewport()
  await reaction.click()
  await button('Cancelar Conjuração').click()
  await reaction.click()
  await button('Rolar Conjuração').click()
  await page.reload()
  await button('Confirmar teste').click()
  await expect(page.getByText(stopped ? /magia interrompida/ : /falhou, feitiço em curso/).first()).toBeVisible()
  await page.reload()
  await expect(reaction).toHaveCount(0)
  if (stopped) await expect(button('Rolar Resistência')).toHaveCount(0)
  else {
    await expect(button('Rolar Resistência')).toBeInViewport()
    await button('Rolar Resistência').click()
    await button('Confirmar Resistência').click()
    await expect(page.getByText('Em Fúria', { exact: true }).first()).toBeVisible()
  }
})

test('Quebrar Feitiço · mostra a resistência e preserva o alvo e o custo no telefone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const save = savedCombatFixture('wizard')
  const hero = save.heroes[0]
  hero.choices.spells = { ...hero.choices.spells, 'class-1': 'dispel' }
  const foe = save.battle.encounter.enemies[0]
  foe.conditions = ['unconscious']
  foe.effects = [{ id: 1, name: 'sleep', condition: 'unconscious', timing: 'round', remaining: 6, endsCondition: true }]
  save.battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
  hero.choices.tracking = { ...hero.choices.tracking, conditions: [{ id: 'frightened', note: '' }] }
  save.battle.effects[1] = [{ id: 7, name: 'fear', castHD: 2, condition: 'frightened', timing: 'round', die: 4, endsCondition: true }]
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await expect(page.locator('.gm-grid canvas[data-battlefield=ready]')).toBeVisible()
  await page.locator('.league-cast-setup').getByText('Conjurar', { exact: true }).click()
  await page.getByRole('combobox', { name: 'Feitiço' }).selectOption('dispel')
  await page.getByRole('checkbox', { name: 'Magia sobre o grupo' }).check()
  await expect(page.getByText('Lia · Medo · 2 DV · resiste')).toBeInViewport()
  await expect(button('Preparar Conjuração')).toBeDisabled()
  await page.getByRole('combobox', { name: 'Nível efetivo' }).selectOption('1')
  await expect(button('Preparar Conjuração')).toBeInViewport()
  await button('Preparar Conjuração').click()
  await button('Rolar Conjuração').click()
  await page.reload()
  await expect(page.getByText(/Dissipar · Medo/)).toBeInViewport()
  await button('Confirmar teste').click()
  await expect(page.getByText('Magia dissipada · Medo · 1 Mana').first()).toBeInViewport()
  await expect(page.getByText('Amedrontado', { exact: true })).toHaveCount(0)
})

for (const both of [false, true]) test('Desintegrar · ' + (both ? 'arma e dano' : 'apenas a arma'), async ({ page }) => {
  await page.setViewportSize(both ? { width: 1080, height: 728 } : { width: 390, height: 844 })
  const save = savedCombatFixture('wizard')
  const hero = save.heroes[0]
  hero.choices.spells = { ...hero.choices.spells, 'class-1': 'disintegrate' }
  Object.assign(save.battle.encounter.enemies[0], both
    ? { profileId: 'ogre', hp: 30, maxHp: 30, armor: 2, morale: 9 }
    : { profileId: 'goblin', goblinRole: 'mage', hp: 6, maxHp: 6, armor: 0, morale: 7 })
  save.battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await expect(page.locator('.gm-grid canvas[data-battlefield=ready]')).toBeVisible()
  await page.locator('.league-cast-setup').getByText('Conjurar', { exact: true }).click()
  const select = (name: string) => page.getByRole('combobox', { name })
  await select('Feitiço').selectOption('disintegrate')
  await select('Modo de Conjuração').selectOption(both ? 'both' : 'enemy-item')
  if (both) {
    await expect(button('Preparar Conjuração')).toBeDisabled()
    await expect(page.getByText(/Clava Grande · aumente o limite para 2 espaços/)).toBeVisible()
    await select('Limite por arma').selectOption('1')
  }
  await button('Preparar Conjuração').click()
  await button('Rolar Conjuração').click()
  await button('Confirmar teste').click()
  if (both) {
    await page.reload()
    await button('Aplicar Conjuração').click()
  }
  await expect(page.getByText(both ? /Clava Grande → cinzas · 2 Mana/ : /Bordão → cinzas · 0 Mana/).first()).toBeInViewport()
  await page.reload()
  await button('Encerrar turno dos heróis').click()
  await expect(page.getByText(both ? 'Dano fixo 1' : /Lia · Vontade 14/).first()).toBeInViewport()
})

for (const spell of ['babble', 'mute', 'amplify']) test('Voz · ' + spell, async ({ page }) => {
  await page.setViewportSize(spell === 'amplify' ? { width: 1040, height: 712 } : spell === 'mute' ? { width: 360, height: 800 } : { width: 390, height: 844 })
  const save = savedCombatFixture('wizard')
  const hero = save.heroes[0]
  hero.choices.spells = { 'class-1': 'babble', 'class-2': 'mute', 'class-3': 'amplify', 'class-4': 'truth' }
  Object.assign(save.battle.encounter.enemies[0], { profileId: 'goblin', goblinRole: 'mage', name: 'Goblin Mago', hp: 6, maxHp: 6, armor: 0, morale: 7 })
  save.battle = beginLeagueBattle(save.battle.encounter, [hero], spell === 'mute' ? 15500 : 10492)!
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await expect(page.locator('.gm-grid canvas[data-battlefield=ready]')).toBeVisible()
  await page.locator('.league-cast-setup').getByText('Conjurar', { exact: true }).click()
  const picker = page.getByRole('combobox', { name: 'Feitiço' })
  await expect(picker.locator('option')).toHaveCount(4)
  await picker.selectOption(spell)
  if (spell === 'amplify') await page.getByRole('checkbox', { name: /Concentração/ }).check()
  await expect(button('Preparar Conjuração')).toBeInViewport()
  await button('Preparar Conjuração').click()
  await button('Rolar Conjuração').click()
  await button(spell === 'mute' ? 'Duração contínua sem Concentração' : 'Confirmar teste').click()
  if (spell === 'babble') {
    const offer = button('Pedir passagem · 2d6 ≥ 10')
    await expect(offer).toBeInViewport()
    const old = (await offer.boundingBox())!
    await offer.click()
    await expect(page.getByText(/5 \+ 5 = 10/)).toBeInViewport()
    await page.mouse.click(old.x + old.width / 2, old.y + old.height / 2)
    await page.reload()
    await expect(button('Aceitar passagem pacífica')).toBeInViewport()
    await button('Encerrar turno dos heróis').click()
    await expect(button('Rolar Resistência')).toBeInViewport()
  } else if (spell === 'mute') {
    await expect(page.getByText('#4 · Sem som · sem resposta')).toBeVisible()
    await page.reload()
    await expect(page.getByRole('button', { name: /Encerrar efeito contínuo/ })).toBeVisible()
    await button('Encerrar turno dos heróis').click()
    await expect(button('Rolar Resistência')).toBeInViewport()
  } else {
    await expect(page.getByText('#4 · Som ×10 · sem surpresa')).toBeVisible()
    await button('Encerrar Concentração · Ressoar').click()
    await expect(page.getByText('#4 · Som ×10 · sem surpresa')).toHaveCount(0)
  }
})

test.describe('Grimório no celular', () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 800 } })

  test('troca pelo Movimento, aprende Congelar e retoma a Conjuração usando o dado restante', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices.perks = { initial: { id: 'esoteric-recall' } }
    hero.choices.tracking!.counters = { study: 2 }
    Object.assign(hero, { studied: [{ count: 2, expiresAt: 4 }] })
    save.battle = beginLeagueBattle(save.battle.encounter, save.heroes, 15260)!
    await page.addInitScript(raw => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
    }, JSON.stringify(save))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const cast = page.locator('.league-cast-setup').getByText('Conjurar', { exact: true })
    await expect(cast).toBeInViewport()
    await expect(button('Repertório flexível')).toBeInViewport()
    await button('Repertório flexível').tap()
    await selectChoice(page.locator('#study-source'), 'spell/class-4')
    await chooseCatalog(page, 'study-spell', 'tempo')
    await button('Trocar · abrir mão do Movimento').tap()
    await expect(page.getByText('Lia · Luz → (Des)Acelerar · Movimento gasto')).toBeInViewport()
    await button('Repertório flexível').tap()
    await selectChoice(page.locator('#study-source'), 'spell/class-3')
    await chooseCatalog(page, 'study-spell', 'bless')
    await expect(button('Trocar · 1 Ação')).toBeDisabled()
    await page.getByRole('dialog').getByRole('checkbox', { name: /Fadiga 0 → 1/ }).check()
    await expect(button('Trocar · 1 Ação')).toBeEnabled()
    await page.keyboard.press('Escape')
    await button('Estudar feitiço').tap()
    await chooseCatalog(page, 'league-study-1', 'freeze')
    await button('Gastar 1 Dado de Estudo').tap()
    await expect(page.getByText('Lia · Congelar · Esta Jornada · −1 Dado de Estudo')).toBeInViewport()
    await cast.tap()
    await expect(page.getByRole('combobox', { name: 'Feitiço' })).toHaveValue('freeze')
    await expect(button('Preparar Conjuração')).toBeInViewport()
    await button('Preparar Conjuração').tap()
    await page.reload()
    await button('Obter Vantagem · 1 Dado de Estudo (de 1)').tap()
    await button('Confirmar teste').tap()
    await button('Aplicar Conjuração').tap()
    await expect(page.getByText('#4 · 1 de dano').first()).toBeInViewport()
    await expect(button('Repertório flexível · requer Ação ou Movimento')).toBeDisabled()
    await expect(button('Encerrar turno dos heróis')).toBeInViewport()
  })
})

test('Estudo · troca um feitiço em Llerirell e mantém os dois dados de Rato de biblioteca', async ({ page }) => {
  const hero = { id: 1, choices: { ...advancedPlayClass('wizard', 1), name: 'Ana' } }
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify({ version: 1, heroes: [hero], distanceFromTown: 0, elapsedShifts: 3 }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const open = page.getByRole('button', { name: 'Estudar com Ana' })
  const modal = page.getByRole('dialog', { name: 'Estudar em Llerirell' })
  const confirm = modal.getByRole('button', { name: 'Estudar por uma Jornada' })
  await open.click()
  await expect(modal).toContainText('Ana · Dados de Estudo 0 → 2')
  await selectChoice(modal.locator('#study-source'), 'spell/class-4')
  await expect(confirm).toBeDisabled()
  await chooseCatalog(page, 'study-spell', 'knock')
  await expect(modal).toContainText('Luz → Abrir')
  await page.keyboard.press('Escape')
  await expect(open).toBeVisible()
  await expect(page.getByText('Dia 1 · Jornada 4')).toBeVisible()
  await open.click()
  await expect(confirm).toBeEnabled()
  await selectChoice(modal.locator('#study-source'), 'spell/class-4')
  await chooseCatalog(page, 'study-spell', 'knock')
  await confirm.click()
  await expect(page.getByText('Luz → Abrir')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Dia 2 · Jornada 1')).toBeVisible()
  await open.click()
  await expect(modal).toContainText('Ana · Dados de Estudo 2 → 4')
  await selectChoice(modal.locator('#study-source'), 'spell/class-4')
  await expect(modal.locator('#study-source')).toContainText('Abrir')
})

function alchemistFixture() {
  const save = savedCombatFixture('wizard')
  const hero = save.heroes[0]
  hero.choices = { ...advancedPlayClass('alchemist', 1), name: 'Lia' }
  hero.choices.tracking = { ...hero.choices.tracking, currency: 0, inventory: [
    { id: 'alchemy-tools', quantity: 1 }, { id: 'materials', materialValue: 500, quantity: 2 },
  ] }
  save.battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
  return save
}

test.describe('Alquimia no celular', () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 800 } })

  test('Pedra do trovão · recupera a mira no rodapé e conserva a surdez de cada alvo', async ({ page }) => {
    const save = alchemistFixture()
    save.heroes[0].choices.tracking!.inventory = [{ id: 'levin-shell', quantity: 1 }, { id: 'thunderstone', quantity: 1 }]
    save.battle = beginLeagueBattle(save.battle.encounter, save.heroes, 10492)!
    await page.addInitScript(raw => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
    }, JSON.stringify(save))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await button('Mirar arremesso · Pedra do trovão').tap()
    await expect(page.getByRole('combobox', { name: 'Alvo', exact: true })).toBeInViewport()
    await expect(page.getByText('Risco para Lia.')).toBeInViewport()
    await expect(button('Arremessar')).toBeInViewport()
    await button('Arremessar').tap()
    await expect(button('Cancelar ataque')).toBeInViewport()
    await button('Rolar ataque').tap()
    await button('Confirmar ataque').tap()
    await expect(page.getByText('Lia · Ensurdecido').first()).toBeInViewport()
    await page.reload()
    await expect(page.getByText('Sem ouvir · Lia, #4')).toBeInViewport()
    await expect(button('Encerrar turno dos heróis')).toBeInViewport()
  })

  test('Eureca · conserva o dado anterior e o novo prazo após recarregar', async ({ page }) => {
    const save = alchemistFixture()
    const hero = save.heroes[0]
    hero.choices = { ...advancedPlayClass('alchemist', 4), name: 'Lia' }
    hero.choices.tracking = { ...hero.choices.tracking, counters: { study: 1 }, inventory: [{ id: 'acid-basic', quantity: 1 }] }
    Object.assign(hero, { studied: [{ count: 1, expiresAt: 3 }] })
    save.battle = beginLeagueBattle(save.battle.encounter, save.heroes, 15260)!
    await page.addInitScript(raw => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
    }, JSON.stringify(save))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await button('Mirar arremesso · Ácido básico').tap()
    await expect(page.getByText('Eureca · +1 Dado de Estudo com total 24+')).toBeInViewport()
    await expect(button('Arremessar')).toBeInViewport()
    await button('Arremessar').tap()
    await button('Usar Sorte · 1 · Vantagem').tap()
    await button('Confirmar ataque').tap()
    await button('Aplicar resultado').tap()
    await expect(page.getByText(/Em Chamas Cd4 · Eureca · \+1 Dado de Estudo/).first()).toBeInViewport()
    await page.reload()
    await button('Ficha do herói').tap()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByText('Dados de Estudo').locator('..')).toHaveText('Dados de Estudo2')
    await expect(dialog.getByText('Expiração · 1d6 no dia 1, Jornada 4 · 1d6 no dia 2, Jornada 3')).toBeInViewport()
  })

  test('Catalisar · troca Movimento, arremessa e recarrega o dano sem duplicar o frasco', async ({ page }) => {
    await page.addInitScript(raw => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
    }, JSON.stringify(alchemistFixture()))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await button('Catalisar').tap()
    await button('Usar · abrir mão do Movimento').tap()
    const aim = button('Mirar arremesso · Ácido básico')
    await aim.tap()
    await expect(page.getByText(/Uso único, mesmo se errar/)).toBeInViewport()
    await expect(button('Arremessar')).toBeInViewport()
    await expect(page.getByRole('combobox', { name: 'Fonte de dano' })).toHaveCount(0)
    await button('Arremessar').tap()
    await button('Usar Sorte · 1 · Vantagem').tap()
    await button('Confirmar ataque').tap()
    await page.reload()
    await expect(button('Aplicar resultado')).toBeInViewport()
    await button('Aplicar resultado').tap()
    await expect(page.getByText(/−4 PV · Item gasto · Em Chamas Cd4/).first()).toBeInViewport()
    await expect(aim).toHaveCount(0)
    await page.reload()
    await button('Encerrar turno dos heróis').tap()
    await expect(page.getByText(/Dano das chamas · Sentinela −2 PV/)).toBeInViewport()
    await expect(button('Rolar Resistência')).toBeInViewport()
  })
})

test('Bolsa de Piche · retoma Ofício na fuga do lobo e preserva o turno', async ({ page }) => {
  const save = alchemistFixture()
  save.heroes[0].choices.tracking!.inventory = [{ id: 'tanglefoot-bag', quantity: 1 }]
  const board = save.battle.encounter
  board.enemies[0].profileId = 'wolf'
  board.tokens[1].x = 3
  save.battle = beginLeagueBattle(board, save.heroes, 10492)!
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Mirar arremesso · Bolsa de Piche').click()
  await button('Arremessar').click()
  await button('Rolar ataque').click()
  await button('Confirmar ataque').click()
  await expect(page.getByText(/Acertou · Item gasto · Contido/).first()).toBeInViewport()
  await button('Encerrar turno dos heróis').click()
  await expect(page.getByText('Lia → #4 · Ofício 14')).toBeInViewport()
  await button('Rolar teste').click()
  await expect(page.getByText('Sucesso · continua contido')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Sucesso · continua contido')).toBeInViewport()
  await button('Confirmar teste').click()
  await expect(page.getByText('#4 · Fuga impedida')).toBeInViewport()
  await expect(button('Mirar arremesso · Bolsa de Piche')).toHaveCount(0)
})

test('Cápsula elétrica · avisa sobre dano aliado e muda os alvos antes da rolagem', async ({ page }) => {
  const save = alchemistFixture()
  save.heroes[0].choices.tracking!.inventory = [{ id: 'levin-shell', quantity: 1 }]
  const board = save.battle.encounter
  board.enemies.push({ ...board.enemies[0], id: 5, name: 'Vigia' })
  board.tokens.push({ ...board.tokens[1], id: 5, enemyId: 5, x: 3, name: 'Vigia' })
  save.battle = beginLeagueBattle(board, save.heroes, 10492)!
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Mirar arremesso · Cápsula elétrica').click()
  const risk = page.getByText('Risco para Lia.')
  await expect(risk).toBeInViewport()
  await page.getByRole('combobox', { name: 'Alvo', exact: true }).selectOption({ label: '#5 · Vigia' })
  await expect(risk).toHaveCount(0)
  await expect(page.getByText('Também atinge #4.')).toBeVisible()
  await button('Arremessar').click()
  await button('Usar Sorte · 1 · Vantagem').click()
  await button('Confirmar ataque').click()
  await button('Aplicar resultado').click()
  await expect(page.getByText(/#5 · −4 PV · Item gasto · Atordoado/).first()).toBeInViewport()
  await expect(page.getByText('#4 −1 PV · Atordoado').first()).toBeInViewport()
  await page.reload()
  await expect(button('Mirar arremesso · Cápsula elétrica')).toHaveCount(0)
  await expect(button('Encerrar turno dos heróis')).toBeVisible()
})

test('Catalisar · cria fórmula e produto comum sem gastar Jornada nem ignorar um cobre', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const { heroes } = alchemistFixture()
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify({ version: 1, heroes, elapsedShifts: 2, distanceFromTown: 0 }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const open = page.getByRole('button', { name: 'Catalisar', exact: true })
  const modal = page.getByRole('dialog')
  const make = modal.getByRole('button', { name: 'Fabricar' })
  await open.click()
  await expect(modal).toContainText('Ácido Básico 0 → 1')
  await expect(modal).toContainText('Materiais · 10 p → 5 p')
  await make.click()
  await open.click()
  await modal.getByRole('combobox').selectOption('candle-basic')
  await expect(modal).toContainText('4 p 99 c')
  await make.click()
  await expect(page.getByText('Dia 1 · Jornada 3')).toBeVisible()
  await page.reload()
  await open.click()
  await expect(modal).toContainText('Faltam materiais na carga.')
  await expect(make).toBeDisabled()
})

test('Miragem · o arqueiro ainda atira e a manutenção cabe no celular', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  const save = savedCombatFixture('wizard')
  const hero = save.heroes[0]
  hero.choices.spells = { ...hero.choices.spells, 'class-1': 'mirage' }
  Object.assign(save.battle.encounter.tokens[1], { x: 10, y: 6 })
  save.battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const grid = page.locator('.gm-grid')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await expect(grid.locator('canvas[data-battlefield=ready]')).toBeVisible()
  await page.locator('.league-cast-setup').getByText('Conjurar', { exact: true }).click()
  await page.getByRole('combobox', { name: 'Entrega' }).selectOption('remote')
  await clickLeagueCell(grid, 2.5, 4.5)
  await page.getByRole('checkbox', { name: 'Manter Concentração' }).check()
  await button('Preparar Conjuração').click()
  await button('Rolar Conjuração').click()
  await button('Confirmar teste').click()
  await button('Encerrar turno dos heróis').click()
  await expect(page.getByText('#4 · Sentinela · Arco longo')).toBeInViewport()
  await button('Rolar Resistência').click()
  await button('Confirmar Resistência').click()
  await page.getByRole('combobox', { name: 'Imagem' }).selectOption('barrel')
  await page.getByRole('combobox', { name: 'Som ilusório' }).selectOption('knocking')
  await button('Manter com Vantagem · 1 Mana e 1 Sorte').click()
  await expect(button('Confirmar teste')).toBeInViewport({ ratio: .99 })
  await page.reload()
  await expect(button('Confirmar teste')).toBeInViewport({ ratio: .99 })
  await button('Confirmar teste').click()
  await expect(page.getByText('Miragem · Barril · Batidas · 3, 5')).toBeInViewport()
  await expect(page.locator('.league-party-roster')).toContainText(/3 *\/ *4 Mana/)
})

test('Miragem · conserva a mira, identifica a isca e explica a investigação antes da rendição', async ({ page }) => {
  await page.setViewportSize({ width: 1030, height: 720 })
  const save = savedCombatFixture('wizard')
  const hero = save.heroes[0]
  hero.choices.spells = { ...hero.choices.spells, 'class-1': 'mirage' }
  Object.assign(save.battle.encounter.enemies[0], { profileId: 'wolf', name: 'Lobo', hp: 6, maxHp: 6, armor: 0, morale: 7 })
  Object.assign(save.battle.encounter.tokens[1], { x: 7, y: 4, name: 'Lobo' })
  save.battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const grid = page.locator('.gm-grid')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await expect(grid.locator('canvas[data-battlefield=ready]')).toBeVisible()
  await page.locator('.league-cast-setup').getByText('Conjurar', { exact: true }).click()
  await page.getByRole('combobox', { name: 'Feitiço' }).selectOption('mirage')
  await clickLeagueCell(grid, 9.5, 1.5)
  await expect(page.getByText('Fora do alcance de Toque. Tente a entrega Remota.')).toBeInViewport()
  await page.getByRole('combobox', { name: 'Entrega' }).selectOption('remote')
  await expect(page.getByText('Linha de visão bloqueada. Mire uma casa visível.')).toBeInViewport()
  await clickLeagueCell(grid, 2.5, 4.5)
  await page.getByRole('checkbox', { name: 'Manter Concentração' }).check()
  await expect(page.getByText('3, 5 · Atrair #4')).toBeInViewport()
  await button('Preparar Conjuração').click()
  await button('Rolar Conjuração').click()
  await page.reload()
  await button('Confirmar teste').click()
  await expect(page.getByText('Miragem · Baú · Moedas · 3, 5')).toBeInViewport()
  await page.reload()
  await expect(grid.locator('.gm-marker[data-token="-1"]')).toHaveAttribute('data-x', '2')
  await button('Encerrar turno dos heróis').click()
  await expect(page.getByText('#4 foi investigar a miragem em 3, 5')).toBeInViewport()
  await expect(grid.locator('.gm-marker[data-token="2"]')).toHaveAttribute('data-x', '2')
  await expect(grid.locator('.gm-marker[data-token="-1"]')).toHaveCount(0)
})

for (const willing of [false, true]) test('Disfarce · ' + (willing ? 'grupo' : 'mago hostil'), async ({ page }) => {
  await page.setViewportSize(willing ? { width: 360, height: 800 } : { width: 1024, height: 710 })
  const save = savedCombatFixture('wizard')
  const hero = save.heroes[0]
  hero.choices.spells = { ...hero.choices.spells, 'class-1': 'morph' }
  Object.assign(save.battle.encounter.enemies[0], { profileId: 'goblin', goblinRole: 'mage', name: 'Goblin Mago', hp: 6, maxHp: 6, armor: 0, morale: 7 })
  save.battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await expect(page.locator('.gm-grid canvas[data-battlefield=ready]')).toBeVisible()
  await page.locator('.league-cast-setup').getByText('Conjurar', { exact: true }).click()
  await page.getByRole('combobox', { name: 'Feitiço' }).selectOption('morph')
  if (willing) {
    await page.getByRole('checkbox', { name: 'Grupo' }).check()
    await page.getByRole('checkbox', { name: 'Manter Concentração' }).check()
  }
  await page.getByRole('combobox', { name: 'Aparência · Médio' }).selectOption('bear')
  if (willing) await button('Conjurar · Lia').click()
  else {
    await button('Preparar Conjuração').click()
    await button('Rolar Conjuração').click()
    await button('Confirmar teste').click()
  }
  const who = willing ? 'Lia' : '#4'
  await expect(page.getByText('Ilusão · ' + who + ' → Urso', { exact: false }).first()).toBeInViewport()
  await page.reload()
  const disguise = page.getByText('Disfarce · ' + who + ' → Urso', { exact: true })
  await expect(disguise).toBeInViewport()
  if (willing) await button('Encerrar Concentração · Disfarce').click()
  else {
    await button('Encerrar turno dos heróis').click()
    await expect(page.getByText('#4 · Goblin Mago · Apoplexia')).toBeVisible()
    await button('Rolar Resistência').click()
    await button('Confirmar Resistência').click()
  }
  await expect(disguise).toHaveCount(0)
})

test('Compelir à Verdade · conserva respostas sem deslocar o fim do turno', async ({ page }) => {
  await page.setViewportSize({ width: 1040, height: 720 })
  const save = savedCombatFixture('wizard')
  const hero = save.heroes[0]
  hero.choices.spells = { ...hero.choices.spells, 'class-1': 'truth' }
  Object.assign(save.battle.encounter.enemies[0], { profileId: 'goblin', goblinRole: 'mage', name: 'Goblin Mago', hp: 6, maxHp: 6, armor: 0, morale: 7 })
  save.battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await expect(page.locator('.gm-grid canvas[data-battlefield=ready]')).toBeVisible()
  await page.locator('.league-cast-setup').getByText('Conjurar', { exact: true }).click()
  await page.getByRole('combobox', { name: 'Feitiço' }).selectOption('truth')
  await button('Preparar Conjuração').click()
  await button('Rolar Conjuração').click()
  await button('Confirmar teste').click()
  const attacks = button('Como você ataca? · 1 Mana')
  await expect(attacks).toBeInViewport()
  const old = (await attacks.boundingBox())!
  await attacks.click()
  await expect(page.getByText('Apoplexia · Clarão · Cajado')).toBeInViewport()
  await page.mouse.click(old.x + old.width / 2, old.y + old.height / 2)
  await button('Quais são suas defesas? · 1 Mana').click()
  await page.reload()
  await expect(page.getByText('6 PV · Armadura 0 · Moral 7')).toBeInViewport()
  await expect(page.getByText('Apoplexia · Clarão · Cajado')).toBeInViewport()
  await expect(button('Encerrar turno dos heróis')).toBeVisible()
})

test('Dom da Fala · oferece acordo antes do fim do turno e retoma a passagem', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const save = savedCombatFixture('wizard')
  const hero = save.heroes[0]
  hero.choices.spells = { ...hero.choices.spells, 'class-1': 'speak' }
  Object.assign(save.battle.encounter.enemies[0], { profileId: 'owl-bear', hp: 22, maxHp: 22, armor: 2, morale: 10 })
  save.battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await expect(page.locator('.gm-grid canvas[data-battlefield=ready]')).toBeVisible()
  await page.locator('.league-cast-setup').getByText('Conjurar', { exact: true }).click()
  const select = (name: string) => page.getByRole('combobox', { name })
  await select('Feitiço').selectOption('speak')
  await page.getByRole('checkbox', { name: /Concentração/ }).check()
  await button('Preparar Conjuração').click()
  await button('Rolar Conjuração').click()
  await button('Confirmar teste').click()
  const peace = button('Aceitar passagem pacífica')
  await expect(peace).toBeInViewport()
  await expect(page.getByText('Encerrar o turno recusa a passagem.')).toBeInViewport()
  await page.reload()
  await expect(peace).toBeInViewport()
  await expect(page.getByText(/5 \+ 5 = 10/)).toBeVisible()
  await peace.click()
  await expect(button('Voltar ao exterior')).toBeVisible()
})

test('Animar · duas adagas voam, agem e voltam à mochila após recarregar', async ({ page }) => {
  await page.setViewportSize({ width: 1060, height: 720 })
  const save = savedCombatFixture('wizard')
  const hero = save.heroes[0]
  hero.choices.spells = { ...hero.choices.spells, 'class-1': 'animate' }
  hero.choices.tracking = { ...hero.choices.tracking, inventory: [{ id: 'dagger', quantity: 2 }] }
  save.battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await expect(page.locator('.gm-grid canvas[data-battlefield=ready]')).toBeVisible()
  await page.locator('.league-cast-setup').getByText('Conjurar', { exact: true }).click()
  const select = (name: string) => page.getByRole('combobox', { name })
  await select('Feitiço').selectOption('animate')
  await select('Limite por item').selectOption({ index: 1 })
  for (const name of ['Adaga #1', 'Adaga #2', 'Manter Concentração']) await page.getByRole('checkbox', { name }).check()
  await button('Animar Objetos · 1 Ação').click()
  const markers = page.locator('.gm-marker[data-summon=animate]')
  await expect(markers).toHaveCount(2)
  await button('Comandar · Movimento').click()
  await page.reload()
  await expect(markers).toHaveCount(2)
  await button('Mover criatura').click()
  await clickLeagueCell(page.locator('.gm-grid'), 3.5, 1.5)
  await button('Adaga · 0 Mana').click()
  await page.getByRole('button', { name: /Próxima criatura/ }).click()
  await button('Mover criatura').click()
  await clickLeagueCell(page.locator('.gm-grid'), 2.5, 2.5)
  await expect(button('Adaga · 1 Mana')).toBeVisible()
  await button('Encerrar Concentração · Animar Objetos').click()
  await expect(markers).toHaveCount(0)
  await button('Ficha do herói').click()
  await page.getByText('Carga · 3/14', { exact: true }).click()
  await expect(page.getByText('Adaga ×2', { exact: true })).toBeVisible()
})

test('Mão · prevê espaço no mapa, monta e conserva o cavaleiro visível ao recarregar', async ({ page }) => {
  await page.setViewportSize({ width: 1060, height: 720 })
  const save = savedCombatFixture('wizard')
  const hero = save.heroes[0]
  hero.choices.spells = { ...hero.choices.spells, 'class-1': 'hand' }
  save.battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await expect(page.locator('.gm-grid canvas[data-battlefield=ready]')).toBeVisible()
  await page.locator('.league-cast-setup').getByText('Conjurar', { exact: true }).click()
  const grid = page.locator('.gm-grid')
  const select = (name: string) => page.getByRole('combobox', { name })
  await select('Feitiço').selectOption('hand')
  await select('Modo de Conjuração').selectOption('effect')
  await select('Entrega').selectOption('cube')
  await select('Criatura 1').selectOption('large')
  await clickLeagueCell(grid, 1.5, 2.5)
  await expect(page.getByText(/mínimo de 4 casas/)).toBeVisible()
  await select('Entrega').selectOption('sphere')
  await expect(select('Criatura 1')).toHaveValue('large')
  await clickLeagueCell(grid, 1.5, 2.5)
  await page.getByRole('checkbox', { name: 'Manter Concentração' }).check()
  await button('Preparar Conjuração').click()
  await button('Montar · Movimento').click()
  const mount = grid.locator('[data-summon=hand][data-mounted]')
  await expect(mount).toBeVisible()
  await page.reload()
  await expect(mount.locator('svg.lucide-hand')).toBeVisible()
  await expect(mount.locator('.gm-stack')).toHaveCount(0)
  await expect(button('Comandar · Movimento')).toBeDisabled()
  await button('Encerrar Concentração · Mão Mágica').click()
  await expect(mount).toHaveCount(0)
})

test('Invocar · comanda depois de reabrir, mantém o custo e devolve o mapa ao encerrar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const save = savedCombatFixture('wizard')
  const hero = save.heroes[0]
  hero.choices.spells = { ...hero.choices.spells, 'class-1': 'beast' }
  save.battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await expect(page.locator('.gm-grid canvas[data-battlefield=ready]')).toBeVisible()
  await page.locator('.league-cast-setup').getByText('Conjurar', { exact: true }).click()
  await page.getByRole('combobox', { name: 'Feitiço' }).selectOption('beast')
  await page.getByRole('checkbox', { name: 'Manter Concentração' }).check()
  await button('Preparar Conjuração').click()
  const order = button('Comandar · Movimento')
  await expect(order).toBeInViewport()
  await page.reload()
  await expect(order).toBeInViewport()
  await order.click()
  await expect(button('Mover criatura')).toBeVisible()
  await button('Mover criatura').click()
  await expect(page.getByText('Toque em uma casa destacada para mover.')).toBeInViewport()
  await page.getByRole('region', { name: 'Criaturas aliadas' }).getByRole('button', { name: 'Cancelar' }).click()
  await button('Encerrar Concentração · Invocar Animais').click()
  await expect(button('Mover criatura')).toHaveCount(0)
  await page.reload()
  await expect(button('Encerrar turno dos heróis')).toBeVisible()
  await expect(order).toHaveCount(0)
})

test('Corrosão · mostra o risco antes de lançar e retoma um teste de manutenção no celular', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const save = savedCombatFixture('wizard')
  const hero = save.heroes[0]
  hero.choices.spells = { ...hero.choices.spells, 'class-1': 'rust' }
  Object.assign(save.battle.encounter.enemies[0], { name: 'Goblin', profileId: 'goblin', goblinRole: 'warrior' })
  save.battle.encounter.tokens[1].name = 'Goblin'
  save.battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const grid = page.locator('.gm-grid')
  await expect(grid.locator('canvas[data-battlefield=ready]')).toBeVisible()
  await page.locator('.league-cast-setup').getByText('Conjurar', { exact: true }).click()
  await page.getByRole('combobox', { name: 'Feitiço' }).selectOption('rust')
  await page.getByRole('combobox', { name: 'Modo de Conjuração' }).selectOption('effect')
  await expect(page.getByText('#4 · Adaga', { exact: true })).toBeInViewport()
  await expect(page.getByText(/Atordoado enquanto/)).toHaveCount(0)
  await button('Preparar Conjuração').click()
  await button('Usar Sorte · 1 · Vantagem').click()
  await button('Confirmar teste').click()
  await expect(page.getByText(/#4 · Adaga · d6 → 5 Intacto/).first()).toBeInViewport()
  await button('Encerrar turno dos heróis').click()
  await button('Rolar Resistência').click()
  await page.getByRole('button', { name: /d20/ }).first().click()
  await button('Confirmar Resistência').click()
  await button('Manter com Vantagem · 1 Mana e 1 Sorte').click()
  await page.reload()
  await expect(page.getByText('Falha · confirmar encerra o efeito')).toBeInViewport()
  await button('Rerrolar d20 · 1 Sorte').click()
  await button('Confirmar e ganhar 1 Sorte').click()
  await expect(page.getByText(/#4 · Adaga · d6 → 6 Intacto/).first()).toBeInViewport()
})

test('Forjar · retoma o escudo temporário, defende e encerra sem gastar outra ação', async ({ page }) => {
  await page.setViewportSize({ width: 1060, height: 720 })
  const save = savedCombatFixture('wizard')
  const hero = save.heroes[0]
  hero.choices.spells = { ...hero.choices.spells, 'class-1': 'forge' }
  save.battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const grid = page.locator('.gm-grid')
  await expect(grid.locator('canvas[data-battlefield=ready]')).toBeVisible()
  await page.locator('.league-cast-setup').getByText('Conjurar', { exact: true }).click()
  await page.getByRole('combobox', { name: 'Feitiço' }).selectOption('forge')
  await page.getByRole('checkbox', { name: 'Manter Concentração' }).check()
  await button('Forjar · 1 Ação').click()
  await expect(page.getByText('Lia · Forjar · Escudo #1 · Concentração · 0 Mana')).toBeInViewport()
  await page.reload()
  await expect(page.getByText('Lia · Forjar · Escudo #1', { exact: true })).toBeVisible()
  await button('Encerrar turno dos heróis').click()
  await button('Obter Vantagem · 1 Sorte').click()
  await button('Confirmar Resistência').click()
  await expect(page.getByRole('combobox', { name: 'Arma', exact: true })).toHaveValue('shield-1')
  await button('Encerrar Concentração · Forjar').click()
  await expect(page.getByText('Desarmado · Briga 12')).toBeVisible()
})

test('Encantar · retoma a adaga +1, atravessa Armadura e encerra o poder ao arremessar', async ({ page }) => {
  await page.setViewportSize({ width: 1060, height: 720 })
  const save = savedCombatFixture('wizard')
  const hero = save.heroes[0]
  hero.choices.spells = { ...hero.choices.spells, 'class-1': 'enchant' }
  hero.choices.tracking = { inventory: [{ id: 'league-enchanted-dagger', quantity: 1 }, { id: 'dagger', quantity: 1 }] }
  save.battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const grid = page.locator('.gm-grid')
  await expect(grid.locator('canvas[data-battlefield=ready]')).toBeVisible()
  await page.locator('.league-cast-setup').getByText('Conjurar', { exact: true }).click()
  await page.getByRole('combobox', { name: 'Feitiço' }).selectOption('enchant')
  await page.getByRole('radio', { name: 'Adaga +1 #1 · Relíquia' }).check()
  await page.getByRole('checkbox', { name: /Penetração I/ }).check()
  await expect(page.getByRole('checkbox', { name: /Rapidez I/ })).toBeDisabled()
  await page.getByRole('checkbox', { name: 'Manter Concentração' }).check()
  await button('Encantar · 1 Ação').click()
  await expect(page.getByText('Lia · Encantar · Adaga +1 #1 → Penetração I · Concentração · 2 Mana')).toBeInViewport()
  await page.reload()
  await expect(page.getByText('Lia · Encantar · Adaga +1 #1 · Penetração I')).toBeVisible()
  await button('Encerrar turno dos heróis').click()
  await button('Obter Vantagem · 1 Sorte').click()
  await button('Confirmar Resistência').click()
  await button('Mirar arremesso · Adaga +1').click()
  await expect(page.getByText(/Encantamento termina após o arremesso/)).toBeVisible()
  const box = (await grid.boundingBox())!
  await page.mouse.click(box.x + box.width * 1.5 / 12, box.y + box.height * 3.5 / 9)
  await button('Arremessar').click()
  await button('Usar Sorte · 1 · Vantagem').click()
  await button('Confirmar ataque').click()
  await expect(page.getByText('Ignora 1 de Armadura')).toBeInViewport()
  await button('Aplicar resultado').click()
  await expect(page.getByText('Lia → #4 · −5 PV')).toBeInViewport()
  await page.reload()
  await expect(button('Mirar arremesso · Adaga')).toBeVisible()
  await expect(button('Mirar arremesso · Adaga +1')).toHaveCount(0)
  await expect(button('Encerrar Concentração · Encantar')).toHaveCount(0)
})

test('Desfazer · mantém a cópia ao ampliar e mostra a prata nos materiais após reabrir', async ({ page }) => {
  const save = savedCombatFixture('wizard')
  const hero = save.heroes[0]
  hero.choices.spells = { ...hero.choices.spells, 'class-1': 'junk' }
  hero.choices.purchases = [{ id: 'dagger', quantity: 1 }, { id: 'rope', quantity: 2 }]
  save.battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await expect(page.locator('.gm-grid canvas[data-battlefield=ready]')).toBeVisible()
  await page.locator('.league-cast-setup').getByText('Conjurar', { exact: true }).click()
  await page.getByRole('combobox', { name: 'Feitiço' }).selectOption('junk')
  await page.getByRole('radio', { name: 'Corda #2' }).check()
  await expect(page.getByText('Lia · Corda #2 → Materiais · 1 p')).toBeVisible()
  await page.getByRole('combobox', { name: 'Limite por item' }).selectOption('1')
  await expect(page.getByRole('checkbox', { name: 'Corda #2' })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Corda #1' })).not.toBeChecked()
  await expect(page.getByText('Lia · Corda #2 → Materiais · 6 p')).toBeVisible()
  await page.getByRole('button', { name: 'Desfazer · 1 Ação' }).click()
  await expect(page.getByText('Lia · Desfazer · Corda #2 → Materiais · 6 p · 1 Mana')).toBeInViewport()
  await page.reload()
  await page.getByRole('button', { name: 'Ficha do herói', exact: true }).click()
  await page.getByText('Carga · 3/14').click()
  await expect(page.getByText('Corda ×1')).toBeVisible()
  await expect(page.getByText('Adaga ×1')).toBeVisible()
  await expect(page.getByText('Materiais de Fabricação ×1 · 6 p')).toBeVisible()
})

test('Geocinese · limpar, manter e mover um cubo pela cena sem gastar outra Ação', async ({ page }) => {
  await page.setViewportSize({ width: 1060, height: 720 })
  const save = savedCombatFixture('wizard')
  const hero = save.heroes[0]
  hero.choices.spells = { ...hero.choices.spells, 'class-1': 'terraform' }
  const board = save.battle.encounter
  board.tokens.push({ id: 8, name: 'Cascalho', x: 1, y: 2, kind: 'object', color: 'ink', symbol: 'wall', terrain: 'difficult' })
  save.battle = beginLeagueBattle(board, [hero], 10492)!
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const grid = page.locator('.gm-grid')
  const cell = async (x: number, y: number) => {
    const box = (await grid.boundingBox())!
    await page.mouse.click(box.x + box.width * (x - .5) / 12, box.y + box.height * (y - .5) / 9)
  }
  await expect(grid.locator('canvas[data-battlefield=ready]')).toBeVisible()
  await page.locator('.league-cast-setup').getByText('Conjurar', { exact: true }).click()
  await page.getByRole('combobox', { name: 'Feitiço' }).selectOption('terraform')
  await page.getByRole('combobox', { name: 'Modo de Conjuração' }).selectOption('effect')
  await page.getByRole('combobox', { name: 'Terreno', exact: true }).selectOption('clear')
  await cell(2, 3)
  await page.getByRole('checkbox', { name: 'Manter Concentração' }).check()
  await button('Remodelar · 1 Ação').click()
  await expect(page.getByText('Terreno limpo · 1 quadrado · 0 Mana')).toBeInViewport()
  await page.reload()
  await button('Encerrar turno dos heróis').click()
  await button('Obter Vantagem · 1 Sorte').click()
  await button('Confirmar Resistência').click()
  await expect(button('Escavar e mover')).toBeInViewport()
  await button('Escavar e mover').click()
  await cell(5, 3)
  await expect(button('Mover terra · grátis')).toBeDisabled()
  await cell(4, 4)
  await expect(page.getByText('2, 3 → 4, 4')).toBeVisible()
  await button('Mover terra · grátis').click()
  await expect(page.getByText('Terra deslocada · 1 quadrado · 0 Mana')).toBeInViewport()
  await expect(button('Escavar e mover')).toHaveCount(0)
  await page.reload()
  await expect(button('Aproximar de #4 · 10,49 m')).toBeVisible()
})

test('Reduzir · a garra diminui e volta ao normal na mesma defesa', async ({ page }) => {
  await page.setViewportSize({ width: 1060, height: 720 })
  const save = savedCombatFixture('wizard')
  const hero = save.heroes[0]
  hero.choices.spells = { ...hero.choices.spells, 'class-1': 'shrink' }
  const board = save.battle.encounter
  Object.assign(board.enemies[0], { profileId: 'owl-bear', name: 'Urso-coruja' })
  Object.assign(board.tokens[1], { name: 'Urso-coruja', size: 'large', width: 2, height: 2 })
  save.battle = beginLeagueBattle(board, [hero], 10492)!
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await expect(page.locator('.gm-grid canvas[data-battlefield=ready]')).toBeVisible()
  await page.locator('.league-cast-setup').getByText('Conjurar', { exact: true }).click()
  await page.getByRole('combobox', { name: 'Feitiço' }).selectOption('shrink')
  await page.getByRole('checkbox', { name: 'Manter Concentração' }).check()
  await button('Preparar Conjuração').click()
  await button('Rolar Conjuração').click()
  await button('Confirmar teste').click()
  await expect(page.getByText('Lia · Reduzir · Urso-coruja')).toBeVisible()
  await page.reload()
  await button('Encerrar turno dos heróis').click()
  await expect(page.getByText(/Reduzir · −1 passo.*Dano base d6/)).toBeInViewport()
  await button('Encerrar Concentração · Reduzir').click()
  await expect(page.getByText('Dano base d8')).toBeInViewport()
  await expect(button('Rolar Resistência')).toBeInViewport()
})

test('seleciona a face sobre a célula livre sem gastar movimento na Liga', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 720 })
  const save = savedCombatFixture()
  save.heroes.push({ id: 2, choices: { ...advancedPlayClass('barbarian', 1), name: 'Bento' } })
  const encounter = save.battle.encounter
  encounter.heroIds = [1, 2]
  encounter.tokens.push({ id: 5, heroId: 2, x: 2, y: 3, name: 'Bento', kind: 'hero', color: 'green', symbol: 'initials' })
  save.battle = beginLeagueBattle(encounter, save.heroes, 21)!
  await page.addInitScript(raw => localStorage.setItem('vagabond-ruinous-league', raw), JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  const board = page.locator('.gm-grid')
  await expect(board.locator('canvas[data-battlefield=ready]')).toBeVisible({ timeout: 30000 })
  const actor = board.locator('.gm-marker[data-token="5"]')
  const selected = page.getByRole('combobox', { name: 'Herói', exact: true })
  await expect(selected).toHaveValue('1')
  const box = (await actor.boundingBox())!
  const before = await page.evaluate(() => localStorage.getItem('vagabond-ruinous-league'))
  await page.mouse.click(box.x + box.width / 2, box.y - box.height * .22)
  await expect(selected).toHaveValue('2')
  expect(await page.evaluate(() => localStorage.getItem('vagabond-ruinous-league'))).toBe(before)
})

test('atravessa os restos de uma criatura grande em ambas as projeções', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 700 })
  const save = savedCombatFixture()
  const { encounter } = save.battle
  encounter.enemies.push({ ...encounter.enemies[0], id: 5, name: 'Cubo gelatinoso', profileId: 'gelatinous-cube', hp: 0, remains: 'natural' })
  encounter.tokens.push({ id: 5, enemyId: 5, name: 'Cubo gelatinoso', kind: 'enemy', color: 'green', symbol: 'skull',
    x: 1, y: 2, width: 2, height: 2 })
  encounter.tokens.push({ id: 6, name: '', kind: 'object', symbol: 'mountain', color: 'amber', terrain: 'difficult', x: 1, y: 0 })
  save.battle = beginLeagueBattle(encounter, save.heroes, 21)!
  await page.addInitScript(raw => localStorage.setItem('vagabond-ruinous-league', raw), JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  const grid = page.locator('.gm-grid')
  const actor = grid.locator('.gm-marker[data-token="1"]')
  await expect(grid.locator('canvas[data-battlefield=ready]')).toBeVisible({ timeout: 30000 })
  await expect(grid.locator('.gm-marker[data-token="6"]')).toHaveCSS('opacity', '0.18')
  await expect(grid.locator('.gm-marker[data-fallen="slime"]')).toBeVisible()
  await clickLeagueCell(grid, 1.5, 2.5)
  await expect(actor).toHaveAttribute('data-y', '2')
  await expect(actor.locator('.gm-stack')).toHaveCount(0)
  await page.getByRole('button', { name: 'Tática', exact: true }).click()
  await clickLeagueCell(grid, 2.5, 3.5)
  await expect(actor).toHaveAttribute('data-x', '2')
  await expect(actor).toHaveAttribute('data-y', '3')
  await expect(page.getByRole('combobox', { name: 'Alvo', exact: true })).toContainText('Sentinela')
})

test('resolve a Resistência em uma confirmação e recupera a batalha antiga sem mapa salvo', async ({ page }) => {
  const save = savedCombatFixture()
  save.heroes[0].choices.tracking = { ...save.heroes[0].choices.tracking, luck: 0, hp: 1 }
  save.battle = beginLeagueBattle(save.battle.encounter, save.heroes, 21)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  await page.getByRole('button', { name: 'Rolar Resistência' }).click()
  await page.getByRole('button', { name: 'Confirmar Resistência' }).click()
  await expect(page.getByRole('button', { name: 'Aplicar ataque' })).toHaveCount(0)
  await expect(page.getByRole('status').filter({ hasText: 'Derrota' })).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Avançar até o amanhecer' }).click()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Llerirell', exact: true })).toBeVisible()
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  expect(after.battle).toBeUndefined()
  expect(after.heroes[0].fallen).toBeUndefined()
  expect(after.heroes[0].choices.tracking.hp).toBeGreaterThan(0)
  expect(after.elapsedShifts).toBe(4)
})

test('mantém o fim do turno visível no laptop e indica a ação gasta sem repetir o seletor solo', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 640 })
  await page.addInitScript((save) => localStorage.setItem('vagabond-ruinous-league', save), JSON.stringify(savedCombatFixture()))
  await page.goto('/liga-ruinosa/index.html')
  const end = page.getByRole('button', { name: 'Encerrar turno dos heróis' })
  await expect(end).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('combobox', { name: 'Herói', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: /Correr · 1 Ação · \+/ }).click()
  const attack = page.getByRole('button', { name: 'Atacar', exact: true })
  await expect(attack).toBeDisabled()
  await expect(attack).toHaveAccessibleDescription('Ação já usada.')
  await expect(end).toBeInViewport({ ratio: 1 })
})

for (const width of [1440, 390]) {
  test(`retoma uma Resistência do combate offline a ${width} px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 900 })
    await page.addInitScript((save) => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', save)
    }, JSON.stringify(savedCombatFixture()))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
    const combat = page.getByRole('region', { name: 'Pátio de verificação' })
    await expect(combat.getByRole('region', { name: 'Mapa', exact: true })).toBeVisible()
    await expect(combat.getByRole('button', { name: /Painel oculto/ })).toHaveCount(0)
    await combat.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
    const defense = combat.getByRole('region', { name: 'Resistência pendente' })
    await expect(defense).toContainText('Lia · Reflexo')
    await defense.getByRole('button', { name: 'Obter Vantagem · 1 Sorte' }).click()
    const before = await stored()
    expect(before.battle.pending.exchange.roll.groups[0].dice).toEqual([[1]])
    expect(before.heroes[0].choices.tracking.luck).toBe(3)
    await page.reload()
    await expect(defense.locator('.quick-dice-result-die')).toHaveText('1')
    expect(await stored()).toEqual(before)
    await page.screenshot({ path: info.outputPath('resistencia-offline.png'), animations: 'disabled', fullPage: true })
    const resume = combat.getByRole('button', { name: /Continuar.*Defesa.*Salvo localmente/ })
    await expect(resume).toBeInViewport({ ratio: 1 })
    await resume.click()
    await expect(combat.locator('.league-combat-side:visible')).toBeFocused()
    expect(await stored()).toEqual(before)
    await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
    const round = combat.getByRole('status').filter({ hasText: 'Rodada 2 · Turno dos heróis' })
    await expect(round).toBeVisible()
    const after = await stored()
    expect(after.heroes[0].choices.tracking.luck).toBe(3)
    await page.reload()
    await expect(round).toBeVisible()
    expect(await stored()).toEqual(after)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  })
}

test('mantém Marca Mística após recarregar e encerra sem gastar outra ação', async ({ page }) => {
  const save = reinforcementBattle('skeleton', 11000)
  const enemy = save.battle.encounter.enemies[0]
  enemy.conditions = ['paralyzed']
  enemy.morale = null
  await page.addInitScript(initial => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Selecionar Lia').click()
  const setup = page.locator('.league-cast-setup')
  await setup.getByText('Conjurar', { exact: true }).click()
  await setup.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('guide')
  await setup.getByRole('checkbox', { name: 'Manter Concentração' }).check()
  await button('Preparar Conjuração').click()
  await button('Rolar Conjuração').click()
  await page.reload()
  await button('Confirmar teste').click()
  await expect(page.locator('.league-target option:checked')).toContainText('Marca Mística')
  await button('Encerrar turno dos heróis').click()
  await page.reload()
  const upkeep = page.getByRole('region', { name: 'Manutenção de Marca mística' })
  await expect(upkeep.getByRole('button', { name: 'Encerrar Marca mística' })).toBeVisible()
  await upkeep.getByRole('button', { name: 'Manter · 1 Mana' }).click()
  await page.reload()
  await expect(upkeep).toContainText('Sucesso · efeito mantido')
  await button('Confirmar teste').click()
  await expect(page.getByText('Marca Mística mantida', { exact: true })).toBeVisible()
  await expect(page.locator('.league-party-roster')).toContainText(/3\s*\/\s*4 Mana/)
  await page.reload()
  await button('Encerrar Concentração · Marca Mística').click()
  await expect(page.locator('.league-target option:checked')).toHaveText('#1 · Esqueleto')
  await button('Selecionar Lia').click()
  await expect(button('Atacar')).toBeEnabled()
})

test('mantém o d4 de Deslocamento ao retomar e rerrola só o dado escolhido', async ({ page }) => {
  await page.addInitScript(initial => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(reinforcementBattle('warp-beast')))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Atacar', exact: true }).click()
  const pending = page.getByRole('region', { name: 'Ataque pendente' })
  await expect(pending).toContainText('Deslocamento −d4')
  await pending.getByRole('button', { name: 'Rolar ataque' }).click()
  await pending.getByRole('button', { name: 'Rerrolar d20 · 1 Sorte' }).click()
  await page.reload()
  const chips = pending.locator('.quick-dice-chip')
  await expect(chips).toHaveText(['16d20', '2+d6', '1−d4', '17Teste'])
  await pending.getByRole('button', { name: 'Rerrolar d4 · 1 Sorte' }).click()
  await expect(chips).toHaveText(['16d20', '2+d6', '4−d4', '14Teste'])
  await expect(page.getByText(/d4 · 1 → 4 · −1 Sorte/)).toBeVisible()
})

test('contato com o cubo mantém Bento visível e retoma a Fortitude sem repetir o golpe', async ({ page }) => {
  await page.setViewportSize({ width: 1060, height: 720 })
  await page.addInitScript(initial => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(stickyBattle()))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const marker = page.locator('.gm-grid .gm-marker[data-token="1"]')
  // An actor id and hit box survived even when the GPU lost the figure.
  // Check Bento's red hair above the marker in the actual rendered viewport.
  async function hairPixels() {
    const box = await marker.boundingBox()
    if (!box) return 0
    const png = await page.screenshot({ scale: 'css' })
    return page.evaluate(async ({ box, data }) => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + data
      await image.decode()
      const canvas = document.createElement('canvas')
      const g = canvas.getContext('2d')!
      g.drawImage(image, -Math.round(box.x), -Math.round(box.y - box.height * 1.25))
      const pixels = g.getImageData(0, 0, box.width, box.height).data
      let red = 0
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] > 120 && pixels[i] > pixels[i + 1] + 60 && pixels[i] > pixels[i + 2] + 60) red++
      }
      return red
    }, { box, data: png.toString('base64') })
  }
  await expect(page.getByText('Contato · passe em Fortitude 8 ou fique Contido.')).toBeVisible()
  await expect.poll(hairPixels).toBeGreaterThan(8)
  await button('Atacar').click()
  await button('Rolar ataque').click()
  await button('Confirmar ataque').click()
  const save = page.getByRole('region', { name: 'Contato com o cubo' })
  await expect(save).toContainText('Fortitude 8')
  await expect.poll(hairPixels).toBeGreaterThan(8)
  await button('Rolar Resistência').click()
  await expect(save).toContainText('Falha · fica Contido')
  await page.reload()
  await expect(save.locator('.quick-dice-result-die').first()).toHaveText('4')
  await button('Confirmar Resistência').click()
  await expect(page.getByText('Bento · Contido pelo cubo')).toBeVisible()
  await expect(marker).toHaveAttribute('data-reach', 'true')
  await expect.poll(hairPixels).toBeGreaterThan(8)
  await page.reload()
  await expect(save).toHaveCount(0)
  await expect(page.locator('.league-party-roster')).toContainText('Movimento 0 m')
})

for (const profile of ['gelatinous-cube', 'basilisk']) {
  test(`retoma uma invocação bloqueada de ${profile} e aplica a defesa uma vez`, async ({ page }) => {
    const save = reinforcementBattle(profile)
    const battle = save.battle
    battle.phase = 'enemies'
    battle.pending = { kind: 'context', enemy: battle.encounter.enemies[0].id, action: 'creature-0' }
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify(save))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    await page.getByRole('button', { name: 'Continuar turno inimigo', exact: true }).click()
    const defense = page.getByRole('region', { name: 'Resistência pendente' })
    await expect(defense).toContainText(profile === 'basilisk' ? 'Lia · Fortitude 12' : 'Bento · Reflexo 11')
    if (profile === 'gelatinous-cube') await expect(defense).toContainText('Mesmo com sucesso')
    await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
    await page.reload()
    await expect(defense.locator('.quick-dice-result-die').first()).toHaveText('1')
    await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
    await expect(page.getByText('Rodada 2 · Turno dos heróis')).toBeVisible()
    await page.reload()
    if (profile === 'basilisk') {
      await expect(page.getByText(/Incapacitado.*Petrificado/).first()).toBeVisible()
    } else {
      await expect(page.getByText(/Bento −5 PV · Cubo 2d4/)).toBeVisible()
      const escape = page.getByRole('region', { name: 'Soltar-se · 1 Ação' })
      await escape.getByRole('button', { name: 'Cancelar Desvantagem · 1 Sorte' }).click()
      await expect(escape).not.toContainText('Desvantagem')
      await expect(escape).toContainText('Falha · continua contido')
      await escape.getByRole('button', { name: 'Rerrolar d20 · 1 Sorte' }).click()
      await expect(escape).toContainText('Sucesso · sai com metade do movimento')
      await escape.getByRole('button', { name: 'Confirmar tentativa' }).click()
      await expect(page.getByText('Bento se soltou.')).toBeVisible()
    }
  })
}

test('retoma a tentativa de se soltar do mímico offline e recupera metade da Velocidade', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(savedMimicBattle()))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  const defense = page.getByRole('region', { name: 'Resistência pendente' })
  await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  const escape = page.getByRole('region', { name: 'Soltar-se · 1 Ação' })
  await expect(escape).toContainText('Mímico · Desvantagem')
  const caught = page.locator('.gm-grid .gm-marker[data-grappled-by]')
  await expect(caught).toHaveAttribute('title', /Agarrado por Mímico/)
  await expect(caught).toHaveCSS('transform', /matrix/)
  await page.locator('.gm-grid').screenshot({path:info.outputPath('agarrado.png'),animations:'disabled'})
  const grid = page.locator('.gm-grid')
  await marks(grid,'movement').toHaveLength(0)
  await escape.getByRole('button', { name: 'Rolar Resistência' }).click()
  await page.reload()
  await expect(escape.locator('.quick-dice-result-die').first()).toHaveText('20')
  await escape.screenshot({ path: info.outputPath('soltar-se-mimico.png'), animations: 'disabled' })
  await escape.getByRole('button', { name: 'Confirmar e ganhar 1 Sorte' }).click()
  await expect(caught).toHaveCount(0)
  await expect(page.getByRole('status').filter({ hasText: 'Lia se soltou.' })).toBeVisible()
  await marks(grid,'movement').not.toHaveLength(0)
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  const after = await saved()
  expect(after.heroes[0].choices.tracking.luck).toBe(4)
  expect(after.battle.encounter.acted.heroIds).toEqual([1])
  await page.reload()
  await expect(escape).toHaveCount(0)
  await marks(grid,'movement').not.toHaveLength(0)
  expect(await saved()).toEqual(after)
})

test('confirma um ataque de herói uma única vez após retomar o combate', async ({ page }) => {
  const save = savedCombatFixture()
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, battle: { ...save.battle, random: 15500 } }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const actions = page.getByRole('region', { name: 'Ações do herói' })
  const attack = page.getByRole('region', { name: 'Ataque pendente' })
  await actions.getByRole('button', { name: 'Atacar', exact: true }).click()
  await attack.getByRole('button', { name: 'Cancelar ataque' }).click()
  await actions.getByRole('button', { name: 'Atacar', exact: true }).click()
  await attack.getByRole('button', { name: 'Rolar ataque' }).click()
  await expect(attack.locator('.quick-dice-result-die')).toHaveText('20')
  await page.reload()
  await expect(attack.locator('.quick-dice-result-die')).toHaveText('20')
  // On offline reload the result can hydrate before the actors have been drawn.
  await expect(page.locator('.gm-grid canvas[data-battlefield=ready]')).toHaveAttribute('data-actor-ids', /\d+/)
  await page.evaluate(() => document.documentElement.style.setProperty('--gm-tempo','5'))
  await expect(page.locator('.gm-marker[data-gesture]')).toHaveCount(0)
  await attack.getByRole('button', { name: 'Somar atributo ao dano' }).click()
  await expect(attack.getByRole('button', { name: 'Aplicar resultado' })).toHaveCount(0)
  await expect(page.locator('.gm-marker[data-kind=hero][data-gesture]')).toHaveCount(1)
  await expect(page.locator('.gm-marker[data-kind=enemy][data-gesture]')).toHaveCount(0)
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  const result = await stored()
  expect(result.lastAttack.hpLost).toBe(4)
  expect(result.encounter.enemies[0].hp).toBe(8)
  await page.reload()
  await expect(actions.getByRole('button', { name: 'Atacar', exact: true })).toBeDisabled()
  expect(await stored()).toEqual(result)
})

test('coloca o reforço no mapa e preserva o turno inimigo offline', async ({ page }, info) => {
  const save = savedCombatFixture()
  const foe = save.battle.encounter.enemies[0]
  foe.hp = 6
  foe.reinforcementTable = ['archer', 'archer', 'archer', 'archer', 'bat-giant', 'archer']
  save.battle.random = 10014
  await page.setViewportSize({ width: 390, height: 900 })
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  const message = page.getByText(/Invocou/)
  await expect(message).toBeVisible()
  const getBattle = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  const pending = await getBattle()
  expect(pending).toMatchObject({ phase: 'enemies', pending: { kind: 'defense' } })
  expect(pending.lastReinforcements).toMatchObject({ round: 1, rolls: [{ summoner: foe.id, gate: 3, faces: [2, 5] }] })
  const summoned = pending.encounter.enemies.find(({ profileId }: { profileId: string }) => profileId === 'bat-giant')
  expect(summoned).toBeDefined()
  await page.reload()
  await expect(message).toBeVisible()
  await expect(page.locator('.gm-grid').getByRole('button', { name: new RegExp(summoned.name) })).toBeVisible()
  expect(await getBattle()).toEqual(pending)
  await page.screenshot({ path: info.outputPath('reforco-inimigo.png'), animations: 'disabled', fullPage: true })
})

test('preserva a Vantagem e a recuperação de Mana da linha de energia offline', async ({ page }, info) => {
  const save = savedCombatFixture('wizard')
  const encounter = save.battle.encounter
  encounter.enemies = encounter.enemies.map((enemy) => ({ ...enemy, hp: 24, maxHp: 24 }))
  encounter.tokens.push({ id: 8, name: 'Veio arcano', kind: 'object', symbol: 'sparkles', color: 'cyan',
    x: 1, y: 1, width: 2, leyline: true })
  const [hero] = save.heroes
  hero.choices.tracking = { ...hero.choices.tracking, mana: 0 }
  const battle = beginLeagueBattle(encounter, [hero], 15500, [], true)!
  await page.setViewportSize({ width: 390, height: 900 })
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, heroes: battle.heroes, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  expect((await stored()).heroes[0].choices.tracking.mana).toBe(1)
  const field = page.getByText(/Linha de energia · Na área/)
  const line = page.locator('.gm-grid .gm-marker[data-leyline]')
  await expect(line).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect(line.locator('.gm-marker-caption')).toBeHidden()
  await expect(field).toBeVisible()
  await field.screenshot({ path: info.outputPath('linha-de-energia.png'), animations: 'disabled' })
  await page.locator('summary').filter({ hasText: 'Conjurar' }).click()
  await page.getByRole('combobox', { name: 'Entrega', exact: true }).selectOption('remote')
  await page.getByRole('combobox', { name: 'Dados adicionais', exact: true }).selectOption('1')
  await page.getByRole('button', { name: 'Preparar Conjuração' }).click()
  const cast = page.getByRole('region', { name: 'Conjuração pendente' })
  await cast.getByRole('button', { name: 'Rolar Conjuração' }).click()
  const roll = (await stored()).pending.cast.check
  expect(roll.groups[0].edge.kind).toBe('favor')
  await page.reload()
  expect((await stored()).pending.cast.check).toEqual(roll)
  await cast.getByRole('button', { name: 'Somar atributo ao dano' }).click()
  await cast.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  expect((await stored()).heroes[0].choices.tracking.mana).toBe(0)
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  await expect(page.getByText('Rodada 2 · Turno dos heróis')).toBeVisible()
  expect((await stored()).heroes[0].choices.tracking.mana).toBe(1)
  await page.reload()
  expect((await stored()).heroes[0].choices.tracking.mana).toBe(1)
})

test('retoma uma Conjuração crítica offline e gasta Mana uma única vez', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture('wizard')
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, battle: { ...save.battle, random: 15500 } }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  await page.locator('summary').filter({ hasText: 'Conjurar' }).click()
  await page.getByRole('combobox', { name: 'Entrega', exact: true }).selectOption('remote')
  await page.getByRole('combobox', { name: 'Dados adicionais', exact: true }).selectOption('1')
  await expect(page.getByText(/2d6 · 1 Mana · Dificuldade/)).toBeVisible()
  await page.getByRole('button', { name: 'Preparar Conjuração' }).click()
  const cast = page.getByRole('region', { name: 'Conjuração pendente' })
  await cast.getByRole('button', { name: 'Rolar Conjuração' }).click()
  await expect(cast.locator('.quick-dice-result-die')).toHaveText('20')
  await cast.getByRole('button', { name: 'Somar atributo ao dano' }).click()
  const before = await stored()
  await page.reload()
  await expect(cast.getByRole('button', { name: 'Aplicar Conjuração' })).toBeVisible()
  await expect(cast.locator('.quick-dice-result-die')).toHaveCount(3)
  expect(await stored()).toEqual(before)
  await page.screenshot({ path: info.outputPath('conjuracao-offline.png'), animations: 'disabled', fullPage: true })
  await cast.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  const applied = await stored()
  expect(applied.lastCast.mana).toBe(1)
  expect(applied.lastCast.damage[0].hpLost).toBeGreaterThan(0)
  const impact = page.locator('.league-impact-result')
  await expect(impact).toContainText('Dano rolado')
  await expect(impact).toContainText('Armadura −1')
  const starting = save.heroes[0].choices
  expect(applied.heroes[0].choices.tracking.mana).toBe(currentResources(deriveCharacter(starting), starting.tracking).mana! - 1)
  await page.reload()
  await expect(cast).toHaveCount(0)
  expect(await stored()).toEqual(applied)
})

test('preserva o cone antimagia e confirma uma Conjuração bloqueada offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture('wizard')
  const { encounter } = save.battle
  Object.assign(encounter.enemies[0], { profileId: 'floating-eye', name: 'Olho flutuante', hp: 1, maxHp: 1, armor: 0 })
  encounter.tokens[1].name = 'Olho flutuante'
  const battle = beginLeagueBattle(encounter, save.heroes, 15500)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const getBattle = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  const area = () => renderedCells(page.locator('.gm-grid'),'antimagic')
  await expect.poll(async () => (await area()).filter(point => point.x === 1 && point.y === 1)).toHaveLength(1)
  const setup = page.locator('.league-cast-setup')
  await setup.getByText('Conjurar', { exact: true }).click()
  await setup.getByRole('combobox', { name: 'Entrega', exact: true }).selectOption('remote')
  await setup.getByRole('combobox', { name: 'Dados adicionais', exact: true }).selectOption('1')
  await expect(setup).toContainText('1 Mana · Falha por antimagia')
  await setup.getByRole('button', { name: 'Preparar Conjuração' }).click()
  const cast = page.getByRole('region', { name: 'Conjuração pendente' })
  await expect(cast.getByRole('button', { name: 'Usar Sorte · 1' })).toBeDisabled()
  await cast.getByRole('button', { name: 'Rolar Conjuração' }).click()
  await page.reload()
  await expect.poll(async () => (await area()).filter(point => point.x === 1 && point.y === 1)).toHaveLength(1)
  await expect(cast.locator('.quick-dice-result-die')).toHaveText('20')
  await expect(cast.getByRole('button', { name: 'Ganhar 1 Sorte' })).toHaveCount(0)
  await page.screenshot({ path: info.outputPath('cone-antimagia.png'), animations: 'disabled', fullPage: true })
  await cast.getByRole('button', { name: 'Confirmar teste' }).click()
  await page.reload()
  await cast.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  await page.reload()
  await expect(page.getByText('Última Conjuração · 1 Mana · Falha por antimagia')).toBeVisible()
  const applied = await getBattle()
  expect(applied.heroes[0].choices.tracking).toMatchObject({ mana: 3, luck: 4 })
  expect(applied.encounter.enemies[0].hp).toBe(1)
  expect(applied.encounter.tokens[1].facing).toBe('west')
  expect(applied.encounter.acted.heroIds).toEqual([1])
})

test('retoma offline a ação de um inimigo que saiu da antimagia para conjurar', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture()
  const { encounter } = save.battle
  const [hero, marker] = encounter.tokens
  const beast = { ...encounter.enemies[0], profileId: 'hodag', name: 'Hodag' }
  const eye = { ...encounter.enemies[0], id: 9, profileId: 'floating-eye', name: 'Olho flutuante' }
  encounter.rows = 4
  encounter.enemies = [beast, eye]
  encounter.tokens = [{ ...hero, x: 4 }, { ...marker, name: beast.name, x: 3, speeds: { walk: 30 } },
    { ...marker, id: 3, enemyId: eye.id, name: eye.name, x: 1, facing: 'east' }]
  const battle = beginLeagueBattle(encounter, save.heroes, 1)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const cone = () => marks(page.locator('.gm-grid'),'antimagic')
  await cone().toContainEqual({x:3,y:1})
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  const defense = page.getByRole('region', { name: 'Resistência pendente' })
  await expect(defense).toContainText('Área destacada no mapa.')
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  const before = await stored()
  const moved = before.encounter.tokens.find((token: { enemyId?: number }) => token.enemyId === beast.id)
  expect(moved.movement.spent).toBeGreaterThan(0)
  expect(before.pending.exchange.queue[0]).toMatchObject({ action: 'creature-0', target: { id: 1 } })
  expect(before.pending.exchange.enemyId).toBe(beast.id)
  await page.reload()
  await expect(defense).toContainText('Área destacada no mapa.')
  await cone().not.toContainEqual({x:moved.x,y:moved.y})
  expect(await stored()).toEqual(before)
  await page.screenshot({ path: info.outputPath('inimigo-sai-antimagia.png'), animations: 'disabled', fullPage: true })
})

test('atravessa gelo suspenso e restaura a barreira quando o cone vira offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture('wizard')
  const [caster] = save.heroes
  caster.choices.spells = { ...caster.choices.spells, 'class-1': 'freeze' }
  const { encounter } = save.battle
  const [hero, eye] = encounter.tokens
  Object.assign(encounter.enemies[0], { profileId: 'floating-eye', name: 'Olho flutuante', conditions: ['dazed'] })
  encounter.tokens = [hero, { ...eye, x: 4, name: 'Olho flutuante' },
    { id: 8, name: 'Água', x: 2, y: 1, kind: 'object', terrain: 'water', color: 'blue', symbol: 'waves' },
    { id: 9, name: 'Gelo', x: 2, y: 1, kind: 'object', terrain: 'wall', color: 'blue', symbol: 'snowflake',
      spellIce: { hp: 2, untilRound: 1 } }]
  const battle = beginLeagueBattle(encounter, save.heroes, 1)!
  battle.encounter.tokens.find(({ id }) => id === 9)!.spellIce!.concentrated = true
  battle.focus = { 1: [{ spell: 'freeze', source: 0, targets: [], enemies: [], ice: [9], paidThrough: 1 }] }
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  const grid = page.locator('.gm-grid')
  const ice = grid.getByRole('button', { name: 'Gelo · 3, 2 · 2 PV' })
  await expect(grid).toBeVisible()
  await expect(ice).toHaveCount(0)
  await marks(grid,'movement').toContainEqual({x:2,y:1})
  await clickLeagueCell(grid, 2.5, 1.5)
  await page.reload()
  await expect(ice).toHaveCount(0)
  const inside = await stored()
  expect(inside.encounter.tokens[0]).toMatchObject({ x: 2, y: 1, movement: { spent: 10 } })
  expect(inside.encounter.tokens.at(-1)).toMatchObject({ id: 9, spellIce: { hp: 2, concentrated: true } })
  await clickLeagueCell(grid, 4.5, 3.5)
  await expect.poll(async () => (await stored()).encounter.tokens[0]).toMatchObject({ x: 4, y: 3 })
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  await page.reload()
  await expect(page.getByRole('region', { name: 'Resistência pendente' })).toContainText('Lia · Fortitude')
  await expect(ice).toBeVisible()
  const restored = await stored()
  expect(restored.encounter.tokens[1].facing).toBe('south')
  expect(restored.encounter.tokens.at(-1)).toEqual(inside.encounter.tokens.at(-1))
  expect(restored.focus).toEqual(inside.focus)
  await page.screenshot({ path: info.outputPath('gelo-fora-antimagia.png'), animations: 'disabled', fullPage: true })
})

test('avança as chamas mágicas suspensas e permite abafá-las ao sair da antimagia offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture()
  const [hero] = save.heroes
  hero.choices.tracking = { ...hero.choices.tracking, conditions: [{ id: 'burning', note: '' }] }
  const { encounter } = save.battle
  Object.assign(encounter.enemies[0], { profileId: 'floating-eye', name: 'Olho flutuante' })
  const battle = beginLeagueBattle(encounter, save.heroes, 1, [], true)!
  battle.effects[hero.id] = [{ id: 1, name: '', condition: 'burning', timing: 'turn-start', die: 6, endsCondition: true, burnSource: 1, burnCaster: true }]
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const roster = page.getByRole('list', { name: 'PV dos heróis' })
  const douse = page.getByRole('button', { name: 'Abafar chamas', exact: true })
  await expect(roster).toContainText('Chamas mágicas suspensas')
  await expect(douse).toHaveCount(0)
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  await page.reload()
  await expect(roster).toContainText('Chamas mágicas suspensas')
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  expect((await stored()).effects['1']).toMatchObject([{ die: 4, lastRoll: 1 }])
  expect((await stored()).heroes[0].choices.tracking.hp).toBe(4)
  await page.screenshot({ path: info.outputPath('chamas-magicas-suspensas.png'), animations: 'disabled', fullPage: true })
  const grid = page.locator('.gm-grid')
  await clickLeagueCell(grid, 2.5, 2.5)
  await expect(roster).toContainText('Em Chamas')
  await douse.click()
  await page.reload()
  await expect(roster).not.toContainText('Em Chamas')
  expect((await stored()).effects['1']).toEqual([])
  expect((await stored()).encounter.acted.heroIds).toEqual([1])
})

test('mantém a área de um Cubo no mapa ao retomar a Conjuração offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture('wizard')
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, battle: { ...save.battle, random: 15500 } }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  const map = page.getByRole('region', { name: 'Mapa', exact: true })
  const area = () => marks(map,'spell-target')
  await page.locator('summary').filter({ hasText: 'Conjurar' }).click()
  await page.getByRole('combobox', { name: 'Entrega', exact: true }).selectOption('cube')
  await expect(page.getByText(/Selecione uma célula no mapa/)).toBeVisible()
  await map.getByRole('button', { name: /Sentinela/ }).click()
  await area().toEqual([{x:2,y:1}])
  await expect(page.getByText(/1d6 · 1 Mana · Dificuldade/)).toBeVisible()
  await page.getByRole('button', { name: 'Preparar Conjuração' }).click()
  const cast = page.getByRole('region', { name: 'Conjuração pendente' })
  await cast.getByRole('button', { name: 'Rolar Conjuração' }).click()
  await expect(cast.locator('.quick-dice-result-die')).toHaveText('20')
  await cast.getByRole('button', { name: 'Somar atributo ao dano' }).click()
  const before = await stored()
  await page.reload()
  await expect(cast.getByRole('button', { name: 'Aplicar Conjuração' })).toBeVisible()
  await area().toEqual([{x:2,y:1}])
  expect(await stored()).toEqual(before)
  await page.screenshot({ path: info.outputPath('area-offline.png'), animations: 'disabled', fullPage: true })
  await cast.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  const applied = await stored()
  expect(applied.lastCast.mana).toBe(1)
  expect(applied.lastCast.damage).toEqual([{ target: 4, hpLost: 7 }])
  expect(applied.encounter.enemies[0].hp).toBeLessThan(12)
  const starting = save.heroes[0].choices
  expect(applied.heroes[0].choices.tracking.mana).toBe(currentResources(deriveCharacter(starting), starting.tracking).mana! - 1)
  await page.reload()
  await area().toHaveLength(0)
  expect(await stored()).toEqual(applied)
})

test('retoma uma Defesa com escudo offline e aplica a redução uma vez', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture()
  const [hero] = save.heroes
  hero.choices = { ...hero.choices, purchases: [{ id: 'shield', quantity: 1 }],
    weapons: [{ item: 'shield', copy: 1, grip: '1h', hand: 'left' }] }
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, battle: { ...save.battle, heroes: [hero], random: 15500 } }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  const defense = page.getByRole('region', { name: 'Resistência pendente' })
  await defense.getByRole('combobox', { name: 'Como se defender' }).selectOption({ label: 'Escudo' })
  await defense.getByRole('button', { name: 'Rolar Defesa' }).click()
  await expect(defense.locator('.quick-dice-result-die')).toHaveText('20')
  await page.reload()
  await expect(defense.locator('.quick-dice-result-die')).toHaveText('20')
  await defense.getByRole('button', { name: 'Somar atributo à redução' }).click()
  await expect(defense.getByText('Redução pela arma · 8')).toBeVisible()
  const before = await stored()
  await page.reload()
  await expect(defense.getByText('Redução pela arma · 8')).toBeVisible()
  expect(await stored()).toEqual(before)
  await defense.screenshot({ path: info.outputPath('defesa-escudo-offline.png'), animations: 'disabled' })
  await defense.getByRole('button', { name: 'Aplicar ataque' }).click()
  const result = await stored()
  expect(result.lastDefense.receipt).toMatchObject({ defense: 'guard', confirmedOutcome: 'critical', confirmedDamage: 0, reduction: 8 })
  await page.reload()
  await expect(page.getByRole('status').filter({ hasText: 'Rodada 2 · Turno dos heróis' })).toBeVisible()
  expect(await stored()).toEqual(result)
})

test('mantém a rendição após perder Moral e recarregar offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture('wizard')
  save.battle.encounter.enemies[0].morale = 6
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, battle: { ...save.battle, random: 15500 } }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  await page.locator('summary').filter({ hasText: 'Conjurar' }).click()
  await page.getByRole('combobox', { name: 'Entrega', exact: true }).selectOption('remote')
  await page.getByRole('button', { name: 'Preparar Conjuração' }).click()
  const cast = page.getByRole('region', { name: 'Conjuração pendente' })
  await cast.getByRole('button', { name: 'Rolar Conjuração' }).click()
  await cast.getByRole('button', { name: 'Somar atributo ao dano' }).click()
  await cast.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  const victory = page.getByRole('status').filter({ hasText: 'Rodada 1 · Vitória' })
  const log = page.getByRole('list', { name: 'Moral dos inimigos' })
  await expect(victory).toBeVisible()
  await expect(log).toContainText('Rendição · Sentinela #4')
  await expect(log).toContainText('Abaixo da metade dos PV')
  const result = await stored()
  expect(result.surrendered).toEqual([4])
  expect(result.encounter.enemies[0].hp).toBe(5)
  expect(result.encounter.moraleRecords[0]).toMatchObject({ checked: ['half-hp-4'], last: { roll: 10, target: 6, passed: false } })
  await page.reload()
  await expect(victory).toBeVisible()
  await expect(log).toContainText('Rendição · Sentinela #4')
  await expect(log).toContainText('Abaixo da metade dos PV')
  await expect(page.getByRole('button', { name: 'Encerrar turno dos heróis' })).toHaveCount(0)
  expect(await stored()).toEqual(result)
  await page.screenshot({ path: info.outputPath('rendicao-offline.png'), animations: 'disabled', fullPage: true })
})

test('volta do combate à estrada e recebe o XP do teste com Desvantagem em Llerirell', async ({ page }, info) => {
  const save = savedCombatFixture('wizard')
  save.battle.encounter.enemies[0].hp = 5
  const [hero] = save.heroes
  hero.choices.tracking = { ...hero.choices.tracking, conditions: [{ id: 'confused', note: '' }] }
  const xp = hero.choices.progress!.xp
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, expedition: { startedAt: 0, marks: [] }, road: { random: 2690, weather: {} },
    battle: { ...save.battle, random: 15500 } }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  const leave = page.getByRole('button', { name: 'Voltar ao exterior' })
  await expect(leave).toHaveCount(0)
  await page.locator('summary').filter({ hasText: 'Conjurar' }).click()
  await page.getByRole('combobox', { name: 'Entrega', exact: true }).selectOption('remote')
  await page.getByRole('combobox', { name: 'Dados adicionais', exact: true }).selectOption('1')
  await page.getByRole('button', { name: 'Preparar Conjuração' }).click()
  const cast = page.getByRole('region', { name: 'Conjuração pendente' })
  await cast.getByRole('button', { name: 'Rolar Conjuração' }).click()
  await cast.getByRole('button', { name: 'Somar atributo ao dano' }).click()
  await cast.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  await expect(leave).toBeVisible()
  const victory = await stored()
  expect(victory.battle.checkMarks).toEqual(['hindered'])
  expect(victory.battle.lastCast.mana).toBe(1)
  await page.reload()
  await leave.click()
  await expect(page.getByRole('heading', { name: 'Exterior das ruínas' })).toBeVisible()
  const exterior = await stored()
  expect(exterior.battle).toBeUndefined()
  expect(exterior.lastEncounter).toEqual(victory.battle.encounter)
  expect(exterior.heroes).toEqual(victory.heroes)
  expect(exterior.expedition.marks).toEqual(['hindered'])
  expect(exterior.heroes[0].choices.progress.xp).toBe(xp)
  await page.reload()
  await page.getByRole('button', { name: 'Voltar a Llerirell' }).click()
  await selectChoice(page.getByRole('combobox', { name: 'Ritmo' }), 'fast')
  await page.getByRole('button', { name: 'Viajar por uma Jornada' }).click()
  await expect(page.getByRole('heading', { name: 'Llerirell', exact: true })).toBeVisible()
  await page.getByText('Última expedição · +1 XP por herói').click()
  await expect(page.getByText('Passou num teste com Desvantagem · +1 XP')).toBeVisible()
  await page.getByRole('region', { name: 'Llerirell', exact: true })
    .screenshot({ path: info.outputPath('xp-combate.png'), animations: 'disabled' })
  const town = await stored()
  expect(town.heroes[0].choices.progress.xp).toBe(xp + 1)
  expect(town.lastEncounter).toEqual(victory.battle.encounter)
  await page.reload()
  await expect(page.getByText('Última expedição · +1 XP por herói')).toBeVisible()
  expect(await stored()).toEqual(town)
})

test('preserva a retirada pela saída e permite voltar ao exterior offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture()
  const { encounter } = save.battle
  encounter.tokens[1].x = 6
  Object.assign(encounter.tokens[2], { y: 0, height: encounter.rows })
  encounter.tokens.push({ id: 5, name: 'Saída', x: 0, y: 0, kind: 'object', color: 'ink', symbol: 'flag', mapRole: 'start' })
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  await expect(page.getByRole('button', { name: /Rota de retirada/ }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Recuar em grupo' })).toBeEnabled()
  await page.getByRole('button', { name: 'Recuar em grupo' }).click()
  const withdrawn = page.getByRole('status').filter({ hasText: 'Rodada 1 · Retirada concluída' })
  await expect(withdrawn).toBeVisible()
  const after = await stored()
  expect(after.battle.withdrawal).toEqual({ exit: 5, round: 1, pursued: false })
  expect(after.battle.encounter.enemies[0].hp).toBe(12)
  await page.reload()
  await expect(withdrawn).toBeVisible()
  expect(await stored()).toEqual(after)
  await page.screenshot({ path: info.outputPath('retirada-offline.png'), animations: 'disabled', fullPage: true })
  await page.getByRole('button', { name: 'Voltar ao exterior' }).click()
  await expect(page.getByRole('heading', { name: 'Exterior das ruínas' })).toBeVisible()
  const outside = await stored()
  expect(outside.battle).toBeUndefined()
  expect(outside.lastEncounter).toEqual(after.battle.encounter)
  expect(outside.heroes).toEqual(after.heroes)
})

test('distingue a escada da entrada válida para retirada antes de mover', async ({ page }) => {
  const save = savedCombatFixture()
  const { encounter } = save.battle
  encounter.tokens[1].x = 7
  encounter.tokens.push(
    { id: 5, name: 'Entrada', x: 3, y: 0, kind: 'object', color: 'ink', symbol: 'door', door: 'open', mapRole: 'start' },
    { id: 6, name: 'Escada para o exterior', x: 1, y: 2, kind: 'object', color: 'ink', symbol: 'door', door: 'open', mapRole: 'opening' })
  await page.addInitScript((initial) => localStorage.setItem('vagabond-ruinous-league', initial), JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await page.locator('.gm-grid').getByRole('button', { name: /^Escada para o exterior ·/ }).click()
  await expect(page.getByText('Esta passagem não serve para recuar neste combate.')).toBeVisible()
  const leave = page.getByRole('button', { name: 'Recuar em grupo' })
  await expect(leave).toBeDisabled()
  await page.getByRole('button', { name: 'Rota de retirada · 4, 1' }).click()
  await page.getByRole('button', { name: 'Mover até a porta' }).click()
  await expect(leave).toBeEnabled()
})

test('explica por que a Fúria impede a retirada do trio junto à porta', async ({ page }) => {
  await page.setViewportSize({ width: 1060, height: 720 })
  const save = savedCombatFixture()
  const choices = { ...advancedPlayClass('barbarian', 1), name: 'Bento' }
  const heroes = [{ id: 1, choices: { ...choices, tracking: { ...choices.tracking, conditions: [{ id: 'berserk' as const, note: 'rage' }] } } },
    ...leagueReferenceParty().slice(1, 3).map((other, i) => ({ id: i + 2, choices: other }))]
  const { encounter } = save.battle
  encounter.heroIds = heroes.map(({ id }) => id)
  encounter.tokens[0].name = 'Bento'
  encounter.tokens[1].x = 7
  encounter.tokens.push(
    { id: 5, name: 'Entrada', x: 0, y: 1, kind: 'object', color: 'ink', symbol: 'door', door: 'open', mapRole: 'start' },
    { ...encounter.tokens[0], id: 6, heroId: 2, name: 'Iara', y: 2 },
    { ...encounter.tokens[0], id: 7, heroId: 3, name: 'Nilo', y: 0 })
  const battle = beginLeagueBattle(encounter, heroes, 21)!
  await page.addInitScript(raw => localStorage.setItem('vagabond-ruinous-league', raw), JSON.stringify({ ...save, heroes, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await page.getByRole('button', { name: /Rota de retirada/ }).click()
  const withdraw = page.getByRole('button', { name: 'Recuar em grupo' })
  await expect(withdraw).toBeDisabled()
  await expect(withdraw).toHaveAccessibleDescription(/Bento · Em Fúria, não pode recuar/)
  await expect(page.getByText(/Termine o turno sem ter atacado/)).toBeInViewport()
})

test('retoma uma perseguição offline e mantém o grupo em combate na rodada seguinte', async ({ page }) => {
  const save = savedCombatFixture()
  save.battle.encounter.tokens.push({ id: 5, name: 'Saída', x: 0, y: 0, kind: 'object', color: 'ink', symbol: 'flag', mapRole: 'start' })
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, battle: { ...save.battle, random: 15500 } }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const pursuit = page.getByText('Os inimigos estão perseguindo o grupo.')
  const leave = page.getByRole('button', { name: 'Voltar ao exterior' })
  await page.getByRole('button', { name: 'Recuar em grupo' }).click()
  await expect(pursuit).toBeVisible()
  await expect(leave).toHaveCount(0)
  await page.reload()
  await expect(pursuit).toBeVisible()
  const defense = page.getByRole('region', { name: 'Resistência pendente' })
  await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
  await defense.getByRole('button', { name: 'Ganhar 1 Sorte' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Rodada 2 · Turno dos heróis' })).toBeVisible()
  await expect(page.getByText('A perseguição impediu a retirada.')).toBeVisible()
  await expect(page.getByRole('button', { name: /Rota de retirada/ }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Recuar em grupo' })).toBeEnabled()
  await expect(leave).toHaveCount(0)
})

test('substitui feitiço removido antes de validar o grupo offline', async ({ page }) => {
  const estado = { ...advancedPlayClass('wizard', 1), name: 'Siena' }
  estado.spells['class-1'] = 'control'
  const buffer = Buffer.from(JSON.stringify({ schemaVersion: 2, rulesetVersion: 'Vagabond Core Rulebook v3 Alpha 5', estado }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Importar ficha', exact: true }).click()
  await page.getByLabel('Arquivo JSON da ficha').setInputFiles({ name: 'siena.json', mimeType: 'application/json', buffer })
  await page.getByRole('button', { name: 'Confirmar importação' }).click()
  const repair = page.getByRole('dialog', { name: /Substituir escolhas removidas/i })
  await expect(repair).toContainText('Control')
  await chooseCatalog(page, 'repair-spell-class-1', 'burn')
  await repair.getByRole('button', { name: 'Aplicar e importar' }).click()
  const name = page.getByRole('list', { name: 'Heróis do grupo' }).getByRole('heading', { name: 'Siena' })
  await expect(name).toBeVisible()
  await page.reload()
  await expect(name).toBeVisible()
})

test('troca preparo por Defesa e retoma a arma offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture()
  const hero = save.heroes[0]
  hero.choices.purchases = [{ id: 'longsword', quantity: 1 }]
  hero.choices.weapons = [{ item: 'longsword', copy: 1, grip: '1h', hand: 'left' }]
  const battle = beginLeagueBattle(save.battle.encounter, [hero], 15500)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Preparar Movimento', exact: true }).click()
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  await page.getByRole('button', { name: 'Trocar preparo por Defesa' }).click()
  await page.reload()
  const pending = page.getByRole('region', { name: 'Resistência pendente' })
  await pending.getByRole('combobox', { name: 'Como se defender' }).selectOption('longsword-1')
  await pending.screenshot({ path: info.outputPath('preparo.png'), animations: 'disabled' })
  await pending.getByRole('button', { name: 'Rolar Defesa' }).click()
  await page.reload()
  await pending.getByRole('button', { name: 'Somar atributo à redução' }).click()
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  expect(stored.heldDefense).toBeUndefined()
})

test('interrompe o ataque inimigo com uma Ação preparada após recarregar offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture()
  Object.assign(save.battle.encounter.enemies[0], { hp: 1, profileId: 'bat-giant' })
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, battle: { ...save.battle, random: 15500 } }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const hero = page.getByRole('region', { name: 'Ações do herói' })
  const grid = page.locator('.gm-grid')
  await expect(grid).toBeVisible()
  const origin = (await grid.boundingBox())!.y
  await hero.getByRole('button', { name: 'Preparar Ação', exact: true }).click()
  await expect(hero.getByRole('button', { name: 'Atacar', exact: true })).toBeDisabled()
  const finish = page.getByRole('button', { name: 'Encerrar turno dos heróis', exact: true })
  await expect(finish).toBeInViewport({ ratio: 1 })
  expect((await grid.boundingBox())!.y).toBeCloseTo(origin, 0)
  await finish.click()
  await expect(hero.getByRole('heading', { name: 'Ação preparada · Lia' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: /Continuar.*Ação preparada.*Salvo localmente/ })).toBeInViewport()
  await expect(hero.getByRole('heading', { name: 'Ação preparada · Lia' })).toBeVisible()
  await expect(hero.getByRole('button', { name: 'Continuar turno inimigo' })).toBeInViewport({ ratio: 1 })
  await hero.screenshot({ path: info.outputPath('acao-preparada.png'), animations: 'disabled' })
  await expect(hero.getByRole('button', { name: 'Atacar', exact: true })).toBeEnabled()
  await hero.getByRole('button', { name: 'Atacar', exact: true }).click()
  const attack = page.getByRole('region', { name: 'Ataque pendente' })
  await attack.getByRole('button', { name: 'Rolar ataque' }).click()
  await attack.getByRole('button', { name: 'Somar atributo ao dano' }).click()
  await expect(attack.getByRole('button', { name: 'Aplicar resultado' })).toHaveCount(0)
  await expect(page.getByRole('status').filter({ hasText: 'Rodada 1 · Vitória' })).toBeVisible()
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  expect(stored.holds).toEqual([])
  expect(stored.lastDefense).toBeUndefined()
})

test('retoma um Movimento preparado e reavalia o alcance do inimigo', async ({ page }) => {
  const save = savedCombatFixture()
  Object.assign(save.battle.encounter.enemies[0], { profileId: 'bat-giant' })
  save.battle.encounter.tokens[1].speeds = { fly: 0, walk: 0 }
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const hero = page.getByRole('region', { name: 'Ações do herói' })
  await hero.getByRole('button', { name: 'Preparar Movimento', exact: true }).click()
  await hero.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  await expect(hero.getByRole('heading', { name: 'Movimento preparado · Lia' })).toBeVisible()
  const grid = page.locator('.gm-grid')
  await clickLeagueCell(grid, 1.5, 3.5)
  await expect(page.getByRole('button', { name: /Lia · 2, 4/ })).toBeVisible()
  await page.reload()
  await expect(hero.getByRole('heading', { name: 'Movimento preparado · Lia' })).toBeVisible()
  await hero.getByRole('button', { name: 'Continuar turno inimigo' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Rodada 2 · Turno dos heróis' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Resistência pendente' })).toHaveCount(0)
})

test('retoma a Detecção offline e aplica a surpresa individualmente', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture()
  const { encounter } = save.battle
  const other = { id: 2, choices: { ...advancedPlayClass('wizard', 1), name: 'Iara' } }
  const heroes = [...save.heroes, other]
  encounter.heroIds.push(other.id)
  encounter.tokens.push({ id: 5, heroId: other.id, name: 'Iara', x: 1, y: 2, kind: 'hero', color: 'blue', symbol: 'initials' })
  const battle = beginLeagueBattle(encounter, heroes, 62, [1, 2])!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, heroes, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const test = page.getByRole('region', { name: 'Teste de surpresa' })
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  await expect(test.getByRole('heading', { name: 'Lia' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Encerrar turno dos heróis' })).toHaveCount(0)
  await test.getByRole('button', { name: 'Rolar Detecção' }).click()
  await expect(test.locator('.quick-dice-result-die')).toHaveText('1')
  const before = await stored()
  await page.reload()
  await expect(test.locator('.quick-dice-result-die')).toHaveText('1')
  expect(await stored()).toEqual(before)
  await test.screenshot({ path: info.outputPath('surpresa-offline.png'), animations: 'disabled' })
  await test.getByRole('button', { name: 'Confirmar Detecção', exact: true }).click()
  await expect(test.getByRole('heading', { name: 'Iara' })).toBeVisible()
  await test.getByRole('button', { name: 'Rolar Detecção' }).click()
  await expect(test.locator('.quick-dice-result-die')).toHaveText('20')
  await test.getByRole('button', { name: 'Confirmar e ganhar 1 Sorte' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Rodada 1 · Turno dos heróis' })).toBeVisible()
  await expect(page.getByRole('listitem').filter({ has: page.getByRole('button', { name: 'Selecionar Lia' }) })).toContainText('Perdeu o primeiro turno')
  const hero = page.getByRole('region', { name: 'Ações do herói' })
  await expect(hero.getByRole('combobox', { name: 'Herói', exact: true })).toHaveValue('2')
  await hero.getByRole('combobox', { name: 'Herói', exact: true }).selectOption('1')
  await expect(hero.getByRole('button', { name: 'Atacar', exact: true })).toBeDisabled()
  const result = await stored()
  expect(result.missedFirstTurn).toEqual([1])
  expect(result.heroes.map(({ choices }: { choices: { tracking: { luck: number } } }) => choices.tracking.luck)).toEqual([4, 5])
  await page.reload()
  await expect(page.getByRole('listitem').filter({ has: page.getByRole('button', { name: 'Selecionar Lia' }) })).toContainText('Perdeu o primeiro turno')
  expect(await stored()).toEqual(result)
})

test('preserva os golpes anteriores e aplica o acerto automático de um combo offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture()
  Object.assign(save.battle.encounter.enemies[0], { profileId: 'bear', name: 'Urso' })
  save.battle.encounter.tokens[1].name = 'Urso'
  const [hero] = save.heroes
  hero.choices = { ...hero.choices, armor: 'light-armor', purchases: [{ id: 'light-armor', quantity: 1 }] }
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, battle: { ...save.battle, random: 15 } }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  const defense = page.getByRole('region', { name: 'Resistência pendente' })
  const roll = defense.getByRole('button', { name: 'Rolar Resistência' })
  const apply = defense.getByRole('button', { name: 'Aplicar ataque' })
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  await roll.click()
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  const first = await stored()
  expect(first.pending.exchange.combo.firstHit).toBe(true)
  await page.reload()
  await expect(roll).toBeVisible()
  expect(await stored()).toEqual(first)
  await roll.click()
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  const automatic = defense.getByText('Acerto automático após os golpes anteriores.')
  await expect(automatic).toBeVisible()
  await expect(roll).toHaveCount(0)
  const before = await stored()
  await page.reload()
  await expect(automatic).toBeVisible()
  expect(await stored()).toEqual(before)
  await defense.screenshot({ path: info.outputPath('combo-offline.png'), animations: 'disabled' })
  await apply.click()
  const result = await stored()
  expect(result.lastDefense.receipt).toMatchObject({ action: 'creature-2', confirmedOutcome: 'fail' })
  expect(result.pending).toBeUndefined()
  await page.reload()
  await expect(defense).toHaveCount(0)
  expect(await stored()).toEqual(result)
})

test('preserva a área inimiga e o dano compartilhado entre Resistências offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture()
  const { encounter } = save.battle
  Object.assign(encounter.enemies[0], { profileId: 'mage-shock', name: 'Mago' })
  Object.assign(encounter.tokens[1], { x: 3, name: 'Mago' })
  const other = { id: 2, choices: { ...advancedPlayClass('wizard', 1), name: 'Iara' } }
  const heroes = [...save.heroes, other]
  encounter.heroIds.push(other.id)
  encounter.tokens.push({ id: 5, heroId: other.id, name: 'Iara', x: 0, y: 1, kind: 'hero', color: 'blue', symbol: 'initials' })
  const battle = beginLeagueBattle(encounter, heroes, 202)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, heroes, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  const defense = page.getByRole('region', { name: 'Resistência pendente' })
  const area = () => renderedCells(page.getByRole('region', { name: 'Mapa', exact: true }),'enemy-area')
  await expect(defense).toContainText('Lia · Reflexo')
  await expect.poll(area).not.toHaveLength(0)
  const firstCount = (await area()).length
  await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  const first = await stored()
  expect(first.heroes[0].fallen).toBe(true)
  await page.reload()
  await expect(defense).toContainText('Iara · Reflexo')
  await expect.poll(area).toHaveLength(firstCount)
  expect(await stored()).toEqual(first)
  await page.screenshot({ path: info.outputPath('area-inimiga-offline.png'), animations: 'disabled', fullPage: true })
  await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  const result = await stored()
  expect(result.phase).toBe('defeat')
  expect(result.lastDefense.damage).toEqual(first.lastDefense.damage)
  expect(result.encounter.enemies[0].dailyUses).toEqual([{ action: 'creature-0', spent: 1 }])
})

test('mantém a Resistência escolhida para um ataque em área após recarregar offline', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture('wizard')
  Object.assign(save.battle.encounter.enemies[0], { profileId: 'hodag', name: 'Hodag' })
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  const defense = page.getByRole('region', { name: 'Resistência pendente' })
  const saves = defense.getByLabel('Escolha a Resistência')
  const roll = defense.getByRole('button', { name: 'Rolar Resistência' })
  await expect(saves.getByRole('option', { name: /^Reflexo/ })).toHaveCount(1)
  await expect(roll).toHaveCount(0)
  await saves.selectOption('fortitude')
  await expect(defense).toContainText('Lia · Fortitude')
  await page.reload()
  await expect(saves).toHaveValue('fortitude')
  await roll.click()
  await page.reload()
  await expect(defense).toContainText('Lia · Fortitude')
  await expect(saves).toHaveCount(0)
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  await expect(defense).toHaveCount(0)
})

test('retoma offline um combo inimigo e ativa o cone após o golpe direto', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture('wizard')
  const { encounter } = save.battle
  const first = save.heroes[0]
  first.choices.tracking = { ...first.choices.tracking, hp: 1 }
  const other = { id: 2, choices: { ...advancedPlayClass('vanguard', 1), name: 'Iara' } }
  const heroes = [first, other]
  Object.assign(encounter.enemies[0], { profileId: 'dragon-turtle', name: 'Tartaruga-dragão' })
  encounter.heroIds.push(other.id)
  encounter.tokens.push({ id: 5, heroId: other.id, name: 'Iara', x: 0, y: 1, kind: 'hero', color: 'blue', symbol: 'initials' })
  const battle = beginLeagueBattle(encounter, heroes, 1)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, heroes, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  const defense = page.getByRole('region', { name: 'Resistência pendente' })
  const area = () => marks(page.getByRole('region', { name: 'Mapa', exact: true }),'enemy-area')
  await page.reload()
  await expect(defense).toContainText('Garra')
  await area().toHaveLength(0)
  await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  await expect(defense).toContainText('Sopro de Vapor')
  await defense.getByRole('combobox', { name: 'Escolha a Resistência' }).selectOption('reflex')
  await page.reload()
  await expect(defense).toContainText('Iara · Reflexo')
  await area().not.toHaveLength(0)
  const pending = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  expect(pending.heroes[0].fallen).toBe(true)
  expect(pending.pending.exchange.queue.map(({ action }: { action: string }) => action)).toEqual(['creature-1'])
})

test('mantém a Fadiga inimiga e o dado compartilhado ao recarregar offline', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture('wizard')
  const { encounter } = save.battle
  const first = save.heroes[0]
  first.choices.tracking = { ...first.choices.tracking, fatigue: 4 }
  const other = { id: 2, choices: { ...advancedPlayClass('wizard', 1), name: 'Iara' } }
  const heroes = [first, other]
  Object.assign(encounter.enemies[0], { profileId: 'golem-iron', name: 'Golem' })
  encounter.heroIds.push(other.id)
  encounter.tokens.push({ id: 5, heroId: other.id, name: 'Iara', x: 1, y: 2, kind: 'hero', color: 'blue', symbol: 'initials' })
  const battle = beginLeagueBattle(encounter, heroes, 1)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, heroes, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  const defense = page.getByRole('region', { name: 'Resistência pendente' })
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  await expect(defense).toContainText('Lia · Fortitude')
  await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  const after = await stored()
  expect(after.heroes[0]).toMatchObject({ fallen: true, choices: { tracking: { fatigue: 5, hp: 0 } } })
  expect(after.lastDefense).toMatchObject({ fatigue: 1, receipt: { confirmedDamage: 0 } })
  expect(after.lastDefense.fatigueRoll).toBeTruthy()
  await page.reload()
  await expect(defense).toContainText('Iara · Fortitude')
  await expect(page.getByText('Última defesa · 1 de Fadiga')).toBeVisible()
  await expect(page.getByRole('list', { name: 'PV dos heróis' }).getByRole('listitem').filter({ has: page.getByRole('button', { name: 'Selecionar Lia' }) })).toContainText('Fadiga 5')
  expect((await stored()).pending.exchange.area.fatigueRoll).toEqual(after.lastDefense.fatigueRoll)
})

test('mantém o dano das chamas ao recarregar e gasta uma Ação para abafá-las offline', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture()
  Object.assign(save.battle.encounter.enemies[0], { profileId: 'mage-fire', name: 'Mago' })
  save.battle.random = 16384
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  const defense = page.getByRole('region', { name: 'Resistência pendente' })
  await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  const burned = await stored()
  expect(burned.lastBurn).toEqual({ round: 2, hits: [{ hero: 1, damage: 1 }] })
  await page.reload()
  await expect(page.getByText('Dano das chamas · Lia −1 PV')).toBeVisible()
  await expect(page.getByRole('list', { name: 'PV dos heróis' }).getByRole('listitem').filter({ has: page.getByRole('button', { name: 'Selecionar Lia' }) })).toContainText('Em Chamas')
  expect(await stored()).toEqual(burned)
  await page.getByRole('button', { name: 'Abafar chamas', exact: true }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Abafar chamas', exact: true })).toHaveCount(0)
  const doused = await stored()
  expect(doused.effects[1]).toEqual([])
  expect(doused.encounter.acted.heroIds).toEqual([1])
  expect(doused.heroes[0].choices.tracking.hp).toBe(burned.heroes[0].choices.tracking.hp)
})

test('preserva o dano periódico de Enjoado ao recarregar offline', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture()
  Object.assign(save.battle.encounter.enemies[0], { profileId: 'triffid', name: 'Trífide' })
  save.battle.random = 4
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  const defense = page.getByRole('region', { name: 'Resistência pendente' })
  await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  const ticked = await stored()
  expect(ticked.lastSickness).toEqual({ round: 2, hits: [{ hero: 1, damage: 2 }] })
  expect(ticked.effects[1]).toMatchObject([{ condition: 'sickened', die: 4, sicknessDamage: { untilRoll: 1 } }])
  await page.reload()
  await expect(page.getByText('Dano por enjoo · Lia −2 PV')).toBeVisible()
  await expect(page.getByRole('list', { name: 'PV dos heróis' }).getByRole('listitem').filter({ has: page.getByRole('button', { name: 'Selecionar Lia' }) })).toContainText('Enjoado')
  expect(await stored()).toEqual(ticked)
})

for (const activity of ['viagem', 'descanso'] as const) {
  test(`continua o dano de Enjoado durante ${activity} e preserva a queda offline`, async ({ page }) => {
    const choices = { ...advancedPlayClass('vanguard', 1), name: 'Lia' }
    choices.tracking = { ...choices.tracking, hp: 1, currency: 900, conditions: [{ id: 'sickened', note: '' }] }
    const initial = { version: 1, elapsedShifts: 1, distanceFromTown: 0, sicknessRandom: 1, heroes: [{ id: 1, choices,
      sickness: { id: 1, name: '', condition: 'sickened', timing: 'round', endsCondition: true, die: 4,
        sicknessDamage: { interval: 6, untilRoll: 6 } } }] }
    await page.addInitScript((save) => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', save)
    }, JSON.stringify(initial))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    await expect(page.getByRole('list', { name: 'Heróis do grupo' })).toContainText('Enjoado')
    const dialog = page.getByRole('dialog')
    if (activity === 'viagem') {
      await page.getByRole('button', { name: 'Rumo às ruínas' }).click()
      await expect(dialog.getByText('O dano por enjoo continua durante a viagem.', { exact: false })).toBeVisible()
      await dialog.getByRole('button', { name: 'Viajar por uma Jornada' }).click()
    } else {
      await page.getByRole('button', { name: 'Descansar', exact: true }).click()
      await expect(dialog.getByText('Morreu durante o descanso.', { exact: false })).toBeVisible()
      await dialog.getByRole('button', { name: 'Pagar e descansar' }).click()
    }
    const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
    const after = await stored()
    expect(after).toMatchObject({ elapsedShifts: 2, distanceFromTown: 0, heroes: [{ fallen: true, choices: { tracking: { hp: 0 } } }],
      lastSickness: { shift: 2, hits: [{ hero: 1, name: 'Lia', damage: 1, fallen: true }] } })
    expect(after.road?.pending).toBeUndefined()
    await page.reload()
    await expect(page.getByText('Dano por enjoo · Lia −1 PV · morreu')).toBeVisible()
    expect(await stored()).toEqual(after)
  })
}

test('bebe Antitoxina em combate e salva a remoção do veneno e a Ação gasta offline', async ({ page }) => {
  const save = savedCombatFixture()
  const choices = save.heroes[0].choices
  choices.purchases = [...choices.purchases ?? [], { id: 'antitoxin', quantity: 1 }]
  Object.assign(save.battle.encounter.enemies[0], { profileId: 'snake-pit-viper', name: 'Víbora' })
  save.battle.random = 141
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const defense = page.getByRole('region', { name: 'Resistência pendente' })
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  await expect(defense).toContainText('Lia · Fortitude')
  await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  const button = page.getByRole('button', { name: 'Beber Antitoxina' })
  await page.reload()
  await expect(button).toBeEnabled()
  await button.click()
  await page.reload()
  await expect(button).toHaveCount(0)
  const treated = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  expect(treated.effects[1]).toEqual([])
  expect(treated.encounter.acted.heroIds).toEqual([1])
  expect(deriveCharacter(treated.heroes[0].choices).gear.lines.find(({ item }) => item.id === 'antitoxin')?.carried ?? 0).toBe(0)
})

test('remove o veneno fora de combate sem retirar outro enjoo nem avançar a Jornada', async ({ page }) => {
  const choices = { ...advancedPlayClass('vanguard', 1), name: 'Lia', purchases: [{ id: 'antitoxin', quantity: 2 }] }
  choices.tracking = { ...choices.tracking, conditions: [{ id: 'sickened', note: '' }] }
  const effect = { id: 1, name: '', condition: 'sickened', timing: 'round', endsCondition: true, die: 4,
    sicknessDamage: { interval: 1, untilRoll: 1 } }
  const venom = { ...effect, id: 2, die: 6, sicknessDamage: { interval: 6, untilRoll: 4, poison: true } }
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ version: 1, elapsedShifts: 2, distanceFromTown: 2, heroes: [{ id: 1, choices, sickness: [effect, venom] }] }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Beber Antitoxina' }).click()
  await page.reload()
  await expect(page.getByRole('list', { name: 'Heróis do grupo' })).toContainText('Enjoado')
  await expect(page.getByRole('button', { name: 'Beber Antitoxina' })).toHaveCount(0)
  const treated = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  expect(treated.elapsedShifts).toBe(2)
  expect(treated.heroes[0].sickness).toEqual([effect])
  expect(deriveCharacter(treated.heroes[0].choices).gear.lines.find(({ item }) => item.id === 'antitoxin')?.carried).toBe(1)
})

test('Invulnerabilidade · protege após recarregar e impede uma segunda dose até o amanhecer', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  const save = savedCombatFixture()
  const choices = save.heroes[0].choices
  choices.tracking = { ...choices.tracking, inventory: [{ id: 'potion-invulnerability-i', quantity: 2 }] }
  save.battle.random = 15260
  await page.addInitScript(initial => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const open = page.getByRole('button', { name: 'Beber poção', exact: true })
  const dialog = page.getByRole('dialog', { name: 'Beber poção' })
  const drink = dialog.getByRole('button', { name: 'Beber', exact: true })
  await open.click()
  await expect(dialog).toContainText('Armadura 1 → 2')
  await expect(dialog).toContainText('Na mochila 2 → 1 · 1 Ação')
  await drink.click()
  await expect(page.getByText('Lia · Poção de Invulnerabilidade I · 6 rodadas · 1 Ação')).toBeInViewport()
  await page.reload()
  await expect(page.getByText('Poção de Invulnerabilidade I · 6 rodadas', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Encerrar turno dos heróis', exact: true }).click()
  await expect(page.getByText('Lia · Reflexo 7')).toBeInViewport()
  await page.getByRole('button', { name: 'Rolar Resistência', exact: true }).click()
  await page.getByRole('button', { name: 'Confirmar Resistência', exact: true }).click()
  await expect(page.getByText('Poção de Invulnerabilidade I · 5 rodadas', { exact: true })).toBeVisible()
  await open.click()
  await expect(dialog).toContainText('Aguarde o amanhecer.')
  await expect(dialog).not.toContainText('1 → 0')
  await expect(drink).toBeDisabled()
})

test('salva a cura de uma poção com Enjoado e gasta a Ação offline', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture()
  const choices = save.heroes[0].choices
  choices.purchases = [...choices.purchases ?? [], { id: 'potion-healing-i', quantity: 1 }]
  choices.tracking = { ...choices.tracking, hp: 2, conditions: [{ id: 'sickened', note: '' }] }
  save.battle.random = 8192
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Beber poção', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Beber poção' })
  await expect(dialog.getByRole('option', { name: 'Poção de Cura I · 1' })).toHaveCount(1)
  await expect(dialog).toContainText('Enjoado · −2 por dado de cura')
  await expect(dialog).toContainText('Na mochila 1 → 0 · 1 Ação')
  await dialog.getByRole('button', { name: 'Beber', exact: true }).click()
  await page.reload()
  await expect(page.getByText('Recuperação · Lia +2 PV')).toBeVisible()
  await page.getByText('Rolagem da poção').click()
  await expect(page.getByText('4 + 1 − 2 = 3 PV · Limite de PV')).toBeInViewport()
  await expect(page.getByRole('button', { name: 'Beber poção', exact: true })).toHaveCount(0)
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  expect(state).toMatchObject({ lastRecovery: { restored: 2, penalty: 2, roll: { groups: [{ dice: [[4]] }] } },
    encounter: { acted: { heroIds: [1] } }, heroes: [{ choices: { tracking: { hp: 4 } } }] })
  expect(deriveCharacter(state.heroes[0].choices).gear.lines.find(({ item }) => item.id === 'potion-healing-i')?.carried ?? 0).toBe(0)
})

test('mantém o bloqueio da Poção de Mana offline até recuperar Mana com Descanso', async ({ page }) => {
  const wizard = advancedPlayClass('wizard', 1)
  const choices = { ...wizard, name: 'Iara', tracking: { ...wizard.tracking, mana: 0, currency: 900,
    inventory: [{ id: 'potion-mana-i', quantity: 2 }] } }
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ version: 1, elapsedShifts: 0, distanceFromTown: 0, recoveryRandom: 1, heroes: [{ id: 1, choices }] }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  await page.getByRole('button', { name: 'Beber poção', exact: true }).click()
  await page.getByRole('dialog', { name: 'Beber poção' }).getByRole('button', { name: 'Beber', exact: true }).click()
  await page.reload()
  await expect(page.getByText('Recuperação · Iara +2 Mana')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Beber poção', exact: true })).toHaveCount(0)
  const used = await stored()
  expect(used).toMatchObject({ elapsedShifts: 0, heroes: [{ choices: { tracking: { mana: 2, manaPotionLocked: true } } }] })
  expect(deriveCharacter(used.heroes[0].choices).gear.lines.find(({ item }) => item.id === 'potion-mana-i')?.carried).toBe(1)
  await page.getByRole('button', { name: 'Descansar', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Pagar e descansar' }).click()
  const rested = await stored()
  expect(rested.elapsedShifts).toBe(1)
  expect(rested.heroes[0].choices.tracking.manaPotionLocked).toBeUndefined()
  expect(rested.heroes[0].choices.tracking.mana).toBeGreaterThan(2)
})

test('preserva a Poção de Regeneração e cura uma única vez após recarregar offline', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture()
  const choices = save.heroes[0].choices
  choices.tracking = { ...choices.tracking, hp: 2, inventory: [{ id: 'potion-regeneration-i', quantity: 1 }] }
  save.battle.encounter.enemies[0].conditions = ['paralyzed']
  save.battle.random = 1
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Beber poção', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Beber poção' })
  await expect(dialog.getByRole('option', { name: 'Poção de Regeneração I · 1' })).toHaveCount(1)
  await dialog.getByRole('button', { name: 'Beber', exact: true }).click()
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  await page.reload()
  await expect(page.getByRole('list', { name: 'PV dos heróis' })).toContainText('Regeneração Cd4')
  const active = await stored()
  expect(active).toMatchObject({ random: 1, heroes: [{ choices: { tracking: { hp: 2, regenerationPotion: { die: 4 } } } }],
    encounter: { acted: { heroIds: [1] } } })
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  await page.reload()
  await expect(page.getByText('Regeneração · Lia +1 PV')).toBeVisible()
  const restored = await stored()
  expect(restored).toMatchObject({ heroes: [{ choices: { tracking: { hp: 3 } } }],
    lastRegeneration: [{ item: 'potion-regeneration-i', restored: 1 }] })
  expect(restored.heroes[0].choices.tracking.regenerationPotion).toBeUndefined()
  await page.reload()
  expect(await stored()).toEqual(restored)
})

test('mantém Restauração em uma aliada disposta e encerra a Concentração offline', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture('wizard')
  const caster = save.heroes[0]
  caster.choices.spells = { ...caster.choices.spells, 'class-1': 'cure' }
  const ally = { id: 2, choices: { ...advancedPlayClass('vanguard', 1), name: 'Iara', tracking: { hp: 1,
    conditions: [{ id: 'sickened' as const, note: '' }] } } }
  const heroes = [caster, ally]
  const { encounter } = save.battle
  encounter.enemies[0].conditions = ['paralyzed']
  encounter.heroIds.push(ally.id)
  encounter.tokens.push({ id: 5, heroId: ally.id, name: 'Iara', x: 1, y: 2, kind: 'hero', color: 'green', symbol: 'initials' })
  const battle = beginLeagueBattle(encounter, heroes, 1)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, heroes, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const setup = page.locator('.league-cast-setup')
  await setup.getByText('Conjurar', { exact: true }).click()
  await setup.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('cure')
  await setup.getByRole('combobox', { name: 'Entrega', exact: true }).selectOption('touch')
  await setup.getByRole('combobox', { name: 'Alvo', exact: true }).selectOption('2')
  await expect(setup.getByRole('combobox', { name: 'Dados de cura', exact: true })).toHaveCount(0)
  await expect(setup).toContainText('Não recupera PV.')
  await setup.getByRole('checkbox', { name: 'Manter Concentração' }).check()
  await setup.getByRole('button', { name: 'Preparar Conjuração' }).click()
  await page.reload()
  const pending = page.getByRole('region', { name: 'Conjuração pendente' })
  await expect(pending).toContainText('Alvos dispostos')
  await expect(pending).toContainText('Não recupera PV.')
  await expect(pending).toContainText('Concentração')
  await expect(pending.getByRole('button', { name: 'Rolar Conjuração' })).toHaveCount(0)
  await pending.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  await page.reload()
  await expect(page.getByText('Cura · Iara +1 PV')).toHaveCount(0)
  const restored = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  expect(restored.heroes[1].choices.tracking).toMatchObject({ hp: 1, conditions: [] })
  expect(restored.heroes[0].choices.tracking.mana).toBe(4)
  expect(restored.encounter.acted.heroIds).toEqual([1])
  expect(restored.focus).toEqual({ 1: [{ spell: 'cure', targets: [2] }] })
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  await page.reload()
  const active = page.getByRole('region', { name: 'Concentração ativa' })
  await expect(active).toContainText('Lia · Restauração · Iara')
  await active.getByRole('button', { name: 'Encerrar Concentração · Restauração' }).click()
  await page.reload()
  await expect(active).toHaveCount(0)
  const ended = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  expect(ended.focus).toBeUndefined()
  expect(ended.heroes[0].choices.tracking.mana).toBe(4)
  expect(ended.encounter.acted.heroIds).toEqual([])
})

test('retoma Vida offline e ressuscita uma aliada que caiu no turno inimigo', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture('wizard')
  const caster = save.heroes[0]
  caster.choices.spells = { ...caster.choices.spells, 'class-1': 'life' }
  const ally = { id: 2, choices: { ...advancedPlayClass('vanguard', 1), name: 'Iara', tracking: { hp: 1 } } }
  const heroes = [caster, ally]
  const { encounter } = save.battle
  encounter.heroIds.push(ally.id)
  encounter.tokens = [{ ...encounter.tokens[0], x: 0 }, encounter.tokens[1],
    { id: 8, heroId: ally.id, name: 'Iara', x: 1, y: 1, kind: 'hero', color: 'green', symbol: 'initials' }]
  const battle = beginLeagueBattle(encounter, heroes, 1080)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, heroes, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  const defense = page.getByRole('region', { name: 'Resistência pendente' })
  await expect(defense).toContainText('Iara · Reflexo')
  await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  await page.reload()
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  expect((await saved()).fallAfterTurn).toEqual({ 2: 1 })
  const setup = page.locator('.league-cast-setup')
  await setup.getByText('Conjurar', { exact: true }).click()
  await setup.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('life')
  await expect(setup.getByRole('combobox', { name: 'Alvo', exact: true })).toHaveValue('2')
  await setup.getByRole('button', { name: 'Preparar Conjuração' }).click()
  await page.reload()
  await page.getByRole('region', { name: 'Conjuração pendente' }).getByRole('button', { name: 'Aplicar Conjuração' }).click()
  await page.reload()
  await expect(page.getByText('Ressurreição · Iara +1 PV')).toBeVisible()
  const revived = await saved()
  expect(revived.fallAfterTurn).toBeUndefined()
  expect(revived.heroes[1].fallen).toBeUndefined()
  expect(revived.heroes[1].choices.tracking).toMatchObject({ hp: 1, fatigue: 1 })
  expect(revived.encounter.acted.heroIds).toEqual([1])
})

test('retoma Reviver com Concentração offline e ressuscita no próximo turno', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.addInitScript(() => {
    const pulses: number[][] = []
    Object.assign(window, { revivalPulses: pulses })
    document.addEventListener('battlefield-impact', event => {
      const effect = (event as CustomEvent).detail
      if (effect.visual === 'life' && effect.targets.length) pulses.push(effect.targets)
    }, true)
  })
  const pulses = () => page.evaluate(() => Reflect.get(window, 'revivalPulses'))
  const stage = page.locator('.gm-grid canvas[data-battlefield=ready]')
  const save = savedCombatFixture('wizard')
  const caster = save.heroes[0]
  caster.choices.spells = { ...caster.choices.spells, 'class-1': 'life' }
  const ally = { id: 2, fallen: true as const, choices: { ...advancedPlayClass('vanguard', 1), name: 'Iara', tracking: { hp: 0 } } }
  const heroes = [caster, ally]
  const { encounter } = save.battle
  encounter.heroIds.push(ally.id)
  encounter.tokens.push({ id: 5, heroId: ally.id, name: 'Iara', x: 1, y: 2, kind: 'hero', color: 'green', symbol: 'initials' })
  encounter.enemies[0].conditions = ['paralyzed']
  const battle = { ...beginLeagueBattle(encounter, heroes, 1)!, fallAfterTurn: { 2: 0 } }
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, heroes, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const setup = page.locator('.league-cast-setup')
  await setup.getByText('Conjurar', { exact: true }).click()
  await setup.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('life')
  await setup.getByRole('combobox', { name: 'Dados de cura', exact: true }).selectOption('1')
  await setup.getByRole('checkbox', { name: 'Manter Concentração' }).check()
  await setup.getByRole('button', { name: 'Preparar Conjuração' }).click()
  const pending = page.getByRole('region', { name: 'Conjuração pendente' })
  await page.reload()
  await expect(pending).toContainText('Concentração')
  await pending.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  await page.reload()
  const active = page.getByRole('region', { name: 'Concentração ativa' })
  await expect(active).toContainText('Lia · Reviver · Iara · Próximo turno dos heróis')
  await expect(stage).toHaveCount(1)
  // Turning off FX also removes 3D shadows. Compare the actors and spell activity across both renders.
  await expect(stage).toHaveAttribute('data-actor-ids', /(?:^|,)5(?:,|$)/)
  const actors = await stage.getAttribute('data-actor-ids')
  await expect(stage).not.toHaveAttribute('data-effects', 'true')
  await stage.screenshot({ path: info.outputPath('life-focus.png') })
  expect(await pulses()).toEqual([])
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  const waiting = await saved()
  await page.evaluate(() => sessionStorage.setItem('vagabond-fx:' + location.pathname,
    JSON.stringify({quality:'off', motion:false, contrast:false, flashes:false})))
  await page.reload()
  await expect(active).toContainText('Lia · Reviver · Iara')
  await expect(stage).toHaveCount(1)
  await expect(stage).toHaveAttribute('data-actor-ids', actors!)
  await expect(stage).not.toHaveAttribute('data-effects', 'true')
  await stage.screenshot({ path: info.outputPath('life-focus-off.png') })
  expect(await saved()).toEqual(waiting)
  expect(await pulses()).toEqual([])
  expect(waiting.heroes[1].fallen).toBe(true)
  expect(waiting.heroes[0].choices.tracking.mana).toBe(3)
  expect(waiting.encounter.acted.heroIds).toEqual([1])
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  await expect.poll(pulses).toEqual([[5]])
  await expect(stage).not.toHaveAttribute('data-effects', 'true')
  expect(await pulses()).toEqual([[5]])
  await page.reload()
  await expect(page.getByText('Ressurreição · Iara +2 PV')).toBeVisible()
  await expect(stage).toHaveCount(1)
  await stage.screenshot({ path: info.outputPath('life-settled.png') })
  expect(await pulses()).toEqual([])
  await expect(active).toHaveCount(0)
  const revived = await saved()
  expect(revived.heroes[1].fallen).toBeUndefined()
  expect(revived.heroes[1].choices.tracking).toMatchObject({ hp: 2, fatigue: 1 })
  expect(revived.heroes[0].choices.tracking.mana).toBe(3)
  expect(revived.encounter.acted.heroIds).toEqual([])
})

test('retoma a reação de Escudo Arcano offline e aplica a redução uma vez', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture('wizard')
  const hero = save.heroes[0]
  const battle = beginLeagueBattle(save.battle.encounter, [hero], 157)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await expect(page.getByRole('region', { name: 'Pátio de verificação' })).toBeVisible()
  await disconnectInstalledLeague(page)
  const setup = page.locator('.league-cast-setup')
  await setup.getByText('Conjurar', { exact: true }).click()
  await setup.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('ward')
  await setup.getByRole('button', { name: 'Preparar Conjuração' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  const defense = page.getByRole('region', { name: 'Resistência pendente' })
  await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  await page.reload()
  const reaction = page.getByRole('region', { name: 'Reação de Escudo Arcano' })
  await expect(reaction).toContainText('Lia · Dificuldade 14')
  await reaction.getByRole('button', { name: 'Rolar Conjuração' }).click()
  await page.reload()
  await expect(reaction.locator('.quick-dice-result-die')).toHaveText('16')
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  expect((await saved()).heroes[0].choices.tracking.mana).toBe(3)
  await reaction.getByRole('button', { name: 'Confirmar reação' }).click()
  await page.reload()
  await expect(page.getByText('Última defesa · 0 de dano')).toBeVisible()
  await expect(page.getByText('Redução de Escudo Arcano')).toBeVisible()
  const resolved = await saved()
  expect(resolved.heroes[0].choices.tracking).toMatchObject({ mana: 3, hp: 4 })
  expect(resolved.lastDefense.ward.groups[0].dice).toEqual([[2]])
  expect(resolved.wards).toBeUndefined()
})

test('a mira de Escudo Arcano mantém a conjuradora e o aliado ao recarregar e pode ser cancelada', async ({ page }) => {
  const { battle: { encounter } } = savedCombatFixture()
  const choices = leagueReferenceParty()
  const heroes = [choices[0], choices[3]].map((choices, i) => ({ id: i + 1, choices }))
  encounter.heroIds = [1, 2]
  encounter.tokens[0].name = 'Bento'
  encounter.tokens.push({ ...encounter.tokens[0], id: 5, heroId: 2, name: 'Lia', y: 2 })
  const battle = beginLeagueBattle(encounter, heroes, 21)!
  await page.addInitScript(initial => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ version: 1, heroes, elapsedShifts: 2, distanceFromTown: 8, battle }))
  await page.goto('/liga-ruinosa/index.html')
  const caster = page.getByRole('button', { name: 'Selecionar Lia' })
  await caster.click()
  const setup = page.locator('.league-cast-setup')
  await setup.locator('summary').click()
  await setup.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('ward')
  await setup.getByRole('combobox', { name: 'Alvo' }).selectOption('2')
  const grid = page.locator('.gm-grid')
  await expect(grid.locator('[data-tactical-target]')).toHaveAttribute('data-token', '5')
  await grid.locator('.gm-marker[data-token="1"]').click()
  await expect(setup.getByRole('combobox', { name: 'Alvo' })).toHaveValue('1')
  await expect(grid.locator('[data-tactical-target]')).toHaveAttribute('data-token', '1')
  await setup.getByRole('button', { name: 'Preparar Conjuração' }).click()
  await page.reload()
  const pending = page.getByRole('region', { name: 'Conjuração pendente' })
  await expect(pending).toContainText('Alvos · Bento')
  await expect(caster).toHaveAttribute('aria-pressed', 'true')
  await expect(grid.locator('[data-tactical-target]')).toHaveAttribute('data-token', '1')
  await pending.getByRole('button', { name: 'Cancelar Conjuração' }).click()
  await expect(caster).toHaveAttribute('aria-pressed', 'true')
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  expect(after.pending).toBeUndefined()
  expect(after.random).toBe(battle.random)
  expect(after.heroes).toEqual(JSON.parse(JSON.stringify(battle.heroes)))
  expect(after.encounter.acted).toEqual(battle.encounter.acted)
})

test('decide a manutenção de Escudo Arcano no início do turno e retoma offline sem custo para o primeiro alvo', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture('wizard')
  save.battle.encounter.enemies[0].conditions = ['paralyzed']
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const setup = page.locator('.league-cast-setup')
  await setup.getByText('Conjurar', { exact: true }).click()
  await setup.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('ward')
  await setup.getByRole('checkbox', { name: 'Manter Concentração' }).check()
  await setup.getByRole('button', { name: 'Preparar Conjuração' }).click()
  const pending = page.getByRole('region', { name: 'Conjuração pendente' })
  await expect(pending).toContainText('0 Mana · Concentração')
  await pending.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  const armor = page.getByText('Escudo Arcano · +1 Armadura · Lia', { exact: true })
  await expect(armor).toBeVisible()
  const endTurn = page.getByRole('button', { name: 'Encerrar turno dos heróis' })
  await endTurn.click()
  await page.reload()
  const upkeep = page.getByRole('region', { name: 'Manutenção de Escudo Arcano' })
  await expect(upkeep).toContainText('4 Mana disponível · 0 Mana para manter')
  await expect(endTurn).toHaveCount(0)
  await expect(armor).toHaveCount(0)
  await upkeep.getByRole('button', { name: 'Manter · 0 Mana' }).click()
  await page.reload()
  await expect(upkeep).toHaveCount(0)
  await expect(armor).toBeVisible()
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  const maintained = await saved()
  expect(maintained.heroes[0].choices.tracking.mana).toBe(4)
  expect(maintained.encounter.acted.heroIds).toEqual([])
  await endTurn.click()
  await upkeep.getByRole('button', { name: 'Encerrar Escudo Arcano' }).click()
  await page.reload()
  await expect(armor).toHaveCount(0)
  expect((await saved()).heroes[0].choices.tracking.mana).toBe(4)
})

test('retoma Escudo Arcano contra fogo amigo e preserva as duas cobranças offline', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture('wizard')
  const guardian = { id: 2, choices: { ...advancedPlayClass('wizard', 1), name: 'Iara' } }
  const heroes = [...save.heroes, guardian]
  const { encounter } = save.battle
  encounter.heroIds.push(2)
  encounter.tokens.push({ id: 5, heroId: 2, name: 'Iara', x: 2, y: 0, kind: 'hero', color: 'green', symbol: 'initials' })
  const encounterStart = beginLeagueBattle(encounter, heroes, 10492)!
  const prepared = advanceLeagueBattle(encounterStart, { kind: 'cast', hero: 2, request: {
    spell: 'ward', delivery: 'touch', targets: [2], source: 0, damageSteps: 0, tap: 0,
  } })!
  const battle = advanceLeagueBattle(prepared, { kind: 'cast-apply' })!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, heroes: battle.heroes, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.locator('summary').filter({ hasText: 'Conjurar' }).click()
  await page.getByRole('combobox', { name: 'Entrega', exact: true }).selectOption('cube')
  await page.getByRole('region', { name: 'Mapa', exact: true }).getByRole('button', { name: /Iara/ }).click()
  await expect(page.getByText('A área também atinge heróis do grupo.')).toBeVisible()
  await page.getByRole('button', { name: 'Preparar Conjuração' }).click()
  const cast = page.getByRole('region', { name: 'Conjuração pendente' })
  await cast.getByRole('button', { name: 'Rolar Conjuração' }).click()
  await cast.getByRole('button', { name: 'Confirmar teste' }).click()
  await cast.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  await page.reload()
  const reaction = page.getByRole('region', { name: 'Reação de Escudo Arcano' })
  await expect(reaction).toContainText('Iara · 3 de dano antes da reação')
  await reaction.getByRole('button', { name: 'Rolar Conjuração' }).click()
  await page.reload()
  await expect(reaction.locator('.quick-dice-result-die')).toHaveText('17')
  await reaction.getByRole('button', { name: 'Confirmar reação' }).click()
  await page.reload()
  await expect(page.getByText('Redução de Escudo Arcano · Iara')).toBeVisible()
  const final = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  expect(final.heroes[0].choices.tracking).toMatchObject({ mana: 3, hp: 4 })
  expect(final.heroes[1].choices.tracking).toMatchObject({ mana: 3, hp: 3 })
  expect(final.lastCast.damage).toEqual([{ target: 2, kind: 'hero', hpLost: 1 }])
  expect(final.lastCast.wards[0].reduction.groups[0].dice).toEqual([[2]])
})

for (const width of [1440, 390]) {
  test(`abre a passagem, atravessa e volta à sala anterior offline a ${width} px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 900 })
    const party = savedExploration(true)
    delete party.exploration!.outside
    party.exploration!.visited = [1]
    party.exploration!.fog = {}
    await page.addInitScript((initial) => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify(party))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const grid = page.locator('.gm-grid')
    const door = page.getByRole('region', { name: 'Porta selecionada' })
    await expect(page.getByRole('heading', { name: 'Galeria baixa' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Câmara do pátio' })).toHaveCount(0)
    await grid.getByRole('button', { name: 'Porta de ferro · 3, 2 · Trancada' }).click()
    await door.getByRole('button', { name: 'Usar gazua · 1 Cena' }).click()
    await door.getByRole('button', { name: 'Rolar Acuidade' }).click()
    await page.reload()
    await door.getByRole('button', { name: 'Confirmar e ganhar 1 Sorte' }).click()
    await grid.getByRole('button', { name: 'Porta de ferro · 3, 2 · Aberta' }).click()
    await door.getByRole('button', { name: 'Atravessar porta' }).click()
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Câmara do pátio' })).toBeVisible()
    await expect(page.getByText('Volta à escada · 1')).toBeVisible()
    await expect(grid.getByRole('button', { name: /Fonte/ })).toBeVisible()
    await expect(grid.getByRole('button', { name: /Lia · 2, 3/ })).toBeVisible()
    await page.screenshot({ path: info.outputPath('passagem-sala.png'), animations: 'disabled', fullPage: true })
    await expect(grid.getByRole('button', { name: 'Porta de ferro · 2, 3 · Aberta' })).toBeVisible()
    await door.getByRole('button', { name: 'Atravessar porta' }).click()
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Galeria baixa' })).toBeVisible()
    await expect(page.getByRole('status').filter({ hasText: 'Cenas de exploração · 3' })).toBeVisible()
    await expect(page.getByRole('img', { name: 'Relógio 1 · 2/6' })).toBeVisible()
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).exploration)
    expect(stored.visited).toEqual([1, 2])
    expect(stored.rooms[1].tokens).toContainEqual(expect.objectContaining({ id: 8, terrain: 'water' }))
  })
}

test('descobre uma sala nova e preserva sua planta ao voltar offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(savedFrontierExploration()))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const cross = page.getByRole('button', { name: 'Atravessar porta' })
  const getSave = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).exploration)
  await page.locator('.gm-grid').getByRole('button', { name: 'Porta de ferro · 3, 2 · Aberta' }).click()
  await cross.click()
  await expect(page.getByRole('heading', { name: 'Área 2' })).toBeVisible()
  const discovered = await getSave()
  expect(discovered).toMatchObject({ visited: [1, 2], progress: 1, passages: [[{ room: 1, door: 2 }, { room: 2 }]] })
  expect(discovered.frontier).toHaveLength(2)
  expect(discovered.rooms[1]).toMatchObject({ columns: 12, rows: 12 })
  await page.reload()
  expect(await getSave()).toEqual(discovered)
  await page.screenshot({ path: info.outputPath('sala-procedural.png'), animations: 'disabled', fullPage: true })
  await cross.click()
  await expect(page.getByRole('heading', { name: 'Galeria baixa' })).toBeVisible()
  await cross.click()
  await expect(page.getByRole('heading', { name: 'Área 2' })).toBeVisible()
  const reentered = await getSave()
  expect(reentered).toMatchObject({ frontier: discovered.frontier, progress: 1, random: discovered.random })
  const geometry = ({ columns, rows, tokens }: GmEncounter) => ({ columns, rows, terrain: tokens.filter(({ kind }) => kind === 'object') })
  expect(reentered.rooms.map(geometry)).toEqual(discovered.rooms.map(geometry))
})

test('sorteia o confronto final e preserva a vitória na sala gerada offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(savedProceduralFinaleExploration()))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  const cross = page.getByRole('button', { name: 'Atravessar porta' })
  const conclusion = page.getByRole('region', { name: 'Aventura concluída' })
  await page.locator('.gm-grid').getByRole('button', { name: 'Porta de ferro · 3, 2 · Aberta' }).click()
  await cross.click()
  await expect(page.getByText(/Linha de energia · Na área/)).toBeVisible()
  const discovered = await saved()
  expect(discovered.exploration.finale).toEqual({ room: 2, enemy: discovered.battle.encounter.enemies[0].id })
  await page.reload()
  await page.locator('summary').filter({ hasText: 'Conjurar' }).click()
  await page.getByRole('combobox', { name: 'Entrega', exact: true }).selectOption('remote')
  await page.getByRole('combobox', { name: 'Dados adicionais', exact: true }).selectOption('1')
  await page.getByRole('button', { name: 'Preparar Conjuração' }).click()
  const cast = page.getByRole('region', { name: 'Conjuração pendente' })
  await cast.getByRole('button', { name: 'Rolar Conjuração' }).click()
  await cast.getByRole('button', { name: 'Somar atributo ao dano' }).click()
  await cast.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  await expect(conclusion).toBeVisible()
  await page.getByRole('button', { name: 'Continuar exploração' }).click()
  await page.reload()
  await expect(conclusion).toBeVisible()
  await conclusion.screenshot({ path: info.outputPath('confronto-gerado.png'), animations: 'disabled' })
  await cross.click()
  await expect(page.getByRole('heading', { name: 'Galeria baixa' })).toBeVisible()
  await cross.click()
  await expect(conclusion).toBeVisible()
  const returned = await saved()
  expect(returned.exploration.finale).toEqual(discovered.exploration.finale)
  expect(returned.exploration.progress).toBe(18)
  expect(returned.expedition.marks).toEqual(['boss', 'quest'])
})

test('preserva a surpresa do encontro com inimigos distraídos offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(savedProceduralEventExploration(5651)))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  await page.locator('.gm-grid').getByRole('button', { name: 'Porta de ferro · 3, 2 · Aberta' }).click()
  await page.getByRole('button', { name: 'Atravessar porta' }).click()
  await page.reload()
  await expect(page.getByRole('region', { name: 'Encontro aleatório' }).getByRole('status')).toHaveText('Encontro com inimigos distraídos.')
  const before = await saved()
  expect(before.exploration.lastEncounterRoll).toEqual({ room: 2, faces: [4], result: 'encounter', distracted: true })
  expect(before.battle.surprisedEnemies).toBe(true)
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  await expect(page.getByText('Rodada 2 · Turno dos heróis')).toBeVisible()
  const after = await saved()
  expect(after.battle.surprisedEnemies).toBeUndefined()
  expect(after.heroes[0].choices.tracking.hp).toBe(before.heroes[0].choices.tracking.hp)
  await page.screenshot({ path: info.outputPath('inimigos-distraidos.png'), animations: 'disabled', fullPage: true })
})

for (const abandoned of [false, true]) {
  test(`persiste ${abandoned ? 'o saque de mercadorias no chão' : 'a compra do mercador gerado'} offline`, async ({ page }, info) => {
    await page.setViewportSize({ width: 390, height: 900 })
    await page.addInitScript((initial) => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify(savedProceduralWaresExploration(abandoned ? 5441 : 5440)))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const grid = page.locator('.gm-grid')
    await grid.getByRole('button', { name: 'Porta de ferro · 3, 2 · Aberta' }).click()
    await page.getByRole('button', { name: 'Atravessar porta' }).click()
    await page.reload()
    const name = abandoned ? 'Mercadorias no chão' : 'Mercador'
    const marker = grid.getByRole('button', { name: new RegExp(name) })
    if (!abandoned) {
      await expect(marker).toHaveAttribute('data-world-actor','true')
      await expect(grid.locator('canvas[data-battlefield=ready]')).toHaveAttribute('data-actor-ids',new RegExp(`(^|,)${await marker.getAttribute('data-token')}(,|$)`))
      await page.screenshot({path:info.outputPath('merchant-map.png'),animations:'disabled'})
    }
    const x = Number(await marker.getAttribute('data-x'))
    const y = Number(await marker.getAttribute('data-y'))
    await clickLeagueCell(grid, (x - 0.5), (y + 0.5))
    await marker.click()
    const panel = page.getByRole('region', { name, exact: true })
    const items = panel.getByRole('combobox', { name: abandoned ? 'Item' : 'Item para comprar', exact: true })
    await items.selectOption('rations')
    await panel.screenshot({ path: info.outputPath(abandoned ? 'mercadorias-no-chao.png' : 'mercador-gerado.png'), animations: 'disabled' })
    await panel.getByRole('button', { name: abandoned ? 'Recolher item' : 'Comprar uma unidade', exact: true }).click()
    await page.reload()
    await marker.click()
    await expect(items.locator('option[value="rations"]')).toHaveCount(0)
    await expect(items.locator('option[value="potion-healing-i"]')).toHaveCount(1)
  })
}

for (const ambush of [false, true]) {
  test(`retoma ${ambush ? 'o combate revelado num recipiente gerado' : 'a fechadura sorteada de um recipiente'} offline`, async ({ page }, info) => {
    await page.setViewportSize({ width: 390, height: 900 })
    await page.addInitScript((initial) => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify(savedProceduralContainerExploration(ambush ? 5597 : 22372)))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const grid = page.locator('.gm-grid')
    await grid.getByRole('button', { name: 'Porta de ferro · 3, 2 · Aberta' }).click()
    await page.getByRole('button', { name: 'Atravessar porta' }).click()
    const marker = grid.getByRole('button', { name: /^Recipiente ·/ })
    const x = Number(await marker.getAttribute('data-x'))
    const y = Number(await marker.getAttribute('data-y'))
    await clickLeagueCell(grid, (x - 0.5), (y + 0.5))
    await marker.click()
    const contents = page.getByRole('region', { name: 'Recipiente', exact: true })
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
    if (ambush) {
      await contents.getByRole('button', { name: 'Abrir recipiente' }).click()
      await page.reload()
      await expect(page.getByRole('status').filter({ hasText: 'Rodada 1 · Turno dos heróis' })).toBeVisible()
      await expect(page.getByText('Nenhum encontro.', { exact: true })).toHaveCount(0)
      await expect(marker).toHaveCount(0)
      const state = await saved()
      expect(state.battle.encounter.enemies).toEqual([expect.objectContaining({ profileId: 'mimic' })])
      expect(state.exploration.containers).toEqual([])
      await page.screenshot({ path: info.outputPath('recipiente-emboscada.png'), animations: 'disabled', fullPage: true })
    } else {
      const lock = page.getByRole('region', { name: 'Fechadura do recipiente' })
      await lock.getByRole('button', { name: 'Usar gazua · 1 Cena' }).click()
      await lock.getByRole('button', { name: 'Rolar Acuidade' }).click()
      await page.reload()
      await expect(lock.locator('.quick-dice-result-die')).toHaveText('19')
      await lock.getByRole('button', { name: 'Confirmar teste', exact: true }).click()
      await contents.getByRole('button', { name: 'Abrir recipiente' }).click()
      await expect(contents.getByRole('button', { name: /^Recolher moedas/ })).toBeVisible()
      await contents.screenshot({ path: info.outputPath('recipiente-gerado.png'), animations: 'disabled' })
      await contents.getByRole('button', { name: /^Recolher moedas/ }).click()
      await page.reload()
      await marker.click()
      await expect(contents.getByRole('button', { name: /^Recolher moedas/ })).toHaveCount(0)
      await expect(contents.getByRole('button', { name: 'Recolher item' })).toBeEnabled()
    }
  })
}

test('preserva o encontro sorteado ao entrar numa sala gerada offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(savedProceduralEncounterExploration()))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const grid = page.locator('.gm-grid')
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  await grid.getByRole('button', { name: 'Porta de ferro · 3, 2 · Aberta' }).click()
  await page.getByRole('button', { name: 'Atravessar porta' }).click()
  await expect(page.getByRole('region', { name: 'Encontro aleatório' }).getByRole('status')).toHaveText('Encontro!')
  const generated = await saved()
  expect(generated.exploration.lastEncounterRoll).toEqual({ room: 2, faces: [1], result: 'encounter' })
  expect(generated.exploration.floorTraps).toBeUndefined()
  expect(generated.battle.encounter.enemies).toEqual([expect.objectContaining({ profileId: 'archer' })])
  await page.reload()
  await expect(grid.getByRole('button', { name: /Arqueiro/i })).toBeVisible()
  expect(await saved()).toEqual(generated)
  await page.screenshot({ path: info.outputPath('encontro-em-sala-gerada.png'), animations: 'disabled', fullPage: true })
})

test('mantém oculta a armadilha sorteada e resolve o perigo da sala gerada offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(savedProceduralTrapExploration()))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const grid = page.locator('.gm-grid')
  const marker = grid.getByRole('button', { name: /Armadilha/ })
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).exploration)
  await grid.getByRole('button', { name: 'Porta de ferro · 3, 2 · Aberta' }).click()
  await page.getByRole('button', { name: 'Atravessar porta' }).click()
  await expect(page.getByRole('heading', { name: 'Área 2' })).toBeVisible()
  const generated = await saved()
  expect(generated.floorTraps).toEqual([{ room: 2, token: expect.any(Number), hazard: { save: 'fortitude', gas: true } }])
  await page.reload()
  expect(await saved()).toEqual(generated)
  await expect(marker).toHaveCount(0)
  await clickLeagueCell(grid, 6.5, 6.5)
  const pending = page.getByRole('region', { name: 'Armadilha acionada' })
  await expect(pending).toContainText('Fortitude')
  await pending.getByRole('button', { name: 'Rolar Resistência' }).click()
  await page.reload()
  await pending.getByRole('button', { name: 'Confirmar Resistência' }).click()
  await expect(page.getByText('O gás deixou o herói Enjoado · Cd4 por Rodada.')).toBeVisible()
  expect((await saved()).floorTraps).toEqual([{ ...generated.floorTraps[0], spent: true }])
  await page.screenshot({ path: info.outputPath('armadilha-sorteada.png'), animations: 'disabled', fullPage: true })
})

test('enfrenta uma patrulha sorteada na passagem e retoma a exploração offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(savedPatrolExploration(48)))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.locator('.gm-grid').getByRole('button', { name: 'Porta de ferro · 3, 2 · Aberta' }).click()
  await page.getByRole('region', { name: 'Porta selecionada' }).getByRole('button', { name: 'Atravessar porta' }).click()
  const encounter = page.getByRole('region', { name: 'Encontro aleatório' })
  const getSave = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  await expect(encounter.getByRole('status')).toHaveText('Encontro!')
  const before = await getSave()
  expect(before.exploration.lastEncounterRoll).toEqual({ room: 2, faces: [1], result: 'encounter' })
  await page.reload()
  await expect(encounter.getByRole('status')).toHaveText('Encontro!')
  expect((await getSave()).battle).toEqual(before.battle)
  await expect(page.locator('.gm-grid').getByRole('button', { name: /Vigia/ })).toBeVisible()
  await page.screenshot({ path: info.outputPath('encontro-aleatorio.png'), animations: 'disabled', fullPage: true })
  const actions = page.getByRole('region', { name: 'Ações do herói' })
  await actions.getByRole('combobox', { name: 'Arma', exact: true }).selectOption('longsword-1')
  await actions.getByRole('button', { name: 'Atacar', exact: true }).click()
  const attack = page.getByRole('region', { name: 'Ataque pendente' })
  await attack.getByRole('button', { name: 'Rolar ataque' }).click()
  await attack.getByRole('button', { name: 'Confirmar ataque' }).click()
  await attack.getByRole('button', { name: 'Aplicar resultado' }).click()
  await page.getByRole('button', { name: 'Continuar exploração' }).click()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Câmara do pátio' })).toBeVisible()
  await expect(encounter.getByRole('status')).toHaveText('Encontro!')
  const saved = await getSave()
  expect(saved.battle).toBeUndefined()
  expect(saved.exploration.rooms[1].enemies).toEqual([expect.objectContaining({ name: 'Vigia', hp: 0 })])
})

test('usa o Dado de Estudo ao rastrear e restaura o teste sem outro pagamento', async ({ page }) => {
  const party = savedPatrolExploration(13860)
  const hero = party.heroes[0]
  hero.studied = [{ count: 1, expiresAt: party.elapsedShifts + 4 }]
  hero.choices.tracking = { ...hero.choices.tracking, luck: 0, counters: { study: 1 } }
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(party))
  await page.goto('/liga-ruinosa/index.html')
  await page.getByRole('button', { name: 'Rastrear', exact: true }).click()
  const study = page.getByRole('button', { name: /1 Dado de Estudo/ })
  await study.click()
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  const paid = await stored()
  expect(paid.heroes[0]).toMatchObject({ studied: [], choices: { tracking: { luck: 0, counters: { study: 0 } } } })
  expect(paid.exploration.tracking.check.groups[0].edge.kind).toBe('favor')
  await page.reload()
  await expect(study).toHaveCount(0)
  await page.getByRole('button', { name: 'Confirmar rastreamento' }).click()
  expect((await stored()).exploration).toMatchObject({ scenes: 1, progress: 1 })
})

test('preserva o rastreamento e surpreende uma patrulha por um turno offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(savedPatrolExploration(13860)))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const getSave = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  await page.getByRole('button', { name: 'Rastrear', exact: true }).click()
  await expect(page.getByText(/Surpreenda os inimigos na próxima/)).toBeInViewport()
  await expect(page.getByRole('button', { name: 'Rolar Sobrevivência' })).toBeFocused()
  await page.getByRole('button', { name: 'Rolar Sobrevivência' }).click()
  await expect(page.getByRole('region', { name: 'Rastrear' })).toContainText('Sucesso')
  const rolled = await getSave()
  await page.reload()
  expect((await getSave()).exploration).toEqual(rolled.exploration)
  await page.getByRole('button', { name: 'Confirmar rastreamento' }).click()
  await expect(page.getByText(/Rastros encontrados/)).toBeVisible()
  expect((await getSave()).exploration).toMatchObject({ tracks: 'found', progress: 1, scenes: 1 })
  await page.reload()
  await page.locator('.gm-grid').getByRole('button', { name: 'Porta de ferro · 3, 2 · Aberta' }).click()
  await page.getByRole('button', { name: 'Atravessar porta' }).click()
  const surprise = page.getByText('Os inimigos estão surpresos e perdem o primeiro turno.')
  await page.reload()
  await expect(surprise).toBeVisible()
  await surprise.screenshot({ path: info.outputPath('patrulha-surpresa.png'), animations: 'disabled' })
  const battle = (await getSave()).battle
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  await expect(page.getByText('Rodada 2 · Turno dos heróis')).toBeVisible()
  await expect(surprise).toHaveCount(0)
  const resolved = await getSave()
  expect(resolved.battle.encounter.enemies).toEqual(battle.encounter.enemies)
  expect(resolved.battle.surprisedEnemies).toBeUndefined()
  expect(resolved.exploration.tracks).toBeUndefined()
})

test('lê o pergaminho +1 do baú e mantém a cópia equipada offline', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const party = savedContainerExploration()
  const choices = party.heroes[0].choices
  choices.tracking = { ...choices.tracking, inventory: [{ id: 'dagger', quantity: 2 }] }
  choices.weapons = [{ item: 'dagger', hand: 'left', copy: 2, grip: '1h' }]
  party.exploration!.containers![0].items = [{ id: 'league-enchantment-scroll-plus-one', quantity: 1 }]
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(party))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Entrar nas ruínas' }).click()
  await page.locator('.gm-grid').getByRole('button', { name: /Baú de cobre/ }).click()
  await page.getByRole('button', { name: 'Abrir recipiente' }).click()
  await expect(page.getByText(/Arma \+1 · Use/)).toBeVisible()
  await page.getByRole('button', { name: 'Recolher item' }).click()
  const sheet = page.getByRole('button', { name: 'Ficha do herói', exact: true })
  await sheet.click()
  const enchant = page.getByRole('button', { name: /Encantar Adaga #2 · 1 Cena/ })
  await expect(enchant).toBeVisible()
  const before = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).exploration)
  expect(before).toMatchObject({ scenes: 1, progress: 1 })
  await page.keyboard.press('Escape')
  await sheet.click()
  await enchant.click()
  await expect(page.getByText(/Pergaminho consumido/)).toBeVisible()
  await page.reload()
  await sheet.click()
  await expect(enchant).toHaveCount(0)
  await expect(page.getByRole('combobox', { name: 'Mão esquerda' }).locator('option:checked')).toContainText('Adaga +1')
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  expect(saved.exploration).toMatchObject({ scenes: before.scenes + 1, progress: before.progress + 1 })
  expect(saved.expedition.marks).toContain('treasure')
  expect(deriveCharacter(saved.heroes[0].choices).gear.attacks[1].mechanics.damage.bonus).toBe(1)
})

test('recolhe moedas e parte dos itens de um recipiente sem duplicar o tesouro offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const legacy = savedContainerExploration()
  legacy.exploration!.containers![0].unresolved = ['Goblet']
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(legacy))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Entrar nas ruínas' }).click()
  const marker = page.locator('.gm-grid').getByRole('button', { name: /Baú de cobre/ })
  const container = page.getByRole('region', { name: 'Baú de cobre' })
  const coins = container.getByRole('button', { name: /Recolher moedas/ })
  const item = container.getByRole('combobox', { name: 'Item' })
  const take = container.getByRole('button', { name: 'Recolher item' })
  const getSave = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  await marker.click()
  await expect(coins).toHaveCount(0)
  await container.getByRole('button', { name: 'Abrir recipiente' }).click()
  await expect(coins).toContainText('49 o')
  await container.screenshot({ path: info.outputPath('bau-de-cobre.png'), animations: 'disabled' })
  const before = await getSave()
  await expect(container.getByText(/Saldo.*→/)).toBeVisible()
  await coins.click()
  await expect(container.getByRole('status').filter({ hasText: /\+49 o.*Saldo/ })).toBeVisible()
  const goals = page.getByRole('button', { name: 'Metas de XP' })
  await expect(goals).toContainText('49 o / 50 o')
  const afterCoins = await getSave()
  await goals.click()
  await expect(page.getByRole('dialog')).toContainText('Recolheu pelo menos 50 ouros em tesouro')
  await page.keyboard.press('Escape')
  await expect(goals).toBeFocused()
  expect(await getSave()).toEqual(afterCoins)
  await expect(page.getByRole('region', { name: 'Relógios de progresso' })).toBeInViewport()
  await expect(page.locator('.gm-grid canvas[data-engine=three3d][data-battlefield=ready]')).toBeInViewport()
  await item.selectOption('potion-healing-i')
  await take.click()
  await expect(container.getByRole('status').filter({ hasText: /Lia.*\+1 Poção de Cura/ })).toBeVisible()
  await page.reload()
  await marker.click()
  await expect(coins).toHaveCount(0)
  await expect(item.locator('option[value="potion-healing-i"]')).toContainText('×1')
  const saved = await getSave()
  expect(saved.expedition.marks).toEqual(['treasure'])
  expect(saved.heroes[0].choices.tracking.currency - currentResources(deriveCharacter(before.heroes[0].choices),
    before.heroes[0].choices.tracking).currency).toBe(49 * coin.gold)
  expect(deriveCharacter(saved.heroes[0].choices).gear.lines.find(({ item }) => item.id === 'potion-healing-i')?.carried).toBe(1)
  await item.selectOption('league-goblet')
  await take.click()
  await expect(item.locator('option[value="league-goblet"]')).toHaveCount(0)
  const afterGoblet = await getSave()
  expect(deriveCharacter(afterGoblet.heroes[0].choices).gear.lines.find(({ item }) => item.id === 'league-goblet')?.carried).toBe(1)
  await item.selectOption('longsword')
  await container.getByRole('spinbutton', { name: 'Quantidade' }).fill('12')
  await expect(take).toBeDisabled()
  await expect(container.getByText('A carga do herói está cheia.')).toBeVisible()
  expect(await getSave()).toEqual(afterGoblet)
  await page.locator('.gm-grid').getByRole('button', { name: /^Lia ·/ }).click()
  await page.getByRole('button', { name: 'Sair para o exterior' }).click()
  await page.getByRole('button', { name: 'Voltar a Llerirell' }).click()
  await selectChoice(page.getByRole('combobox', { name: 'Ritmo' }), 'fast')
  await page.getByRole('button', { name: 'Viajar por uma Jornada' }).click()
  await page.reload()
  await page.getByText('Última expedição · +1 XP por herói').click()
  await expect(page.getByText('Recolheu pelo menos 50 ouros em tesouro · +1 XP')).toBeVisible()
  const town = await getSave()
  expect(town.heroes[0].choices.progress.xp).toBe(saved.heroes[0].choices.progress.xp + 1)
  expect(town.exploration.containers).toEqual(afterGoblet.exploration.containers)
})

test('preserva o saque no mesmo dia e recompõe as ruínas após o amanhecer offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(savedDailyExploration()))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const enter = page.getByRole('button', { name: 'Entrar nas ruínas' })
  const exit = page.getByRole('button', { name: 'Sair para o exterior' })
  const getSave = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  const chest = page.getByRole('region', { name: 'Baú de cobre' })
  const map = page.locator('.gm-grid')
  await enter.click()
  await map.getByRole('button', { name: /Baú de cobre/ }).click()
  await chest.getByRole('button', { name: 'Abrir recipiente' }).click()
  await chest.getByRole('button', { name: /Recolher moedas/ }).click()
  const looted = await getSave()
  await map.getByRole('button', { name: /^Lia ·/ }).click()
  await exit.click()
  await page.reload()
  await enter.click()
  expect((await getSave()).exploration).toMatchObject({ containers: [{ coins: 0, opened: true }], progress: 1, cycle: { day: 1 } })
  await exit.click()
  await page.getByRole('button', { name: 'Descansar na estrada' }).click()
  const rest = page.getByRole('dialog')
  await rest.getByRole('checkbox', { name: 'O grupo tem água para beber.' }).check()
  await rest.getByRole('button', { name: 'Consumir rações e descansar' }).click()
  await page.reload()
  await expect(page.getByText('As ruínas mudaram ao amanhecer.')).toBeVisible()
  await enter.click()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Galeria do poço' })).toBeVisible()
  await expect(map.getByRole('button', { name: /Baú do poço/ })).toBeVisible()
  const fresh = await getSave()
  expect(fresh.exploration).toMatchObject({ containers: [{ coins: 3 * coin.silver }], progress: 1, scenes: 1, cycle: { day: 2 } })
  expect(fresh.exploration.containers[0].opened).toBeUndefined()
  expect(fresh.heroes[0].choices.tracking.currency).toBe(looted.heroes[0].choices.tracking.currency)
  await page.screenshot({ path: info.outputPath('ruinas-apos-amanhecer.png'), animations: 'disabled', fullPage: true })
})

test('vence o confronto, estabiliza as ruínas e recebe o XP ao voltar offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(savedFinaleExploration()))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const enter = page.getByRole('button', { name: 'Entrar nas ruínas' })
  const grid = page.locator('.gm-grid')
  const conclusion = page.getByRole('region', { name: 'Aventura concluída' })
  const getSave = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  await enter.click()
  await expect(conclusion).toHaveCount(0)
  await grid.getByRole('button', { name: 'Porta de ferro · 3, 2 · Aberta' }).click()
  await page.getByRole('button', { name: 'Atravessar porta' }).click()
  await grid.getByRole('button', { name: /Sentinela da cisterna/ }).click()
  const actions = page.getByRole('region', { name: 'Ações do herói' })
  await actions.getByRole('combobox', { name: 'Arma', exact: true }).selectOption('longsword-1')
  await actions.getByRole('button', { name: 'Atacar', exact: true }).click()
  const attack = page.getByRole('region', { name: 'Ataque pendente' })
  await attack.getByRole('button', { name: 'Rolar ataque' }).click()
  await attack.getByRole('button', { name: 'Confirmar ataque' }).click()
  await attack.getByRole('button', { name: 'Aplicar resultado' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Continuar exploração' }).click()
  await page.reload()
  await expect(conclusion).toContainText('Lia · De pé quando as ruínas se estabilizaram')
  await conclusion.screenshot({ path: info.outputPath('conclusao-das-ruinas.png'), animations: 'disabled' })
  const won = await getSave()
  expect(won.expedition.marks).toEqual(['boss', 'quest'])
  expect(won.exploration.conclusion).toMatchObject({ completedAt: 3, heroes: [{ name: 'Lia', fallen: false }] })

  await page.getByRole('button', { name: 'Atravessar porta' }).click()
  await grid.getByRole('button', { name: 'Entrada das ruínas · 2, 2 · Aberta' }).click()
  await page.getByRole('button', { name: 'Sair para o exterior' }).click()
  await page.getByRole('button', { name: 'Descansar na estrada' }).click()
  const rest = page.getByRole('dialog')
  await rest.getByRole('checkbox', { name: 'O grupo tem água para beber.' }).check()
  await rest.getByRole('button', { name: 'Consumir rações e descansar' }).click()
  await expect(page.getByText('Dia 2 · Jornada 1')).toBeVisible()
  await enter.click()
  await expect(page.getByRole('heading', { name: 'Galeria baixa' })).toBeVisible()
  expect((await getSave()).exploration).toMatchObject({ cycle: { day: 1 }, progress: won.exploration.progress })
  await page.getByRole('button', { name: 'Sair para o exterior' }).click()
  await page.getByRole('button', { name: 'Voltar a Llerirell' }).click()
  await selectChoice(page.getByRole('combobox', { name: 'Ritmo' }), 'fast')
  await page.getByRole('button', { name: 'Viajar por uma Jornada' }).click()
  await page.reload()
  await expect(conclusion).toBeVisible()
  await expect(page.getByText('Última expedição · +2 XP por herói')).toBeVisible()
  const town = await getSave()
  expect(town.heroes[0].choices.progress.xp).toBe(won.heroes[0].choices.progress.xp + 2)
  expect(town.exploration.conclusion).toEqual(won.exploration.conclusion)
})

test('retoma a fechadura de um recipiente trancado após recarregar offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(savedContainerExploration(true)))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Entrar nas ruínas' }).click()
  const marker = page.locator('.gm-grid').getByRole('button', { name: /Baú de cobre/ })
  const lock = page.getByRole('region', { name: 'Fechadura do recipiente' })
  const contents = page.getByRole('region', { name: 'Baú de cobre' })
  const getSave = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).exploration)
  await marker.click()
  await lock.getByRole('button', { name: 'Usar gazua · 1 Cena' }).click()
  await lock.getByRole('button', { name: 'Rolar Acuidade' }).click()
  const before = await getSave()
  await page.reload()
  await expect(lock.locator('.quick-dice-result-die')).toHaveText('20')
  expect(await getSave()).toEqual(before)
  await lock.screenshot({ path: info.outputPath('fechadura-bau.png'), animations: 'disabled' })
  await lock.getByRole('button', { name: 'Confirmar e ganhar 1 Sorte' }).click()
  await contents.getByRole('button', { name: 'Abrir recipiente' }).click()
  await page.reload()
  await marker.click()
  await expect(contents.getByRole('button', { name: /Recolher moedas/ })).toBeVisible()
  const opened = await getSave()
  expect(opened).toMatchObject({ progress: 2, scenes: 2, containers: [{ opened: true, coins: 49 * coin.gold }] })
  expect(opened.containers[0].locked).toBeUndefined()
  expect(opened.check).toBeUndefined()
})

test('compara a armadura da mercadora, tira a leve e veste a pesada em duas cenas', async ({ page }) => {
  const party = savedMerchantExploration()
  party.heroes[0].choices = { ...leagueReferenceParty()[0], tracking: { currency: 3 * coin.gold } }
  party.exploration!.merchants![0].stock.push({ id: 'heavy-armor', quantity: 1 })
  await page.setViewportSize({ width: 1060, height: 720 })
  await page.addInitScript(initial => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(party))
  await page.goto('/liga-ruinosa/index.html')
  await page.getByRole('button', { name: 'Entrar nas ruínas' }).click()
  await page.locator('.gm-grid').getByRole('button', { name: /Mercadora da galeria/ }).click()
  const vendor = page.getByRole('region', { name: 'Mercadora da galeria' })
  await vendor.getByRole('combobox', { name: 'Item para comprar' }).selectOption('heavy-armor')
  await expect(vendor.getByText(/Armadura 2 → 4.*Reflexo 11 → 13/)).toBeVisible()
  await expect(vendor.getByText(/Tirar e vestir · 2 Cenas/)).toBeVisible()
  await vendor.getByRole('button', { name: 'Comprar uma unidade' }).click()
  const sheet = page.getByRole('button', { name: 'Ficha do herói', exact: true })
  await vendor.getByRole('button', { name: 'Ver equipamento na ficha' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: /Tirar Armadura Leve.*1 → 2/ }).dblclick()
  await expect(dialog.getByText('Sem armadura', { exact: true })).toBeVisible()
  await page.reload()
  await sheet.click()
  await dialog.getByRole('button', { name: /Vestir Armadura Pesada.*2 → 3/ }).click()
  await expect(dialog.getByText(/Vestiu · Armadura Pesada.*3\/36/)).toBeVisible()
  await expect(dialog.getByText(/Vestindo · Armadura Pesada/)).toBeVisible()
})

test('compra e vende com a mercadora e restaura o estoque offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(savedMerchantExploration()))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Entrar nas ruínas' }).click()
  const marker = page.locator('.gm-grid').getByRole('button', { name: /Mercadora da galeria/ })
  const vendor = page.getByRole('region', { name: 'Mercadora da galeria' })
  await marker.click()
  const buy = vendor.getByRole('combobox', { name: 'Item para comprar' })
  const buyUnit = vendor.getByRole('button', { name: 'Comprar uma unidade' })
  await buy.selectOption('potion-healing-i')
  await expect(buyUnit).toBeDisabled()
  await expect(vendor.getByText('Saldo insuficiente.')).toBeVisible()
  await buy.selectOption('rations')
  await vendor.screenshot({ path: info.outputPath('mercadora-galeria.png'), animations: 'disabled' })
  await expect(vendor.getByText(/Após a compra.*Carga/)).toBeVisible()
  await buyUnit.click()
  await expect(vendor.getByRole('status').filter({ hasText: /Lia.*Comprou.*−/ })).toBeVisible()
  await expect(buy).toHaveValue('')
  await expect(buyUnit).toBeDisabled()
  await page.reload()
  await marker.click()
  await expect(buy.locator('option[value="rations"]')).toHaveCount(0)
  const sell = vendor.getByRole('combobox', { name: 'Item para vender' })
  await sell.selectOption('rations')
  await expect(vendor.getByText(/Após a venda.*Carga.*Restam ×0/)).toBeVisible()
  await vendor.getByRole('button', { name: 'Vender uma unidade' }).click()
  await expect(vendor.getByRole('status').filter({ hasText: /Lia.*Vendeu.*\+/ })).toBeVisible()
  await expect(buyUnit).toBeDisabled()
  await page.reload()
  await marker.click()
  await expect(buy.locator('option[value="rations"]')).toHaveCount(1)
  await expect(sell.locator('option[value="rations"]')).toHaveCount(0)
})

for (const passed of [true, false]) {
  test(`furto com Acuidade na Liga ${passed ? 'transfere o item' : 'fecha a negociação'} e persiste offline`, async ({ page, context }) => {
    const party = savedMerchantExploration()
    party.heroes[0].choices = { ...leagueReferenceParty()[1], tracking: party.heroes[0].choices.tracking }
    party.exploration!.random = passed ? 15500 : 21
    party.exploration!.merchants![0].stock.push({ id: 'greataxe', quantity: 1 })
    await page.addInitScript((initial) => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify(party))
    await page.goto('/liga-ruinosa/index.html')
    await page.getByRole('button', { name: 'Entrar nas ruínas' }).click()
    const marker = page.locator('.gm-grid').getByRole('button', { name: /Mercadora da galeria/ })
    const vendor = page.getByRole('region', { name: 'Mercadora da galeria' })
    await marker.click()
    const wares = vendor.getByRole('combobox', { name: 'Item para comprar' })
    const pickpocket = vendor.getByRole('button', { name: 'Furtar uma unidade' })
    await wares.selectOption('greataxe')
    await expect(pickpocket).toHaveCount(0)
    await expect(vendor.getByText(/furtar itens de até 1 espaço/)).toBeVisible()
    await wares.selectOption('potion-healing-i')
    await pickpocket.click()
    await expect(vendor.getByText('Desvantagem', { exact: true })).toBeVisible()
    await vendor.getByRole('button', { name: 'Rolar Acuidade' }).click()
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
    const before = (await saved()).exploration
    const pending = before.pickpocket
    if (testInstalledLeague) {
      await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)
      await context.setOffline(true)
    }
    await page.reload()
    expect((await saved()).exploration.pickpocket).toEqual(pending)
    await vendor.getByRole('button', { name: passed ? 'Confirmar e ganhar 1 Sorte' : 'Confirmar furto' }).click()
    const result = await saved()
    expect(result.exploration.pickpocket).toBeUndefined()
    expect(result.exploration.progress).toBe((before.progress ?? 0) + 1)
    expect(result.exploration.merchants[0].theft).toBe(passed ? 'stolen' : 'caught')
    const hasPotion = (item: { id: string }) => item.id === 'potion-healing-i'
    expect(result.exploration.merchants[0].stock.some(hasPotion)).toBe(!passed)
    expect(deriveCharacter(result.heroes[0].choices).gear.lines.some(hasPotionInGear)).toBe(passed)
    expect(result.heroes[0].choices.tracking.currency).toBe(party.heroes[0].choices.tracking?.currency)
    await page.reload()
    await marker.click()
    if (passed) {
      await expect(wares.locator('option[value="potion-healing-i"]')).toHaveCount(0)
    } else {
      await expect(vendor.getByText(/se recusa a negociar/)).toBeVisible()
      await expect(wares).toHaveCount(0)
    }
    function hasPotionInGear(line: { item: { id: string }; carried: number }) {
      return line.carried > 0 && hasPotion(line.item)
    }
  })
}

test.describe('Conjuração rápida', () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 800 } })

  test('preserva a Ação, permite cancelar e retoma o Movimento sem repetir a Sorte', async ({ page }) => {
    const save = savedCombatFixture()
    save.heroes[0].choices = { ...advancedPlayClass('sorcerer', 4), name: 'Iara', weapons: [] }
    const map = save.battle.encounter
    map.tokens[0].name = 'Iara'
    map.enemies[0].profileId = 'wolf'
    save.battle = beginLeagueBattle(map, save.heroes, 15260)!
    await page.addInitScript(raw => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
    }, JSON.stringify(save))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const open = page.getByText('Conjurar', { exact: true }).first()
    const quick = button('Conjuração rápida · Movimento · Limite 0')
    await open.tap()
    await expect(button('Preparar Conjuração · Ação')).toBeInViewport({ ratio: 1 })
    await expect(quick).toBeInViewport({ ratio: 1 })
    await quick.tap()
    await expect(page.getByText(/Iara · Movimento · Dificuldade 14/)).toBeInViewport()
    await button('Cancelar Conjuração').tap()
    await open.tap()
    await quick.tap()
    await button('Rolar Conjuração').tap()
    await page.reload()
    await expect(page.locator('.league-cast-roll')).toContainText('19')
    await button('Ganhar 1 Sorte').tap()
    await button('Aplicar Conjuração').tap()
    await expect(page.getByText('Conjuração rápida · Movimento usado')).toBeInViewport()
    await expect(page.getByText('Sorte 5', { exact: true })).toBeVisible()
    await expect(page.getByText('Movimento 0 m', { exact: true })).toBeVisible()
    await open.tap()
    await expect(quick).toHaveCount(0)
    await expect(button('Preparar Conjuração')).toBeEnabled()
  })
})

test('Conjurador · crítico de Feiticeira com 19 persiste até a escolha', async ({ page }) => {
  const save = savedCombatFixture()
  save.heroes[0].choices = { ...advancedPlayClass('sorcerer', 4), name: 'Iara', weapons: [] }
  const map = save.battle.encounter
  map.tokens[0].name = 'Iara'
  map.enemies[0].profileId = 'wolf'
  save.battle = beginLeagueBattle(map, save.heroes, 15260)!
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.getByText('Conjurar', { exact: true }).first().click()
  await expect(page.getByText(/Dificuldade 14 · Crítico 19/).first()).toBeInViewport()
  await button('Preparar Conjuração · Ação').click()
  await button('Rolar Conjuração').click()
  const check = page.locator('.league-cast-roll')
  await expect(check).toContainText('19')
  await expect(check).toContainText('Crítico')
  await page.reload()
  await expect(check).toContainText('19')
  await expect(page.getByRole('button', { name: /Somar atributo ao dano/ })).toBeVisible()
  await button('Ganhar 1 Sorte').click()
  await button('Aplicar Conjuração').click()
  await expect(page.getByText('Sorte 5', { exact: true })).toBeVisible()
  await page.getByText('Conjuração rápida · Movimento', { exact: true }).click()
  const extra = page.getByRole('combobox', { name: 'Dados adicionais' })
  await extra.selectOption({ label: '1' })
  const quick = button('Preparar com Movimento')
  await expect(quick).toBeDisabled()
  await expect(page.getByText(/Limite por Conjuração · 0/)).toBeVisible()
  await extra.selectOption({ label: '0' })
  await quick.click()
  await button('Usar Sorte · 1 · Vantagem').click()
  await expect(check).toContainText('Falha')
  await page.reload()
  await expect(check).toContainText('Falha')
  await expect(page.getByText('Sorte 4', { exact: true })).toBeVisible()
  await button('Rerrolar d20 · 1 Sorte').click()
  await expect(check).toContainText('Sucesso')
  await button('Confirmar teste').click()
  await button('Aplicar Conjuração').click()
  await expect(page.getByText('Conjuração rápida · Movimento usado')).toBeVisible()
  await expect(page.getByText('Sorte 3', { exact: true })).toBeVisible()
})

test.describe('Knack e benefícios de crítico', () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 800 } })

  for (const damage of [true, false]) test('Knack · mantém a Sorte após recarregar e aplicar ' + (damage ? 'dano' : 'Sorte'), async ({ page }) => {
    const save = savedCombatFixture()
    const c = { ...advancedPlayClass('rogue', 4), name: 'Iara' }
    c.tracking = { ...c.tracking, inventory: [{ id: 'dagger', quantity: 1 }] }
    c.weapons = [{ item: 'dagger', copy: 1, grip: '1h' }]
    save.heroes[0].choices = c
    const map = save.battle.encounter
    map.tokens[0].name = 'Iara'
    map.enemies[0].profileId = 'wolf'
    save.battle = beginLeagueBattle(map, save.heroes, 15500)!
    await page.addInitScript(raw => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
    }, JSON.stringify(save))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await button('Atacar').tap()
    await button('Rolar ataque').tap()
    const hit = button('Somar atributo ao dano · +6 · +1 Sorte')
    const luck = button('Ganhar 2 Sorte')
    await expect(hit).toBeInViewport({ ratio: 1 })
    await expect(luck).toBeInViewport({ ratio: 1 })
    await (damage ? hit : luck).tap()
    const total = page.getByText(damage ? 'Sorte 5' : 'Sorte 6', { exact: true })
    await expect(total).toBeInViewport()
    await page.reload()
    await expect(total).toBeInViewport()
    await button('Aplicar resultado').tap()
    await expect(page.getByText(damage ? 'Iara → #4 · −9 PV' : 'Iara → #4 · −3 PV')).toBeInViewport()
    await expect(total).toBeInViewport()
  })

  for (const luck of [true, false]) test('armadilha de fogo · crítico com ' + (luck ? 'Sorte e meio dano' : 'esquiva'), async ({ page }) => {
    const party = savedTrappedContainerExploration()
    party.exploration!.containers![0].trap = { save: 'reflex', die: 6, count: 2, damageType: 'fire', halfOnSave: true }
    const triggered = advanceExploration(enterExploration(party)!, { kind: 'container-open', hero: 1, token: 11 })!
    await page.addInitScript(raw => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
    }, JSON.stringify(triggered))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await button('Rolar Resistência').tap()
    const avoid = button('Evitar efeito')
    const risk = button('Ganhar 1 Sorte · ½ dano')
    await expect(avoid).toBeFocused()
    await page.reload()
    await expect(avoid).toBeInViewport({ ratio: 1 })
    await expect(risk).toBeInViewport({ ratio: 1 })
    await (luck ? risk : avoid).tap()
    await expect(page.getByText(luck ? /3 PV perdidos · Fogo/ : /evitou a armadilha.*Fogo/)).toBeInViewport()
    await expect(button('Recolher moedas · 49 o')).toBeInViewport()
    await page.reload()
    await expect(page.getByText(luck ? 'Sorte 5' : 'Sorte 4', { exact: true })).toBeVisible()
    await expect(risk).toHaveCount(0)
  })
})

test.describe('Imposição de Mãos', () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 800 } })
  test('libera a viagem pelo mapa ao curar o viajante paralisado', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const save = savedCombatFixture()
    save.heroes[0].choices = { ...advancedPlayClass('revelator', 4), name: 'Lia' }
    save.heroes.push({ id: 2, choices: { ...advancedPlayClass('vanguard', 1), name: 'Leo', tracking: { hp: 1,
      conditions: [{ id: 'sickened', note: '' }, { id: 'blinded', note: '' }, { id: 'paralyzed', note: '' }] } } })

    const town = { ...save, distanceFromTown: 0, battle: undefined }
    await page.addInitScript(raw => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
    }, JSON.stringify(town))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const travel = button('Rumo às ruínas')
    const remedy = button('Lia · Imposição de Mãos · 1 Mana')
    await expect(travel).toBeDisabled()
    await expect(page.getByText('Leo · Paralisado · Não pode viajar.')).toBeInViewport()
    await expect(remedy).toBeInViewport({ ratio: 1 })
    await remedy.tap()
    await expect(page.getByText('Leo · 1 → 4/4 PV')).toBeInViewport()
    await button('Curar · 1 Mana').tap()
    await expect(page.getByText(/^Lia → Leo · \+3 PV/).first()).toBeInViewport()
    await expect(travel).toBeEnabled()
    await page.reload()
    await expect(remedy).toHaveCount(0)
    await expect(page.getByText(/Última cura · Lia → Leo · \+3 PV/)).toBeVisible()
    await travel.tap()
    await page.getByRole('combobox', { name: 'Navegador' }).tap()
    await expect(page.getByRole('option', { name: /^Leo/ })).toBeVisible()
  })

  test('recupera o turno do aliado, preserva a Ação e recarrega a cura sem repetir o custo', async ({ page }) => {
    const save = savedCombatFixture()
    save.heroes[0].choices = { ...advancedPlayClass('revelator', 4), name: 'Lia' }
    save.heroes.push({ id: 2, choices: { ...advancedPlayClass('vanguard', 1), name: 'Leo', tracking: { hp: 1,
      conditions: [{ id: 'sickened', note: '' }, { id: 'blinded', note: '' }, { id: 'paralyzed', note: '' }] } } })
    const map = save.battle.encounter
    map.enemies[0].profileId = 'wolf'
    map.heroIds.push(2)
    map.tokens.push({ id: 5, heroId: 2, name: 'Leo', x: 0, y: 1, kind: 'hero', color: 'green', symbol: 'initials' })
    save.battle = beginLeagueBattle(map, save.heroes, 15260)!
    await page.addInitScript(raw => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
    }, JSON.stringify(save))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const heal = button('Imposição de Mãos · 1 Mana')
    await expect(heal).toBeInViewport({ ratio: 1 })
    await heal.tap()
    await expect(page.getByText('Leo · Enjoado −2')).toBeInViewport()
    await expect(page.getByText(/Ao curar, remove Cego, Paralisado, Enjoado/)).toBeInViewport()
    await page.keyboard.press('Escape')
    await expect(heal).toBeFocused()
    await heal.tap()
    const move = button('Curar · Movimento')
    await expect(move).toBeInViewport({ ratio: 1 })
    await move.tap()
    await expect(page.getByRole('status').filter({ hasText: /Leo · \+3 PV.*Removeu Cego, Paralisado, Enjoado.*−1 Mana · Movimento/ }).first()).toBeInViewport()
    await page.reload()
    await heal.tap()
    await expect(move).toHaveCount(0)
    await expect(page.getByText(/Lia · Mana 1 → 0/)).toBeInViewport()
    await button('Curar · 1 Ação').tap()
    await expect(heal).toHaveCount(0)
    await expect(page.getByText('Imposição de Mãos · Falta 1 Mana')).toBeInViewport()
    await page.getByText('Leo', { exact: true }).first().tap()
    await button('Aproximar de #4 · 2,83 m').tap()
    await expect(button('Atacar')).toBeEnabled()
    await expect(button('Atacar')).toBeInViewport()
  })
})

test.describe('Forma Gasosa', () => {
  function loadout(hero: ReturnType<typeof savedCombatFixture>['heroes'][number]) {
    const c = hero.choices
    c.tracking = { ...c.tracking, inventory: ['potion-gaseous-form', 'dagger', 'shield'].map(id => ({ id, quantity: 1 })) }
    c.weapons = [{ item: 'dagger', copy: 1, grip: '1h' }, { item: 'shield', copy: 1, grip: '1h' }]
  }
  async function open(page: Page, save: unknown) {
    await page.addInitScript(raw => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
    }, JSON.stringify(save))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    await expect(page.locator('.gm-grid canvas[data-battlefield=ready]')).toBeVisible()
    return (name: string) => page.getByRole('button', { name, exact: true })
  }

  test('atravessa a parede e retoma uma defesa falha sem perder PV', async ({ page }) => {
    await page.setViewportSize({ width: 1060, height: 720 })
    const save = savedCombatFixture('vanguard')
    loadout(save.heroes[0])
    save.battle.encounter.enemies[0].profileId = 'wolf'
    save.battle = beginLeagueBattle(save.battle.encounter, save.heroes, 1)!
    const button = await open(page, save)
    await button('Beber poção').click()
    await expect(page.getByText('Ficam no chão aqui · Adaga, Escudo, Roupas Comuns')).toBeVisible()
    await button('Beber').click()
    await expect(button('Atacar')).toHaveCount(0)
    await page.getByRole('combobox', { name: 'Deslocamento', exact: true }).selectOption('phase')
    const grid = page.locator('.gm-grid')
    await clickLeagueCell(grid, 5.5, 3.5)
    await expect(page.getByText(/Movimento 5,06 m/).first()).toBeVisible()
    await button('Encerrar turno dos heróis').click()
    await expect(page.getByText(/Forma Gasosa · Imune ao dano/)).toBeVisible()
    await button('Rolar Resistência').click()
    await expect(page.getByText('Falha', { exact: true })).toBeVisible()
    await page.reload()
    await expect(page.getByText('Falha', { exact: true })).toBeVisible()
    await expect(page.getByText(/Equipamento no chão ×3 · 2, 2/)).toBeVisible()
    await button('Confirmar Resistência').click()
    await expect(page.getByText(/Última defesa · 0 de dano · Lia/).first()).toBeVisible()
    await expect(button('Atacar')).toHaveCount(0)
    await button('Ficha do herói').click()
    await expect(page.getByText('Forma Gasosa · não pode equipar itens.')).toBeVisible()
  })

  test.describe('recuperação', () => {
    test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })
    test('distingue as duas adagas e preserva o óleo na segunda ao recarregar', async ({ page }) => {
      const save = enterExploration(savedFloorTrapExploration())!
      loadout(save.heroes[0])
      const c = save.heroes[0].choices
      c.tracking = { ...c.tracking, inventory: [{ id: 'dagger', quantity: 2 }, { id: 'potion-gaseous-form', quantity: 1 }],
        weaponOils: [{ item: 'dagger', copy: 2, oil: 'oil-bladefire' }] }
      c.weapons[1] = { item: 'dagger', copy: 2, grip: '1h' }
      const button = await open(page, save)
      await button('Beber poção').tap()
      await expect(page.getByText(/Adaga \(Óleo de Lâmina Flamejante\)/)).toBeInViewport()
      await button('Beber').tap()
      const pile = button('Equipamento no chão')
      await pile.tap()
      const item = page.getByRole('combobox', { name: 'Item', exact: true })
      await item.selectOption('dagger')
      await expect(page.getByText(/Restam deste item · 0 · Outros itens ×2/)).toBeInViewport()
      await button('Recolher item').tap()
      await expect(page.getByText(/Lia · \+1 Adaga/)).toBeInViewport()
      await page.reload()
      await pile.tap()
      await expect(item).toHaveValue('dagger:0')
      await expect(page.getByText(/Restam deste item · 0 · Outros itens ×1/)).toBeInViewport()
      await button('Recolher item').tap()
      await expect(page.getByText(/Lia · \+1 Adaga · Óleo de Lâmina Flamejante · Total Adaga ×2/)).toBeInViewport()
    })

    test('recolhe o que caiu sem reequipar nem contar como tesouro', async ({ page }) => {
      const save = enterExploration(savedFloorTrapExploration())!
      loadout(save.heroes[0])
      const button = await open(page, save)
      await button('Beber poção').tap()
      await button('Beber').tap()
      const pile = button('Equipamento no chão')
      await expect(pile).toBeInViewport()
      await page.reload()
      await pile.tap()
      await expect(page.getByText(/Restam deste item · 0 · Outros itens ×2/)).toBeInViewport()
      for (const item of ['Adaga', 'Escudo', 'Roupas Comuns']) {
        await expect(button('Recolher item')).toBeInViewport({ ratio: 1 })
        await button('Recolher item').tap()
        await expect(page.getByText(new RegExp('Lia · \\+1 ' + item))).toBeVisible()
        await expect(button('Equipar · Mão esquerda · Grátis')).toHaveCount(0)
      }
      await page.reload()
      await expect(page.getByText(/Cenas de exploração · 1/).first()).toBeVisible()
      await expect(pile).toHaveCount(0)
      await expect(page.getByText(/0 \/ 50 o · \+0 XP/).first()).toBeVisible()
    })
  })
})

test.describe('Poção de Controle', () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 800 } })

  for (const [type, profile] of [['beast', 'spider-giant'], ['monster', 'skeleton'], ['person', 'archer']] as const)
    test(type + ' · conserva a Vontade e anuncia a passagem antes da ordem', async ({ page }) => {
      const party = savedCombatFixture('vanguard')
      const c = party.heroes[0].choices
      c.tracking = { ...c.tracking, inventory: [{ id: 'potion-control-' + type, quantity: 1 }] }
      const board = party.battle.encounter
      board.enemies[0].profileId = profile
      party.battle = beginLeagueBattle(board, party.heroes, 15260)!
      await page.addInitScript(raw => {
        if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
      }, JSON.stringify(party))
      await page.goto('/liga-ruinosa/index.html')
      await disconnectInstalledLeague(page)
      const tap = async (name: string) => {
        const button = page.getByRole('button', { name, exact: true })
        await expect(button).toBeInViewport({ ratio: 1 })
        await button.tap()
      }
      await tap('Beber poção')
      await tap('Beber')
      await tap('Controlar · Pular Movimento')
      await expect(page.getByText('Sucesso · sob controle')).toBeVisible()
      await page.reload()
      await expect(page.getByText('19', { exact: true }).first()).toBeVisible()
      await tap('Confirmar Controle')
      await expect(page.getByText(/Comande na próxima rodada/)).toBeInViewport()
      await tap('Encerrar turno dos heróis')
      await expect(page.getByText(/Dê uma ordem para conseguir passagem/)).toBeInViewport()
      await tap('Comandar · Movimento')
      await tap('Ordenar que dê passagem')
      await expect(page.getByText(/Rodada 2 · Passagem pacífica/)).toBeVisible()
      await page.reload()
      await tap('Voltar ao exterior')
    })
})

test.describe('Sentidos emprestados', () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 800 } })

  for (const sight of [true, false]) test(sight ? 'Clarividência' : 'Clariaudiência', async ({ page }) => {
    const party = savedCombatFixture()
    const c = party.heroes[0].choices
    if (sight) Object.assign(c, advancedPlayClass('alchemist', 1), { name: 'Lia' })
    c.tracking = { ...c.tracking, inventory: [{ id: sight ? 'potion-clairvoyance' : 'potion-clairaudience', quantity: 1 }] }
    const board = party.battle.encounter
    board.spellZones = [{ id: 1, caster: 1, kind: 'fog', duration: 'round', cells: [{ x: 1, y: 1 }] }]
    board.enemies.push({ ...board.enemies[0], id: 5, name: 'Lobo', profileId: 'wolf', conditions: [] })
    board.tokens.push({ ...board.tokens[1], id: 5, enemyId: 5, x: 1, y: sight ? 4 : 2, name: 'Lobo' })
    party.battle = beginLeagueBattle(board, party.heroes, 15260)!
    await page.addInitScript(raw => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
    }, JSON.stringify(party))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await expect(page.getByText('Desvantagem −d6', { exact: true })).toBeVisible()
    await button('Beber poção').tap()
    await button(sight ? 'Beber · abrir mão do Movimento' : 'Beber').tap()
    const wolf = button('#5 · Lobo')
    await expect(wolf).toBeInViewport({ ratio: 1 })
    const before = await wolf.boundingBox()
    await wolf.tap()
    if (sight) {
      await expect(button('Atacar')).toBeInViewport({ ratio: 1 })
      await expect(page.getByText(/Clarividência evita a névoa/)).toBeInViewport()
      await button('Atacar').tap()
      await page.reload()
      await expect(page.getByText(/Clarividência evita a névoa/)).toBeInViewport()
      await button('Cancelar ataque').tap()
      await expect(button('Atacar')).toBeInViewport()
    } else {
      await expect(wolf).toHaveAttribute('aria-pressed', 'true')
      expect(await wolf.boundingBox()).toEqual(before)
      await button('#4 · Sentinela').tap()
      await expect(page.getByText(/Pode ouvir respostas de/)).toBeInViewport()
      await page.reload()
      await expect(wolf).toHaveAttribute('aria-pressed', 'true')
      await expect(button('#4 · Sentinela')).toHaveAttribute('aria-pressed', 'true')
      await expect(button('Encerrar turno dos heróis')).toBeInViewport()
    }
  })
})

test.describe('Perceber um atacante invisível', () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 800 } })

  test('ESP não revela a gosma cinzenta', async ({ page }) => {
    const party = savedCombatFixture()
    const c = party.heroes[0].choices
    c.tracking = { ...c.tracking, inventory: [{ id: 'potion-esp', quantity: 1 }] }
    const foe = party.battle.encounter.enemies[0]
    foe.profileId = 'grey-ooze'
    foe.conditions = ['invisible']
    party.battle = beginLeagueBattle(party.battle.encounter, party.heroes, 15260)!
    await page.addInitScript(raw => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
    }, JSON.stringify(party))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await button('Beber poção').tap()
    await button('Beber').tap()
    await button('Focar · Grátis').tap()
    await page.reload()
    await expect(page.getByText(/nenhuma mente detectada/)).toBeVisible()
    await expect(page.locator('.gm-grid .gm-marker[data-token="2"]')).toHaveCount(0)
  })

  for (const id of ['telepath', 'witchsight', 'potion-esp']) test(id, async ({ page }) => {
    const party = savedCombatFixture()
    const c = party.heroes[0].choices
    if (id === 'potion-esp') c.tracking = { ...c.tracking, inventory: [{ id, quantity: 1 }] }
    else {
      c.perks = { initial: { id } }
      if (id === 'telepath') {
        c.array = 6
        c.base = { ...c.base, awareness: 3, reason: 7, luck: 2 }
        c.trainings = { ...c.trainings, 2: 'arcana', 3: 'craft' }
        c.tracking = { ...c.tracking, luck: 2 }
      } else c.trainings = { ...c.trainings, 0: 'arcana' }
    }
    const foe = party.battle.encounter.enemies[0]
    foe.profileId = 'wolf'
    foe.conditions = ['invisible']
    party.battle = beginLeagueBattle(party.battle.encounter, party.heroes, 15260)!
    await page.addInitScript(raw => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
    }, JSON.stringify(party))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const marker = page.locator('.gm-grid .gm-marker[data-token="2"]')
    await expect(page.getByText('Alvo invisível', { exact: true })).toBeVisible()
    await expect(marker).toHaveCount(0)
    if (id === 'potion-esp') {
      await button('Beber poção').tap()
      await expect(page.getByText(/Pedra densa e metal/)).toBeVisible()
      await button('Beber').tap()
      await expect(marker).toHaveCount(0)
      await button('Focar · Grátis').tap()
    } else {
      const action = button('Focar · 1 Ação')
      const move = button('Focar · Pular Movimento')
      await expect(action).toBeInViewport({ ratio: 1 })
      await expect(move).toBeInViewport({ ratio: 1 })
      expect((await action.boundingBox())!.y).toBe((await move.boundingBox())!.y)
      await (id === 'telepath' ? action : move).tap()
    }
    await expect(marker).toHaveCount(1)
    if (id === 'witchsight') {
      await expect(page.getByText(/percebe o alvo invisível/)).toBeInViewport()
      await button('Atacar').tap()
      await page.reload()
      await button('Cancelar ataque').tap()
      await expect(page.getByText(/percebe o alvo invisível/)).toBeInViewport()
      await expect(button('Atacar')).toBeInViewport()
      return
    }
    await button('Encerrar turno dos heróis').tap()
    const sense = page.getByText(/percebe o atacante invisível/)
    await expect(sense).toBeInViewport()
    await page.reload()
    await expect(sense).toBeInViewport()
    await button('Rolar Resistência').tap()
    await button('Confirmar Resistência').tap()
    if (id === 'potion-esp') {
      await expect(page.getByText(/Extrassensorial · 359 rodadas/)).toBeVisible()
      await button('Encerrar Concentração · Telepatia').tap()
      await expect(marker).toHaveCount(0)
      await expect(page.getByText('Alvo invisível', { exact: true })).toBeVisible()
    }
  })
})

test.describe('Atirador de Elite', () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 800 } })

  test('apresenta o custo antes da mira e da flecha e conserva o Foco ao cancelar', async ({ page }) => {
    const party = savedCombatFixture()
    const c = party.heroes[0].choices
    Object.assign(c, { array: 6, base: { ...c.base, awareness: 7, luck: 2 }, trainings: { ...c.trainings, 0: 'ranged' },
      perks: { initial: { id: 'sharpshooter' } }, purchases: [{ id: 'longbow', quantity: 1 }, { id: 'arrow', quantity: 3 }],
      weapons: [{ item: 'longbow', copy: 1, grip: '2h', hand: 'left' }] })
    party.battle.encounter.tokens[1].x = 3
    party.battle = beginLeagueBattle(party.battle.encounter, party.heroes, 15260)!
    await page.addInitScript(raw => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
    }, JSON.stringify(party))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const aim = page.getByRole('button', { name: /Atirador de Elite.*19.*18/ })
    await expect(aim).toBeInViewport({ ratio: 1 })
    await aim.tap()
    await expect(page.getByText(/Crítico 18\+/)).toBeInViewport()
    await button('Atacar').tap()
    await expect(page.getByText('Flecha · 3 → 2 · mesmo se errar')).toBeInViewport()
    await page.reload()
    await expect(page.getByText(/Crítico 18\+/)).toBeInViewport()
    await button('Cancelar ataque').tap()
    await expect(page.getByText(/Flecha ×3/)).toBeInViewport()
    await expect(page.getByText('Atirador de Elite · Foco até se mover')).toBeInViewport()
    await button('Ficha do herói').tap()
    await page.getByText('Traços, habilidades e talentos').tap()
    await page.getByText('Atirador de Elite', { exact: true }).tap()
    await expect(page.getByText(/Abra mão do movimento/)).toBeInViewport()
  })
})

test.describe('Poção de Metamorfose', () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 800 } })

  test('paga o terreno difícil e recupera o espaço da Fera após sair do aperto', async ({ page }) => {
    await page.setViewportSize({ width: 1060, height: 730 })
    const party = savedCombatFixture()
    const c = party.heroes[0].choices
    c.tracking = { ...c.tracking, inventory: [{ id: 'potion-polymorph', quantity: 1 }] }
    party.battle.encounter.enemies[0].profileId = 'wolf'
    party.battle = beginLeagueBattle(party.battle.encounter, party.heroes, 15260)!
    await page.addInitScript(raw => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
    }, JSON.stringify(party))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await button('Beber poção').tap()
    await expect(button('Beber')).toBeDisabled()
    const picker = page.getByRole('combobox', { name: 'Forma da Fera' })
    await picker.selectOption('elephant')
    await expect(page.getByText(/Enorme · Andar 16 m/)).toBeVisible()
    await button('Beber').tap()
    await expect(page.getByText(/Sem espaço · Terreno difícil/)).toBeVisible()
    await clickLeagueCell(page.locator('.gm-grid'), 1.5, 4.5)
    await expect(page.getByText(/Sem espaço · Terreno difícil/)).toHaveCount(0)
    await expect(page.getByRole('list', { name: 'PV dos heróis' })).toContainText('Movimento 4 m')
    await page.reload()
    await expect(page.getByRole('list', { name: 'PV dos heróis' })).toContainText('Movimento 4 m')
    await expect(page.getByText(/Elefante · 360 rodadas · Armadura 2/)).toBeVisible()
  })

  for (const roll of [false, true]) test(roll ? 'conserva o d66 e exige uma variante de cavalo' : 'morde como lobo após recarregar', async ({ page }) => {
    const party = savedCombatFixture()
    const c = party.heroes[0].choices
    c.tracking = { ...c.tracking, inventory: [{ id: 'potion-polymorph', quantity: 1 }] }
    party.battle.encounter.enemies[0].profileId = 'wolf'
    party.battle = beginLeagueBattle(party.battle.encounter, party.heroes, roll ? 10682531 : 15260)!
    await page.addInitScript(raw => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
    }, JSON.stringify(party))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await button('Beber poção').tap()
    await expect(button('Beber')).toBeDisabled()
    const picker = page.getByRole('combobox', { name: 'Forma da Fera' })
    await picker.selectOption('wolf')
    await expect(page.getByText('Mordida · d6')).toBeInViewport()
    if (roll) await picker.selectOption('d66')
    await button('Beber').tap()
    if (roll) {
      const dialog = page.getByRole('dialog', { name: /32 · Cavalo/ })
      await expect(dialog).toContainText('A dose já foi gasta')
      await page.reload()
      await expect(dialog).toBeInViewport()
      await expect(picker.locator('option')).toHaveCount(4)
      await picker.selectOption('horse-war')
      await expect(dialog).toContainText('Coice · d6')
      await button('Usar esta ficha').tap()
      await button('Ficha do herói').tap()
      await expect(page.getByRole('dialog')).toContainText('d66 · 32 · Cavalo → Cavalo de Guerra')
      await page.keyboard.press('Escape')
    }
    const timer = page.getByText(roll ? /Cavalo de Guerra · 360 rodadas/ : 'Lobo · 360 rodadas')
    await expect(timer).toBeVisible()
    await page.reload()
    await expect(timer).toBeVisible()
    await expect(page.getByRole('list', { name: 'PV dos heróis' })).toContainText('Movimento 16 m')
    await expect(button('Atacar')).toBeDisabled()
    await button('Encerrar turno dos heróis').tap()
    await button('Rolar Resistência').tap()
    if (roll) {
      await button('Rerrolar d20 · 1 Sorte').tap()
      await button('Rerrolar d20 · 1 Sorte').tap()
    }
    await button('Confirmar Resistência').tap()
    await expect(button('Atacar')).toBeInViewport({ ratio: 0.99 })
    if (!roll) {
      await expect(page.getByText('Lobo · 359 rodadas')).toBeVisible()
      await expect(page.getByRole('combobox', { name: 'Arma', exact: true }).locator('option:checked')).toHaveText('Mordida')
      await button('Atacar').tap()
      await button('Usar Sorte · 1 · Vantagem').tap()
      await button('Confirmar ataque').tap()
      await button('Aplicar resultado').tap()
      await expect(page.getByText(/Lia → #4 · −3 PV/)).toBeVisible()
    }
  })
})

test.describe('Poção de Fúria', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })

  test('preserva o dado por rodada e mantém o ataque sem oferecer o preparo do sopro', async ({ page }) => {
    const party = savedCombatFixture()
    const c = party.heroes[0].choices
    c.tracking = { ...c.tracking, inventory: [{ id: 'potion-anger-i', quantity: 1 }] }
    party.battle.encounter.enemies[0].profileId = 'wolf'
    party.battle = beginLeagueBattle(party.battle.encounter, party.heroes, 15260)!
    await page.addInitScript(raw => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
    }, JSON.stringify(party))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await button('Beber poção').tap()
    await expect(page.getByRole('dialog')).toContainText('Não pode recuar')
    await button('Beber').tap()
    await expect(page.getByText('Fúria · Cd4 · sem recuo')).toBeInViewport()
    await page.reload()
    await expect(page.getByRole('list', { name: 'PV dos heróis' })).toContainText('Em Fúria')
    await button('Encerrar turno dos heróis').tap()
    await button('Rolar Resistência').tap()
    await button('Confirmar Resistência').tap()
    const result = page.getByText('Fúria · rolou 3 · Cd4 · sem recuo')
    await expect(result).toBeInViewport()
    await expect(page.getByRole('button', { name: /Preparar sopro/ })).toHaveCount(0)
    await button('Atacar').tap()
    await button('Cancelar ataque').tap()
    await page.reload()
    await expect(result).toBeInViewport()
    await expect(button('Atacar')).toBeEnabled()
  })
})

test.describe('Poção de Levitação', () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 800 } })

  async function courtyard(page: Page, lastRound = false) {
    const party = savedCombatFixture()
    const c = party.heroes[0].choices
    const item = 'potion-levitation'
    if (!lastRound) c.tracking = { ...c.tracking, inventory: [{ id: item, quantity: 1 }] }
    const board = party.battle.encounter
    board.enemies[0].profileId = 'wolf'
    const heroes = lastRound ? [{ ...party.heroes[0], potions: [{ id: item, rounds: 1 }] }] : party.heroes
    const battle = beginLeagueBattle(board, heroes, 15260)!
    if (lastRound) {
      battle.encounter.acted = { heroIds: [1], enemyIds: [] }
      party.battle = advanceLeagueBattle(battle, { kind: 'altitude', hero: 1, feet: 10 })!
    } else party.battle = battle
    await page.addInitScript(raw => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
    }, JSON.stringify({ ...party, heroes: party.battle.heroes }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    return (name: string) => page.getByRole('button', { name, exact: true })
  }

  test('sobe, retoma sobre a fera e evita a mordida', async ({ page }) => {
    const button = await courtyard(page)
    await button('Beber poção').tap()
    await button('Beber').tap()
    await page.getByRole('combobox', { name: /Altura · 0 m/ }).selectOption('10')
    await button('Subir · −4 m').tap()
    const roster = page.getByRole('list', { name: 'PV dos heróis' })
    await expect(roster).toContainText('Movimento 10 m')
    await page.reload()
    await expect(roster).toContainText('Altura 4 m')
    await button('Encerrar turno dos heróis').tap()
    await expect(page.getByText(/Sem ataque · Alvos em outra altura/)).toBeInViewport()
    await expect(roster).toContainText('4 / 4 PV')
    await button('Pousar · −4 m').tap()
    await expect(button('Atacar')).toBeEnabled()
  })

  for (const land of [true, false]) test('última rodada · ' + (land ? 'volta e pousa' : 'cai uma vez'), async ({ page }) => {
    const button = await courtyard(page, true)
    const end = button('Encerrar turno dos heróis')
    await expect(end).toContainText('risco de queda')
    await end.tap()
    const warning = page.getByRole('dialog')
    await expect(warning).toContainText('Lia · 4 m · 1d6')
    await expect(warning).toContainText('Ainda pode pousar por 4 m')
    if (land) {
      await button('Cancelar').tap()
      await expect(page.getByRole('list', { name: 'PV dos heróis' })).toContainText('Movimento 10 m')
      await button('Pousar · −4 m').tap()
      await expect(end).not.toContainText('risco de queda')
      await end.tap()
      await button('Obter Vantagem · 1 Sorte').tap()
      await button('Confirmar Resistência').tap()
      await expect(page.getByText(/Última defesa · 0 de dano/)).toBeInViewport()
      await expect(button('Atacar')).toBeEnabled()
      await expect(button('Atacar')).toBeInViewport({ ratio: 0.99 })
    } else {
      await button('Encerrar mesmo assim').tap()
      const loss = page.getByText(/Queda · Lia · 1d6 .6. · −4 PV/)
      await expect(loss).toBeInViewport()
      await page.reload()
      await expect(loss).toBeInViewport()
      await expect(page.getByRole('list', { name: 'PV dos heróis' })).toContainText('Caído · Sem PV')
      await button('Avançar até o amanhecer').tap()
      await expect(page.getByText('De volta à vida')).toBeInViewport()
    }
  })
})

test.describe('Tamanho e fonte da arma', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })

  for (const [id, size, die] of [['growth', 'Grande', '2d8'], ['diminution', 'Pequeno', 'd6']]) {
    test('prevê a espada, conserva a dose e mostra o ataque depois de mover · ' + id, async ({ page }) => {
      if (id === 'growth') await page.setViewportSize({ width: 360, height: 800 })
      const party = savedCombatFixture()
      const c = party.heroes[0].choices
      c.purchases = [{ id: 'longsword', quantity: 1 }]
      c.weapons = [{ item: 'longsword', copy: 1, grip: '1h' }]
      c.tracking = { ...c.tracking, inventory: [{ id: 'potion-' + id, quantity: 1 }] }
      party.battle = beginLeagueBattle(party.battle.encounter, party.heroes, 15260)!
      await page.addInitScript(raw => {
        if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
      }, JSON.stringify(party))
      await page.goto('/liga-ruinosa/index.html')
      await disconnectInstalledLeague(page)
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      const attack = button('Atacar')
      await expect(attack).toBeInViewport({ ratio: 0.99 })
      await expect(page.getByRole('combobox', { name: 'Fonte de dano' })).toHaveValue('slash')
      await button('Beber poção').tap()
      await expect(page.getByText('Tamanho · Médio → ' + size)).toBeInViewport()
      await expect(page.getByText('Espada longa · d8 → ' + die)).toBeInViewport()
      await button('Beber').tap()
      await button('Encerrar turno dos heróis').tap()
      await button('Obter Vantagem · 1 Sorte').tap()
      await button('Confirmar Resistência').tap()
      await expect(page.getByText(/359 rodadas/)).toBeVisible()
      await page.reload()
      await expect(page.getByRole('list', { name: 'PV dos heróis' })).toContainText(size)
      await clickLeagueCell(page.locator('.gm-grid'), 4.5, 5.5)
      await expect(attack).toBeEnabled()
      await expect(attack).toBeInViewport({ ratio: 0.99 })
      await attack.tap()
      await expect(page.getByText(new RegExp('Espada Longa · Corte ' + die))).toBeInViewport()
      await button('Cancelar ataque').tap()
      await expect(attack).toBeInViewport({ ratio: 0.99 })
      await expect(page.getByText(/359 rodadas/)).toBeVisible()
    })
  }
})

for (const foe of ['archer', 'flying-sword']) test('Poção de Invisibilidade · percepção de ' + foe, async ({ page }) => {
  const sword = foe === 'flying-sword'
  await page.setViewportSize(sword ? { width: 390, height: 844 } : { width: 1060, height: 730 })
  const party = savedCombatFixture()
  const choices = party.heroes[0].choices
  choices.tracking = { ...choices.tracking, inventory: [{ id: 'potion-invisibility', quantity: 1 }] }
  party.battle.encounter.enemies[0].profileId = foe
  party.battle = beginLeagueBattle(party.battle.encounter, party.heroes, 113)!
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(party))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Beber poção').click()
  await button('Beber').click()
  await button('Encerrar turno dos heróis').click()
  if (sword) {
    await expect(page.getByText('Visão cega · detecta alvos invisíveis')).toBeInViewport()
  } else {
    await expect(page.getByText(/Nenhum alvo percebido/)).toBeInViewport()
    await button('Atacar').click()
    await expect(page.getByText(/Atacar encerra a poção/)).toBeInViewport()
    await button('Cancelar ataque').click()
    await expect(page.getByText('Poção de Invisibilidade · 359 rodadas')).toBeVisible()
    await button('Atacar').click()
    await button('Rolar ataque').click()
    await expect(button('Confirmar ataque')).toBeVisible()
    await page.reload()
    await button('Confirmar ataque').click()
    await expect(page.getByText(/Lia → #4 · Errou/)).toBeVisible()
    await expect(page.getByText('Invisível', { exact: true })).toHaveCount(0)
    await button('Encerrar turno dos heróis').click()
    const wall = page.locator('.gm-grid [data-scenery=wall][data-span-y="3"]')
    const bounds = await wall.boundingBox()
    const label = await wall.locator('.gm-marker-caption').boundingBox()
    expect(label!.y + label!.height).toBeLessThan(bounds!.y + bounds!.height)
  }
  await expect(button('Rolar Resistência')).toBeInViewport()
})

test.describe('Enguia · resposta no telefone', () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 800 } })
  for (const id of ['potion-freedom', 'potion-shock-resistance']) test('retoma o choque e sai da cidade ao amanhecer · ' + id, async ({ page }) => {
    const party = savedCombatFixture()
    const choices = party.heroes[0].choices
    choices.tracking = { ...choices.tracking, inventory: [{ id, quantity: 1 }] }
    party.battle.encounter.enemies[0].profileId = 'electric-eel'
    party.battle = beginLeagueBattle(party.battle.encounter, party.heroes, 113)!
    await page.addInitScript(raw => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
    }, JSON.stringify(party))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await button('Beber poção').tap()
    await button('Beber').tap()
    await button('Encerrar turno dos heróis').tap()
    const shock = id === 'potion-shock-resistance'
    const panel = page.getByRole('region', { name: 'Resistência pendente' })
    await expect(panel).toContainText(shock ? 'Fortitude 10 · Poção +2 já incluída' : 'Fortitude 12')
    await expect(panel).toContainText(shock ? '2d6 · Poção −2' : 'Imune a Paralisado')
    await button('Rolar Resistência').tap()
    await expect(panel.getByRole('status').filter({ hasText: 'Falha' })).toBeVisible()
    await expect(panel.locator('.league-save-rerolls button')).toBeInViewport({ ratio: 1 })
    await page.reload()
    await expect(button('Confirmar Resistência')).toBeInViewport({ ratio: 1 })
    await expect(panel.locator('.league-save-rerolls button')).toBeInViewport({ ratio: 1 })
    await button('Confirmar Resistência').tap()
    await expect(page.getByText(shock ? /8 de dano · 5 \+ 6 nos dados · Poção −2 · Armadura −1/ : 'Última defesa · 10 de dano · Lia')).toBeVisible()
    await page.reload()
    await button('Avançar até o amanhecer').tap()
    await expect(button('Rumo às ruínas')).toBeEnabled()
    await button('Rumo às ruínas').tap()
    await expect(button('Viajar por uma Jornada')).toBeEnabled()
  })
})

test('Poção de Metamorfose · voa como falcão e usa a Armadura da Fera ao pousar', async ({ page }) => {
  await page.setViewportSize({ width: 1060, height: 730 })
  const party = enterExploration(savedFloorTrapExploration())!
  const choices = party.heroes[0].choices
  choices.tracking = { ...choices.tracking, inventory: [{ id: 'potion-polymorph', quantity: 1 }] }
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(party))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const grid = page.locator('.gm-grid')
  await button('Beber poção').click()
  await page.getByRole('combobox', { name: 'Forma da Fera' }).selectOption('hawk')
  await button('Beber').click()
  const mode = page.getByRole('combobox', { name: 'Deslocamento' })
  await expect(mode).toBeInViewport({ ratio: 1 })
  await mode.selectOption('fly')
  await expect(page.getByText(/Pode acionar armadilhas ao pousar/)).toBeInViewport()
  await clickLeagueCell(grid, 1.5, 3.5)
  await expect(page.getByText(/Falcão · 5 Cenas · Armadura 0/)).toBeInViewport()
  // The hero flies across the very square we want to click next. During
  // traversal the shared renderer correctly picks the moving hero there.
  await expect.poll(() => grid.evaluate(el => el.getAnimations({ subtree: true })
    .some(a => a.id === 'gm-traversal' && a.playState !== 'finished'))).toBe(false)
  await expect(page.getByText('2/36', { exact: true })).toBeVisible()
  await clickLeagueCell(grid, 1.5, 2.5)
  await expect(page.getByText(/Contusão · 1d6 · Armadura 0/)).toBeInViewport()
  await page.reload()
  await expect(page.getByText(/Lia · 4 PV · Reflexo 8/)).toBeInViewport()
  await expect(button('Rolar Resistência')).toBeInViewport()
})

test('Voo · atravessa o piso, pousa na armadilha e recupera o crítico sem gastar Sorte', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const party = enterExploration(savedFloorTrapExploration())!
  const choices = party.heroes[0].choices
  choices.tracking = { ...choices.tracking, inventory: [{ id: 'potion-flying', quantity: 1 }] }
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(party))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const grid = page.locator('.gm-grid')
  await button('Investigar pista').click()
  await clickLeagueCell(grid, .5, 2.5)
  await expect(page.getByText(/Fora de alcance ou de vista/)).toBeInViewport()
  await button('Confirmar busca · 1 Cena').click()
  await expect(page.getByText('Armadilhas encontradas · 1')).toBeInViewport()
  await button('Beber poção').click()
  await button('Beber').click()
  await expect(page.getByText('Poção de Voo · 6 Cenas')).toBeVisible()
  await page.getByRole('combobox', { name: /Deslocamento/ }).selectOption('fly')
  await clickLeagueCell(grid, 1.5, 3.5)
  await expect(page.getByText('Poção de Voo · 5 Cenas')).toBeVisible()
  const tile = grid.getByRole('button', { name: /Armadilha no piso/ })
  await expect(tile).toHaveAttribute('data-under-actor', 'true')
  await tile.focus()
  await page.keyboard.press('Enter')
  await button('Pousar na armadilha').click()
  await button('Rolar Resistência').click()
  const confirm = button('Confirmar e ganhar 1 Sorte')
  await expect(confirm).toBeInViewport()
  await page.reload()
  await expect(confirm).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByText('4/36', { exact: true })).toBeVisible()
  await expect(page.getByText('Sorte 5', { exact: true })).toBeVisible()
  await expect(page.getByText('Poção de Voo · 4 Cenas')).toBeVisible()
})

test('desvia do piso revelado e só pisa na armadilha por escolha explícita', async ({ page }) => {
  const saved = savedFloorTrapExploration()
  saved.exploration!.rooms[0].tokens.find(t => t.id === 11)!.publication = { visible: true }
  await page.setViewportSize({ width: 1060, height: 720 })
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(saved))
  await page.goto('/liga-ruinosa/index.html')
  await page.getByRole('button', { name: 'Entrar nas ruínas' }).click()
  const grid = page.locator('.gm-grid')
  const floor = grid.getByRole('button', { name: /Armadilha no piso/ })
  await expect(floor).toBeVisible()
  await clickLeagueCell(grid, 1.5, 3.5)
  await expect(grid.getByRole('button', { name: /Lia · 2, 4/ })).toBeVisible()
  const warning = page.getByRole('dialog', { name: 'Armadilha no caminho' })
  await floor.focus()
  await page.keyboard.press('Enter')
  await warning.getByRole('button', { name: 'Cancelar' }).click()
  await expect(page.getByText('2/36', { exact: true })).toBeVisible()
  await floor.focus()
  await page.keyboard.press('Enter')
  await warning.getByRole('button', { name: 'Cruzar a armadilha' }).click()
  const hazard = page.getByRole('region', { name: 'Armadilha acionada' })
  await expect(hazard).toContainText('Piso · 2, 3')
  await expect(hazard).toContainText('Contusão · 1d6')
  await expect(hazard.getByRole('button', { name: 'Rolar Resistência' })).toBeInViewport()
  await expect(page.getByText('3/36', { exact: true })).toBeVisible()
})

test('interrompe a travessia numa armadilha do piso e retoma a Resistência offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(savedFloorTrapExploration()))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Entrar nas ruínas' }).click()
  const grid = page.locator('.gm-grid')
  const trap = page.getByRole('region', { name: 'Armadilha acionada' })
  const getSave = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).exploration)
  const destination = async () => {
    await clickLeagueCell(grid, 1.5, 3.5)
  }
  await expect(grid.getByRole('button', { name: /Armadilha no piso/ })).toHaveCount(0)
  await destination()
  await expect(trap).toBeVisible()
  await expect(grid.getByRole('button', { name: /Lia · 2, 3/ })).toBeVisible()
  await trap.getByRole('button', { name: 'Rolar Resistência' }).click()
  const pending = await getSave()
  await page.reload()
  await expect(trap.locator('.quick-dice-result-die')).toHaveText('20')
  expect(await getSave()).toEqual(pending)
  await trap.screenshot({ path: info.outputPath('armadilha-piso.png'), animations: 'disabled' })
  await trap.getByRole('button', { name: 'Confirmar e ganhar 1 Sorte' }).click()
  await destination()
  await expect(grid.getByRole('button', { name: /Lia · 2, 4/ })).toBeVisible()
  const ended = await getSave()
  expect(ended).toMatchObject({ progress: 3, floorTraps: [{ spent: true }], lastTrap: { floor: true, passed: true } })
})

test('preserva a escolha entre dano e perda de equipamento na armadilha de ácido offline', async ({ page }, info) => {
  const initial = savedAcidTrapExploration()
  initial.heroes[0].choices.tracking = { ...initial.heroes[0].choices.tracking, hp: 4 }
  await page.setViewportSize({ width: 390, height: 900 })
  await page.addInitScript((save) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', save)
  }, JSON.stringify(initial))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const grid = page.locator('.gm-grid')
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  await page.getByRole('button', { name: 'Entrar nas ruínas' }).click()
  await clickLeagueCell(grid, 1.5, 3.5)
  const trap = page.getByRole('region', { name: 'Armadilha acionada' })
  await trap.getByRole('button', { name: 'Rolar Resistência' }).click()
  await page.reload()
  await expect(trap.getByRole('button', { name: 'Sofrer dano de ácido' })).toBeVisible()
  const lose = trap.getByRole('button', { name: 'Perder um item' })
  await expect(lose).toBeDisabled()
  await trap.getByRole('combobox', { name: 'Equipamento para sacrificar' }).selectOption('longsword')
  await expect(trap).toContainText('Na mochila 2 → 1')
  await expect(trap).toContainText('Mãos 1 → 0')
  await lose.click()
  await page.reload()
  const receipt = page.getByText(/Equipamento perdido · Espada longa/i)
  await expect(receipt).toBeVisible()
  await receipt.screenshot({ path: info.outputPath('equipamento-perdido.png'), animations: 'disabled' })
  const result = await saved()
  expect(result.heroes[0].choices.tracking.hp).toBe(4)
  expect(result.heroes[0].choices.weapons).toEqual([])
  expect(deriveCharacter(result.heroes[0].choices).gear.lines.find(({ key }) => key === 'longsword')?.carried).toBe(1)
  expect(result.exploration.lastTrap.gearLost.id).toBe('longsword')
})

test('salva a Detecção, o dano de queda e a recuperação da postura no fosso offline', async ({ page }, info) => {
  const initial = savedPitfallExploration()
  initial.heroes[0].choices.tracking = { ...initial.heroes[0].choices.tracking, hp: 4 }
  await page.setViewportSize({ width: 390, height: 900 })
  await page.addInitScript((save) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', save)
  }, JSON.stringify(initial))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const grid = page.locator('.gm-grid')
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  await page.getByRole('button', { name: 'Entrar nas ruínas' }).click()
  await clickLeagueCell(grid, 1.5, 3.5)
  const trap = page.getByRole('region', { name: 'Armadilha acionada' })
  await trap.getByRole('button', { name: 'Rolar Detecção' }).click()
  await page.reload()
  await trap.getByRole('button', { name: 'Confirmar Detecção' }).click()
  await page.reload()
  const damage = page.getByText('Queda de 8 m · 3 PV perdidos')
  await expect(damage).toBeVisible()
  await damage.screenshot({ path: info.outputPath('resultado-fosso.png'), animations: 'disabled' })
  const fallen = await saved()
  expect(fallen.heroes[0].choices.tracking.hp).toBe(1)
  await page.getByRole('button', { name: 'Levantar-se' }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Levantar-se' })).toHaveCount(0)
  const standing = await saved()
  expect(standing.exploration).toEqual(fallen.exploration)
  expect(standing.heroes[0].choices.tracking.hp).toBe(1)
})

test('preserva o gás da armadilha e aplica o dano na Cena seguinte offline', async ({ page }, info) => {
  const initial = savedGasTrapExploration()
  initial.heroes[0].choices.tracking = { ...initial.heroes[0].choices.tracking, hp: 4 }
  await page.setViewportSize({ width: 390, height: 900 })
  await page.addInitScript((save) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', save)
  }, JSON.stringify(initial))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const grid = page.locator('.gm-grid')
  const destination = async () => {
    await clickLeagueCell(grid, 1.5, 3.5)
  }
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  await page.getByRole('button', { name: 'Entrar nas ruínas' }).click()
  await destination()
  const trap = page.getByRole('region', { name: 'Armadilha acionada' })
  await trap.getByRole('button', { name: 'Rolar Resistência' }).click()
  await trap.getByRole('button', { name: 'Confirmar Resistência' }).click()
  await page.reload()
  await expect(page.getByText('O gás deixou o herói Enjoado · Cd4 por Rodada.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Beber Antitoxina' })).toBeVisible()
  expect((await saved()).heroes[0].choices.tracking.hp).toBe(4)
  await destination()
  await page.reload()
  const damage = page.getByText('Dano por enjoo · Lia −1 PV')
  await expect(damage).toBeVisible()
  await damage.screenshot({ path: info.outputPath('armadilha-de-gas.png'), animations: 'disabled' })
  const resolved = await saved()
  expect(resolved.heroes[0].choices.tracking.hp).toBe(3)
  expect(resolved.heroes[0].sickness).toBeUndefined()
  await expect(page.getByRole('button', { name: 'Beber Antitoxina' })).toHaveCount(0)
})

test('resolve a armadilha na chegada antes de rolar o encontro offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(savedArrivalTrapExploration()))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.locator('.gm-grid').getByRole('button', { name: 'Porta de ferro · 3, 2 · Aberta' }).click()
  await page.getByRole('button', { name: 'Atravessar porta' }).click()
  const trap = page.getByRole('region', { name: 'Armadilha acionada' })
  const encounter = page.getByRole('region', { name: 'Encontro aleatório' })
  await expect(trap).toBeVisible()
  await expect(encounter).toHaveCount(0)
  await trap.getByRole('button', { name: 'Rolar Resistência' }).click()
  const getSave = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  const rolled = await getSave()
  await page.reload()
  await expect(trap.locator('.quick-dice-result-die')).toHaveText('20')
  await expect(encounter).toHaveCount(0)
  expect(await getSave()).toEqual(rolled)
  await trap.screenshot({ path: info.outputPath('armadilha-chegada.png'), animations: 'disabled' })
  await trap.getByRole('button', { name: 'Confirmar e ganhar 1 Sorte' }).click()
  await expect(encounter.getByRole('status')).toHaveText('Encontro!')
  const result = await getSave()
  expect(result.exploration.arrivalDoor).toBeUndefined()
  expect(result.exploration).toMatchObject({ scenes: 1, progress: 1, lastTrap: { passed: true }, lastEncounterRoll: { faces: [1] } })
  await page.reload()
  await expect(encounter.getByRole('status')).toHaveText('Encontro!')
  expect(await getSave()).toEqual(result)
})

test('procura numa área e revela uma passagem secreta e uma armadilha offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(savedSearchExploration()))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Entrar nas ruínas' }).click()
  const grid = page.locator('.gm-grid')
  const passage = grid.getByRole('button', { name: /Passagem secreta/ })
  await expect(passage).toHaveCount(0)
  await expect(grid.getByRole('button', { name: 'Parede · 3, 2' })).toBeVisible()
  await page.getByRole('button', { name: 'Procurar na área' }).click()
  await marks(grid,'search').toHaveLength(4)
  await expect(grid.locator('canvas[data-battlefield=ready]')).toBeVisible()
  await grid.screenshot({ path: info.outputPath('busca-area.png'), animations: 'disabled' })
  await page.getByRole('button', { name: 'Confirmar busca · 1 Cena' }).click()
  await page.reload()
  await expect(page.getByRole('status').filter({ hasText: 'Elementos descobertos · 1 · Armadilhas encontradas · 1' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Relógio 1 · 2/6' })).toBeVisible()
  await passage.click()
  const door = page.getByRole('region', { name: 'Porta selecionada' })
  await door.getByRole('button', { name: 'Abrir porta' }).click()
  await door.getByRole('button', { name: 'Atravessar porta' }).click()
  await expect(page.getByRole('heading', { name: 'Câmara do pátio' })).toBeVisible()
  await expect(passage).toBeVisible()
})

test('encontra uma armadilha sem abrir o baú e preserva a descoberta offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const saved = savedTrappedContainerExploration()
  saved.exploration!.containers![0].locked = true
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(saved))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const enter = page.getByRole('button', { name: 'Entrar nas ruínas' })
  const marker = page.locator('.gm-grid').getByRole('button', { name: /Baú de cobre/ })
  const search = page.getByRole('button', { name: 'Procurar armadilhas · 1 Cena' })
  const found = page.getByText('Armadilha encontrada.', { exact: true })
  await enter.click()
  await marker.click()
  await expect(found).toHaveCount(0)
  await search.click()
  await expect(found).toBeVisible()
  await expect(page.getByRole('img', { name: 'Relógio 1 · 2/6' })).toBeVisible()
  await page.locator('.gm-grid').getByRole('button', { name: /^Lia ·/ }).click()
  await page.getByRole('button', { name: 'Sair para o exterior' }).click()
  await page.reload()
  await enter.click()
  await marker.click()
  await expect(found).toBeVisible()
  await expect(search).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Usar gazua · 1 Cena' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Recolher moedas/ })).toHaveCount(0)
  await expect(page.getByRole('img', { name: 'Relógio 1 · 2/6' })).toBeVisible()
  await page.locator('.league-combat-side').screenshot({ path: info.outputPath('armadilha-encontrada.png'), animations: 'disabled' })
  await page.getByRole('button', { name: 'Usar gazua · 1 Cena' }).click()
  await page.getByRole('button', { name: 'Rolar Acuidade' }).click()
  await page.getByRole('button', { name: 'Confirmar e ganhar 1 Sorte' }).click()
  await expect(page.getByRole('button', { name: 'Abrir mesmo assim' })).toBeVisible()
  await expect(found).toBeVisible()
})

test.describe('Recursos na mochila', () => {
  test.use({ hasTouch: true })

  for (const merchant of [false, true]) test(merchant ? 'Mercador · troca pelo Movimento no celular' : 'Sempre preparado · limite e gazua extra no celular', async ({ page }) => {
    await page.setViewportSize(merchant ? { width: 360, height: 800 } : { width: 390, height: 844 })
    const save = savedCombatFixture()
    const base = advancedPlayClass('vanguard', 1)
    save.heroes[0].choices = !merchant ? leagueReferenceParty()[1] : {
      ...base, heroClass: 'merchant', name: 'Zeca', trainings: { 0: 'detect', 1: 'brawl' },
      tracking: { ...base.tracking, inventory: [{ id: 'longsword', quantity: 1 }, { id: 'rations', quantity: 4 }, { id: 'light-armor', quantity: 1 }] },
    }
    const map = save.battle.encounter
    map.tokens[0].name = save.heroes[0].choices.name
    save.battle = beginLeagueBattle(map, save.heroes, 15260)!
    await page.addInitScript(raw => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
    }, JSON.stringify(save))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const launch = button(merchant ? 'Transmutação mercantil' : 'Sempre preparado')
    const dialog = page.getByRole('dialog')
    const query = dialog.getByRole('searchbox')
    await expect(launch).toBeInViewport({ ratio: 1 })
    await launch.tap()
    if (merchant) {
      await button('Depositar · Espada Longa').tap()
      await button('Depositar · Rações de Viagem').tap()
      await query.fill('arco curto')
      await expect(dialog.getByText(/40 p . 41 p · Sem troco/)).toBeInViewport()
      await button('Devolver · Rações de Viagem').tap()
      await expect(dialog.getByText(/40 p . 40 p/)).toBeInViewport()
    } else {
      await query.fill('armadura')
      await expect(dialog).toContainText('Armadura Leve 1 → 2 · 50 p')
      await button('Fechar').tap()
      await expect(launch).toBeFocused()
      await launch.tap()
      await query.fill('gazua')
      await expect(dialog.getByText(/Gazua 1 → 2/)).toBeInViewport()
    }
    await expect(button('Pular Movimento')).toBeInViewport({ ratio: 1 })
    await button('Pular Movimento').tap()
    await expect(page.getByText(merchant ? 'Zeca · Arco Curto 0 → 1' : 'Iara · Gazua 1 → 2 · −1 Sorte', { exact: true })).toBeInViewport()
    await expect(button('Atacar')).toBeInViewport({ ratio: 1 })
    await page.reload()
    await expect(page.getByText('Movimento 0 m', { exact: true })).toBeVisible()
    await launch.tap()
    await expect(button('Pular Movimento')).toHaveCount(0)
    if (merchant) {
      await expect(button('Depositar · Arco Curto')).toBeVisible()
      await expect(button('Depositar · Espada Longa')).toHaveCount(0)
      await expect(dialog).toContainText('Zeca · Sorte 4')
    } else {
      await query.fill('gazua')
      await expect(dialog).toContainText('Iara · Sorte 3 → 2')
      await expect(dialog).toContainText('Gazua 2 → 3')
      await button('Usar · 1 Ação').tap()
      await expect(page.getByText('Iara · Gazua 2 → 3 · −1 Sorte')).toBeInViewport()
    }
  })
})

test.describe('Infiltrador', () => {
  test.use({ hasTouch: true })
  for (const width of [360, 390]) test(`desarme e Resistência com Vantagem sem gastar Sorte · ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 360 ? 800 : 844 })
    const save = savedTrappedContainerExploration(true)
    save.heroes[0].choices.heroClass = 'rogue'
    save.heroes[0].choices.trainings = { 0: 'brawl', 1: 'survival' }
    save.exploration!.containers![0].searched = true
    save.exploration!.random = 21
    const party = advanceExploration(enterExploration(save)!, { kind: 'container-pick', hero: 1, token: 11, disarm: true })!
    await page.addInitScript(raw => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
    }, JSON.stringify(party))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const panel = page.getByRole('region', { name: 'Desarme de armadilha' })
    await expect(panel).toContainText('Vantagem +d6')
    await expect(panel).toContainText('+1 segmento')
    await expect(button('Obter Vantagem · 1 Sorte')).toHaveCount(0)
    await button('Rolar Acuidade').tap()
    await expect(button('Confirmar teste')).toBeInViewport({ ratio: 1 })
    await expect(panel).toContainText('Falha · perde a gazua')
    await button('Confirmar teste').tap()
    const trap = page.getByRole('region', { name: 'Armadilha acionada' })
    await expect(trap).toContainText('Vantagem +d6')
    await button('Rolar Resistência').tap()
    await page.reload()
    await expect(trap).toContainText('Sorte 4')
    await expect(trap).toContainText('Falha')
    for (const label of ['Rerrolar d20 · 1 Sorte', 'Rerrolar d6 · 1 Sorte', 'Confirmar Resistência'])
      await expect(button(label)).toBeInViewport({ ratio: 1 })
    if (width === 390) {
      await button('Rerrolar d20 · 1 Sorte').tap()
      await expect(trap).toContainText('Sorte 3')
      await expect(trap).toContainText('Sucesso')
    }
    await button('Confirmar Resistência').tap()
    await expect(button(width === 390 ? 'Abrir recipiente' : 'Avançar até o amanhecer')).toBeInViewport()
  })
})

test('desarma um baú trancado após recarregar e mantém a fechadura offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const saved = savedTrappedContainerExploration(true)
  saved.exploration!.containers![0].locked = true
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(saved))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const disarm = page.getByRole('region', { name: 'Desarme de armadilha' })
  const chest = page.locator('.gm-grid').getByRole('button', { name: /Baú de cobre/ })
  await page.getByRole('button', { name: 'Entrar nas ruínas' }).click()
  await chest.click()
  await expect(disarm).toHaveCount(0)
  await page.getByRole('button', { name: 'Procurar armadilhas · 1 Cena' }).click()
  await disarm.getByRole('button', { name: 'Desarmar · 1 Cena' }).click()
  await disarm.getByRole('button', { name: 'Rolar Acuidade' }).click()
  const getSave = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).exploration)
  const pending = await getSave()
  await page.reload()
  await expect(disarm.locator('.quick-dice-result-die')).toHaveText('20')
  expect(await getSave()).toEqual(pending)
  await disarm.screenshot({ path: info.outputPath('desarme-bau.png'), animations: 'disabled' })
  await disarm.getByRole('button', { name: 'Confirmar e ganhar 1 Sorte' }).click()
  await page.reload()
  await chest.click()
  await expect(page.getByText('Armadilha desarmada.', { exact: true })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Fechadura do recipiente' })).toBeVisible()
  await expect(disarm).toHaveCount(0)
  const completed = await getSave()
  expect(completed).toMatchObject({ progress: 3, scenes: 3, containers: [{ locked: true, disarmed: true }] })
  expect(completed.containers[0].trap).toBeUndefined()
  expect(completed.trap).toBeUndefined()
})

test('aplica metade do dano de fogo numa Resistência bem-sucedida offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const saved = savedTrappedContainerExploration()
  saved.exploration!.random = 5637
  saved.exploration!.containers![0].trap = { save: 'reflex', die: 6, count: 2, damageType: 'fire', halfOnSave: true }
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(saved))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Entrar nas ruínas' }).click()
  await page.locator('.gm-grid').getByRole('button', { name: /Baú de cobre/ }).click()
  await page.getByRole('button', { name: 'Abrir recipiente' }).click()
  const trap = page.getByRole('region', { name: 'Armadilha acionada' })
  await trap.getByRole('button', { name: 'Rolar Resistência' }).click()
  await page.reload()
  await expect(trap.locator('.quick-dice-result-die')).toHaveText('8')
  await trap.getByRole('button', { name: 'Confirmar Resistência' }).click()
  const receipt = page.getByRole('status').filter({ hasText: 'Resistência bem-sucedida · 2 PV perdidos · Fogo' })
  await expect(receipt).toBeVisible()
  await receipt.screenshot({ path: info.outputPath('armadilha-meio-dano.png'), animations: 'disabled' })
  await page.reload()
  await expect(receipt).toBeVisible()
  const result = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  expect(result.exploration.lastTrap).toMatchObject({ passed: true, half: true, lost: 2, damageType: 'fire' })
  expect(result.heroes[0].choices.tracking.hp).toBe(2)
  expect(result.expedition.marks).toEqual([])
})

test('retoma a Resistência de uma armadilha e só depois libera o baú offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(savedTrappedContainerExploration()))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Entrar nas ruínas' }).click()
  await page.locator('.gm-grid').getByRole('button', { name: /Baú de cobre/ }).click()
  await page.getByRole('button', { name: 'Abrir recipiente' }).click()
  const trap = page.getByRole('region', { name: 'Armadilha acionada' })
  const coins = page.getByRole('button', { name: /Recolher moedas/ })
  await expect(trap).toContainText('Lia · Reflexo')
  await expect(coins).toHaveCount(0)
  await trap.getByRole('button', { name: 'Rolar Resistência' }).click()
  const getSave = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  const rolled = await getSave()
  await page.reload()
  await expect(trap.locator('.quick-dice-result-die')).toHaveText('20')
  expect(await getSave()).toEqual(rolled)
  await trap.screenshot({ path: info.outputPath('resistencia-armadilha.png'), animations: 'disabled' })
  await trap.getByRole('button', { name: 'Confirmar e ganhar 1 Sorte' }).click()
  await expect(coins).toBeVisible()
  await page.reload()
  await expect(page.getByText('O herói evitou a armadilha.')).toBeVisible()
  const resolved = await getSave()
  expect(resolved.exploration.lastTrap).toMatchObject({ token: 11, hero: 1, passed: true, lost: 0 })
  expect(resolved.exploration.trap).toBeUndefined()
  expect(resolved.heroes[0].choices.tracking.luck).toBe(rolled.heroes[0].choices.tracking.luck + 1)
})

test('descobre o outro lado da porta e mantém a área revelada offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(savedFogExploration()))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Entrar nas ruínas' }).click()
  const grid = page.locator('.gm-grid')
  const marker = grid.getByRole('button', { name: /Marco no fundo/ })
  await marks(grid,'concealed').not.toHaveLength(0)
  await expect(marker).toHaveCount(0)
  await page.screenshot({ path: info.outputPath('parede-antes-da-descoberta.png'), animations: 'disabled', fullPage: true })
  await grid.getByRole('button', { name: 'Porta de ferro · 3, 2 · Fechada' }).click()
  const door = page.getByRole('region', { name: 'Porta selecionada' })
  await door.getByRole('button', { name: 'Abrir porta' }).click()
  await expect(marker).toBeVisible()
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({ path: info.outputPath('descoberta-sala.png'), animations: 'disabled', fullPage: true })
  await door.getByRole('button', { name: 'Atravessar porta' }).click()
  await expect(page.getByRole('heading', { name: 'Câmara do pátio' })).toBeVisible()
  await door.getByRole('button', { name: 'Atravessar porta' }).click()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Galeria baixa' })).toBeVisible()
  await expect(marker).toBeVisible()
  const seen = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).exploration)
  expect(seen.fog[1]).toContain(seen.rooms[0].columns + 4)
  expect(seen.fog[2].length).toBeGreaterThan(0)
})

test('recupera Mana na sala de Pausa gerada uma única vez e depois avança o relógio offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const saved = savedProceduralEventExploration(5376)
  const wizard = { ...advancedPlayClass('wizard', 1), name: 'Lia', purchases: [{ id: 'rations', quantity: 2 }] }
  wizard.tracking = { ...wizard.tracking, hp: 1, mana: 0, manaPotionLocked: true }
  saved.heroes[0].choices = wizard
  const vanguard = { ...advancedPlayClass('vanguard', 1), name: 'Iara', purchases: [{ id: 'rations', quantity: 1 }] }
  vanguard.tracking = { ...vanguard.tracking, hp: 1 }
  saved.heroes.push({ id: 2, choices: vanguard })
  saved.exploration!.progress = 4
  const [room] = saved.exploration!.rooms
  room.heroIds.push(2)
  room.tokens.push({ id: 12, heroId: 2, x: 1, y: 2, name: 'Iara', kind: 'hero', color: 'green', symbol: 'initials' })
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(saved))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const dialog = page.getByRole('dialog', { name: 'Pausa' })
  const confirm = dialog.getByRole('button', { name: 'Confirmar Pausa' })
  const water = dialog.getByRole('checkbox', { name: 'Os participantes têm água para beber.' })
  const getSave = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  await page.locator('.gm-grid').getByRole('button', { name: 'Porta de ferro · 3, 2 · Aberta' }).click()
  await page.getByRole('button', { name: 'Atravessar porta' }).click()
  await page.reload()
  await expect(page.getByText('Sala de Pausa', { exact: true })).toBeVisible()
  const arrival = await getSave()
  await page.getByRole('button', { name: 'Pausa', exact: true }).click()
  await expect(dialog.getByText(/recupera toda a Mana/)).toBeVisible()
  await expect(confirm).toBeDisabled()
  await dialog.getByRole('checkbox', { name: /Iara ·/ }).uncheck()
  await water.check()
  await dialog.screenshot({ path: info.outputPath('sala-de-pausa.png'), animations: 'disabled' })
  await confirm.click()
  await page.reload()
  await expect(page.getByRole('img', { name: 'Relógio 1 · 5/6' })).toBeVisible()
  const safe = await getSave()
  expect(safe.exploration).toMatchObject({ progress: 5, scenes: 2, respiteRooms: [], random: arrival.exploration.random })
  expect(safe.heroes[0]).toMatchObject({ lastBreatherShift: 2, choices: { tracking: { mana: deriveCharacter(wizard).mana } } })
  expect(safe.heroes[0].choices.tracking.manaPotionLocked).toBe(true)
  expect(deriveCharacter(safe.heroes[0].choices).gear.lines.find(({ item }) => item.id === 'rations')?.carried).toBe(1)
  await page.getByRole('button', { name: 'Pausa', exact: true }).click()
  await expect(dialog.getByText(/avança o relógio em um segmento/)).toBeVisible()
  await expect(dialog.getByRole('checkbox', { name: /Lia ·/ })).toHaveCount(0)
  await water.check()
  await confirm.click()
  await page.reload()
  await expect(page.getByRole('img', { name: 'Relógio 1 · 6/6' })).toBeVisible()
  const ordinary = await getSave()
  expect(ordinary.exploration).toMatchObject({ progress: 6, scenes: 3 })
  expect(ordinary.heroes[1].lastBreatherShift).toBe(2)
  expect(deriveCharacter(ordinary.heroes[1].choices).gear.lines.find(({ item }) => item.id === 'rations')?.carried ?? 0).toBe(0)
})

test('ressuscita após uma derrota em combate nas ruínas offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const party = savedPatrolExploration()
  const [hero] = party.heroes
  hero.choices.tracking = { ...hero.choices.tracking, hp: 1, fatigue: 1 }
  const exploration = party.exploration!
  const [room, entrance] = exploration.rooms
  entrance.tokens.push({ id: 11, name: 'Entrada das ruínas', x: 0, y: 0, kind: 'object', color: 'ink',
    symbol: 'door', door: 'open', mapRole: 'opening' })
  exploration.entry = { room: entrance.id, door: 11 }
  room.tokens.find(({ door }) => door)!.x = 3
  const battleFixture = savedCombatFixture().battle
  const marker = battleFixture.encounter.tokens.find(({ enemyId }) => enemyId)!
  const battle = beginLeagueBattle({ ...room, enemies: battleFixture.encounter.enemies,
    tokens: [...room.tokens, { ...marker, id: 10 }] }, [hero], 53)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...party, battle, expedition: { startedAt: 1, marks: ['discovery'] } }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const getSave = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  const combat = page.getByRole('region', { name: 'Galeria baixa' })
  await combat.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  const defense = combat.getByRole('region', { name: 'Resistência pendente' })
  await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  await expect(combat.getByRole('status').filter({ hasText: 'Derrota' })).toBeVisible()
  const defeated = await getSave()
  expect(defeated).toMatchObject({ elapsedShifts: 2, heroes: [{ fallen: true, dungeonDeathDawn: 4 }], battle: { phase: 'defeat' } })
  await page.reload()
  await expect(combat.getByRole('button', { name: 'Avançar até o amanhecer' })).toBeVisible()
  expect(await getSave()).toEqual(defeated)
  await combat.screenshot({ path: info.outputPath('ressurreicao-derrota.png'), animations: 'disabled' })
  await combat.getByRole('button', { name: 'Avançar até o amanhecer' }).click()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Llerirell', exact: true })).toBeVisible()
  const restored = await getSave()
  expect(restored).toMatchObject({ elapsedShifts: 4, distanceFromTown: 0,
    exploration: { outside: true, current: room.id, entry: exploration.entry },
    lastExpedition: { returnedAt: 4, marks: expect.arrayContaining(['discovery']) } })
  expect(restored.battle).toBeUndefined()
  expect(restored.exploration.rooms[0].enemies[0]).toMatchObject({ name: 'Sentinela', hp: 12 })
  expect(restored.heroes[0].fallen).toBeUndefined()
  expect(restored.heroes[0].dungeonDeathDawn).toBeUndefined()
  expect(restored.heroes[0].choices.tracking).toMatchObject({ hp: deriveCharacter(hero.choices).hp, fatigue: 1 })
})

test('viaja com a sobrevivente e reencontra uma aliada no amanhecer offline', async ({ page }) => {
  const saved = savedExploration(true)
  saved.distanceFromTown = 2
  saved.road = { random: 10492, weather: {} }
  const [hero] = saved.heroes
  saved.heroes.push({ ...hero, id: 2, fallen: true, dungeonDeathDawn: 4, choices: { ...hero.choices,
    name: 'Iara', tracking: { hp: 0, fatigue: 2 } } })
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(saved))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const getSave = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  const before = await getSave()
  const portrait = page.getByRole('button', { name: 'Retorno de Iara' })
  await portrait.click()
  await expect(page.getByRole('dialog')).toContainText('Llerirell · Amanhecer do dia 2')
  await page.keyboard.press('Escape')
  await expect(portrait).toBeFocused()
  expect(await getSave()).toEqual(before)
  await page.getByRole('button', { name: 'Voltar a Llerirell' }).click()
  await page.getByRole('button', { name: 'Viajar por uma Jornada' }).click()
  const town = page.getByRole('region', { name: 'Llerirell', exact: true })
  await expect(town).toBeVisible()
  const lodged = await getSave()
  expect(lodged).toMatchObject({ elapsedShifts: 3, distanceFromTown: 0 })
  expect(lodged.heroes[1]).toMatchObject({ fallen: true, dungeonDeathDawn: 4 })
  await page.reload()
  await expect(town).toContainText('Ressurreição em Llerirell · Iara')
  await expect(town).toContainText('1 Jornada de espera')
  await town.getByRole('button', { name: 'Avançar até o amanhecer' }).click()
  const receipt = town.getByRole('status').filter({ hasText: 'De volta à vida' })
  await expect(receipt).toContainText(`Iara · 0 → ${deriveCharacter(hero.choices).hp} PV`)
  await page.reload()
  await expect(receipt).toContainText(`Iara · 0 → ${deriveCharacter(hero.choices).hp} PV`)
  await expect(town.getByRole('button', { name: 'Avançar até o amanhecer' })).toHaveCount(0)
  const restored = await getSave()
  expect(restored.elapsedShifts).toBe(4)
  expect(restored.heroes[1].fallen).toBeUndefined()
  expect(restored.heroes[1].choices.tracking).toMatchObject({ hp: deriveCharacter(hero.choices).hp, fatigue: 2 })
})

test('desaba no último segmento e ressuscita o grupo no próximo amanhecer offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const saved = savedExploration()
  saved.exploration!.progress = 35
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(saved))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const clocks = page.getByRole('region', { name: 'Relógios de progresso' })
  await expect(clocks.getByRole('img', { name: 'Relógio 6 · 5/6' })).toBeVisible()
  await expect(clocks.getByRole('status')).toContainText('1 até o desabamento · Encontros 6d6')
  await expect(page.getByText('Mover · 1 Cena · +1 segmento · Desaba!')).toBeInViewport()
  const grid = page.locator('.gm-grid')
  await clickLeagueCell(grid, 1.5, 2.5)
  const warning = page.getByRole('dialog', { name: 'Último segmento' })
  await warning.getByRole('button', { name: 'Cancelar' }).click()
  await expect(clocks).toContainText('35/36')
  await expect(page.locator('.gm-map-help')).not.toContainText('Fora do movimento disponível')
  await clickLeagueCell(grid, 1.5, 2.5)
  await warning.getByRole('button', { name: 'Prosseguir e desabar' }).click()
  await page.reload()
  const collapse = page.getByRole('region', { name: 'Desabamento' })
  await expect(collapse.getByRole('img', { name: 'Relógio 6 · 6/6' })).toBeVisible()
  await expect(collapse).toContainText('Movimento · 35 → 36/36')
  const getSave = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  expect(await getSave()).toMatchObject({ elapsedShifts: 2, heroes: [{ fallen: true, choices: { tracking: { hp: 0 } } }],
    exploration: { progress: 36, collapse: { dawn: 4 } } })
  await collapse.screenshot({ path: info.outputPath('relogios-desabamento.png'), animations: 'disabled' })
  await collapse.getByRole('button', { name: 'Avançar até o amanhecer' }).click()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Llerirell', exact: true })).toBeVisible()
  expect(await getSave()).toMatchObject({ elapsedShifts: 4, distanceFromTown: 0,
    exploration: { outside: true, collapse: { dawn: 4, returned: true } } })
  expect((await getSave()).heroes[0].fallen).toBeUndefined()
})

test('entra pelo exterior, sai e preserva as passagens na reentrada offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...savedExploration(true), road: { random: 10492, weather: {} } }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const outside = page.getByRole('region', { name: 'Exterior das ruínas' })
  const grid = page.locator('.gm-grid')
  const door = page.getByRole('region', { name: 'Porta selecionada' })
  const pick = grid.getByRole('button', { name: 'Porta de ferro · 3, 2 · Trancada' })
  const westDoor = grid.getByRole('button', { name: 'Porta de ferro · 3, 2 · Aberta' })
  await outside.getByRole('button', { name: 'Entrar nas ruínas' }).click()
  await expect(page.getByRole('heading', { name: 'Galeria baixa' })).toBeVisible()
  await pick.click()
  await door.getByRole('button', { name: 'Usar gazua · 1 Cena' }).click()
  await door.getByRole('button', { name: 'Rolar Acuidade' }).click()
  await door.getByRole('button', { name: 'Confirmar e ganhar 1 Sorte' }).click()
  await westDoor.click()
  await door.getByRole('button', { name: 'Atravessar porta' }).click()
  await expect(page.getByRole('heading', { name: 'Câmara do pátio' })).toBeVisible()
  await door.getByRole('button', { name: 'Atravessar porta' }).click()
  await grid.getByRole('button', { name: 'Entrada das ruínas · 2, 2 · Aberta' }).click()
  await door.getByRole('button', { name: 'Sair para o exterior' }).click()
  await page.reload()
  await expect(outside.getByRole('button', { name: 'Voltar a Llerirell' })).toBeVisible()
  await outside.screenshot({ path: info.outputPath('exterior-reentrada.png'), animations: 'disabled' })
  await outside.getByRole('button', { name: 'Entrar nas ruínas' }).click()
  await page.reload()
  await expect(westDoor).toBeVisible()
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  expect(stored.exploration.visited).toEqual([1, 2])
  expect(stored.exploration.scenes).toBe(6)
  expect(stored.distanceFromTown).toBe(8)
  await door.getByRole('button', { name: 'Sair para o exterior' }).click()
  await outside.getByRole('button', { name: 'Voltar a Llerirell' }).click()
  await selectChoice(page.getByRole('combobox', { name: 'Ritmo' }), 'fast')
  await page.getByRole('button', { name: 'Viajar por uma Jornada' }).click()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Llerirell', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Rumo às ruínas' }).click()
  await selectChoice(page.getByRole('combobox', { name: 'Ritmo' }), 'fast')
  await page.getByRole('button', { name: 'Viajar por uma Jornada' }).click()
  await outside.getByRole('button', { name: 'Entrar nas ruínas' }).click()
  await expect(westDoor).toBeVisible()
})

for (const approach of ['gazua', 'arma'] as const) {
  test(`abre caminho pela porta com ${approach} após recarregar offline`, async ({ page }, info) => {
    const save = savedCombatFixture()
    const actor = save.heroes[0]
    actor.choices.purchases = [{ id: 'longsword', quantity: 1 }, { id: 'lockpick', quantity: 1 }]
    actor.choices.weapons = [{ item: 'longsword', copy: 1, grip: '1h', hand: 'left' }]
    const { encounter } = save.battle
    encounter.tokens.push({ id: 8, name: 'Porta de madeira', kind: 'object', symbol: 'door', color: 'ink',
      door: 'locked', doorDurability: { hp: 4, armor: 2 }, terrain: 'wall', x: 1, y: 2 })
    const battle = beginLeagueBattle(encounter, [actor], approach === 'gazua' ? 15500 : 10492)!
    await page.addInitScript((initial) => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const grid = page.locator('.gm-grid')
    const door = page.getByRole('region', { name: 'Porta selecionada' })
    await grid.getByRole('button', { name: 'Porta de madeira · 2, 3 · Trancada' }).click()
    if (approach === 'gazua') {
      await door.getByRole('button', { name: 'Usar gazua · 1 Ação' }).click()
      await door.getByRole('button', { name: 'Rolar Acuidade' }).click()
      await page.reload()
      await expect(door.locator('.quick-dice-result-die')).toHaveText('20')
      await door.screenshot({ path: info.outputPath('porta-acuidade.png'), animations: 'disabled' })
      await door.getByRole('button', { name: 'Confirmar e ganhar 1 Sorte' }).click()
    } else {
      const actions = page.getByRole('region', { name: 'Ações do herói' })
      await actions.getByRole('combobox', { name: 'Arma', exact: true }).selectOption('longsword-1')
      await actions.getByRole('button', { name: 'Arrombar porta' }).click()
      const attack = page.getByRole('region', { name: 'Ataque pendente' })
      await attack.getByRole('button', { name: 'Rolar dano' }).click()
      await page.reload()
      await expect(attack.locator('.quick-dice-result-die')).toHaveText('6')
      await attack.getByRole('button', { name: 'Aplicar resultado' }).click()
      await expect(page.getByText('A porta quebrou e fez barulho.', { exact: true })).toBeVisible()
    }
    await page.reload()
    await grid.getByRole('button', { name: 'Porta de madeira · 2, 3 · Aberta' }).click()
    await door.getByRole('button', { name: 'Mover até a porta' }).click()
    await expect(grid.getByRole('button', { name: /Lia · 2, 3/ })).toBeVisible()
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
    expect(stored.encounter.enemies[0].hp).toBe(12)
    expect(stored.encounter.acted.heroIds).toEqual([1])
    expect(stored.lastDoor).toEqual({ door: 8, result: approach === 'gazua' ? 'opened' : 'broken',
      noise: approach === 'arma', brokenPick: false })
  })
}

test('retoma os projéteis de Míssil sem teste offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture('wizard')
  const caster = save.heroes[0]
  caster.choices.spells = { ...caster.choices.spells, 'class-1': 'missile' }
  const battle = beginLeagueBattle(save.battle.encounter, [caster], 10492)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const setup = page.locator('.league-cast-setup')
  const cast = page.getByRole('region', { name: 'Conjuração pendente' })
  await setup.getByText('Conjurar', { exact: true }).click()
  await setup.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('missile')
  await setup.getByRole('combobox', { name: 'Modo de Conjuração', exact: true }).selectOption('both')
  await setup.getByRole('combobox', { name: 'Dados adicionais' }).selectOption('1')
  await expect(setup).toContainText('2d4 · 2 Mana · Sem teste')
  await setup.screenshot({ path: info.outputPath('missil.png'), animations: 'disabled' })
  await setup.getByRole('button', { name: 'Preparar Conjuração' }).click()
  await expect(cast.getByRole('button', { name: 'Rolar Conjuração' })).toHaveCount(0)
  const dice = cast.locator('.quick-dice-result-die')
  await expect(dice.first()).toBeVisible()
  const faces = await dice.allTextContents()
  await page.reload()
  await expect(dice).toHaveText(faces)
  await cast.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle.lastCast?.mana)).toBe(2)
})

test('amplifica o dano de Congelar na manutenção após recarregar offline', async ({ page }, info) => {
  const save = savedCombatFixture('wizard')
  const caster = save.heroes[0]
  caster.choices.spells = { ...caster.choices.spells, 'class-1': 'freeze' }
  const { encounter } = save.battle
  encounter.enemies[0].conditions = ['paralyzed']
  const battle = beginLeagueBattle(encounter, [caster], 10492)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const setup = page.locator('.league-cast-setup')
  const cast = page.getByRole('region', { name: 'Conjuração pendente' })
  await setup.getByText('Conjurar', { exact: true }).click()
  await setup.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('freeze')
  await setup.getByRole('combobox', { name: 'Modo de Conjuração', exact: true }).selectOption('both')
  await setup.getByRole('checkbox', { name: 'Manter Concentração' }).check()
  await setup.getByRole('button', { name: 'Preparar Conjuração' }).click()
  await cast.getByRole('button', { name: 'Rolar Conjuração' }).click()
  await cast.getByRole('button', { name: 'Confirmar teste' }).click()
  await cast.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  const upkeep = page.getByRole('region', { name: 'Manutenção de Congelar' })
  await upkeep.getByRole('combobox', { name: 'Dados adicionais' }).selectOption('1')
  await upkeep.getByRole('button', { name: 'Manter · 2 Mana', exact: true }).click()
  await page.reload()
  await upkeep.getByRole('button', { name: 'Confirmar teste' }).click()
  await page.reload()
  await expect(cast.locator('.quick-dice-result-die')).toHaveText(['17', '2', '6'])
  await cast.screenshot({ path: info.outputPath('manutencao-dano-congelar.png'), animations: 'disabled' })
  await cast.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  await page.reload()
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  expect(stored.lastCast).toMatchObject({ mana: 2, damage: [{ target: 4, hpLost: 7 }] })
  expect(stored.encounter.enemies[0].hp).toBe(1)
  expect(stored.encounter.acted.heroIds).toEqual([])
  expect(stored.heroes[0].choices.tracking.mana).toBe(1)
})

test('mantém gelo e redução de Velocidade com Concentração após recarregar offline', async ({ page }, info) => {
  const save = savedCombatFixture('wizard')
  const caster = save.heroes[0]
  caster.choices.spells = { ...caster.choices.spells, 'class-1': 'freeze' }
  const iceCaster = { id: 2, choices: { ...caster.choices, name: 'Iara' } }
  const heroes = [caster, iceCaster]
  const { encounter } = save.battle
  encounter.heroIds.push(iceCaster.id)
  encounter.enemies[0].conditions = ['paralyzed']
  encounter.tokens.push(
    { id: 5, heroId: 2, name: 'Iara', kind: 'hero', color: 'green', symbol: 'initials', x: 1, y: 2 },
    { id: 6, name: 'Lagoa', kind: 'object', color: 'blue', symbol: 'waves', terrain: 'water', x: 1, y: 3 },
  )
  const battle = beginLeagueBattle(encounter, heroes, 10492)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, heroes, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const setup = page.locator('.league-cast-setup')
  const cast = page.getByRole('region', { name: 'Conjuração pendente' })
  const grid = page.locator('.gm-grid')
  const actions = page.getByRole('region', { name: 'Ações do herói' })
  const startFreeze = async (hero: '1' | '2', mode: 'effect' | 'freeze-water') => {
    await actions.getByRole('combobox', { name: 'Herói', exact: true }).selectOption(hero)
    await setup.getByText('Conjurar', { exact: true }).click()
    await setup.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('freeze')
    await setup.getByRole('combobox', { name: 'Modo de Conjuração', exact: true }).selectOption(mode)
    await setup.getByRole('checkbox', { name: 'Manter Concentração' }).check()
  }
  await startFreeze('1', 'effect')
  await setup.getByRole('button', { name: 'Preparar Conjuração' }).click()
  await cast.getByRole('button', { name: 'Rolar Conjuração' }).click()
  await cast.getByRole('button', { name: 'Confirmar teste' }).click()
  await cast.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  await startFreeze('2', 'freeze-water')
  await clickLeagueCell(grid, 1.5, 3.5)
  await setup.getByRole('button', { name: 'Preparar Conjuração' }).click()
  await cast.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  const endTurn = page.getByRole('button', { name: 'Encerrar turno dos heróis', exact: true })
  await expect(endTurn).toBeInViewport({ ratio: 1 })
  await endTurn.click()
  const upkeep = page.getByRole('region', { name: 'Manutenção de Congelar' })
  const ice = grid.getByRole('button', { name: 'Gelo · 2, 4 · 4 PV' })
  await expect(ice).toBeVisible()
  await upkeep.getByRole('button', { name: 'Manter · 1 Mana', exact: true }).click()
  await page.reload()
  await expect(upkeep.locator('.quick-dice-result-die')).toHaveText('15')
  await upkeep.screenshot({ path: info.outputPath('manutencao-congelar.png'), animations: 'disabled' })
  await upkeep.getByRole('button', { name: 'Confirmar teste' }).click()
  await page.reload()
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  expect(stored.encounter.enemies[0].effects).toContainEqual(expect.objectContaining({ speedPenalty: 10, name: 'freeze-focus' }))
  expect(stored.focus[1]).toMatchObject([{ spell: 'freeze', paidThrough: 2, enemies: [4] }])
  expect(stored.heroes.map(({ choices }: { choices: { tracking: { mana: number } } }) => choices.tracking.mana)).toEqual([3, 4])
  await expect(upkeep).toHaveCount(0)
  await expect(ice).toBeVisible()
  const active = page.getByRole('region', { name: 'Concentração ativa' })
  await active.getByText('Iara · Congelar · Água congelada', { exact: true }).locator('..')
    .getByRole('button', { name: 'Encerrar Concentração · Congelar' }).click()
  await expect(ice).toHaveCount(0)
  await expect(active.getByText('Lia · Congelar · Sentinela')).toBeVisible()
})

test('combina dano e Congelar água, e derrete o gelo com Fogo após recarregar offline', async ({ page }, info) => {
  const save = savedCombatFixture('wizard')
  const caster = save.heroes[0]
  caster.choices.spells = { ...caster.choices.spells, 'class-3': 'freeze' }
  const fireCaster = { id: 2, choices: { ...advancedPlayClass('wizard', 1), name: 'Iara' } }
  const heroes = [caster, fireCaster]
  const { encounter } = save.battle
  encounter.heroIds.push(fireCaster.id)
  encounter.tokens[1].x = 3
  encounter.tokens.push(
    { id: 5, heroId: 2, name: 'Iara', kind: 'hero', color: 'green', symbol: 'initials', x: 2, y: 2 },
    { id: 6, name: 'Lagoa', kind: 'object', color: 'blue', symbol: 'waves', terrain: 'water', x: 2, y: 1 },
  )
  const battle = beginLeagueBattle(encounter, heroes, 10492)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, heroes, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const setup = page.locator('.league-cast-setup')
  await setup.getByText('Conjurar', { exact: true }).click()
  await setup.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('freeze')
  await setup.getByRole('combobox', { name: 'Entrega', exact: true }).selectOption('line')
  await setup.getByRole('combobox', { name: 'Modo de Conjuração', exact: true }).selectOption('freeze-water-both')
  const grid = page.locator('.gm-grid')
  // Iara's head overlaps the pond. A line aimed through the pond
  // should hit the archer to the east, never the friendly caster below.
  await clickLeagueCell(grid, 2.5, 1.5)
  await expect(setup).toContainText('Na área · #4')
  await setup.getByRole('button', { name: 'Preparar Conjuração' }).click()
  const cast = page.getByRole('region', { name: 'Conjuração pendente' })
  await cast.getByRole('button', { name: 'Rolar Conjuração' }).click()
  await cast.getByRole('button', { name: 'Confirmar teste' }).click()
  await page.reload()
  await cast.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  const ice = grid.getByRole('button', { name: 'Gelo · 3, 2 · 4 PV' })
  await expect(ice).toBeVisible()
  const actions = page.getByRole('region', { name: 'Ações do herói' })
  await actions.getByRole('combobox', { name: 'Herói', exact: true }).selectOption('2')
  await setup.getByText('Conjurar', { exact: true }).click()
  await setup.getByRole('combobox', { name: 'Entrega', exact: true }).selectOption('touch')
  await ice.click()
  await expect(setup.getByText('Alvo · Gelo')).toBeVisible()
  await setup.getByRole('button', { name: 'Preparar Conjuração' }).click()
  await page.reload()
  await expect(cast.getByText(/Sem teste/)).toBeVisible()
  await cast.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  await expect(page.getByText('Gelo derretido', { exact: true })).toBeVisible()
  await page.reload()
  await expect(ice).toHaveCount(0)
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  expect(stored.lastCast.iceDamage).toEqual([{ target: 7, hpLost: 4, broken: true }])
  expect(stored.encounter.enemies[0].hp).toBe(8)
  expect(stored.encounter.tokens).toContainEqual(expect.objectContaining({ id: 6, terrain: 'water' }))
  await grid.screenshot({ path: info.outputPath('agora-liquida.png'), animations: 'disabled' })
})

test('congela água e quebra o gelo após recarregar offline', async ({ page }, info) => {
  const save = savedCombatFixture('wizard')
  const caster = save.heroes[0]
  caster.choices.spells = { ...caster.choices.spells, 'class-1': 'freeze' }
  const breaker = { id: 2, choices: { ...advancedPlayClass('vanguard', 1), name: 'Iara',
    purchases: [{ id: 'longsword', quantity: 1 }],
    weapons: [{ item: 'longsword', copy: 1, grip: '1h' as const, hand: 'left' as const }] } }
  const heroes = [caster, breaker]
  const { encounter } = save.battle
  encounter.heroIds.push(breaker.id)
  encounter.enemies[0].conditions = ['paralyzed']
  encounter.tokens.push(
    { id: 5, heroId: 2, name: 'Iara', kind: 'hero', color: 'green', symbol: 'initials', x: 2, y: 2 },
    { id: 6, name: 'Lagoa', kind: 'object', color: 'blue', symbol: 'waves', terrain: 'water', x: 1, y: 2 },
  )
  const battle = beginLeagueBattle(encounter, heroes, 10492)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, heroes, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const setup = page.locator('.league-cast-setup')
  await setup.getByText('Conjurar', { exact: true }).click()
  await setup.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('freeze')
  await setup.getByRole('combobox', { name: 'Modo de Conjuração', exact: true }).selectOption('freeze-water')
  const grid = page.locator('.gm-grid')
  await clickLeagueCell(grid, 1.5, 2.5)
  await setup.getByRole('button', { name: 'Preparar Conjuração' }).click()
  const cast = page.getByRole('region', { name: 'Conjuração pendente' })
  await page.reload()
  await cast.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  await expect(page.getByText('Água congelada · 1 quadrado · Até o fim da rodada')).toBeVisible()
  await expect(grid.getByRole('button', { name: 'Gelo · 2, 3 · 4 PV' })).toBeVisible()
  await grid.screenshot({ path: info.outputPath('gelo-mapa.png'), animations: 'disabled' })
  const actions = page.getByRole('region', { name: 'Ações do herói' })
  await actions.getByRole('combobox', { name: 'Herói', exact: true }).selectOption('2')
  await actions.getByRole('combobox', { name: 'Arma', exact: true }).selectOption('longsword-1')
  await actions.getByRole('combobox', { name: 'Alvo', exact: true }).selectOption({ label: 'Gelo · 2, 3 · 4 PV' })
  await actions.getByRole('button', { name: 'Atacar', exact: true }).click()
  const strike = page.getByRole('region', { name: 'Ataque pendente' })
  await strike.getByRole('button', { name: 'Rolar dano' }).click()
  await page.reload()
  await strike.getByRole('button', { name: 'Aplicar resultado' }).click()
  await expect(page.getByText('Gelo quebrado', { exact: true })).toBeVisible()
  await page.reload()
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  expect(stored.lastAttack).toMatchObject({ hpLost: 4, defeated: true, ice: true })
  expect(stored.encounter.enemies[0].hp).toBe(12)
  expect(stored.encounter.tokens).toContainEqual(expect.objectContaining({ id: 6, terrain: 'water' }))
  expect(stored.encounter.tokens).not.toContainEqual(expect.objectContaining({ symbol: 'snowflake' }))
})

test('preserva a redução de Velocidade de Congelar offline até o fim da rodada', async ({ page }) => {
  const save = savedCombatFixture('wizard')
  const caster = save.heroes[0]
  caster.choices.spells = { ...caster.choices.spells, 'class-1': 'freeze' }
  const { encounter } = save.battle
  encounter.enemies[0].profileId = undefined
  encounter.tokens[1].speeds = { walk: 25 }
  const battle = beginLeagueBattle(encounter, [caster], 10492)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const setup = page.locator('.league-cast-setup')
  await setup.getByText('Conjurar', { exact: true }).click()
  await setup.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('freeze')
  await setup.getByRole('combobox', { name: 'Modo de Conjuração', exact: true }).selectOption('effect')
  await expect(setup.getByText('Reduz a Velocidade em 4 m até o fim da rodada.')).toBeVisible()
  await setup.getByRole('button', { name: 'Preparar Conjuração' }).click()
  const cast = page.getByRole('region', { name: 'Conjuração pendente' })
  await cast.getByRole('button', { name: 'Rolar Conjuração' }).click()
  await cast.getByRole('button', { name: 'Confirmar teste' }).click()
  await page.reload()
  await cast.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  await page.reload()
  await expect(page.getByText('Sentinela · Velocidade −4 m')).toBeVisible()
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  expect((await saved()).encounter.enemies[0]).toMatchObject({ hp: 12, effects: [{ speedPenalty: 10, remaining: 1 }] })
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Rodada 2 · Turno dos heróis' })).toBeVisible()
  await page.reload()
  expect((await saved()).encounter.enemies[0].effects).toEqual([])
})

test('preserva a petrificação do olho flutuante e libera movimento ao terminar o dado offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture()
  const { encounter } = save.battle
  Object.assign(encounter.enemies[0], { profileId: 'floating-eye', name: 'Olho flutuante', hp: 1, maxHp: 1, armor: 0, morale: null })
  encounter.enemies[0].conditions = ['blinded']
  encounter.tokens[1].name = 'Olho flutuante'
  encounter.tokens = encounter.tokens.slice(0, 2)
  const battle = beginLeagueBattle(encounter, save.heroes, 113)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  const endTurn = page.getByRole('button', { name: 'Encerrar turno dos heróis' })
  const defense = page.getByRole('region', { name: 'Resistência pendente' })
  await endTurn.click()
  await expect(defense).toContainText('Lia · Fortitude')
  await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
  await page.reload()
  await expect(defense.locator('.quick-dice-result-die')).toHaveText('1')
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  await page.reload()
  const roster = page.getByRole('list', { name: 'PV dos heróis' })
  await expect(roster.getByRole('listitem').filter({ has: page.getByRole('button', { name: 'Selecionar Lia' }) })).toContainText('Petrificado')
  const grid = page.locator('.gm-grid')
  await marks(grid,'movement').toHaveLength(0)
  expect((await saved()).encounter.enemies[0].dailyUses).toEqual([{ action: 'creature-0', spent: 1 }])
  await page.screenshot({ path: info.outputPath('olhar-petrificante.png'), animations: 'disabled', fullPage: true })
  await endTurn.click()
  await expect(defense).toContainText('Lia · Vontade')
  await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  await page.reload()
  await expect(roster).not.toContainText('Petrificado')
  await marks(grid,'movement').not.toHaveLength(0)
  expect((await saved()).heroes[0].choices.tracking.hp).toBe(4)
})

test('preserva a petrificação suspensa e a reativa ao sair do cone offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture()
  const { encounter } = save.battle
  Object.assign(encounter.enemies[0], { profileId: 'floating-eye', name: 'Olho flutuante', hp: 1, maxHp: 1, armor: 0, morale: null })
  encounter.enemies[0].conditions = ['dazed']
  encounter.tokens[1].name = 'Olho flutuante'
  const battle = beginLeagueBattle(encounter, save.heroes, 113)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  const defense = page.getByRole('region', { name: 'Resistência pendente' })
  await expect(defense).toContainText('Lia · Fortitude')
  await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  await page.reload()
  const roster = page.getByRole('list', { name: 'PV dos heróis' })
  await expect(roster).not.toContainText('Petrificado')
  const grid = page.locator('.gm-grid')
  await marks(grid,'movement').toContainEqual({x:2,y:2})
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  const before = await stored()
  expect(before.effects['1']).toMatchObject([{ name: 'petrification', die: 4 }])
  await clickLeagueCell(grid, 2.5, 2.5)
  await page.reload()
  await expect(roster.getByRole('listitem').filter({ has: page.getByRole('button', { name: 'Selecionar Lia' }) })).toContainText('Petrificado')
  await marks(grid,'movement').toHaveLength(0)
  expect((await stored()).effects['1']).toEqual(before.effects['1'])
  await page.screenshot({ path: info.outputPath('raio-fora-antimagia.png'), animations: 'disabled', fullPage: true })
})

test('retoma Encarnar offline e libera a aliada petrificada antes do fim da contagem', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture()
  const choices = advancedPlayClass('wizard', 1)
  const caster = { id: 2, choices: { ...choices, name: 'Iara', spells: { ...choices.spells, 'class-1': 'enflesh' } } }
  const heroes = [...save.heroes, caster]
  const { encounter } = save.battle
  const [hero, eye] = encounter.tokens
  encounter.heroIds = [1, 2]
  encounter.tokens = [hero, { ...eye, x: 5, name: 'Olho flutuante' },
    { ...hero, id: 3, heroId: 2, name: 'Iara', x: 0 }]
  Object.assign(encounter.enemies[0], { profileId: 'floating-eye', name: 'Olho flutuante', hp: 1, maxHp: 1, armor: 0 })
  encounter.enemies[0].conditions = ['blinded']
  const battle = beginLeagueBattle(encounter, heroes, 113)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, heroes, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  const defense = page.getByRole('region', { name: 'Resistência pendente' })
  await expect(defense).toContainText('Lia · Fortitude')
  await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  const roster = page.getByRole('list', { name: 'PV dos heróis' })
  await expect(roster.getByRole('listitem').filter({ has: page.getByRole('button', { name: 'Selecionar Lia' }) })).toContainText('Petrificado')
  const actor = page.getByRole('combobox', { name: 'Herói', exact: true })
  await actor.selectOption('2')
  const setup = page.locator('.league-cast-setup')
  await setup.getByText('Conjurar', { exact: true }).click()
  await setup.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('enflesh')
  await setup.getByRole('combobox', { name: 'Modo de Conjuração', exact: true }).selectOption('effect')
  await setup.getByRole('combobox', { name: 'Entrega', exact: true }).selectOption('remote')
  await expect(setup).toContainText('Alvo · Lia')
  await setup.getByRole('button', { name: 'Preparar Conjuração' }).click()
  await page.reload()
  const pending = page.getByRole('region', { name: 'Conjuração pendente' })
  await expect(pending).toContainText('Encarnar')
  await expect(pending.getByRole('button', { name: 'Rolar Conjuração' })).toHaveCount(0)
  await pending.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  await page.reload()
  await expect(page.getByText('Lia · Petrificação removida')).toBeVisible()
  await expect(roster).not.toContainText('Petrificado')
  await actor.selectOption('1')
  await marks(page.locator('.gm-grid'),'movement').not.toHaveLength(0)
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  expect(stored.encounter.time.round).toBe(2)
  expect(stored.encounter.acted.heroIds).toEqual([2])
  expect(stored.heroes[0].choices.tracking.hp).toBe(4)
  expect(stored.heroes[1].choices.tracking.mana).toBe(4)
  await page.screenshot({ path: info.outputPath('encarnar-petrificacao.png'), animations: 'disabled', fullPage: true })
})

test('retoma o cone do olho flutuante com Vontades separadas offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture()
  const ally = { ...save.heroes[0], id: 2, choices: { ...save.heroes[0].choices, name: 'Iara' } }
  const heroes = [...save.heroes, ally]
  const { encounter } = save.battle
  const [hero, eye] = encounter.tokens
  encounter.heroIds = [1, 2]
  encounter.tokens = [{ ...hero, x: 4 }, { ...eye, name: 'Olho flutuante', x: 1 },
    { ...hero, id: 10, heroId: 2, name: 'Iara', x: 4, y: 2 }]
  Object.assign(encounter.enemies[0], { profileId: 'floating-eye', name: 'Olho flutuante', hp: 1, maxHp: 1, armor: 0, morale: null,
    dailyUses: [{ action: 'creature-0', spent: 1 }] })
  encounter.enemies[0].conditions = ['blinded']
  const battle = beginLeagueBattle(encounter, heroes, 55)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, heroes, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  const defense = page.getByRole('region', { name: 'Resistência pendente' })
  await expect(defense).toContainText('Lia · Vontade')
  await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  await page.reload()
  await expect(defense).toContainText('Iara · Vontade')
  await expect(defense).toContainText('Área destacada no mapa.')
  await expect(page.getByRole('list', { name: 'PV dos heróis' }).getByRole('listitem').filter({ has: page.getByRole('button', { name: 'Selecionar Lia' }) })).toContainText('Confuso')
  await page.screenshot({ path: info.outputPath('cone-olho-flutuante.png'), animations: 'disabled', fullPage: true })
  await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  const done = await saved()
  expect(done.effects['1']).toContainEqual(expect.objectContaining({ condition: 'confused', die: 4 }))
  expect(done.effects['2']).toEqual([])
  expect(done.heroes.map(({ choices }: { choices: { tracking: { hp: number } } }) => choices.tracking.hp)).toEqual([4, 4])
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  expect((await saved()).pending.exchange.queue[0].action).toBe('creature-2')
})

test('retoma a Antena do monstro da ferrugem com a peça visada offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture()
  const { encounter } = save.battle
  const hero = save.heroes[0]
  hero.choices.armor = 'medium-armor'
  hero.choices.purchases = [{ id: 'medium-armor', quantity: 2 }]
  hero.choices.stored = { 'medium-armor': 1 }
  Object.assign(encounter.enemies[0], { profileId: 'rust-monster', name: 'Monstro da ferrugem', armor: 4, morale: null })
  Object.assign(encounter.tokens[1], { name: 'Monstro da ferrugem', x: 5 })
  encounter.tokens = encounter.tokens.slice(0, 2)
  const battle = beginLeagueBattle(encounter, save.heroes, 1)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  await page.reload()
  const panel = page.getByRole('region', { name: 'Corrosão pendente' })
  await expect(panel).toContainText(/Lia · Armadura média/i)
  await expect(panel.getByRole('button', { name: 'Rolar Resistência' })).toHaveCount(0)
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  expect((await saved()).encounter.tokens[1]).toMatchObject({ x: 2, movement: { spent: 15 } })
  await page.screenshot({ path: info.outputPath('antena-ferrugem.png'), animations: 'disabled', fullPage: true })
  await panel.getByRole('button', { name: 'Aplicar corrosão' }).click()
  await page.reload()
  await expect(panel).toHaveCount(0)
  await expect(page.getByRole('status').filter({ hasText: /armadura média quebrou por corrosão/i })).toHaveCount(1)
  const after = await saved()
  expect(after.heroes[0].choices).toMatchObject({ armor: '', stored: { 'medium-armor': 1 }, tracking: { hp: 4 } })
  expect(after.lastDefense.corrosion).toEqual([{ item: 'medium-armor', face: 1, broken: true }])
})

test('salva a armadura destruída pelo pseudópode corrosivo offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture()
  const { encounter } = save.battle
  const hero = save.heroes[0]
  hero.choices.armor = 'medium-armor'
  hero.choices.purchases = [{ id: 'medium-armor', quantity: 1 }]
  Object.assign(encounter.enemies[0], { profileId: 'grey-ooze', name: 'Limo cinzento', armor: 0, morale: null })
  encounter.tokens[1].name = 'Limo cinzento'
  const battle = beginLeagueBattle(encounter, save.heroes, 141)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  const defense = page.getByRole('region', { name: 'Resistência pendente' })
  await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
  await page.reload()
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  await expect(defense.getByRole('button', { name: 'Aplicar ataque' })).toHaveCount(0)
  await page.reload()
  const broken = page.getByRole('status').filter({ hasText: 'Armadura média quebrou por corrosão' })
  await expect(broken).toBeVisible()
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  const after = await saved()
  expect(after.heroes[0].choices.armor).toBe('')
  expect(after.lastDefense.corrosion).toEqual([{ item: 'medium-armor', face: 1, broken: true }])
  await page.reload()
  await expect(broken).toHaveCount(1)
  expect(await saved()).toEqual(after)
  await page.screenshot({ path: info.outputPath('armadura-corroida.png'), animations: 'disabled', fullPage: true })
})

test('preserva o avanço da geleia sobre um quadrado ocupado offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture()
  const { encounter } = save.battle
  encounter.name = 'Corredor estreito'
  const [hero, first] = encounter.tokens
  Object.assign(encounter.enemies[0], { profileId: 'ochre-jelly', name: 'Geleia ocre', hp: 22, maxHp: 22, morale: null, armor: 0 })
  encounter.enemies.push({ ...encounter.enemies[0], id: 5, name: 'Geleia ocre 2' })
  encounter.tokens = [
    { ...hero, x: 4 },
    { ...first, name: 'Geleia ocre', x: 1 },
    { ...first, id: 10, enemyId: 5, name: 'Geleia ocre 2', x: 3 },
    { id: 11, name: 'Parede norte', x: 0, y: 0, width: encounter.columns, kind: 'object', symbol: 'wall', terrain: 'wall', color: 'ink' },
    { id: 12, name: 'Parede sul', x: 0, y: 2, width: encounter.columns, height: encounter.rows - 2,
      kind: 'object', symbol: 'wall', terrain: 'wall', color: 'ink' },
  ]
  const battle = beginLeagueBattle(encounter, save.heroes, 15500)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  await page.reload()
  const grid = page.locator('.gm-grid')
  const stacked = grid.locator('button[data-kind="enemy"][data-x="3"][data-y="1"]')
  await expect(stacked).toHaveCount(2)
  const defense = page.getByRole('region', { name: 'Resistência pendente' })
  await expect(defense).toBeVisible()
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  const moved = await saved()
  expect(moved.pending.exchange.enemyId).toBe(4)
  expect(moved.encounter.tokens.find(({ enemyId }: { enemyId?: number }) => enemyId === 4))
    .toMatchObject({ x: 3, y: 1, movement: { spent: 10 } })
  await page.screenshot({ path: info.outputPath('geleias-no-mesmo-quadrado.png'), animations: 'disabled', fullPage: true })
  await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
  await defense.getByRole('button', { name: 'Ganhar 1 Sorte', exact: true }).click()
  expect((await saved()).pending.exchange.enemyId).toBe(5)
  await expect(stacked).toHaveCount(2)
  await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  const targets = page.getByRole('combobox', { name: 'Alvo', exact: true })
  await expect(targets.locator('option')).toHaveText(['#4 · Geleia ocre', '#5 · Geleia ocre 2'])
})

test('preserva a divisão por Relâmpago e o dano menor da geleia ocre offline', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture('wizard')
  const caster = save.heroes[0]
  caster.choices.spells = { ...caster.choices.spells, 'class-1': 'zap' }
  const { encounter } = save.battle
  Object.assign(encounter.enemies[0], { profileId: 'ochre-jelly', name: 'Geleia ocre', hp: 21, maxHp: 21, armor: 0 })
  encounter.tokens[1].name = 'Geleia ocre'
  const battle = beginLeagueBattle(encounter, [caster], 15408)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const setup = page.locator('.league-cast-setup')
  await setup.getByText('Conjurar', { exact: true }).click()
  await setup.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('zap')
  await setup.getByRole('combobox', { name: 'Modo de Conjuração', exact: true }).selectOption('damage')
  await setup.getByRole('button', { name: 'Preparar Conjuração' }).click()
  const cast = page.getByRole('region', { name: 'Conjuração pendente' })
  await cast.getByRole('button', { name: 'Rolar Conjuração' }).click()
  await cast.getByRole('button', { name: 'Ganhar 1 Sorte', exact: true }).click()
  await page.reload()
  await cast.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  await page.reload()
  const markers = page.locator('.gm-grid').getByRole('button', { name: /Geleia ocre/ })
  await expect(markers).toHaveCount(2)
  await expect(page.getByRole('status').filter({ hasText: 'Geleia ocre se dividiu.' })).toBeVisible()
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  const divided = await saved()
  expect(divided.lastCast).toMatchObject({ damage: [{ target: 4, hpLost: 0 }], splits: [4] })
  expect(divided.encounter.enemies.map(({ hp }: { hp: number }) => hp)).toEqual([11, 11])
  await page.screenshot({ path: info.outputPath('geleia-dividida.png'), animations: 'disabled', fullPage: true })
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  const defense = page.getByRole('region', { name: 'Resistência pendente' })
  await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  const groups = (await saved()).lastDefense.damage.groups
  expect(groups).toHaveLength(1)
  expect(groups[0]).toMatchObject({ sides: 6, dice: [[6]] })
})

test('preserva o crítico de Relâmpago offline e encerra a paralisia no fim da rodada', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture('wizard')
  const caster = save.heroes[0]
  caster.choices.spells = { ...caster.choices.spells, 'class-1': 'zap' }
  const battle = beginLeagueBattle(save.battle.encounter, [caster], 15500)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const setup = page.locator('.league-cast-setup')
  await setup.getByText('Conjurar', { exact: true }).click()
  await setup.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('zap')
  await setup.getByRole('combobox', { name: 'Modo de Conjuração', exact: true }).selectOption('effect')
  await expect(setup.getByText('Atordoa até o fim da rodada. No crítico, pode paralisar.')).toBeVisible()
  await setup.getByRole('button', { name: 'Preparar Conjuração' }).click()
  const cast = page.getByRole('region', { name: 'Conjuração pendente' })
  await cast.getByRole('button', { name: 'Rolar Conjuração' }).click()
  await expect(cast.getByRole('button', { name: 'Paralisar', exact: true })).toBeVisible()
  await page.reload()
  await cast.getByRole('button', { name: 'Paralisar', exact: true }).click()
  await expect(page.getByText('Sentinela · Paralisado')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Sentinela · Paralisado')).toBeVisible()
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  const paralyzed = await saved()
  expect(paralyzed.encounter.enemies[0]).toMatchObject({ hp: 12, conditions: ['paralyzed'] })
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  await page.reload()
  const next = await saved()
  expect(next.encounter.time.round).toBe(2)
  expect(next.encounter.enemies[0].conditions).toEqual([])
  expect(next.heroes[0].choices.tracking).toMatchObject({ hp: 4, mana: 4 })
  expect(next.pending).toBeUndefined()
})

test('o último ponto de dano das chamas deixa cinzas e libera a saída', async ({ page }) => {
  await page.setViewportSize({ width: 1060, height: 720 })
  const save = savedCombatFixture('wizard')
  const { encounter } = save.battle
  Object.assign(encounter.enemies[0], { hp: 1, profileId: 'owl-bear', name: 'Urso-Coruja' })
  encounter.tokens[1].name = 'Urso-Coruja'
  save.battle = beginLeagueBattle(encounter, save.heroes, 15500)!
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  const setup = page.locator('.league-cast-setup')
  await setup.getByText('Conjurar', { exact: true }).click()
  await setup.getByRole('combobox', { name: 'Modo de Conjuração' }).selectOption('effect')
  await setup.getByRole('button', { name: 'Preparar Conjuração' }).click()
  const pending = page.getByRole('region', { name: 'Conjuração pendente' })
  await expect(pending).toContainText('Em Chamas Cd4')
  await pending.getByRole('button', { name: 'Rolar Conjuração' }).click()
  await pending.getByRole('button', { name: 'Começar as chamas em Cd6' }).click()
  await expect(pending).toContainText('Em Chamas Cd6')
  await pending.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  await expect(page.locator('.league-impact-result')).toContainText('Urso-Coruja · Em Chamas · Cd6')
  const end = page.getByRole('button', { name: 'Encerrar turno dos heróis' })
  await expect(end).toBeInViewport({ ratio: 1 })
  await end.click()
  const ash = page.locator('.gm-marker[data-fallen="ash"]')
  await expect(ash).toBeVisible()
  await expect(ash.locator('.gm-marker-caption')).toHaveCount(0)
  await page.reload()
  await expect(ash).toBeVisible()
  await expect(page.getByText('Dano das chamas · Urso-Coruja −1 PV')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Voltar ao exterior' })).toBeVisible()
})

test('persiste as chamas de Combustão e a decisão inimiga de abafá-las offline', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture('wizard')
  const encounter = save.battle.encounter
  encounter.enemies[0].hp = 10
  const battle = beginLeagueBattle(encounter, save.heroes, 15500)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const setup = page.locator('.league-cast-setup')
  await setup.getByText('Conjurar', { exact: true }).click()
  await setup.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('burn')
  await setup.getByRole('combobox', { name: 'Modo de Conjuração', exact: true }).selectOption('effect')
  await setup.getByRole('button', { name: 'Preparar Conjuração' }).click()
  const cast = page.getByRole('region', { name: 'Conjuração pendente' })
  await cast.getByRole('button', { name: 'Rolar Conjuração' }).click()
  await cast.getByRole('button', { name: 'Começar as chamas em Cd6' }).click()
  await page.reload()
  await cast.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  await page.reload()
  await expect(page.getByText('Sentinela · Em Chamas · Cd6')).toBeVisible()
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  expect((await saved()).encounter.enemies[0]).toMatchObject({ hp: 10, effects: [{ condition: 'burning', die: 6, burnCaster: true }] })
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  await page.reload()
  await expect(page.getByText('Dano das chamas · Sentinela −5 PV')).toBeVisible()
  await expect(page.getByText('Sentinela abafou as chamas.')).toBeVisible()
  const next = await saved()
  expect(next.encounter.enemies[0]).toMatchObject({ hp: 5, conditions: [], effects: [] })
  expect(next.encounter.time.round).toBe(2)
  expect(next.heroes[0].choices.tracking).toMatchObject({ hp: 4, mana: 4 })
  expect(next.pending).toBeUndefined()
})

test.describe('opções por toque', () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 800 } })

  test('teletransporta por cima de uma criatura, recusa a parede e consome apenas um Movimento', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'blink' }
    const battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
      const pulses: number[][] = []
      Object.assign(window, { pulses })
      document.addEventListener('battlefield-impact', event => {
        const effect = (event as CustomEvent).detail
        if (effect.visual === 'blink') pulses.push(effect.targets)
      }, true)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const grid = page.locator('.gm-grid')
    const button = (name: string | RegExp) => page.getByRole('button', { name, exact: true })
    await expect(grid.locator('canvas[data-battlefield=ready]')).toBeVisible()
    await page.locator('.league-cast-setup summary').tap()
    await expect(page.getByText('Trocar Movimento por salto de até 12 m')).toBeInViewport()
    await expect(button('Preparar Conjuração')).toBeInViewport({ ratio: 1 })
    await button('Preparar Conjuração').tap()
    await button('Aplicar Conjuração').tap()
    const aim = button(/Mirar teletransporte/)
    await expect(aim).toBeInViewport()
    await aim.tap()
    const destination = page.getByRole('combobox', { name: 'Destino do teletransporte' })
    await expect(destination.getByText('4, 2', { exact: true })).toHaveCount(1)
    await expect(destination.getByText('6, 2', { exact: true })).toHaveCount(0)
    await button('Cancelar teletransporte').tap()
    await expect(aim).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(button('Cancelar teletransporte')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(aim).toBeFocused()
    await page.reload()
    await expect(grid.locator('canvas[data-battlefield=ready]')).toBeVisible()
    await aim.tap()
    await marks(grid, 'spell-target').toContainEqual({ x: 3, y: 1 })
    const marker = grid.locator('.gm-marker[data-token="2"]')
    const box = (await marker.boundingBox())!
    const tile = (delta: number) => page.touchscreen.tap(box.x + box.width * (.5 + delta), box.y + box.height * .5)
    await tile(3)
    await expect(page.getByText(/Destino indisponível/)).toBeInViewport()
    await tile(1)
    await expect(page.getByText('Teletransporte · Lia → 4, 2 · Movimento gasto')).toBeInViewport()
    await expect.poll(() => page.evaluate(() => Reflect.get(window, 'pulses'))).toEqual([[1]])
    await expect(aim).toHaveCount(0)
    await page.reload()
    await expect(grid.locator('canvas[data-battlefield=ready]')).toBeVisible()
    await expect(grid.locator('.gm-marker[data-token="1"]')).toHaveAttribute('data-x', '3')
    await expect(page.getByText('Movimento 0 m', { exact: true })).toBeVisible()
    await expect(aim).toHaveCount(0)
    expect(await page.evaluate(() => Reflect.get(window, 'pulses'))).toEqual([])
  })

  for (const [spell, name, condition] of [['hold', 'Imobilizar', 'Paralisado'], ['color', 'Rajada Cromática', 'Cego']] as const) {
    test(spell === 'hold' ? 'imobiliza a sentinela, retoma a manutenção e encerra a Concentração' : 'cega a sentinela, retoma a manutenção e encerra a Concentração', async ({ page }) => {
      const save = savedCombatFixture('wizard')
      const hero = save.heroes[0]
      hero.choices.spells = { ...hero.choices.spells, 'class-1': spell }
      const battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
      await page.addInitScript(initial => {
        if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
      }, JSON.stringify({ ...save, battle }))
      await page.goto('/liga-ruinosa/index.html')
      await disconnectInstalledLeague(page)
      const setup = page.locator('.league-cast-setup')
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      await setup.getByText('Conjurar', { exact: true }).tap()
      await setup.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption(spell)
      if (spell === 'hold') await expect(setup.getByText(/1\/2 DV/)).toBeInViewport()
      await setup.getByRole('checkbox', { name: 'Manter Concentração' }).tap()
      await expect(button('Preparar Conjuração')).toBeInViewport({ ratio: 1 })
      await button('Preparar Conjuração').tap()
      await button('Rolar Conjuração').tap()
      await button('Confirmar teste').tap()
      await expect(page.getByText(`Sentinela · ${condition} · Concentração`)).toBeInViewport()
      await button('Encerrar turno dos heróis').tap()
      await expect(page.getByRole('heading', { name: `Manter ${name}` })).toBeInViewport()
      await expect(page.getByText('Lia → #4 · Dificuldade 14')).toBeInViewport()
      await button('Manter com Vantagem · 1 Mana e 1 Sorte').tap()
      await page.reload()
      await expect(page.getByText('Sucesso · efeito mantido')).toBeInViewport()
      await button('Confirmar teste').tap()
      await expect(page.getByRole('list', { name: 'PV dos heróis' })).toContainText('3 / 4 Mana')
      await expect(page.getByText('Vantagem +d6', { exact: true })).toBeVisible()
      await button(`Encerrar Concentração · ${name}`).tap()
      await expect(page.getByText(`Concentração encerrada · ${name}`)).toBeInViewport()
      await expect(page.getByText('Vantagem +d6', { exact: true })).toHaveCount(0)
      await expect(page.getByText(`Sentinela · ${condition} · efeito encerrado`)).toBeVisible()
    })
  }

  test('Bênção soma um d4 à Resistência, permite rerrolar e acaba na rodada seguinte', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'bless' }
    const battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const setup = page.locator('.league-cast-setup')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await setup.getByText('Conjurar', { exact: true }).tap()
    await button('Preparar Conjuração').tap()
    await button('Aplicar Conjuração').tap()
    await expect(page.getByText('Bênção · +d4 nas Resistências · Lia')).toBeInViewport()
    await button('Encerrar turno dos heróis').tap()
    await expect(page.getByText('Lia · Reflexo 8 · Bênção +d4')).toBeInViewport()
    await button('Obter Vantagem · 1 Sorte').tap()
    await page.reload()
    const dice = page.locator('.quick-dice-chip')
    await expect(dice).toHaveText(['14d20', '5+d6', '4+d4', '23Teste'])
    for (const sides of [20, 6, 4]) await expect(button(`Rerrolar d${sides} · 1 Sorte`)).toBeInViewport({ ratio: 1 })
    await button('Rerrolar d4 · 1 Sorte').tap()
    await expect(dice).toHaveText(['14d20', '5+d6', '2+d4', '21Teste'])
    await expect(page.getByText(/d4 · 4 → 2 · −1 Sorte/)).toBeInViewport()
    await button('Confirmar Resistência').tap()
    await expect(page.getByText('Última defesa · 0 de dano · Lia')).toBeInViewport()
    await button('Encerrar turno dos heróis').tap()
    await expect(page.getByText('Lia · Reflexo 8', { exact: true })).toBeInViewport()
    await button('Rolar Resistência').tap()
    await expect(button('Rerrolar d4 · 1 Sorte')).toHaveCount(0)
  })

  test('Metamorfose preserva a Ação da fera e o ataque após recarregar', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices = { ...advancedPlayClass('druid', 1), name: 'Lia' }
    const battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const setup = page.locator('.league-cast-setup')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await setup.getByText('Conjurar', { exact: true }).tap()
    await expect(setup.getByText('Ferrão 2d4 · Sobrevivência 8', { exact: true })).toBeVisible()
    await setup.getByRole('checkbox', { name: /Manter Concentração/ }).tap()
    await button('Transformar · Abelha Gigante').tap()
    await expect(button('Atacar')).toBeInViewport({ ratio: 0.99 })
    await page.reload()
    await expect(page.getByText('1 Ação da fera', { exact: true })).toBeInViewport()
    await button('Atacar').tap()
    await button('Cancelar ataque').tap()
    await expect(button('Atacar')).toBeInViewport({ ratio: 0.99 })
    await button('Atacar').tap()
    await button('Rolar ataque').tap()
    await expect(page.locator('.quick-dice-chip')).toHaveText(['14d20'])
    await page.reload()
    await button('Confirmar ataque').tap()
    await expect(page.locator('.quick-dice-chip')).toHaveText(['14d20', '3d4', '4d4', '7Dano'])
    await button('Aplicar resultado').tap()
    await expect(page.getByText('Lia → #4 · −6 PV', { exact: true })).toBeInViewport()
    await expect(button('Voltar à forma original')).toBeInViewport({ ratio: 0.99 })
    await button('Voltar à forma original').tap()
    await expect(page.getByText('Concentração encerrada · Metamorfose', { exact: true })).toBeInViewport()
    for (const text of ['2 / 2 Mana', '0 Ações', 'Movimento 14 m'])
      await expect(page.getByText(text, { exact: true })).toBeInViewport()
  })

  test('Combo do texugo mantém o segundo golpe durante cancelamento e recarga', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices = { ...advancedPlayClass('druid', 1), name: 'Lia' }
    const battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const setup = page.locator('.league-cast-setup')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await setup.getByText('Conjurar', { exact: true }).tap()
    await setup.getByRole('combobox', { name: 'Fera', exact: true }).selectOption('badger')
    await expect(setup).toContainText('Combo · 2× Garras')
    await button('Transformar · Texugo').tap()
    await expect(button('Atacar')).toBeInViewport({ ratio: 0.99 })
    await button('Atacar').tap()
    const pending = page.getByRole('region', { name: 'Ataque pendente' })
    await expect(pending).toContainText('Combo · 1/2')
    await button('Rolar ataque').tap()
    await button('Confirmar ataque').tap()
    await button('Aplicar resultado').tap()
    await expect(page.getByText('#4 · −2 PV → Combo · 2/2')).toBeInViewport()
    await page.reload()
    await button('Atacar').tap()
    await button('Cancelar ataque').tap()
    await expect(button('Atacar')).toBeInViewport({ ratio: 0.99 })
    await button('Atacar').tap()
    await expect(pending).toContainText('Combo · 2/2')
    await button('Rolar ataque').tap()
    await button('Confirmar ataque').tap()
    await expect(pending.locator('.quick-dice-chip')).toHaveText(['17d20', '1d3', '1Dano'])
    await expect(page.locator('.league-strike-dice .quick-dice-chip')).toHaveText(['14d20', '3d3', '3Dano'])
    await button('Aplicar resultado').tap()
    await expect(page.getByText('Lia → #4 · Acertou sem causar dano')).toBeInViewport()
    await expect(button('Atacar')).toBeDisabled()
  })

  test('Metamorfose de inimigo preserva o ataque anunciado e restaura a sentinela', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices = { ...advancedPlayClass('druid', 1), name: 'Lia' }
    const battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const setup = page.locator('.league-cast-setup')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await setup.getByText('Conjurar', { exact: true }).tap()
    await setup.getByRole('checkbox', { name: 'Transformar inimigos' }).tap()
    await setup.getByRole('combobox', { name: 'Fera', exact: true }).selectOption('rabbit')
    await setup.getByRole('checkbox', { name: /Manter Concentração/ }).tap()
    await button('Preparar Conjuração').tap()
    await button('Rolar Conjuração').tap()
    await page.reload()
    await button('Confirmar teste').tap()
    await button('Aplicar Conjuração').tap()
    await expect(page.getByText('Metamorfose · #4 · Coelho · 1 Mana · Concentração', { exact: true }).first()).toBeInViewport()
    await button('Encerrar turno dos heróis').tap()
    await expect(page.getByText('Dano fixo 1', { exact: true })).toBeInViewport()
    await expect(button('Encerrar Concentração · Metamorfose')).toHaveCount(0)
    await button('Rolar Resistência').tap()
    await page.reload()
    await button('Confirmar Resistência').tap()
    await expect(button('Encerrar Metamorfose')).toBeInViewport()
    await button('Encerrar Metamorfose').tap()
    await expect(page.getByText('Metamorfose · Efeito encerrado', { exact: true })).toBeInViewport()
    await expect(page.getByText('1 / 2 Mana', { exact: true })).toBeInViewport()
  })
  for (const [form, name, move] of [['electric-eel', 'Enguia Elétrica', 'Choque'], ['beetle-bombardier', 'Besouro-Bombardeiro', 'Gás nocivo']]) {
    test('Ação em área da fera preserva a mira, os dados e o custo · ' + move, async ({ page }) => {
      const save = savedCombatFixture('wizard')
      const hero = save.heroes[0]
      hero.choices = { ...advancedPlayClass('druid', 4), name: 'Lia' }
      const { encounter } = save.battle
      encounter.tokens = encounter.tokens.slice(0, 2)
      Object.assign(encounter.tokens[0], { x: 2, y: 3 })
      Object.assign(encounter.tokens[1], { x: 3, y: 3 })
      const battle = beginLeagueBattle(encounter, [hero], 10492)!
      await page.addInitScript(initial => {
        if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
      }, JSON.stringify({ ...save, battle }))
      await page.goto('/liga-ruinosa/index.html')
      await disconnectInstalledLeague(page)
      const setup = page.locator('.league-cast-setup')
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      await setup.getByText('Conjurar', { exact: true }).tap()
      await setup.getByRole('combobox', { name: 'Fera', exact: true }).selectOption(form)
      await expect(setup.locator('.league-cast-review')).toContainText(move)
      await button('Transformar · ' + name).tap()
      const aim = page.getByRole('button', { name: 'Mirar · ' + move })
      await expect(aim).toBeInViewport({ ratio: 0.99 })
      await aim.tap()
      await button('Cancelar mira').tap()
      await aim.tap()
      const use = button('Usar Ação da fera')
      if (form === 'beetle-bombardier') {
        const board = page.locator('.gm-grid')
        await expect(board.locator('canvas[data-battlefield=ready]')).toBeVisible()
        const box = (await board.locator('.gm-marker[data-token="2"]').boundingBox())!
        const face = () => page.touchscreen.tap(box.x + box.width / 2, box.y - box.height * .22)
        await button('Mirar no chão').tap()
        await face()
        await expect(use).toBeDisabled()
        await button('Mirar nas figuras').tap()
        await face()
        await expect(use).toBeEnabled()
      }
      await use.tap()
      await expect(page.getByText(/Alvos.*#4.*Sentinela/)).toBeInViewport()
      await button('Rolar ataque').tap()
      await button('Confirmar teste').tap()
      await expect(button('#2 · Rerrolar d6 (5) · 1 Sorte')).toBeInViewport({ ratio: 0.99 })
      await page.reload()
      await expect(page.locator('.quick-dice-chip')).toHaveText(['14d20', '5d6', '5d6', '11Dano'])
      await button('Aplicar ataque').tap()
      await expect(page.getByText('#4 · 10 de dano')).toBeInViewport()
      if (form === 'electric-eel') await expect(page.getByText(/Sentinela · Paralisado · Cd4/)).toBeInViewport()
      else await expect(button('Gás nocivo · Recarregando Cd6')).toBeDisabled()
      await expect(button('Atacar')).toBeDisabled()
    })
  }
  for (const [form, name, move] of [['wolf-winter', 'Lobo do Inverno', 'Sopro gélido'], ['spider-giant', 'Aranha Gigante', 'Disparo de teia']]) {
    test('Forma de 6 DV mostra todos os dados e restaura a escolha pendente · ' + move, async ({ page }) => {
      const save = savedCombatFixture('wizard')
      const hero = save.heroes[0]
      hero.choices = { ...advancedPlayClass('druid', 4), name: 'Lia' }
      const { encounter } = save.battle
      encounter.tokens = encounter.tokens.slice(0, 2)
      Object.assign(encounter.tokens[0], { x: 2, y: 3 })
      Object.assign(encounter.tokens[1], { x: form === 'wolf-winter' ? 3 : 7, y: 3 })
      const battle = beginLeagueBattle(encounter, [hero], 10492)!
      await page.addInitScript(initial => {
        if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
      }, JSON.stringify({ ...save, battle }))
      await page.goto('/liga-ruinosa/index.html')
      await disconnectInstalledLeague(page)
      const setup = page.locator('.league-cast-setup')
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      await setup.getByText('Conjurar', { exact: true }).tap()
      await setup.getByRole('combobox', { name: 'Limite de DV' }).selectOption('1')
      await setup.getByRole('combobox', { name: 'Fera', exact: true }).selectOption(form)
      await expect(setup.locator('.league-cast-review')).toContainText(move)
      await setup.getByRole('checkbox', { name: /Manter Concentração/ }).tap()
      await button('Transformar · ' + name).tap()
      if (form === 'spider-giant') {
        await expect(page.getByText(/Contém em teia/)).toBeInViewport()
        await button('Atacar').tap()
        await button('Rolar ataque').tap()
        await page.reload()
        await button('Confirmar ataque').tap()
        await expect(page.getByText(/Acertou · Contido/)).toBeInViewport()
        await button('Voltar à forma original').tap()
        await button('Encerrar turno dos heróis').tap()
        await expect(page.getByText(/Lia · Reflexo 8 · Vantagem/)).toBeInViewport()
      } else {
        await page.getByRole('button', { name: 'Mirar · ' + move }).tap()
        await button('Usar Ação da fera').tap()
        await button('Rolar ataque').tap()
        await button('Confirmar teste').tap()
        const dice = page.locator('.league-damage-rerolls button')
        await expect(dice).toHaveCount(6)
        for (const die of await dice.all()) await expect(die).toBeInViewport({ ratio: 0.99 })
        await page.reload()
        await expect(dice).toHaveText(['3d4', '4d4', '2d4', '4d4', '1d4', '2d4'])
        await button('#5 · Rerrolar d4 (1) · 1 Sorte').tap()
        await expect(dice).toHaveText(['3d4', '4d4', '2d4', '4d4', '4d4', '2d4'])
        await expect(page.getByText('d4 · 1 → 4', { exact: false })).toBeVisible()
        await button('Aplicar ataque').tap()
        await expect(page.getByText('#4 · 12 de dano · Derrotado')).toBeInViewport()
      }
    })
  }
  test('Língua do sapo puxa o alvo e permite morder com Vantagem mesmo após recarregar', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices = { ...advancedPlayClass('druid', 2), name: 'Lia' }
    save.battle.encounter.tokens = save.battle.encounter.tokens.slice(0, 2)
    save.battle.encounter.tokens[1].x = 6
    const battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const setup = page.locator('.league-cast-setup')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await setup.getByText('Conjurar', { exact: true }).tap()
    const beast = setup.getByRole('combobox', { name: 'Fera', exact: true })
    await beast.selectOption('centipede-giant')
    await expect(setup).toContainText('Enjoado e Paralisado Cd4')
    await beast.selectOption('frog-toad-giant')
    await button('Transformar · Sapo Gigante').tap()
    await expect(page.getByText(/Contém e puxa para perto/)).toBeInViewport()
    await button('Atacar').tap()
    await button('Rolar ataque').tap()
    await button('Confirmar ataque').tap()
    const result = page.getByText('#4 · Contido · Puxou 8 m → Combo · 2/2')
    await expect(result).toBeInViewport()
    await page.reload()
    await expect(result).toBeInViewport()
    await expect(button('Atacar')).toBeInViewport({ ratio: 0.99 })
    await button('Atacar').tap()
    await expect(page.getByText(/Dificuldade 8 · Vantagem/)).toBeInViewport()
    await button('Rolar ataque').tap()
    await button('Confirmar ataque').tap()
    await button('Aplicar resultado').tap()
    await expect(page.getByText('Lia → #4 · −1 PV', { exact: true })).toBeInViewport()
    await expect(button('Atacar')).toBeDisabled()
  })
  test('Maldição persiste sem Concentração e transfere os dois efeitos no nível 4', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices = { ...hero.choices, heroClass: 'witch', progress: advancedPlayClass('wizard', 4).progress,
      perks: { ...hero.choices.perks, 'class-witch': { id: 'familiar' } },
      spells: { ...hero.choices.spells, 'class-1': 'color', 'class-2': 'confuse' } }
    const { encounter } = save.battle
    encounter.enemies.push({ ...encounter.enemies[0], id: 5, name: 'Vigia' })
    encounter.tokens.push({ ...encounter.tokens[1], id: 5, enemyId: 5, name: 'Vigia', x: 1, y: 2 })
    const battle = beginLeagueBattle(encounter, [hero], 10492)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const setup = page.locator('.league-cast-setup')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const roll = async () => {
      await button('Preparar Conjuração').tap()
      await button('Rolar Conjuração').tap()
      await button('Confirmar teste').tap()
      await expect(button('Aplicar sem Maldição')).toBeVisible()
    }
    await setup.getByText('Conjurar', { exact: true }).tap()
    await setup.getByRole('combobox', { name: 'Entrega' }).selectOption('remote')
    await setup.getByRole('checkbox', { name: /Vigia/ }).tap()
    await roll()
    await button('Amaldiçoar #4 · Sentinela').tap()
    await button('Encerrar turno dos heróis').tap()
    await expect(page.getByText('#4, #5 · Turno sem ataque · Nenhum alvo percebido.', { exact: true })).toBeInViewport()
    await expect(page.getByText('Maldição · #4 · Rajada Cromática', { exact: true })).toBeVisible()
    await page.getByRole('combobox', { name: 'Alvo', exact: true }).selectOption('5')
    await setup.getByText('Conjurar', { exact: true }).tap()
    await setup.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('confuse')
    await roll()
    await page.reload()
    await expect(page.getByText(/Trocar de alvo transfere/)).toBeInViewport()
    await button('Amaldiçoar #5 · Vigia').tap()
    await page.reload()
    await expect(page.getByText('Maldição · #5 · Rajada Cromática, Confusão', { exact: true })).toBeInViewport()
    await button('Encerrar · Confusão').tap()
    await expect(page.getByText('Maldição · #5 · Rajada Cromática', { exact: true })).toBeInViewport()
    await button('Encerrar Maldição').tap()
    await expect(button('Encerrar Maldição')).toHaveCount(0)
  })

  test('Sopro prepara no primeiro turno, avisa sobre Iara e consome apenas o Movimento após recarregar', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const heroes = [...save.heroes, { id: 2, choices: leagueReferenceParty()[1] }]
    const { encounter } = save.battle
    encounter.heroIds.push(2)
    encounter.tokens.push({ id: 5, heroId: 2, name: 'Iara', x: 3, y: 1, kind: 'hero', color: 'green', symbol: 'initials' })
    const battle = beginLeagueBattle(encounter, heroes, 10492, [], true)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, heroes, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const prepare = button('Preparar sopro · 1 Ação · 2d6! no próximo turno')
    await expect(prepare).toBeInViewport({ ratio: 1 })
    await prepare.tap()
    await expect(page.getByText(/^Sopro preparado/)).toBeInViewport()
    const aim = button('Mirar sopro · 2d6! · 6 m')
    await expect(aim).toHaveCount(0)
    await button('Encerrar turno dos heróis').tap()
    await aim.tap()
    const warning = page.getByText('Aliados em risco · Iara')
    await expect(warning).toBeInViewport({ ratio: 1 })
    await button('Soprar · 1 Ação').tap()
    await expect(page.getByText(/Alvos.*Sentinela, Iara/)).toBeInViewport()
    await button('Cancelar sopro').tap()
    await button('Selecionar Iara').tap()
    const grid = page.locator('.gm-grid')
    await expect(grid.locator('canvas[data-battlefield=ready]')).toBeVisible()
    const box = (await grid.boundingBox())!
    await page.touchscreen.tap(box.x + box.width * 3.5 / 12, box.y + box.height * 5.5 / 9)
    await expect(grid.locator('.gm-marker[data-token="5"]')).toHaveAttribute('data-y', '5')
    await button('Selecionar Lia').tap()
    await aim.tap()
    await expect(warning).toHaveCount(0)
    await button('Soprar · Movimento').tap()
    await button('Rolar sopro').tap()
    await button('Confirmar teste').tap()
    const apply = button('Aplicar sopro')
    await expect(apply).toBeInViewport({ ratio: 1 })
    await page.reload()
    await expect(page.getByText('Sopro', { exact: true })).toBeVisible()
    await expect(page.locator('.quick-dice-chip')).toHaveText(['14d20', '5d6', '5d6', '10Dano'])
    await apply.tap()
    await expect(page.getByText('#4 · 9 de dano')).toBeInViewport()
    await expect(page.getByRole('listitem').filter({ has: button('Selecionar Lia') })).toContainText('1 Ação')
    await expect(page.locator('.league-party-summary')).toHaveText('Movimento 0 m · 4/4 Mana · Sorte 4')
    await expect(aim).toHaveCount(0)
    await expect(prepare).toBeInViewport()
  })

  test('Medo contínuo preserva a fonte e permite tocar o piso junto à parede', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'fear' }
    const battle = beginLeagueBattle(save.battle.encounter, [hero], 15500)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const setup = page.locator('.league-cast-setup')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await setup.getByText('Conjurar', { exact: true }).tap()
    await expect(setup.getByRole('combobox', { name: 'Medo de' })).toBeInViewport()
    await setup.getByRole('checkbox', { name: 'Manter Concentração' }).tap()
    await button('Preparar Conjuração').tap()
    await expect(page.getByText('Medo de Lia')).toBeInViewport()
    await button('Rolar Conjuração').tap()
    await expect(button('Duração contínua sem Concentração')).toBeInViewport({ ratio: 1 })
    await button('Duração contínua sem Concentração').tap()
    await expect(page.getByText('Sentinela · Amedrontado · contínuo')).toBeInViewport()
    await button('Encerrar turno dos heróis').tap()
    await expect(page.getByText(/Dano base d8 −2 por dado/)).toBeInViewport()
    await button('Rolar Resistência').tap()
    await button('Confirmar Resistência').tap()
    const release = button('Encerrar efeito contínuo · Medo · Lia')
    await expect(release).toHaveText('Encerrar Medo · Lia → #4')
    await expect(release).toBeInViewport()
    await page.reload()
    await expect(release).toBeInViewport()
    const grid = page.locator('.gm-grid')
    await expect(grid.locator('canvas[data-battlefield=ready]')).toBeVisible()
    const box = (await grid.boundingBox())!
    await page.touchscreen.tap(box.x + box.width * 3.55 / 12, box.y + box.height * .5 / 9)
    const actor = grid.locator('.gm-marker[data-token="1"]')
    await expect(actor).toHaveAttribute('data-x', '3')
    await expect(actor).toHaveAttribute('data-y', '0')
    await release.tap()
    await expect(release).toHaveCount(0)
    await expect(page.getByRole('list', { name: 'PV dos heróis' })).toContainText('4 / 4 Mana')
  })

  test('Acelerar estende o movimento e libera o efeito após gastar a distância extra', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'tempo' }
    const battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const setup = page.locator('.league-cast-setup')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await setup.getByText('Conjurar', { exact: true }).tap()
    await expect(setup.getByText('1 Mana/rodada extra')).toBeInViewport()
    await setup.getByRole('checkbox', { name: 'Grupo' }).tap()
    await setup.getByRole('combobox', { name: 'Ajuste' }).selectOption('1')
    await setup.getByRole('checkbox', { name: 'Manter Concentração' }).tap()
    await expect(setup.getByText('0 Mana/rodada extra')).toBeInViewport()
    await expect(button('Conjurar · Lia')).toBeInViewport({ ratio: 1 })
    await button('Conjurar · Lia').tap()
    await expect(page.getByText('Lia · Velocidade +4 m · Concentração · 1 Mana').first()).toBeInViewport()
    await page.reload()
    const roster = page.getByRole('list', { name: 'PV dos heróis' })
    await expect(roster).toContainText('Movimento 18 m')
    await expect(roster).toContainText('3 / 4 Mana')
    const grid = page.locator('.gm-grid')
    await expect(grid.locator('canvas[data-battlefield=ready]')).toBeVisible()
    const actor = grid.locator('.gm-marker[data-token="1"]')
    const box = (await actor.boundingBox())!
    // The projected figure is narrower than its square. The sentry is one column east.
    const neighbor = (await grid.locator('.gm-marker[data-kind="enemy"]').first().boundingBox())!
    const tile = neighbor.x + neighbor.width / 2 - (box.x + box.width / 2)
    await page.touchscreen.tap(box.x + box.width / 2 + tile * 8, box.y - box.height * .5)
    await expect(actor).toHaveAttribute('data-x', '9')
    await expect(roster).toContainText('Movimento 1,17 m')
    await button('Encerrar Concentração · (Des)Acelerar').tap()
    await expect(roster).toContainText('Movimento 0 m')
    await expect(actor).toHaveAttribute('data-x', '9')
  })

  for (const [spell, name] of [['light', 'Luz'], ['moon', 'Luar']]) test(`${name} · iluminar o próprio herói pelo mapa e soltar após recarregar`, async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices.spells = { 'class-1': spell, 'class-2': 'burn', 'class-3': 'shade', 'class-4': 'levitate' }
    const battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const grid = page.locator('.gm-grid')
    const canvas = grid.locator('canvas[data-battlefield=ready]')
    const cell = async (x: number, y: number) => {
      const box = (await grid.boundingBox())!
      await page.touchscreen.tap(box.x + box.width * (x - .5) / 12, box.y + box.height * (y - .5) / 9)
    }
    const button = (name: string | RegExp) => page.getByRole('button', { name, exact: true })
    await expect(canvas).toBeVisible()
    await page.getByLabel('Luz ambiente').selectOption('dark')
    await expect(canvas).toHaveAttribute('data-sources', '0')
    await page.locator('.league-cast-setup').getByText('Conjurar', { exact: true }).tap()
    await cell(2, 2)
    await page.getByRole('checkbox', { name: 'Manter Concentração' }).tap()
    await button('Conjurar · Lia').tap()
    await expect(canvas).toHaveAttribute('data-sources', '1')
    await page.reload()
    await expect(canvas).toHaveAttribute('data-ambient', 'dark')
    await expect(canvas).toHaveAttribute('data-sources', '1')
    await button('Encerrar Concentração · ' + name).tap()
    await expect(canvas).toHaveAttribute('data-sources', '0')
  })

  test('Levitar · atravessa o limo pelo mapa e pousa depois de recarregar', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'levitate' }
    save.battle.encounter.spellZones = [{ id: 1, caster: 1, kind: 'adhere', duration: 'round', adhesiveLevel: 2,
      cells: [{ x: 1, y: 2 }, { x: 1, y: 3 }] }]
    const battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const grid = page.locator('.gm-grid')
    const canvas = grid.locator('canvas[data-battlefield=ready]')
    const cell = async (x: number, y: number) => {
      const box = (await grid.boundingBox())!
      await page.touchscreen.tap(box.x + box.width * (x - .5) / 12, box.y + box.height * (y - .5) / 9)
    }
    const button = (name: string | RegExp) => page.getByRole('button', { name, exact: true })
    await expect(canvas).toBeVisible()
    await page.locator('.league-cast-setup').getByText('Conjurar', { exact: true }).tap()
    await cell(2, 2)
    await page.getByRole('checkbox', { name: 'Manter Concentração' }).tap()
    await button('Conjurar · Lia').tap()
    // At 360 px the scene suppresses all nameplates. Read the height on
    // the visible Focus line and verify the corresponding airborne marker.
    await expect(grid.locator('.gm-marker[data-kind=hero][data-airborne]')).toHaveCount(1)
    await expect(page.getByText('Lia · Levitar · Lia · 0,4 m')).toBeInViewport()
    await expect(grid.getByText(/Lia ↑0,4 m/)).toHaveCount(1)
    await cell(2, 4)
    await expect(page.getByRole('list', { name: 'PV dos heróis' })).toContainText('Movimento 10 m')
    await page.reload()
    await expect(grid.locator('.gm-marker[data-kind=hero][data-airborne]')).toHaveCount(1)
    await expect(page.getByText('Lia · Levitar · Lia · 0,4 m')).toBeInViewport()
    await expect(grid.getByText(/Lia ↑0,4 m/)).toHaveCount(1)
    await button('Encerrar Concentração · Levitar').tap()
    await expect(page.getByText('Lia · Limo de Aderir')).toBeInViewport()
    await expect(grid.getByText(/Lia ↑0,4 m/)).toHaveCount(0)
    await expect(grid.locator('.gm-marker[data-kind=hero][data-airborne]')).toHaveCount(0)
  })

  test('Escuridão · prevê aliado em risco e preserva o nome na manutenção', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'shade' }
    const battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const grid = page.locator('.gm-grid')
    const canvas = grid.locator('canvas[data-battlefield=ready]')
    const cell = async (x: number, y: number) => {
      const box = (await grid.boundingBox())!
      await page.touchscreen.tap(box.x + box.width * (x - .5) / 12, box.y + box.height * (y - .5) / 9)
    }
    const button = (name: string | RegExp) => page.getByRole('button', { name, exact: true })
    await expect(canvas).toBeVisible()
    await page.locator('.league-cast-setup').getByText('Conjurar', { exact: true }).tap()
    await expect(page.getByText('Cegueira no grupo · Lia')).toBeVisible()
    await page.getByRole('checkbox', { name: 'Manter Concentração' }).tap()
    await button('Preparar Conjuração').tap()
    await button('Rolar Conjuração').tap()
    await button('Confirmar teste').tap()
    await expect(canvas).toHaveAttribute('data-surfaces', 'shade')
    await cell(2, 5)
    await page.reload()
    await expect(canvas).toHaveAttribute('data-surfaces', 'shade')
    await button('Encerrar turno dos heróis').tap()
    await expect(page.getByRole('heading', { name: 'Manter Escuridão' })).toBeVisible()
    await button('Manter · 1 Mana').tap()
    await button('Confirmar teste').tap()
    await expect(canvas).toHaveAttribute('data-surfaces', 'shade')
  })

  test('Portal · duas aberturas e uma passagem hostil por toque sobrevivem à recarga', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'portal' }
    const battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const grid = page.locator('.gm-grid')
    const canvas = grid.locator('canvas[data-battlefield=ready]')
    const cell = async (x: number, y: number) => {
      const box = (await grid.boundingBox())!
      await page.touchscreen.tap(box.x + box.width * (x - .5) / 12, box.y + box.height * (y - .5) / 9)
    }
    const button = (name: string | RegExp) => page.getByRole('button', { name, exact: true })
    await expect(canvas).toBeVisible()
    await page.locator('.league-cast-setup').getByText('Conjurar', { exact: true }).tap()
    await button('A · 2, 2').tap()
    await cell(3, 2)
    await cell(9, 7)
    await expect(button('Preparar Conjuração')).toBeInViewport()
    await button('Preparar Conjuração').tap()
    await page.reload()
    await expect(canvas).toBeVisible()
    await button('Aplicar Conjuração').tap()
    await expect(canvas).toHaveAttribute('data-surfaces', 'portal')
    const aim = button(/→ 9, 7 · Teste · 1 Mana/)
    await aim.tap()
    await button('Cancelar passagem').tap()
    await aim.tap()
    await cell(10, 8)
    await expect(button('Rolar passagem · 1 Mana')).toBeInViewport()
    await button('Rolar passagem · 1 Mana').tap()
    const result = page.getByText('Sucesso · o alvo atravessa')
    await expect(result).toBeInViewport()
    await page.reload()
    await expect(canvas).toHaveAttribute('data-surfaces', 'portal')
    await expect(result).toBeInViewport()
    await expect(grid.locator('.gm-marker[data-token="2"]')).toHaveAttribute('data-x', '2')
    await button('Confirmar passagem').tap()
    await expect(grid.locator('.gm-marker[data-token="2"]')).toHaveAttribute('data-x', '9')
    await expect(page.getByText('Portal · 10, 8 · −1 Mana')).toBeInViewport()
    await expect(page.locator('.league-party-roster')).toContainText(/3 *\/ *4 Mana/)
    await expect(aim).toHaveCount(0)
  })

  for (const stuck of [false, true]) test('Aderir · custo de Movimento por toque · ' + (stuck ? 'herói' : 'inimigo'), async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'adhere' }
    const { encounter } = save.battle
    Object.assign(encounter.enemies[0], { profileId: 'skeleton', name: 'Esqueleto' })
    Object.assign(encounter.tokens[1], { y: 5, name: 'Esqueleto' })
    const battle = beginLeagueBattle(encounter, [hero], 15500)!
    if (stuck) battle.encounter.spellZones = [{ id: 1, kind: 'adhere', duration: 'round', adhesiveLevel: 1,
      caster: 1, cells: [{ x: 1, y: 1 }] }]
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const grid = page.locator('.gm-grid')
    await expect(grid).toBeAttached()
    const canvas = grid.locator('canvas[data-battlefield=ready]')
    await expect(canvas).toBeVisible()
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    if (stuck) {
      await expect(canvas).toHaveAttribute('data-reach', '0')
      await button('Descolar · 1 Ação').tap()
      await expect(page.getByText(/Movimento liberado/)).toBeInViewport()
      await page.reload()
      await expect(canvas).toHaveAttribute('data-reach', /^[1-9]/)
      await expect(page.getByText(/Movimento liberado/)).toBeInViewport()
      const box = (await grid.boundingBox())!
      await page.touchscreen.tap(box.x + box.width * 3.5 / 12, box.y + box.height * 1.5 / 9)
      await expect(grid.locator('.gm-marker[data-token="1"]')).toHaveAttribute('data-x', '3')
      await expect(page.getByText(/Movimento liberado/)).toHaveCount(0)
    } else {
      const setup = page.locator('.league-cast-setup')
      await setup.getByText('Conjurar', { exact: true }).tap()
      await setup.getByRole('combobox', { name: 'Modo de Conjuração' }).selectOption('effect')
      await expect(setup.getByText(/Limo até 1 DV/)).toBeInViewport()
      await button('Preparar Conjuração').tap()
      await button('Rolar Conjuração').tap()
      await button('Dobrar o nível · 2 DV').tap()
      await expect(canvas).toHaveAttribute('data-surfaces', 'adhere')
      await expect(page.getByText(/Aderir · Limo até 2 DV/).first()).toBeInViewport()
      await page.reload()
      await expect(canvas).toHaveAttribute('data-surfaces', 'adhere')
      await expect(page.getByText(/Aderir · Limo até 2 DV/).first()).toBeInViewport()
      await button('Encerrar turno dos heróis').tap()
      await expect(page.getByText(/#4 · Limo · gastou a Ação/)).toBeInViewport()
      await expect(canvas).toHaveAttribute('data-surfaces', '')
    }
    await expect(grid.locator('[data-zone=adhere]')).toHaveCount(0)
  })

  test('Brotar · resistir à fuga após recarregar e encerrar antes de pagar manutenção', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'sprout' }
    const { encounter } = save.battle
    Object.assign(encounter.enemies[0], { profileId: 'skeleton', name: 'Esqueleto' })
    Object.assign(encounter.tokens[1], { y: 5, name: 'Esqueleto' })
    const battle = beginLeagueBattle(encounter, [hero], 10492)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const grid = page.locator('.gm-grid')
    await expect(grid).toBeAttached()
    await expect(grid.locator('canvas[data-battlefield=ready]')).toBeVisible()
    const setup = page.locator('.league-cast-setup')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await setup.getByText('Conjurar', { exact: true }).tap()
    await setup.getByRole('combobox', { name: 'Modo de Conjuração' }).selectOption('effect')
    await setup.getByRole('checkbox', { name: 'Manter Concentração' }).check()
    await expect(button('Preparar Conjuração')).toBeInViewport()
    await button('Preparar Conjuração').tap()
    await button('Rolar Conjuração').tap()
    await button('Confirmar teste').tap()
    const zone = grid.locator('canvas[data-battlefield=ready][data-surfaces~=sprout]')
    await expect(zone).toBeVisible()
    await expect(page.getByText(/#4 Contido/).first()).toBeInViewport()
    await button('Encerrar turno dos heróis').tap()
    const contest = button('Rolar Conjuração · 0 Mana')
    await expect(contest).toBeInViewport()
    await page.reload()
    await expect(contest).toBeInViewport()
    await expect(button('Soltar o inimigo')).toBeInViewport({ ratio: 1 })
    await contest.tap()
    await expect(page.getByText('Sucesso · efeito mantido')).toBeInViewport()
    await button('Confirmar teste').tap()
    await expect(button('Manter · 1 Mana')).toBeInViewport()
    await expect(zone).toBeVisible()
    await button('Encerrar Brotar').tap()
    await expect(zone).toHaveCount(0)
    await expect(page.getByText('4 / 4 Mana', { exact: true }).first()).toBeInViewport()
  })

  for (const spell of ['erupt', 'goop']) test(spell + ' · terreno crítico por toque, dano, saída e fim da área', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices.spells = { ...hero.choices.spells, 'class-1': spell }
    const battle = beginLeagueBattle(save.battle.encounter, [hero], 15500)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const grid = page.locator('.gm-grid')
    await expect(grid.locator('canvas[data-battlefield=ready]')).toBeVisible()
    const setup = page.locator('.league-cast-setup')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await setup.getByText('Conjurar', { exact: true }).tap()
    await setup.getByRole('combobox', { name: 'Modo de Conjuração' }).selectOption('effect')
    await expect(setup.getByText(/Terreno difícil · Em chamas d6/)).toBeInViewport()
    await button('Preparar Conjuração').tap()
    await button('Rolar Conjuração').tap()
    const crit = button(spell === 'erupt' ? 'Magma · Em chamas d8' : 'Lodo · Conter')
    await expect(crit).toBeInViewport()
    await crit.tap()
    const zone = grid.locator('canvas[data-battlefield=ready][data-surfaces~=' + spell + ']')
    await expect(zone).toBeVisible()
    await expect(page.getByText(spell === 'erupt' ? /Em chamas d8/ : /Em chamas d6 · Contido/).first()).toBeInViewport()
    await page.reload()
    await expect(zone).toBeVisible()
    await button('Encerrar turno dos heróis').tap()
    await expect(button('Rolar Resistência')).toBeInViewport()
    await expect(zone).toBeVisible()
    await button('Rolar Resistência').tap()
    await button('Confirmar Resistência').tap()
    await expect(zone).toHaveCount(0)
  })

  for (const spell of ['gas', 'fog']) test(spell + ' · primeira entrada interrompe o disparo e retoma a defesa', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices.spells = { ...hero.choices.spells, 'class-1': spell }
    const battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const grid = page.locator('.gm-grid')
    await expect(grid.locator('canvas[data-battlefield=ready]')).toBeVisible()
    const setup = page.locator('.league-cast-setup')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await setup.getByText('Conjurar', { exact: true }).tap()
    await setup.getByRole('combobox', { name: 'Modo de Conjuração' }).selectOption('effect')
    await setup.getByRole('combobox', { name: 'Entrega' }).selectOption('cube')
    await setup.getByRole('checkbox', { name: 'Manter Concentração' }).tap()
    const tap = async (x: number, y: number) => {
      const box = (await grid.boundingBox())!
      await page.touchscreen.tap(box.x + box.width * (x + .5) / 12, box.y + box.height * (y + .5) / 9)
    }
    await tap(5, 6)
    await expect(setup.getByText('Área · 6, 7 · Vazia')).toBeInViewport()
    await expect(button('Preparar Conjuração')).toBeInViewport({ ratio: 1 })
    await button('Preparar Conjuração').tap()
    await button('Aplicar Conjuração').tap()
    const outline = grid.locator('[data-cloud=' + spell + ']')
    await expect(outline).toHaveCount(1)
    await button('Encerrar turno dos heróis').tap()
    await expect(page.getByText('Primeira entrada na nuvem nesta rodada')).toBeInViewport()
    await button('Manter · 1 Mana').tap()
    await page.reload()
    await expect(page.getByRole('list', { name: 'PV dos heróis' })).toContainText('2 / 4 Mana')
    await button('Confirmar teste').tap()
    await expect(button('Rolar Resistência')).toBeInViewport()
    if (spell === 'gas') await expect(page.getByText(/Lia · Reflexo 8 · Vantagem/)).toBeInViewport()
    await button('Rolar Resistência').tap()
    await button('Confirmar Resistência').tap()
    await button(spell === 'gas' ? 'Encerrar Gás Tóxico' : 'Encerrar Névoa').tap()
    await expect(outline).toHaveCount(0)
    await expect(page.getByRole('list', { name: 'PV dos heróis' })).toContainText('2 / 4 Mana')
  })

  test('sair da água elimina Desvantagem sem perder o alvo após cancelar o ataque', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'aqua' }
    save.battle.encounter.tokens.push({ id: 93, kind: 'object', name: 'Água', symbol: 'waves', color: 'blue',
      terrain: 'water', shape: 'square', x: 1, y: 1 })
    const battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const grid = page.locator('.gm-grid')
    // Distinguish loading the route from producing the first visible frame.
    await expect(grid).toBeAttached()
    await expect(grid.locator('canvas[data-engine=three3d][data-battlefield=ready]')).toBeVisible()
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await grid.getByRole('button', { name: /Sentinela/ }).tap()
    const warning = page.getByText('Terreno difícil · atacante vulnerável')
    await expect(warning).toBeInViewport()
    await button('Atacar').tap()
    await expect(button('Usar Sorte · 1 · Cancelar Desvantagem')).toBeInViewport()
    await button('Cancelar ataque').tap()
    await expect(button('Atacar')).toBeFocused()
    await expect(button('Atacar')).toBeInViewport()
    const box = (await grid.boundingBox())!
    await page.touchscreen.tap(box.x + box.width * 1.5 / 12, box.y + box.height * 2.5 / 9)
    await expect(page.getByRole('list', { name: 'PV dos heróis' })).toContainText('Movimento 12 m')
    await expect(warning).toHaveCount(0)
    await expect(button('Atacar')).toBeInViewport()
    await page.setViewportSize({ width: 1060, height: 720 })
    await expect(grid.locator('[data-terrain=water] .gm-marker-caption')).toBeHidden()
    await button('Atacar').tap()
    await expect(button('Usar Sorte · 1 · Vantagem')).toBeInViewport()
  })

  test('Gás Tóxico · recusar o risco conserva o movimento e sair remove os estados', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'gas' }
    const battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const setup = page.locator('.league-cast-setup')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await setup.getByText('Conjurar', { exact: true }).tap()
    await setup.getByRole('combobox', { name: 'Modo de Conjuração' }).selectOption('effect')
    await setup.getByRole('checkbox', { name: 'Manter Concentração' }).tap()
    await button('Preparar Conjuração').tap()
    await button('Rolar Conjuração').tap()
    await button('Confirmar teste').tap()
    await button('Encerrar turno dos heróis').tap()
    await button('Rolar Resistência').tap()
    await button('Confirmar Resistência').tap()
    const grid = page.locator('.gm-grid')
    const roster = page.getByRole('list', { name: 'PV dos heróis' })
    await expect(roster).toContainText('Movimento 14 m')
    const step = async (x: number) => {
      const box = (await grid.boundingBox())!
      await page.touchscreen.tap(box.x + box.width * (x + .5) / 12, box.y + box.height * 1.5 / 9)
    }
    await expect(page.getByText(/Última defesa/).first()).toBeVisible()
    await step(2)
    const warning = page.getByRole('dialog')
    await expect(warning).toContainText('Enjoado e Vulnerável')
    await warning.getByRole('button', { name: 'Cancelar' }).tap()
    await expect(roster).toContainText('Movimento 14 m')
    await step(2)
    await button('Entrar no gás · 2 m').tap()
    await expect(roster).toContainText('Movimento 12 m')
    await page.reload()
    await expect(grid.locator('canvas[data-battlefield=ready]')).toBeVisible()
    await expect(roster).toContainText('Enjoado')
    await step(1)
    await expect(roster).toContainText('Movimento 10 m')
    await expect(roster).not.toContainText('Enjoado')
  })

  test('Flagelo mantém o bloqueio de cura no alvo até encerrar Concentração', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'doom' }
    const battle = beginLeagueBattle(save.battle.encounter, [hero], 15500)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const setup = page.locator('.league-cast-setup')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await setup.getByText('Conjurar', { exact: true }).tap()
    await setup.getByRole('checkbox', { name: 'Manter Concentração' }).tap()
    await expect(setup.getByText('Sem recuperação de PV · Concentração')).toBeInViewport()
    await button('Preparar Conjuração').tap()
    await button('Rolar Conjuração').tap()
    await page.reload()
    await button('Tornar Vulnerável').tap()
    await expect(page.getByText('#4 (Vulnerável) · Sem recuperação de PV · Concentração · 0 Mana').first()).toBeInViewport()
    await page.reload()
    const block = page.getByText('Flagelo · Sem recuperação de PV', { exact: true })
    await expect(block).toBeVisible()
    await expect(button('Encerrar Concentração · Flagelo')).toBeInViewport()
    await button('Encerrar Concentração · Flagelo').tap()
    await expect(block).toHaveCount(0)
    await expect(page.getByRole('list', { name: 'PV dos heróis' })).toContainText('4 / 4 Mana')
  })

  test('Drenar Vida recupera metade do dano efetivo sem repetir a cura após recarregar', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'leech' }
    hero.choices.tracking = { ...hero.choices.tracking, hp: 1 }
    const battle = beginLeagueBattle(save.battle.encounter, [hero], 15500)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const setup = page.locator('.league-cast-setup')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await setup.getByText('Conjurar', { exact: true }).tap()
    await expect(setup.getByText('Para se curar, escolha Ambos.')).toBeInViewport()
    await setup.getByRole('combobox', { name: 'Modo de Conjuração' }).selectOption('both')
    await setup.getByRole('checkbox', { name: 'Manter Concentração' }).tap()
    await button('Preparar Conjuração').tap()
    await button('Rolar Conjuração').tap()
    await button('Somar atributo ao dano · +3').tap()
    await button('Aplicar Conjuração').tap()
    await expect(page.getByText('#4 · 7 de dano · Cura +3 PV · Concentração')).toBeInViewport()
    await expect(page.getByText('Idade +11 anos por 1 Jornada · d6 (4) + 7')).toBeInViewport()
    const resources = page.getByRole('list', { name: 'PV dos heróis' })
    await expect(resources).toContainText('4 / 4 PV')
    await page.reload()
    await expect(resources).toContainText('3 / 4 Mana')
    await button('Encerrar turno dos heróis').tap()
    await button('Rolar Resistência').tap()
    await button('Confirmar Resistência').tap()
    await expect(page.getByRole('region', { name: 'Manutenção de Drenar Vida' })).toBeVisible()
    await button('Manter · 1 Mana').tap()
    await button('Confirmar teste').tap()
    await page.reload()
    await button('Aplicar Conjuração').tap()
    await expect(page.getByText('#4 · 5 de dano · Cura +0 PV · Derrotado')).toBeInViewport()
    await expect(resources).toContainText('2 / 4 Mana')
    await expect(button('Voltar ao exterior')).toBeInViewport()
  })

  test('Fogo Frio queima no turno da sentinela e mantém a lentidão após rerrolar offline', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'frostburn' }
    const battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const setup = page.locator('.league-cast-setup')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await setup.getByText('Conjurar', { exact: true }).tap()
    await setup.getByRole('combobox', { name: 'Modo de Conjuração' }).selectOption('effect')
    await setup.getByRole('checkbox', { name: 'Manter Concentração' }).tap()
    await button('Preparar Conjuração').tap()
    await button('Rolar Conjuração').tap()
    await button('Confirmar teste').tap()
    await expect(page.getByText('Sentinela · Em Chamas · d4 · −4 m · Concentração')).toBeInViewport()
    await button('Encerrar turno dos heróis').tap()
    await expect(page.getByText('Dano das chamas · Sentinela −3 PV')).toBeInViewport()
    await button('Rolar Resistência').tap()
    await button('Confirmar Resistência').tap()
    await expect(page.getByText('Em chamas d4 · −4 m', { exact: true })).toBeInViewport()
    await button('Manter · 1 Mana').tap()
    await page.reload()
    await expect(page.getByText('Falha · confirmar encerra o efeito')).toBeInViewport()
    await button('Rerrolar d20 · 1 Sorte').tap()
    await expect(page.getByText('Nova rolagem · d20 · 6 → 17 · −1 Sorte')).toBeInViewport()
    await button('Confirmar teste').tap()
    await expect(page.getByText('Fogo Frio · Concentração', { exact: true })).toBeInViewport()
    await expect(page.getByText('Rodada 1 · Dano das chamas · Sentinela −3 PV')).toBeInViewport()
    await page.reload()
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
    expect(saved.heroes[0].choices.tracking).toMatchObject({ mana: 3, luck: 3 })
    expect(saved.encounter.enemies[0]).toMatchObject({ hp: 9, effects: [{ frostburn: true }, { speedPenalty: 10 }] })
  })

  test('Relâmpago conserva paralisia e dano na manutenção sem consumir a próxima ação', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'zap' }
    const battle = beginLeagueBattle(save.battle.encounter, [hero], 15500)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const setup = page.locator('.league-cast-setup')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await setup.getByText('Conjurar', { exact: true }).tap()
    await setup.getByRole('combobox', { name: 'Modo de Conjuração' }).selectOption('both')
    await setup.getByRole('checkbox', { name: 'Manter Concentração' }).tap()
    await button('Preparar Conjuração').tap()
    await button('Rolar Conjuração').tap()
    await expect(button('Paralisar')).toBeInViewport()
    await button('Paralisar').tap()
    const result = page.getByText('1d6 + Paralisado')
    await expect(result).toBeInViewport()
    await button('Aplicar Conjuração').tap()
    await expect(page.getByText('Sentinela · Paralisado · Concentração')).toBeInViewport()
    await button('Encerrar turno dos heróis').tap()
    await expect(button('Manter · 1 Mana')).toBeInViewport()
    await button('Manter · 1 Mana').tap()
    await button('Confirmar teste').tap()
    await page.reload()
    await expect(result).toBeInViewport()
    await button('Aplicar Conjuração').tap()
    await expect(page.getByText('#4 · 5 de dano')).toBeInViewport()
    await expect(setup.getByText('Conjurar', { exact: true })).toBeVisible()
  })

  async function wizardAndRogue(page: Page, spell: 'charm' | 'apoplex') {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices.spells = { ...hero.choices.spells, 'class-1': spell }
    if (spell === 'apoplex') hero.choices.perks = { initial: { id: 'ungarmax' } }
    const heroes = [hero, { id: 2, choices: leagueReferenceParty()[1] }]
    const { encounter } = save.battle
    encounter.heroIds.push(2)
    encounter.tokens.push({ id: 5, heroId: 2, name: 'Iara', x: 1, y: 2, kind: 'hero', color: 'green', symbol: 'initials' })
    const battle = beginLeagueBattle(encounter, heroes, spell === 'charm' ? 15500 : 10492)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, heroes, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const setup = page.locator('.league-cast-setup')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await setup.getByText('Conjurar', { exact: true }).tap()
    return { setup, button }
  }

  test('Enfeitiçar protege só a conjuradora até ela causar dano', async ({ page }) => {
    await page.setViewportSize({ width: 1060, height: 720 })
    const { button } = await wizardAndRogue(page, 'charm')
    await button('Preparar Conjuração').tap()
    await button('Rolar Conjuração').tap()
    await button('Duração contínua sem Concentração').tap()
    await expect(page.getByText('Sentinela · Enfeitiçado · contínuo')).toBeInViewport()
    await button('Selecionar Iara').tap()
    const warning = page.getByText('Causar dano desfaz seu encanto.')
    await expect(warning).toHaveCount(0)
    await button('Atacar').tap()
    await button('Rolar ataque').tap()
    await button('Confirmar ataque').tap()
    await button('Aplicar resultado').tap()
    await expect(page.getByText('Iara → #4 · −9 PV')).toBeVisible()
    await button('Encerrar turno dos heróis').tap()
    await expect(page.getByText(/Iara · Reflexo 9/)).toBeInViewport()
    await page.reload()
    await expect(page.getByText(/Iara · Reflexo 9/)).toBeInViewport()
    await button('Rolar Resistência').tap()
    await button('Confirmar Resistência').tap()
    await expect(warning).toBeInViewport()
    await button('Atacar').tap()
    await expect(warning).toBeInViewport()
    await button('Rolar ataque').tap()
    await button('Confirmar ataque').tap()
    await expect(page.getByText('Lia → #4 · −2 PV · Encanto desfeito')).toBeInViewport()
    await page.reload()
    await button('Encerrar turno dos heróis').tap()
    await expect(page.getByText(/Lia · Reflexo 8/)).toBeInViewport()
  })

  test('Fúria devastadora concede um ponto por dado da adaga e do Ataque Furtivo', async ({ page }) => {
    const { setup, button } = await wizardAndRogue(page, 'apoplex')
    const marker = (id: number) => page.locator('.gm-grid .gm-marker[data-token="' + id + '"]')
    await marker(5).tap()
    await expect(setup.getByLabel('Aliados dispostos')).toBeChecked()
    await setup.getByLabel('Manter Concentração').tap()
    await expect(button('Conjurar · Iara')).toBeInViewport({ ratio: 0.99 })
    await button('Conjurar · Iara').tap()
    await expect(page.getByText('Iara · Em Fúria · Concentração')).toBeInViewport()
    await page.reload()
    await button('Selecionar Iara').tap()
    await expect(button('Atacar')).toBeInViewport({ ratio: 0.99 })
    const sentry = page.locator('.gm-grid .gm-marker[data-kind="enemy"]').first()
    await expect(sentry).toBeVisible()
    const box = (await sentry.boundingBox())!
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
    await expect(page.getByRole('tooltip')).toHaveCount(0)
    await button('Atacar').tap()
    await expect(page.getByText(/Adaga · Perfuração d4 \+ 2/)).toContainText('Fúria devastadora')
    await button('Rolar ataque').tap()
    await expect(button('Rerrolar d6 · 1 Sorte')).toBeInViewport({ ratio: 0.99 })
    await button('Confirmar ataque').tap()
    await page.reload()
    await expect(page.getByText('Modificador +2 · +1 por dado', { exact: true })).toBeInViewport()
    await expect(button('Aplicar resultado')).toBeInViewport({ ratio: 0.99 })
    await expect(button('#2 · Rerrolar d4 (2) · 1 Sorte')).toBeInViewport({ ratio: 0.99 })
    await button('Aplicar resultado').tap()
    await expect(page.getByText('Iara → #4 · −10 PV')).toBeVisible()
  })

  test('Frenesi impede o goblin de conjurar e mostra o dano do cajado antes da defesa', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'apoplex' }
    Object.assign(save.battle.encounter.enemies[0], { profileId: 'goblin', goblinRole: 'mage', name: 'Goblin' })
    const battle = beginLeagueBattle(save.battle.encounter, [hero], 15500)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const setup = page.locator('.league-cast-setup')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await setup.getByText('Conjurar', { exact: true }).tap()
    await button('Preparar Conjuração').tap()
    await button('Rolar Conjuração').tap()
    await button('Duração contínua sem Concentração').tap()
    await expect(page.getByText('Goblin · Em Fúria · contínuo')).toBeInViewport()
    await button('Encerrar turno dos heróis').tap()
    await expect(page.getByText('#4 · Goblin · Cajado')).toBeInViewport()
    await page.reload()
    await expect(page.getByText('Dano base d4')).toBeInViewport()
    await button('Obter Vantagem · 1 Sorte').tap()
    await button('Confirmar Resistência').tap()
    const dismiss = button('Encerrar efeito contínuo · Frenesi · Lia')
    await expect(dismiss).toBeInViewport()
    await expect(dismiss).toHaveText('Encerrar Frenesi · Lia → #4')
    await dismiss.tap()
    await expect(page.getByText('Efeito contínuo encerrado')).toBeInViewport()
    await button('Encerrar turno dos heróis').tap()
    await expect(page.getByText('Em Fúria Cd4 · sem conjurar')).toBeInViewport()
  })

  test('Confusão contínua concede Vantagem e exibe a defesa junto ao mapa', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'confuse' }
    const battle = beginLeagueBattle(save.battle.encounter, [hero], 15500)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const setup = page.locator('.league-cast-setup')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await setup.getByText('Conjurar', { exact: true }).tap()
    await button('Preparar Conjuração').tap()
    await button('Rolar Conjuração').tap()
    await button('Duração contínua sem Concentração').tap()
    await expect(page.getByText('Sentinela · Confuso · contínuo')).toBeInViewport()
    await button('Encerrar turno dos heróis').tap()
    await page.reload()
    await expect(page.getByText('Lia · Reflexo 8 · Vantagem')).toBeInViewport()
    await button('Rolar Resistência').tap()
    await expect(page.locator('.quick-dice-chip')).toHaveText(['17d20', '4+d6', '21Teste'])
    await button('Confirmar Resistência').tap()
    await expect(page.getByText('Última defesa · 0 de dano · Lia')).toBeInViewport()
    await button('Encerrar efeito contínuo · Confusão · Lia').tap()
    await expect(page.getByText('Efeito contínuo encerrado')).toBeInViewport()
    await expect(page.getByText('Sentinela · Confuso · efeito encerrado')).toBeVisible()
  })

  test('adormece a sentinela, recarrega e acorda com um crítico por toque', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const battle = beginLeagueBattle(save.battle.encounter, save.heroes, 10492)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const setup = page.locator('.league-cast-setup')
    const button = (name: string | RegExp) => page.getByRole('button', { name, exact: true })
    await setup.getByText('Conjurar', { exact: true }).tap()
    await setup.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('sleep')
    await expect(setup.getByText(/1\/2 DV/)).toBeInViewport()
    await expect(button('Preparar Conjuração')).toBeInViewport()
    await button('Preparar Conjuração').tap()
    await button('Rolar Conjuração').tap()
    await expect(button('Confirmar teste')).toBeInViewport()
    await page.reload()
    await button('Confirmar teste').tap()
    await expect(page.getByText(/Adormeceu por 1 minuto/)).toBeInViewport()
    await button('Encerrar turno dos heróis').tap()
    await expect(page.getByText(/Rodada 2 · Turno dos heróis/)).toBeInViewport()
    await page.reload()
    const grid = page.locator('.gm-grid')
    await expect(grid.locator('canvas[data-battlefield=ready]')).toBeVisible()
    const marker = grid.locator('.gm-marker[data-token="2"]')
    await marker.locator('.gm-map-conditions').tap()
    await expect(page.locator('.gm-condition-tip')).toContainText('Inconsciente')
    await page.keyboard.press('Escape')
    const box = (await marker.boundingBox())!
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height * .25)
    await expect(page.locator('.gm-condition-tip')).toHaveCount(0)
    await expect(page.getByText(/5 rodadas · Dano acorda o alvo/)).toBeInViewport()
    await expect(button('Atacar')).toBeInViewport()
    await button('Atacar').tap()
    await button('Rolar ataque').tap()
    await button(/Somar atributo ao dano/).tap()
    await expect(page.getByText(/−4 PV · Acordou/)).toBeInViewport()
    await button('Encerrar turno dos heróis').tap()
    await expect(button('Rolar Resistência')).toBeInViewport()
  })

  test('Brisa · dispersar gás sem empurrar ninguém', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const hero = save.heroes[0]
    hero.choices.spells = { ...hero.choices.spells, 'class-1': 'gust' }
    const battle = beginLeagueBattle(save.battle.encounter, [hero], 10492)!
    battle.encounter.spellZones = [{ id: 1, kind: 'gas', duration: 'hour', scenes: 6, caster: 1, cells: [{ x: 3, y: 2 }] }]
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const grid = page.locator('.gm-grid')
    await expect(grid).toBeAttached()
    await expect(grid.locator('canvas[data-battlefield=ready]')).toBeVisible()
    const setup = page.locator('.league-cast-setup')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await setup.getByText('Conjurar', { exact: true }).tap()
    await setup.getByRole('combobox', { name: 'Entrega' }).selectOption('cube')
    const box = (await grid.boundingBox())!
    const aim = (x: number) => page.touchscreen.tap(box.x + box.width * (x + .5) / 12, box.y + box.height * 2.5 / 9)
    await aim(2)
    await expect(setup.getByText(/Aponte para uma criatura/)).toBeInViewport()
    await expect(button('Preparar Conjuração')).toBeDisabled()
    await aim(3)
    await expect(setup.getByText('Dispersar gás')).toBeInViewport()
    await button('Preparar Conjuração').tap()
    await page.reload()
    await expect(grid.locator('[data-zone=gas]')).toBeVisible()
    await expect(page.getByText(/Empurrão de até/)).toHaveCount(0)
    await button('Aplicar Conjuração').tap()
    await expect(page.getByText('Gás dispersado')).toBeInViewport()
    await expect(grid.locator('[data-zone=gas]')).toHaveCount(0)
    await expect(page.getByRole('list', { name: 'PV dos heróis' })).toContainText('3 / 4 Mana')
  })

  test('amplia Brisa com toque e mantém o custo e o alvo à vista', async ({ page }) => {
    const save = savedCombatFixture('wizard')
    const caster = save.heroes[0]
    caster.choices.spells = { ...caster.choices.spells, 'class-1': 'gust' }
    const battle = beginLeagueBattle(save.battle.encounter, [caster], 10492)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const setup = page.locator('.league-cast-setup')
    await setup.getByText('Conjurar', { exact: true }).tap()
    await expect(setup.getByText(/Amplie a Brisa/)).toBeInViewport()
    const size = setup.getByRole('combobox', { name: 'Tamanho e alcance' })
    if (await page.evaluate(() => CSS.supports('appearance', 'base-select'))) {
      await size.tap()
      await size.locator('option[value="1"]').tap()
    } else await size.selectOption('1')
    await expect(size).toHaveValue('1')
    await expect(size).toBeInViewport()
    await expect(setup.getByText(/1 Mana · Dificuldade/)).toBeInViewport()
    await expect(setup.getByText('Alvo · Sentinela #4')).toBeInViewport()
    await expect(setup.getByRole('button', { name: 'Preparar Conjuração' })).toBeInViewport()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  })
})

for (const [seed, outcome] of [[21, 'miss'], [10492, 'hit'], [15500, 'critical'], [21, 'study']] as const) {
  test('ataque sem Sorte preserva a decisão e os dados · ' + outcome, async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 700 })
    const save = savedCombatFixture()
    const hero = save.heroes[0]
    hero.choices.tracking = { ...hero.choices.tracking, luck: 0, ...(outcome === 'study' && { counters: { study: 1 } }) }
    const battle = beginLeagueBattle(save.battle.encounter, [hero], seed)!
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify({ ...save, battle }))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const button = (name: string | RegExp) => page.getByRole('button', { name, exact: true })
    if (outcome === 'study') {
      await button('Atacar').click()
      await expect(button(/1 Dado de Estudo/)).toBeVisible()
      await button('Cancelar ataque').click()
      await expect(button('Atacar')).toBeEnabled()
      return
    }
    const action = button('Rolar ataque · 1 Ação')
    await expect(action).toBeInViewport()
    await action.click()
    if (outcome === 'critical') {
      await expect(button('Ganhar 1 Sorte')).toBeInViewport()
      await expect(button(/Somar atributo ao dano/)).toBeEnabled()
      await page.reload()
      await expect(button('Ganhar 1 Sorte')).toBeEnabled()
      return
    }
    const result = page.locator('.league-impact-result')
    await expect(result).toBeInViewport()
    await expect(result).toContainText(outcome === 'miss' ? 'Errou' : /−[0-9]+ PV|Acertou sem causar dano/)
    await expect(button('Aplicar resultado')).toHaveCount(0)
    const dice = page.locator('.league-strike-dice summary')
    await expect(dice).toBeInViewport()
    const summary = await dice.innerText()
    expect(summary).toContain('Dificuldade')
    await page.reload()
    await expect(dice).toHaveText(summary)
    await dice.click()
    await expect(page.locator('.league-strike-dice')).toContainText('d20')
  })
}

test('consulta Brisa na ficha em tela estreita e volta ao mapa sem usar a ação', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  const save = savedCombatFixture('wizard')
  const caster = save.heroes[0]
  caster.choices.spells = { ...caster.choices.spells, 'class-1': 'gust' }
  const battle = beginLeagueBattle(save.battle.encounter, [caster], 10492)!
  await page.addInitScript(initial => localStorage.setItem('vagabond-ruinous-league', initial), JSON.stringify({ ...save, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const sheet = page.getByRole('button', { name: 'Ficha do herói', exact: true })
  await sheet.click()
  const modal = page.getByRole('dialog')
  await modal.getByText('Feitiços', { exact: true }).click()
  const gust = modal.getByText('Brisa', { exact: true })
  await expect(gust).toBeInViewport()
  expect((await gust.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  await gust.click()
  await expect(modal.getByText(/Uma rajada amortece/)).toBeInViewport()
  await page.keyboard.press('Escape')
  await expect(sheet).toBeFocused()
  await expect(page.getByRole('button', { name: 'Atacar', exact: true })).toBeEnabled()
})

for (const spell of ['aqua', 'gust']) test(`retoma o empurrão de ${spell === 'gust' ? 'Brisa' : 'Hidrocinese'} offline e para na parede sem gastar Movimento do alvo`, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture('wizard')
  const caster = save.heroes[0]
  caster.choices.spells = { ...caster.choices.spells, 'class-1': spell }
  const battle = beginLeagueBattle(save.battle.encounter, [caster], 10492)!
  battle.encounter.tokens[1].movement = { enabled: true, origin: { x: 2, y: 1 }, spent: 5, traveled: 5, extra: 0, displacement: 'tactical' }
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const setup = page.locator('.league-cast-setup')
  await setup.getByText('Conjurar', { exact: true }).click()
  await setup.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption(spell)
  const prepare = setup.getByRole('button', { name: 'Preparar Conjuração' })
  await expect(prepare).toBeDisabled()
  if (spell === 'aqua') {
    await setup.getByRole('combobox', { name: 'Tamanho máximo', exact: true }).selectOption('1')
    await setup.getByRole('combobox', { name: 'Alcance do empurrão', exact: true }).selectOption('1')
    await expect(setup.getByText(/2 Mana · Dificuldade/)).toBeVisible()
  } else {
    await expect(setup.getByText(/Amplie a Brisa/)).toBeVisible()
    await setup.getByRole('combobox', { name: 'Tamanho e alcance', exact: true }).selectOption('1')
    await expect(setup.getByText(/1 Mana · Dificuldade/)).toBeVisible()
    await expect(prepare).toBeInViewport()
  }
  await expect(setup.getByText('#4 → 4, 2 · 2 m')).toBeVisible()
  await prepare.click()
  const cast = page.getByRole('region', { name: 'Conjuração pendente' })
  await cast.getByRole('button', { name: 'Rolar Conjuração' }).click()
  await page.reload()
  await expect(cast).toContainText('Sucesso')
  await cast.getByRole('button', { name: 'Confirmar teste' }).click()
  await expect(page.getByText('Sentinela · Empurrão de 2 m')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Sentinela · Empurrão de 2 m')).toBeVisible()
  const resolved = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  expect(resolved.encounter.tokens.find((token: { enemyId?: number }) => token.enemyId === 4)).toMatchObject({
    x: 3, y: 1, movement: { spent: 5, traveled: 5 },
  })
  expect(resolved.encounter.enemies[0].hp).toBe(12)
  expect(resolved.heroes[0].choices.tracking.mana).toBe(spell === 'aqua' ? 2 : 3)
  expect(resolved.encounter.acted.heroIds).toEqual([1])
})

test('retoma Hidrocinese sobre espaço ocupado e seca a água temporária offline', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const save = savedCombatFixture('wizard')
  const caster = save.heroes[0]
  caster.choices.spells = { ...caster.choices.spells, 'class-1': 'aqua' }
  save.battle.encounter.enemies[0].conditions = ['paralyzed']
  const battle = beginLeagueBattle(save.battle.encounter, [caster], 10492)!
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify({ ...save, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const setup = page.locator('.league-cast-setup')
  await setup.getByText('Conjurar', { exact: true }).click()
  await setup.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('aqua')
  await setup.getByRole('combobox', { name: 'Efeito de Hidrocinese', exact: true }).selectOption('fill')
  await setup.getByRole('checkbox', { name: 'Secar a água ao fim da rodada' }).check()
  const map = page.getByRole('region', { name: 'Mapa', exact: true })
  await map.getByRole('button', { name: /Sentinela/ }).click()
  await marks(map,'spell-target').toEqual([{x:2,y:expect.any(Number)}])
  await setup.getByRole('button', { name: 'Preparar Conjuração' }).click()
  await page.reload()
  const cast = page.getByRole('region', { name: 'Conjuração pendente' })
  await expect(cast).toContainText('Dificuldade')
  await cast.getByRole('button', { name: 'Rolar Conjuração' }).click()
  await cast.getByRole('button', { name: 'Confirmar teste' }).click()
  await cast.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  await page.reload()
  await expect(page.getByText('Água criada · 1 quadrado · Até o fim da rodada')).toBeVisible()
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  const wet = await saved()
  expect(wet.encounter.tokens.filter((token: { terrain?: string }) => token.terrain === 'water')).toMatchObject([{ x: 2, y: 1, waterUntilRound: 1 }])
  expect(wet.encounter.enemies[0].hp).toBe(12)
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  await page.reload()
  const dry = await saved()
  expect(dry.encounter.time.round).toBe(2)
  expect(dry.encounter.tokens.some((token: { terrain?: string }) => token.terrain === 'water')).toBe(false)
  expect(dry.random).toBe(wet.random)
})

test('compra a poção com ajuda de Iara em um toque sem cobrar duas vezes', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 }, hasTouch: true })
  try {
    await page.goto('/liga-ruinosa/index.html')
    await page.getByRole('button', { name: 'Revisar grupo pronto' }).tap()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: /Preparar em Llerirell/ }).tap()
    await page.getByRole('button', { name: 'Comprar suprimentos para Bento' }).tap()
    await dialog.getByRole('button', { name: 'Alquimia', exact: true }).tap()
    const row = dialog.locator('[data-item-id=potion-healing-i]')
    await expect(row).toContainText('d6 + 1 PV')
    await expect(row).toContainText('Faltam 85 p')
    await row.locator('.inventory-shop-item').tap()
    const donor = row.getByRole('combobox', { name: 'Completar com' })
    await donor.selectOption('3')
    await expect(row.getByRole('button', { name: 'Comprar com 85 p de Nilo' })).toBeVisible()
    await page.setViewportSize({ width: 1060, height: 720 })
    await dialog.getByRole('searchbox').fill('healing')
    await expect(row.locator('.inventory-shop-item')).toBeInViewport({ ratio: 1 })
    await expect(row.getByRole('button', { name: 'Comprar com 85 p de Nilo' })).toBeInViewport({ ratio: 1 })
    await page.setViewportSize({ width: 360, height: 800 })
    await donor.selectOption('2')
    await expect(row).toContainText('Iara · 2 o 10 p → 1 o 25 p')
    await expect(row).toContainText('Carga 9 → 10/18')
    const buy = row.getByRole('button', { name: 'Comprar com 85 p de Iara' })
    await expect(buy).toBeInViewport({ ratio: 1 })
    const rect = (await buy.boundingBox())!
    for (let i = 0; i < 2; i++) await page.touchscreen.tap(rect.x + rect.width / 2, rect.y + rect.height / 2)
    await expect(dialog.getByRole('status')).toContainText('Poção de Cura I · Iara −85 p')
    await page.reload()
    const party = page.getByRole('list', { name: 'Heróis do grupo' })
    for (const [name, balance] of [['Bento', '0 c'], ['Iara', '1 o 25 p'], ['Nilo', '1 o 85 p']]) {
      await expect(party.getByRole('listitem').filter({ has: page.getByRole('heading', { name }) })).toContainText(balance)
    }
    await party.getByRole('button', { name: 'Equipamento de Bento' }).tap()
    await expect(dialog).toContainText('Poção de Cura I ×1')
  } finally { await page.close() }
})

test('troca o comprador e entrega uma gazua com os dois saldos preservados', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/liga-ruinosa/index.html')
  await page.getByRole('button', { name: 'Revisar grupo pronto' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: /Preparar em Llerirell/ }).click()
  await page.getByRole('button', { name: 'Comprar suprimentos para Bento' }).click()
  const buyer = dialog.getByRole('combobox', { name: 'Quem compra e carrega?' })
  await buyer.selectOption('2')
  await buyer.selectOption('3')
  await expect(dialog.locator('[data-item-id=lockpick]')).toContainText('10 → 11/16')
  await dialog.getByRole('button', { name: 'Comprar Gazua' }).click()
  await expect(dialog.getByRole('status')).toContainText('Compra registrada')
  await dialog.getByRole('button', { name: 'Concluir' }).click()
  await expect(page.getByRole('button', { name: 'Preparar Nilo' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('heading', { name: 'Nilo', exact: true })).toBeFocused()
  await page.getByRole('button', { name: 'Entregar item · Nilo' }).click()
  await dialog.getByRole('combobox', { name: 'Destinatário' }).selectOption('2')
  await dialog.getByRole('combobox', { name: 'Item' }).selectOption('lockpick')
  await expect(dialog.getByRole('status')).toContainText('Iara · 1 → 2')
  await dialog.getByRole('button', { name: 'Entregar a Iara' }).click()
  await expect(page.getByRole('status').filter({ hasText: /Nilo → Iara.*Gazua/ })).toBeInViewport()
  await page.reload()
  const party = page.getByRole('list', { name: 'Heróis do grupo' })
  for (const [name, balance] of [['Bento', '1 o 65 p'], ['Iara', '2 o 10 p'], ['Nilo', '1 o 80 p']]) {
    await expect(party.getByRole('listitem').filter({ has: page.getByRole('heading', { name }) })).toContainText(balance)
  }
  await party.getByRole('button', { name: 'Equipamento de Iara' }).click()
  await expect(dialog).toContainText('Gazua ×2')
})

test('revisa o grupo pronto no telefone sem tocar na ficha original', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 }, hasTouch: true })
  try {
    await page.goto('/liga-ruinosa/index.html')
    const partyKey = 'vagabond-ruinous-league'
    const review = page.getByRole('button', { name: 'Revisar grupo pronto' })
    await review.tap()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByRole('checkbox')).toHaveCount(5)
    await dialog.getByRole('button', { name: 'Cancelar' }).tap()
    expect(await page.evaluate(key => localStorage.getItem(key), partyKey)).toBeNull()
    await review.tap()
    for (const name of ['Bento', 'Iara', 'Nilo', 'Lia']) await dialog.getByRole('checkbox', { name: new RegExp(name) }).tap()
    await dialog.getByRole('button', { name: 'Preparar em Llerirell · 1' }).tap()
    await page.reload()
    const party = page.getByRole('list', { name: 'Heróis do grupo' })
    await expect(party.getByRole('listitem')).toHaveCount(1)
    await expect(party.getByRole('heading', { name: 'Cora' })).toBeVisible()
    await expect(party).toContainText('0 / 10')
    expect(await page.evaluate(() => localStorage.getItem('vagabond-character-draft'))).toBeNull()
    await expect(review).toHaveCount(0)
    await party.getByRole('button', { name: 'Remover Cora do grupo' }).tap()
    await dialog.getByRole('button', { name: 'Cancelar' }).tap()
    await expect(party.getByRole('listitem')).toHaveCount(1)
  } finally {
    await page.close()
  }
})

test('descarta uma confirmação de exclusão quando outra aba altera a partida', async ({ page, context }) => {
  const key = 'vagabond-ruinous-league'
  const town = JSON.stringify({ version: 1, heroes: savedCombatFixture().heroes })
  await page.goto('/liga-ruinosa/index.html')
  await page.evaluate(([key, town]) => localStorage.setItem(key, town), [key, town])
  await page.reload()
  await page.getByRole('button', { name: 'Excluir partida local' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  const other = await context.newPage()
  await other.goto('/liga-ruinosa/index.html')
  await other.getByRole('button', { name: 'Rumo às ruínas' }).click()
  await other.getByRole('button', { name: 'Viajar por uma Jornada' }).click()
  const updated = await other.evaluate(key => localStorage.getItem(key), key)
  expect(JSON.parse(updated!).elapsedShifts).toBe(1)
  await other.close()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByText(/Outra aba atualizou/)).toBeVisible()
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(updated)
})

test('salva a mesma rolagem após falha e recupera a decisão após dano local', async ({ page }) => {
  const key = 'vagabond-ruinous-league'
  const town = JSON.stringify({ version: 1, heroes: savedCombatFixture().heroes, road: { random: 21, weather: {} } })
  await page.goto('/liga-ruinosa/index.html')
  await page.evaluate(([key, town]) => localStorage.setItem(key, town), [key, town])
  await page.reload()
  await page.getByRole('button', { name: 'Rumo às ruínas' }).click()
  await page.getByRole('button', { name: 'Viajar por uma Jornada' }).click()
  const stored = () => page.evaluate(key => localStorage.getItem(key), key)
  const prior = await stored()
  await page.evaluate(key => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function (k, raw) {
      if (k === key) {
        sessionStorage.setItem('test-rejected', raw)
        if (!sessionStorage.getItem('test-allow')) throw new DOMException('blocked', 'QuotaExceededError')
      }
      original.call(this, k, raw)
    }
  }, key)
  await page.getByRole('button', { name: 'Rolar teste' }).click()
  const retry = page.getByRole('button', { name: 'Tentar salvar novamente' })
  await expect(retry).toBeVisible()
  const proposed = await page.evaluate(() => sessionStorage.getItem('test-rejected'))
  expect(await stored()).toBe(prior)
  await retry.click()
  await expect(page.getByText('Tentativa 2 sem sucesso.')).toBeVisible()
  await page.evaluate(() => sessionStorage.setItem('test-allow', '1'))
  await retry.click()
  await expect(page.getByText('Falha', { exact: true })).toBeVisible()
  expect(await stored()).toBe(proposed)
  await expect.poll(() => page.evaluate(key => localStorage.getItem(key + '-recovery'), key)).toBe(proposed)
  await page.evaluate(key => localStorage.setItem(key, '{bad'), key)
  await page.reload()
  await page.getByRole('button', { name: 'Revisar cópia de recuperação' }).click()
  await page.getByRole('button', { name: 'Cancelar' }).click()
  expect(await stored()).toBe('{bad')
  await page.getByRole('button', { name: 'Revisar cópia de recuperação' }).click()
  await page.getByRole('button', { name: 'Restaurar cópia' }).click()
  await expect(page.getByText('Falha', { exact: true })).toBeVisible()
  expect(JSON.parse((await stored())!).road).toEqual(JSON.parse(proposed!).road)
  await page.getByRole('button', { name: 'Excluir partida local' }).click()
  await page.getByRole('button', { name: 'Excluir partida', exact: true }).click()
  expect(await stored()).toBeNull()
  expect(await page.evaluate(key => localStorage.getItem(key + '-recovery'), key)).toBeNull()
})

test('preserva uma partida local ao detectar um estado de combate inválido', async ({ page }) => {
  const save = savedCombatFixture()
  await page.addInitScript((initial) => localStorage.setItem('vagabond-ruinous-league', initial),
    JSON.stringify({ ...save, battle: { ...save.battle, random: -1 } }))
  await page.goto('/liga-ruinosa/index.html')
  await expect(page.getByRole('alert')).toContainText('A partida local está ilegível ou é de outra versão.')
  await expect(page.getByRole('region', { name: 'Pátio de verificação' })).toHaveCount(0)
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle.random)).toBe(-1)
})

function useClearRoadSeed() {
  const draw = crypto.getRandomValues.bind(crypto)
  crypto.getRandomValues = (buffer) => {
    if (buffer instanceof Uint32Array && buffer.length === 1) {
      buffer[0] = 2690
      return buffer
    }
    return draw(buffer)
  }
}

async function enterLeagueDungeon(page: Page, seed: number, choices = { ...advancedPlayClass('vanguard', 1), name: 'Lia' }) {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.addInitScript(useClearRoadSeed)
  await page.addInitScript((draft) => localStorage.setItem('vagabond-character-draft', draft),
    JSON.stringify({ version: 3, choices }))
  await page.goto('/#ficha')
  await page.getByRole('button', { name: 'Vagabond Codex', exact: true }).click({ clickCount: 6 })
  await page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Liga Ruinosa' }).click()
  await page.getByRole('button', { name: 'Copiar ficha atual' }).click()
  const road = page.getByRole('region', { name: /Rota até as ruínas|Na estrada|Exterior das ruínas/ })
  for (let shift = 0; shift < 2; shift++) {
    await road.getByRole('button', { name: 'Rumo às ruínas' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Viajar por uma Jornada' }).click()
  }
  await expect(road.getByRole('heading', { name: 'Exterior das ruínas' })).toBeVisible()
  await page.evaluate((dungeonSeed) => {
    const draw = crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues = (buffer) => {
      if (buffer instanceof Uint32Array && buffer.length === 1) {
        buffer[0] = dungeonSeed
        return buffer
      }
      return draw(buffer)
    }
  }, seed)
  await road.getByRole('button', { name: 'Entrar nas ruínas', exact: true }).click()
  return { road, saved: () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!)) }
}

async function enterFirstGeneratedLeagueRoom(page: Page, seed: number, beforeCrossing?: () => Promise<void>,
  choices?: Parameters<typeof enterLeagueDungeon>[2]) {
  const dungeon = await enterLeagueDungeon(page, seed, choices)
  await beforeCrossing?.()
  const grid = page.locator('.gm-grid')
  await clickLeagueCell(grid, 4.5, 2.5)
  await grid.locator('.gm-marker[data-token="3"]').click()
  const door = page.getByRole('region', { name: 'Porta selecionada' })
  await door.getByRole('button', { name: 'Abrir porta', exact: true }).click()
  await door.getByRole('button', { name: 'Atravessar porta' }).click()
  return { ...dungeon, grid }
}

test('o grupo de cinco parte de Llerirell e o Caçador encontra o primeiro combate', async ({ page, context }, info) => {
  for (const level of [1, 2, 3, 4] as const) {
    for (const choices of leagueReferenceParty(level)) {
      expect(deriveCharacter(choices), choices.name).toMatchObject({ level, ready: true })
      expect(choices.progress?.method).toBe('normal')
    }
  }
  await page.addInitScript(useClearRoadSeed)
  await page.goto('/#ficha')
  await page.getByRole('button', { name: 'Vagabond Codex', exact: true }).click({ clickCount: 6 })
  const nav = page.getByRole('navigation', { name: 'Navegação principal' })
  await nav.getByRole('link', { name: 'Liga Ruinosa' }).click()
  const picker = page.getByRole('dialog')
  for (const choices of leagueReferenceParty()) {
    await page.getByRole('button', { name: 'Importar ficha' }).click()
    await picker.locator('input[type=file]').setInputFiles({ name: `${choices.name}.json`, mimeType: 'application/json',
      buffer: Buffer.from(serializeSheet(choices)) })
    await picker.getByRole('button', { name: 'Confirmar importação' }).click()
    await expect(page.getByRole('list', { name: 'Heróis do grupo' }).getByRole('heading', { name: choices.name })).toBeVisible()
  }
  const road = page.getByRole('region', { name: /Rota até as ruínas|Na estrada|Exterior das ruínas/ })
  for (let shift = 0; shift < 2; shift++) {
    await road.getByRole('button', { name: 'Rumo às ruínas' }).click()
    await picker.getByRole('button', { name: 'Viajar por uma Jornada' }).click()
  }
  await page.evaluate(() => {
    const draw = crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues = (buffer) => {
      if (buffer instanceof Uint32Array && buffer.length === 1) {
        buffer[0] = 12800
        return buffer
      }
      return draw(buffer)
    }
  })
  await road.getByRole('button', { name: 'Entrar nas ruínas', exact: true }).click()
  await page.getByRole('button', { name: 'Selecionar Nilo', exact: true }).click()
  await expect(page.getByRole('combobox', { name: 'Herói', exact: true })).toHaveValue('3')
  await page.getByRole('button', { name: 'Rastrear', exact: true }).click()
  await page.getByRole('button', { name: 'Rolar Sobrevivência' }).click()
  await page.getByRole('button', { name: 'Confirmar rastreamento' }).click()
  await expect(page.getByText(/Rastros encontrados/)).toBeVisible()
  const grid = page.locator('.gm-grid')
  await clickLeagueCell(grid, 4.5, 2.5)
  await grid.locator('.gm-marker[data-token="3"]').click()
  const door = page.getByRole('region', { name: 'Porta selecionada' })
  await door.getByRole('button', { name: 'Liberar uma mão' }).click()
  await picker.getByRole('combobox', { name: 'Mão direita' }).selectOption('')
  await picker.getByRole('button', { name: 'Trocar · Sem custo' }).click()
  await picker.getByRole('button', { name: 'Fechar' }).click()
  await door.getByRole('button', { name: 'Abrir porta', exact: true }).click()
  await door.getByRole('button', { name: 'Atravessar porta' }).click()
  await expect(page.getByText('Os inimigos estão surpresos e perdem o primeiro turno.')).toBeVisible()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  expect(saved.battle.encounter.heroIds).toEqual([1, 2, 3, 4, 5])
  expect(saved.battle.encounter.tokens.filter((token: { heroId?: number }) => token.heroId)).toHaveLength(5)
  const roster = page.getByRole('list', { name: 'PV dos heróis' })
  await expect(roster.getByRole('listitem')).toHaveCount(5)
  await roster.getByRole('button', { name: 'Selecionar Cora' }).click()
  await expect(grid.getByRole('button', { name: /^Cora ·/ })).toHaveAttribute('aria-pressed', 'true')
  await grid.getByRole('button', { name: /^Bento ·/ }).click()
  await expect(roster.getByRole('button', { name: 'Selecionar Bento' })).toHaveAttribute('aria-pressed', 'true')
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({ path: info.outputPath('grupo-de-cinco-no-combate.png'), animations: 'disabled', fullPage: true })
  const actions = page.getByRole('region', { name: 'Ações do herói' })
  await actions.getByRole('combobox', { name: 'Arma', exact: true }).selectOption('caestus-1')
  const attackButton = actions.getByRole('button', { name: 'Atacar', exact: true })
  const enemy = saved.battle.encounter.tokens.find((token: { enemyId?: number }) => token.enemyId)
  for (let round = 1; round <= 2 && !await attackButton.isEnabled(); round++) {
    await marks(grid,'movement').not.toHaveLength(0)
    const cells = (await renderedCells(grid,'movement')).sort((first, second) =>
      Math.hypot(first.x - enemy.x, first.y - enemy.y) - Math.hypot(second.x - enemy.x, second.y - enemy.y))
    expect(cells.length).toBeGreaterThan(0)
    const { x, y } = cells[0]
    await clickLeagueCell(grid, (x + .5), (y + .5))
    if (round === 1 && !await attackButton.isEnabled()) {
      await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
      await expect(page.getByText('Rodada 2 · Turno dos heróis')).toBeVisible()
    }
  }
  await expect(attackButton).toBeEnabled()
  // Bento stands next to opponents 1, 4 and 5. Vulnerable hinders his first attack.
  await expect(actions.locator('.gm-flank-note').first()).toContainText('Flanqueado · Vulnerável')
  await marks(grid,'flank:16').toHaveLength(3)
  await actions.getByRole('checkbox', { name: /Punhos de ferro/ }).check()
  await attackButton.click()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle.pending.attack.request))
    .toMatchObject({ skill: 'brawl', dustedKnuckle: true })
  await page.getByRole('region', { name: 'Ataque pendente' }).getByRole('button', { name: 'Rolar ataque', exact: true }).click()
  const attack = page.getByRole('region', { name: 'Ataque pendente' })
  const accept = attack.getByRole('button', { name: /Confirmar ataque|Ganhar 1 Sorte/ })
  await accept.click()
  await expect(attack.getByRole('button', { name: 'Aplicar resultado' })).toHaveCount(0)
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  expect(after.encounter.acted.heroIds).toEqual([1])
  expect(after.lastAttack).toMatchObject({ mark: 'failed', strike: { hero: 1, hit: false } })
  expect(after.checkMarks).toEqual(['failed'])
  const bento = roster.getByRole('listitem').filter({ has: page.getByRole('button', { name: 'Selecionar Bento' }) })
  await expect(bento).toContainText('0 Ações')
  if (testInstalledLeague) {
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)
    await context.setOffline(true)
    expect((await page.reload())?.fromServiceWorker()).toBe(true)
    await expect(bento).toContainText('0 Ações')
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)).toEqual(after)
  }
  await roster.getByRole('button', { name: 'Selecionar Nilo' }).click()
  await actions.getByRole('button', { name: 'Equipar Arco curto · abrir mão do Movimento' }).click()
  await expect(actions.getByRole('combobox', { name: 'Arma', exact: true })).toHaveValue('shortbow-1')
  await actions.getByRole('checkbox', { name: 'Marcar ao atacar' }).check()
  await expect(attackButton).toBeEnabled()
  await attackButton.click()
  await attack.getByRole('button', { name: 'Rolar ataque', exact: true }).click()
  await accept.click()
  await attack.getByRole('button', { name: 'Aplicar resultado' }).click()
  const volley = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  expect(volley.encounter.acted.heroIds).toEqual([1, 3])
  expect(volley.hunterMarks[3]).toBeDefined()
  const storedBattle = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  await roster.getByRole('button', { name: 'Selecionar Iara' }).click()
  const moveTo = (x: number, y: number) => clickLeagueCell(grid, (x + .5), (y + .5))
  await moveTo(5, 7)
  const weaponPicker = actions.getByRole('combobox', { name: 'Arma', exact: true })
  const damageType = actions.getByRole('combobox', { name: 'Fonte de dano' })
  await weaponPicker.selectOption('dagger-1')
  await damageType.selectOption('blunt')
  await weaponPicker.selectOption('dagger-1:throw')
  await expect(damageType).toHaveValue('blunt')
  await damageType.selectOption('pierce')
  await actions.getByRole('combobox', { name: 'Alvo', exact: true }).selectOption('5')
  await expect(actions.getByRole('button', { name: 'Arremessar', exact: true })).toBeEnabled()
  await actions.getByRole('button', { name: 'Arremessar', exact: true }).click()
  await attack.getByRole('button', { name: 'Usar Sorte · 1' }).click()
  await accept.click()
  await attack.getByRole('button', { name: 'Aplicar resultado' }).click()
  const ambush = await storedBattle()
  expect(ambush.lastAttack).toMatchObject({ sneak: 1, defeated: true })
  const setup = page.locator('.league-cast-setup')
  const cast = page.getByRole('region', { name: 'Conjuração pendente' })
  const prepare = setup.getByRole('button', { name: 'Preparar Conjuração' })
  const apply = cast.getByRole('button', { name: 'Aplicar Conjuração' })
  await roster.getByRole('button', { name: 'Selecionar Lia' }).click()
  // The barrel at (4, 8) blocks the line between Lia and Bento in this room.
  await moveTo(4, 8)
  await expect(grid.getByRole('button', { name: /^Lia ·/ })).toHaveAttribute('data-x', '4')
  await setup.locator('summary').click()
  await setup.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('ward')
  await setup.getByRole('combobox', { name: 'Entrega' }).selectOption('remote')
  await setup.getByRole('checkbox', { name: 'Bento' }).check()
  await prepare.click()
  await apply.click()
  expect((await storedBattle()).wards).toMatchObject([{ caster: 4, targets: [1] }])
  await roster.getByRole('button', { name: 'Selecionar Cora' }).click()
  await setup.locator('summary').click()
  await setup.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('freeze')
  await setup.getByRole('combobox', { name: 'Entrega' }).selectOption('sphere')
  await setup.getByRole('combobox', { name: 'Dados adicionais' }).selectOption('1')
  await setup.getByRole('combobox', { name: /Drenagem Vital/ }).selectOption('1')
  await moveTo(9, 5)
  await expect(setup).toContainText('Linha de visão bloqueada')
  await setup.locator('summary').click()
  await moveTo(6, 7)
  await expect(grid.getByRole('button', { name: /^Cora ·/ })).toHaveAttribute('data-x', '6')
  await setup.locator('summary').click()
  await moveTo(9, 5)
  await expect(setup).toContainText('Na área · #1, #2, #3, #4')
  await expect(setup).toContainText('−1 PV máximos até o Descanso')
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({ path: info.outputPath('esfera-no-grupo.png'), animations: 'disabled', fullPage: true })
  await expect(prepare).toBeEnabled()
  await prepare.click()
  await cast.getByRole('button', { name: 'Usar Sorte · 1' }).click()
  await cast.getByRole('button', { name: /Confirmar teste|Somar atributo ao dano/ }).click()
  await apply.click()
  const frozen = await storedBattle()
  expect(frozen.encounter.acted.heroIds).toEqual([1, 3, 2, 4, 5])
  expect(frozen.lastCast).toMatchObject({ mana: 2, hp: 1, damage: [1, 2, 3, 4].map((target) => ({ target, hpLost: 1 })) })
  expect(frozen.phase).toBe('victory')
  await expect(roster).toContainText('−1 PV máximos até o Descanso')
  await page.getByRole('button', { name: 'Continuar exploração' }).click()
  await page.reload()
  const cleared = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  expect(cleared.battle).toBeUndefined()
  expect(cleared.heroes[4].choices.tracking).toMatchObject({ castingHpSpent: 1, hp: 3, mana: 2 })
  await expect(grid).toBeVisible()
  await expect(roster).toContainText('−1 PV máximos até o Descanso')
  await page.screenshot({ path: info.outputPath('grupo-apos-combate.png'), animations: 'disabled', fullPage: true })
  await roster.getByRole('button', { name: 'Selecionar Iara' }).click()
  await page.getByRole('button', { name: 'Esconderijo', exact: true }).click()
  const cache = page.getByRole('region', { name: 'Esconderijo' })
  await expect(cache).toBeVisible()
  await cache.getByRole('button', { name: 'Abrir recipiente' }).click()
  await cache.getByRole('button', { name: /Recolher moedas · 5 o/ }).click()
  const readParty = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  expect((await readParty()).expedition.treasureValue).toBe(5 * coin.gold)
  await moveTo(9, 8)
  await page.getByRole('button', { name: 'Armas arremessadas', exact: true }).click()
  const dropped = page.getByRole('region', { name: 'Armas arremessadas' })
  await expect(dropped).toContainText('Iara · Carga')
  await dropped.getByRole('button', { name: 'Recolher item' }).click()
  const recovered = await readParty()
  expect(recovered.expedition.treasureValue).toBe(5 * coin.gold)
  expect(deriveCharacter(recovered.heroes[1].choices).gear.lines.find(({ key }) => key === 'dagger')?.carried).toBe(2)
  await moveTo(10, 4)
  await grid.getByRole('button', { name: /Trancada/ }).click()
  const pick = door.getByRole('button', { name: 'Usar gazua · 1 Cena' })
  await expect(pick).toBeEnabled()
  await pick.click()
  await door.getByRole('button', { name: 'Rolar Acuidade' }).click()
  await expect(door).toContainText('Acuidade · 8')
  await door.getByRole('button', { name: /Confirmar/ }).click()
  const beforeCrossing = await readParty()
  await door.getByRole('button', { name: 'Atravessar porta' }).click()
  await expect(grid).toBeVisible()
  expect((await storedBattle()).encounter.enemies.map((enemy: { profileId: string })=>enemy.profileId)).toEqual(['grey-ooze'])
  const contact = page.getByRole('region', { name: 'Reação', exact: true })
  const cross = async (random: number) => {
    const exploration = { ...beforeCrossing.exploration, random }
    await page.evaluate(save=>localStorage.setItem('vagabond-ruinous-league',save),JSON.stringify({...beforeCrossing,exploration}))
    await page.reload()
    await roster.getByRole('button', { name: 'Selecionar Iara' }).click()
    await grid.locator('.gm-marker[data-token="15"]').click()
    await door.getByRole('button', { name: 'Atravessar porta' }).click()
    await expect(contact).toBeVisible()
    expect((await storedBattle()).encounter.enemies).toHaveLength(2)
  }
  await test.step('Suspicious contact on entering the room', async () => {
    await cross(4190195312)
    await expect(contact).toContainText('6 + 2 = 8 · Desconfiada')
  })
  await test.step('Hostile contact with blocked firing lanes', async () => {
    await cross(3219556835)
    await expect(contact).toContainText('1 + 4 = 5 · Hostil')
  })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({ path: info.outputPath('proxima-sala.png'), animations: 'disabled', fullPage: true })
  expect((await readParty()).expedition).toMatchObject({ marks: ['failed'], treasureValue: 5 * coin.gold })
  await roster.getByRole('button', { name: 'Selecionar Cora' }).click()
  await expect(contact).toContainText('linha de visão')
  await moveTo(6, 2)
  await contact.getByRole('button', { name: 'Negociar · 1 Ação + 1 Sorte' }).click()
  const negotiation = await storedBattle()
  await page.reload()
  await expect(contact).toContainText('Cora')
  await expect(contact).toContainText('nova Reação 2d6 + 6')
  await expect(contact).toContainText('10+')
  expect(await storedBattle()).toEqual(negotiation)
  await contact.getByRole('button', { name: 'Confirmar Influência' }).click()
  const refusal = await storedBattle()
  expect(refusal.contact).toEqual({ faces: [1, 1], speaker: 5, bonus: 6 })
  expect(refusal.encounter.acted.heroIds).toEqual([5])
  await expect(contact).toContainText('Desconfiada')
  await expect(contact).toContainText('Recusaram a passagem.')
  await expect(contact.getByRole('button')).toHaveCount(0)
  await page.screenshot({ path: info.outputPath('negociacao.png'), animations: 'disabled', fullPage: true })
  await roster.getByRole('button', { name: 'Selecionar Nilo' }).click()
  await expect(attackButton).toBeDisabled()
  await expect(actions).toContainText('Linha de visão bloqueada')
  await actions.getByRole('button', { name: /Mover para mirar #1/ }).click()
  expect((await storedBattle()).encounter.acted.heroIds).toEqual([5])
  await expect(attackButton).toBeEnabled()
  await attackButton.click()
  await attack.getByRole('button', { name: 'Rolar ataque', exact: true }).click()
  await accept.click()
  await attack.getByRole('button', { name: 'Aplicar resultado' }).click()
  expect(await storedBattle()).toMatchObject({
    lastAttack: { hpLost: 1, defeated: false },
    encounter: { acted: { heroIds: [5, 3] }, enemies: [{ hp: 3 }, { hp: 4 }] },
  })
  await roster.getByRole('button', { name: 'Selecionar Iara' }).click()
  await actions.getByRole('combobox', { name: 'Arma', exact: true }).selectOption('dagger-1:throw')
  await actions.getByRole('combobox', { name: 'Alvo', exact: true }).selectOption('1')
  if (await actions.getByRole('button', { name: /Mover para mirar/ }).isVisible()) {
    await actions.getByRole('button', { name: /Mover para mirar/ }).click()
  }
  await actions.getByRole('button', { name: 'Arremessar', exact: true }).click()
  await attack.getByRole('button', { name: 'Usar Sorte · 1' }).click()
  await accept.click()
  await expect(attack.getByRole('button', { name: 'Aplicar resultado' })).toHaveCount(0)
  expect((await storedBattle()).lastAttack).toMatchObject({ hpLost: 0, mark: 'failed', thrown: { x: 10, y: 4 } })
  await expect(page.getByText('Iara → #1 · Errou')).toBeVisible()
})

test('a entrada na área revela o inimigo no primeiro quadro e não repete ao carregar', async ({ page }) => {
  await page.addInitScript(() => {
    document.addEventListener('battlefield-health', event => {
      const canvas = event.target as HTMLCanvasElement
      const { sceneId, status } = (event as CustomEvent).detail
      if (sceneId !== 'league-room-2' || status !== 'webgl' || canvas.dataset.initialReveal !== undefined) return
      canvas.dataset.initialReveal = canvas.dataset.reveals ?? ''
    }, true)
  })
  const { grid, saved } = await enterFirstGeneratedLeagueRoom(page, 13, async () => {
    await page.locator('.gm-grid canvas[data-engine="three3d"][data-draws]').waitFor({ timeout: 20000 })
  })
  const target = (await saved()).battle.encounter.tokens.find((token: { enemyId?: number }) => token.enemyId)
  const canvas = grid.locator('canvas[data-engine="three3d"]')
  await expect(canvas).toHaveAttribute('data-initial-reveal', String(target.id), { timeout: 20000 })
  await expect(canvas).not.toHaveAttribute('data-reveals')
  await page.reload()
  await expect(canvas).toHaveAttribute('data-initial-reveal', '', { timeout: 20000 })
})

test('vira o herói, faz uma Pausa e recupera a adaga de um Ataque Furtivo na Liga', async ({ page, context }, info) => {
  const choices = { ...advancedPlayClass('rogue', 1), name: 'Lia', tracking: { hp: 1, luck: 4 },
    purchases: [{ id: 'dagger', quantity: 1 }, { id: 'rations', quantity: 1 }] }
  const facing = page.getByRole('group', { name: 'Orientação do herói' })
  const grid = page.locator('.gm-grid')
  const marker = grid.locator('[data-facing]').filter({ hasText: 'Lia' })
  const { saved } = await enterFirstGeneratedLeagueRoom(page, 13, async () => {
    await facing.getByRole('button', { name: 'Virar à direita' }).click()
    await expect(marker).toHaveAttribute('data-facing', 'east')
    await page.getByRole('button', { name: 'Pausa', exact: true }).click()
    const breather = page.getByRole('dialog', { name: 'Pausa' })
    await expect(breather.getByRole('checkbox', { name: /^Lia/ })).toBeChecked()
    await breather.getByRole('checkbox', { name: 'Os participantes têm água para beber.' }).check()
    await breather.getByRole('button', { name: 'Confirmar Pausa' }).click()
    await expect(breather).toBeHidden()
  }, choices)
  const entered = await saved()
  expect(entered.heroes[0].choices.tracking.hp).toBeGreaterThan(1)
  expect(entered.exploration.progress).toBe(4)
  await expect(marker).toHaveAttribute('data-facing', 'east')
  await facing.getByRole('button', { name: 'Virar à esquerda' }).click()
  await expect(marker).toHaveAttribute('data-facing', 'north')
  const startX = Number(await marker.getAttribute('data-x'))
  await clickLeagueCell(grid, 5.5, 5.5)
  await expect(marker).toHaveAttribute('data-x', '5')
  const afterMove = startX < 5 ? 'east' : startX > 5 ? 'west' : 'north'
  await expect(marker).toHaveAttribute('data-facing', afterMove)
  expect(await marker.evaluate(el => getComputedStyle(el, '::after').content)).toBe('none')
  const actions = page.getByRole('region', { name: 'Ações do herói' })
  const source = actions.getByRole('combobox', { name: 'Fonte de dano' })
  await source.selectOption('blunt')
  await actions.getByRole('button', {name:/Mirar arremesso.*Adaga/}).first().click()
  await expect(actions.getByRole('combobox', {name:'Arma',exact:true})).toHaveValue('dagger-1:throw')
  // From unarmed to a carried dagger the source follows the *new* weapon.
  await expect(source).toHaveValue('pierce')
  await expect(actions.getByText(/m · (Próximo|Distante).*A arma cai/)).toBeVisible()
  const bar=grid.locator('.gm-marker-health[data-estimate]').first()
  await expect(bar).toBeVisible()
  expect(await bar.getAttribute('title')).toBeNull()
  await page.screenshot({path:info.outputPath('throw-map.png'),animations:'disabled'})
  await actions.getByRole('button', { name: 'Arremessar', exact: true }).click()
  const attack = page.getByRole('region', { name: 'Ataque pendente' })
  await expect(attack.getByText(/Com Vantagem, Ataque Furtivo \+1d4/)).toBeInViewport()
  await expect(attack.getByText(/Adaga · Arremesso · Perfuração d4.*Crítico 19/)).toBeInViewport()
  await attack.getByRole('button', { name: 'Usar Sorte · 1' }).click()
  await expect(page.getByRole('list', { name: 'PV dos heróis' })).toContainText('Sorte 3')
  await expect(attack.getByText(/Dificuldade.*Acerto/)).toBeInViewport()
  await expect(attack.getByText(/Ataque Furtivo · \+1d4/)).toBeInViewport()
  await attack.getByRole('button', { name: 'Confirmar ataque' }).click()
  if (testInstalledLeague) {
    await waitForLeagueWorker(page)
    await context.setOffline(true)
    expect((await page.reload())?.fromServiceWorker()).toBe(true)
  }
  await expect(marker).toHaveAttribute('data-facing', afterMove)
  await attack.getByRole('button', { name: 'Aplicar resultado' }).click()
  expect((await saved()).battle.lastAttack).toMatchObject({ sneak: 1, defeated: true, thrown: { item: { id: 'dagger', quantity: 1 } } })
  const scene = grid.locator('canvas[data-engine=three3d][data-battlefield=ready]')
  const beforeLoot = await scene.elementHandle()
  await page.getByRole('button', { name: 'Aumentar zoom', exact: true }).click()
  const camera = () => grid.evaluate(node => node.getBoundingClientRect().y - node.closest('.gm-map-scroll')!.getBoundingClientRect().y)
  const beforeReturn = await camera()
  await page.getByRole('button', { name: 'Continuar exploração' }).click()
  await expect(page.getByRole('button', { name: 'Armas arremessadas', exact: true })).toBeVisible()
  expect(await camera()).toBeCloseTo(beforeReturn, 0)
  await expect(page.getByRole('button', { name: 'Restaurar zoom' })).toContainText('125%')
  expect(await scene.evaluate((canvas, previous) => canvas === previous, beforeLoot)).toBe(true)
  await page.getByRole('button', { name: 'Restaurar zoom' }).click()
  const dropped = grid.getByRole('button', { name: /^Armas arremessadas ·/ })
  await expect(page.getByText('Mover · 1 Cena (10 min) · +1 segmento', { exact: true })).toBeInViewport()
  await clickLeagueCell(grid, 9.5, 5.5)
  await dropped.click()
  await page.getByRole('button', { name: 'Recolher item' }).click()
  await expect(dropped).toHaveCount(0)
  await expect(page.locator('.league-receipt')).toContainText('+1')
  const returned = await saved()
  expect(deriveCharacter(returned.heroes[0].choices).gear.lines.find(({ item }) => item.id === 'dagger')?.carried).toBe(1)
  expect(returned.expedition.marks).not.toContain('treasure')
  const pickup = page.getByRole('region', { name: 'Armas arremessadas' })
  await expect(pickup).toContainText('Total ×1')
  await expect(pickup).not.toContainText('Recipiente vazio')
  await pickup.getByRole('button', { name: 'Equipar · Mão direita · Grátis' }).click()
  await expect(pickup.getByRole('status')).toContainText('Mão direita')
  const equipped = await saved()
  expect(equipped.heroes[0].choices.weapons).toContainEqual(expect.objectContaining({ item: 'dagger', hand: 'right' }))
  expect(equipped.exploration.scenes).toBe(returned.exploration.scenes)
  expect(equipped.exploration.progress).toBe(returned.exploration.progress)
})

test('prepara o Imbuir contínuo do Paladino e mostra a dificuldade até resolver o ataque offline', async ({ page, context }) => {
  const choices = { ...advancedPlayClass('revelator', 1), name: 'Lia',
    purchases: [{ id: 'dagger', quantity: 1 }], weapons: [{ item: 'dagger', copy: 1, grip: '1h' as const }] }
  const { grid, saved } = await enterFirstGeneratedLeagueRoom(page, 13, async () => {
    await page.getByText('Imbuir contínuo', { exact: true }).click()
    await page.getByRole('button', { name: 'Preparar imbuimento' }).click()
    await expect(page.getByText(/^Imbuir contínuo ·/)).toBeVisible()
  }, choices)
  await clickLeagueCell(grid, 5.5, 5.5)
  const actions = page.getByRole('region', { name: 'Ações do herói' })
  await actions.getByRole('combobox', { name: 'Arma', exact: true }).selectOption('dagger-1:throw')
  await expect(actions.getByRole('checkbox', { name: /^Acionar imbuimento ao acertar/ })).toBeChecked()
  await actions.getByRole('button', { name: 'Arremessar', exact: true }).click()
  const attack = page.getByRole('region', { name: 'Ataque pendente' })
  await expect(attack.getByText(/Dificuldade \d+/)).toBeVisible()
  await attack.getByRole('button', { name: 'Usar Sorte · 1' }).click()
  await attack.getByRole('button', { name: 'Confirmar ataque' }).click()
  if (testInstalledLeague) {
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)
    await context.setOffline(true)
    expect((await page.reload())?.fromServiceWorker()).toBe(true)
  }
  await expect(attack.getByText(/Dificuldade \d+/)).toBeVisible()
  await attack.getByRole('button', { name: 'Aplicar resultado' }).click()
  const final = await saved()
  expect(final.battle.lastAttack.imbue).toEqual({ spell: 'burn', mana: 1, passed: true })
  expect(final.heroes[0].choices.tracking.mana).toBe(1)
})

test('bebe poção e conjura Cura dentro das ruínas fora de combate', async ({ page }) => {
  const luminary = advancedPlayClass('luminary', 1)
  const choices = { ...luminary, name: 'Lia', spells: { ...luminary.spells, 'class-1': 'cure' },
    purchases: [{ id: 'trinket', quantity: 1 }, { id: 'potion-healing-i', quantity: 1 }], heldFocus: 'trinket',
    tracking: { hp: 1, mana: 4, conditions: [{ id: 'blinded' as const, note: '' }] } }
  const { saved } = await enterLeagueDungeon(page, 13, choices)
  await page.getByRole('button', { name: 'Beber poção', exact: true }).click()
  const potion = page.getByRole('dialog')
  await potion.getByRole('button', { name: 'Beber', exact: true }).click()
  expect((await saved()).heroes[0].choices.tracking.hp).toBeGreaterThan(1)
  await page.getByText('Conjurar Cura', { exact: true }).click()
  await page.getByRole('button', { name: 'Conjurar Cura · 1 Cena' }).click()
  expect((await saved()).heroes[0].choices.tracking.conditions).toEqual([])
})

test('Bardo inspira o grupo, Caçador marca e Bárbaro entra em Fúria no tabuleiro', async ({ page, context }) => {
  const { battle, distanceFromTown, elapsedShifts } = savedCombatFixture()
  const party = [
    { id: 1, choices: { ...advancedPlayClass('bard', 1), name: 'Lia' } },
    { id: 2, choices: { ...advancedPlayClass('vanguard', 1), name: 'Iara', heroClass: 'hunter' as const,
      trainings: { 0: 'brawl' as const, 1: 'detect' as const }, perks: { initial: { id: 'pack-mule' }, 'class-hunter': { id: 'scout' } } } },
    { id: 3, choices: { ...advancedPlayClass('barbarian', 1), name: 'Nilo', purchases: [{ id: 'longsword', quantity: 1 }],
      weapons: [{ item: 'longsword', copy: 1, grip: '1h' as const }] } },
  ]
  const template = battle.encounter.tokens[0]
  battle.encounter.heroIds = party.map(({ id }) => id)
  battle.encounter.tokens.push({ ...template, id: 5, heroId: 2, name: 'Iara', x: 2, y: 2 }, { ...template, id: 6, heroId: 3, name: 'Nilo', x: 3, y: 1 })
  const started = beginLeagueBattle(battle.encounter, party, 15500)
  await page.addInitScript((save) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', save)
  }, JSON.stringify({ version: 1, heroes: party, distanceFromTown, elapsedShifts, battle: started }))
  await page.goto('/liga-ruinosa/index.html')
  const actions = page.getByRole('region', { name: 'Ações do herói' })
  const hero = actions.getByRole('combobox', { name: 'Herói' })
  await expect(actions.getByText('Tocar · Virtuoso', { exact: true })).toBeVisible()
  await actions.getByText('Tocar · Virtuoso', { exact: true }).click()
  await actions.getByRole('button', { name: 'Tocar · abrir mão do Movimento' }).click()
  await expect(page.getByRole('region', { name: 'Resultado de Atuação' })).toContainText('Inspiração · Sucesso')
  await hero.selectOption('2')
  await actions.getByRole('button', { name: 'Marcar · abrir mão do Movimento' }).click()
  await expect(actions.getByText(/Marca do Caçador · Sentinela/)).toBeVisible()
  await expect(actions.getByText('Inspiração · Nesta rodada')).toBeVisible()
  await hero.selectOption('3')
  await actions.getByRole('combobox', { name: 'Arma' }).selectOption('longsword-1')
  await actions.getByRole('checkbox', { name: 'Entrar em Fúria ao atacar' }).check()
  await actions.getByRole('button', { name: 'Atacar', exact: true }).click()
  const attack = page.getByRole('region', { name: 'Ataque pendente' })
  await expect(attack.getByText(/Dificuldade \d+/)).toBeVisible()
  if (testInstalledLeague) {
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)
    await context.setOffline(true)
    expect((await page.reload())?.fromServiceWorker()).toBe(true)
  }
  await expect(attack.getByText(/Dificuldade \d+/)).toBeVisible()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  expect(saved.pending.attack.hero.choices.tracking.conditions).toContainEqual({ id: 'berserk', note: 'rage' })
  await expect(page.locator('.gm-marker[data-rage]')).toHaveCount(1)
  expect(saved.hunterMarks[2]).toBe(battle.encounter.enemies[0].id)
  await attack.getByRole('button', { name: 'Cancelar ataque' }).click()
  await expect(page.locator('.gm-marker[data-rage]')).toHaveCount(0)
})

test('Silêncio · crítico, Sorte, passagem aberta e inspeção no vão após recarregar', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 700 })
  const party = savedExploration()
  const cora = leagueReferenceParty()[4]
  party.heroes[0].choices = { ...cora, spells: { ...cora.spells, 'class-2': 'mute' } }
  party.exploration!.random = 15408
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(party))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const cast = async (label: string) => {
    await page.getByText(label, { exact: true }).click()
    await button('Toque · 0 Mana · 1 Cena').click()
    await button('Rolar Conjuração').click()
  }
  await page.locator('.gm-grid .gm-marker[data-token="2"]').click()
  await cast('Conjurar Silêncio')
  await page.reload()
  await expect(button('Silêncio contínuo')).toBeFocused()
  await button('Silêncio contínuo').click()
  await cast('Conjurar Abrir')
  await expect(page.getByText('3 / 8 · Falha')).toBeVisible()
  await button('Rerrolar d20 · 1 Sorte').click()
  await expect(page.getByText('9 / 8 · Sucesso')).toBeVisible()
  await button('Confirmar Conjuração').click()
  const receipt = page.getByText('Silêncio · Porta aberta · sem teste de ruído')
  await expect(receipt).toBeVisible()
  await page.reload()
  const grid = page.locator('.gm-grid')
  await expect(grid.locator('canvas[data-battlefield=ready]')).toBeVisible()
  await page.mouse.click(143, 411)
  await expect(receipt).toBeVisible()
  await expect(page.getByRole('button', { name: /Mover atrás da porta/ })).toBeVisible()
  await clickLeagueCell(grid, 2.5, 1.5)
  await expect(receipt).toBeVisible()
  await expect(page.getByText(/2 → 3\/36/)).toBeVisible()
  await button('Atravessar porta').click()
  await expect(page.getByText('Câmara do pátio', { exact: true }).first()).toBeVisible()
  await page.reload()
  await expect(button('Atravessar porta')).toBeEnabled()
})

test('a Feiticeira abre a fechadura à distância e o ruído provoca um encontro offline', async ({ page, context }) => {
  const party = savedExploration()
  const exploration = party.exploration!
  const room = exploration.rooms[0]
  party.heroes[0].choices = leagueReferenceParty()[1]
  party.heroes.push({ id: 2, choices: leagueReferenceParty()[4] })
  room.heroIds = [1, 2]
  room.tokens.push({ id: 3, name: 'Cora', heroId: 2, x: 0, y: 1, kind: 'hero', color: 'blue', symbol: 'initials' })
  exploration.random = 15408
  exploration.frontier = []
  exploration.generatedEncounters = [{ through: 36, enemies: [{ profile: 'archer', count: 1 }] }]
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
  }, JSON.stringify(party))
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  await page.goto('/liga-ruinosa/index.html')
  const lock = page.locator('.gm-grid .gm-marker[data-token="2"]')
  await lock.click()
  await expect(page.getByRole('button', { name: 'Usar gazua · 1 Cena' })).toBeEnabled()
  await page.getByRole('button', { name: 'Selecionar Cora' }).click()
  await lock.click()
  await page.getByText('Conjurar Abrir', { exact: true }).click()
  await expect(page.getByRole('button', { name: /Toque ·/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Remota · 0 Mana · 1 Cena' }).click()
  const casting = page.getByRole('region', { name: 'Conjurar Abrir' })
  await expect(casting.getByText(/Dificuldade \d+/)).toBeVisible()
  await casting.getByRole('button', { name: 'Rolar Conjuração' }).click()
  const pending = (await read()).exploration.knock
  if (testInstalledLeague) {
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)
    await context.setOffline(true)
  }
  await page.reload()
  expect((await read()).exploration.knock).toEqual(pending)
  await casting.getByRole('button', { name: 'Confirmar e ganhar 1 Sorte' }).click()
  await expect(page.getByRole('region', { name: 'Encontro aleatório' })).toContainText('Ruído · Encontro!')
  const saved = await read()
  expect(saved.exploration).toMatchObject({ current: 1, scenes: 1, progress: 1, lastEncounterRoll: { noise: true, faces: [1] } })
  expect(saved.battle.encounter.enemies).toMatchObject([{ profileId: 'archer' }])
  expect(saved.battle.encounter.tokens.find((token: { id: number }) => token.id === 2)).toMatchObject({ door: 'open' })
  await page.reload()
  await expect(page.getByRole('region', { name: 'Encontro aleatório' })).toContainText('Ruído · Encontro!')
})

test('a face da porta inspeciona sem gastar tempo e o golpe avisa sobre ruído e desabamento', async ({ page }) => {
  const saved = savedExploration()
  const [hero] = saved.heroes
  hero.choices.purchases.push({ id: 'longsword', quantity: 1 })
  hero.choices.weapons = [{ item: 'longsword', copy: 1, grip: '2h' }]
  const room = saved.exploration!
  for (const area of room.rooms) area.tokens.find(t => t.door)!.doorDurability = { hp: 8, armor: 1 }
  room.patrols = [{ ...savedPatrolExploration().exploration!.patrols![0], room: 1 }]
  room.progress = 34
  room.random = 45
  await page.setViewportSize({ width: 1024, height: 700 })
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(saved))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const grid = page.locator('.gm-grid')
  const inspect = async () => {
    await expect(grid.locator('canvas[data-battlefield=ready]')).toHaveAttribute('data-doors', /2=door/)
    const rect = (await grid.locator('button[data-token="2"]').boundingBox())!
    await page.mouse.click(rect.x + rect.width / 2, rect.y - rect.height / 2)
  }
  await inspect()
  const door = page.getByRole('region', { name: 'Porta selecionada' })
  await expect(door).toContainText('Ruído · 6d6')
  await expect(door).toContainText('35 → 36/36')
  await expect(door).toContainText('Desabamento fatal')
  await expect(page.getByText('34/36', { exact: true })).toBeVisible()
  await door.getByRole('button', { name: 'Arrombar porta · 1 Cena' }).click()
  const receipt = page.locator('.league-door-impact')
  await expect(receipt).toContainText('O ruído atraiu inimigos')
  await expect(receipt).toContainText('8 → 8 PV')
  await page.reload()
  await expect(receipt).toContainText('O ruído atraiu inimigos')
  await inspect()
  const actions = page.getByRole('region', { name: 'Ações do herói' })
  await expect(actions).toContainText('Arrombar · 36/36 · Desabamento fatal')
  const attack = page.getByRole('region', { name: 'Ataque pendente' })
  await actions.getByRole('button', { name: 'Arrombar porta' }).click()
  await expect(attack).toContainText('O golpe mata todo o grupo')
  await attack.getByRole('button', { name: 'Cancelar ataque' }).click()
  await expect(page.getByText('35/36', { exact: true })).toBeVisible()
  await inspect()
  await actions.getByRole('button', { name: 'Arrombar porta' }).click()
  await attack.getByRole('button', { name: 'Rolar dano e desabar' }).click()
  await attack.getByRole('button', { name: 'Aplicar resultado' }).click()
  const collapse = page.getByRole('region', { name: 'Desabamento' })
  await expect(collapse).toContainText('Arrombar porta · 35 → 36/36')
  await page.reload()
  await expect(collapse).toContainText('Arrombar porta · 35 → 36/36')
  await collapse.getByRole('button', { name: 'Avançar até o amanhecer' }).click()
  await expect(page.getByText('De volta à vida')).toBeVisible()
})

test('arromba uma porta de madeira com as duas mãos ocupadas', async ({ page, context }) => {
  const { saved } = await enterLeagueDungeon(page, 3240, {
    ...advancedPlayClass('vanguard', 1), name: 'Lia',
    purchases: [{ id: 'longsword', quantity: 1 }],
    weapons: [{ item: 'longsword', copy: 1, grip: '2h' }],
  })
  const grid = page.locator('.gm-grid')
  await clickLeagueCell(grid, 4.5, 2.5)
  const marker = grid.locator('.gm-marker[data-token="3"]')
  await marker.click()
  const door = page.getByRole('region', { name: 'Porta selecionada' })
  await expect(door.getByRole('button', { name: 'Abrir porta', exact: true })).toBeDisabled()
  const bash = door.getByRole('button', { name: 'Arrombar porta · 1 Cena' })
  const before = await saved()
  await bash.click()
  const damaged = await saved()
  expect(damaged.exploration.progress).toBe(before.exploration.progress + 1)
  expect(damaged.exploration.rooms[0].tokens.find(({ id }: { id: number }) => id === 3)).toMatchObject({
    door: 'closed', doorDurability: { hp: 6, armor: 1 },
  })
  if (testInstalledLeague) {
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)
    await context.setOffline(true)
    expect((await page.reload())?.fromServiceWorker()).toBe(true)
    await marker.click()
  }
  await expect(door).toContainText('6 PV')
  await bash.click()
  await expect(page.getByText('A porta quebrou e fez barulho.')).toBeVisible()
  const broken = await saved()
  expect(broken.exploration.progress).toBe(before.exploration.progress + 2)
  expect(broken.heroes[0].choices.weapons).toEqual(before.heroes[0].choices.weapons)
  await door.getByRole('button', { name: 'Atravessar porta' }).click()
  expect((await saved()).exploration.current).toBe(2)
})

test('retoma uma masmorra anterior às tabelas e encontra inimigos ao rastrear', async ({ page }) => {
  const { saved } = await enterFirstGeneratedLeagueRoom(page, 12800, async () => {
    await page.evaluate(() => {
      const key = 'vagabond-ruinous-league'
      const party = JSON.parse(localStorage.getItem(key)!)
      for (const layout of [party.exploration, ...party.exploration.cycle.layouts]) {
        delete layout.generatedEncounters
        delete layout.generatedEvents
        delete layout.generatedContainers
        delete layout.generatedWares
      }
      localStorage.setItem(key, JSON.stringify(party))
    })
    await page.reload()
    await page.getByRole('button', { name: 'Rastrear', exact: true }).click()
    await page.getByRole('button', { name: 'Rolar Sobrevivência' }).click()
    await page.getByRole('button', { name: 'Confirmar rastreamento' }).click()
    await expect(page.getByText(/Rastros encontrados/)).toBeVisible()
  })
  await expect(page.getByText('Encontro localizado pelo rastreamento.')).toBeVisible()
  await expect(page.getByText('Os inimigos estão surpresos e perdem o primeiro turno.')).toBeVisible()
  const resumed = await saved()
  expect(resumed.battle.encounter.enemies).toMatchObject([{ profileId: 'potead-small' }])
  expect(resumed.exploration.cycle.layouts[0].generatedEncounters).toHaveLength(11)
})

test('mostra o aumento do risco antes de cruzar e não cobra pela inspeção', async ({ page }) => {
  const save = savedProceduralEncounterExploration()
  save.exploration!.progress = 5
  await page.addInitScript(raw => localStorage.setItem('vagabond-ruinous-league', raw), JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await page.getByRole('button', { name: /Inexplorada · 3, 2/ }).click()
  await expect(page.getByText(/1d6 → 2d6/)).toBeVisible()
  await expect(page.getByRole('region', { name: 'Porta selecionada' })).toContainText('1 em qualquer dado')
  await expect(page.getByRole('region', { name: 'Relógios de progresso' })).toContainText('5/36')
  await page.getByRole('button', { name: 'Atravessar porta' }).click()
  await expect(page.getByRole('region', { name: 'Relógios de progresso' })).toContainText('6/36')
})

test('permite investigar a borda sem revelar a casa exata antes da busca', async ({ page }) => {
  const save = savedFloorTrapExploration()
  const room = save.exploration!
  room.outside = undefined
  room.visited = [1]
  const { tokens } = room.rooms[0]
  Object.assign(tokens[0], { x: 3, y: 4 })
  Object.assign(tokens.find(t => t.id === 11)!, { x: 4, y: 4 })
  await page.addInitScript(raw => localStorage.setItem('vagabond-ruinous-league', raw), JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await expect(page.getByText(/cobre 2 de 4/)).toBeVisible()
  await page.getByRole('button', { name: 'Investigar pista' }).click()
  await expect(page.getByText(/Piso marcado na busca/)).toContainText('2/4')
  const trap = page.locator('.gm-grid').getByRole('button', { name: /Armadilha no piso/ })
  await expect(trap).toHaveCount(0)
  await page.getByRole('button', { name: 'Confirmar busca · 1 Cena' }).click()
  await expect(page.getByText('Armadilhas encontradas · 1')).toBeVisible()
  await expect(trap).toBeVisible()
})

test('investiga uma pista de armadilha e recolhe um esconderijo na primeira sala', async ({ page, context }) => {
  const { grid, saved } = await enterFirstGeneratedLeagueRoom(page, 5380)
  const clue = page.getByRole('region', { name: 'Pista no piso' })
  const finds = page.getByRole('region', { name: 'Achados da sala' })
  await expect(clue).toBeVisible()
  await marks(grid,'trap-clue').toHaveLength(4)
  await expect(grid.getByRole('button', { name: /Armadilha/ })).toHaveCount(0)
  await expect(finds.getByRole('button', { name: 'Esconderijo' })).toBeVisible()
  const move = (x: number, y: number) => clickLeagueCell(grid, (x + .5), (y + .5))
  await move(7, 5)
  await move(7, 6)
  await clue.getByRole('button', { name: 'Investigar pista' }).click()
  await page.getByRole('button', { name: 'Confirmar busca · 1 Cena' }).click()
  await expect(page.getByText('Armadilhas encontradas · 1')).toBeVisible()
  await expect(clue).toHaveCount(0)
  await expect(grid.getByRole('button', { name: /Armadilha/ })).toBeVisible()
  await move(7, 5)
  await move(6, 5)
  await finds.getByRole('button', { name: 'Esconderijo' }).click()
  const cache = page.getByRole('region', { name: 'Esconderijo' })
  await cache.getByRole('button', { name: 'Abrir recipiente' }).click()
  const before = await saved()
  await cache.getByRole('button', { name: /Recolher moedas/ }).click()
  const after = await saved()
  expect(after.heroes[0].choices.tracking.currency -
    currentResources(deriveCharacter(before.heroes[0].choices), before.heroes[0].choices.tracking).currency).toBe(coin.gold)
  if (testInstalledLeague) {
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)
    await context.setOffline(true)
    expect((await page.reload())?.fromServiceWorker()).toBe(true)
    await expect(grid.getByRole('button', { name: /Armadilha/ })).toBeVisible()
    await expect(finds.getByRole('button', { name: 'Esconderijo' })).toHaveCount(0)
  }
})

test('mantém a porta ao escolher Nilo, aproxima e reequipa o arco em um toque', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const heroes = readyParty().map((entry, i) => ({ id: i + 1, choices: entry.hero }))
  const initial = enterExploration({ version: 1, heroes, elapsedShifts: 2, distanceFromTown: 8 }, readDungeonLayouts(layouts), 12800)!
  await page.addInitScript(data => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', data)
  }, JSON.stringify(initial))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  const before = await saved()
  const door = page.getByRole('region', { name: 'Porta selecionada' })
  const east = page.getByRole('button', { name: /Leste.*Inexplorada · 6, 3/ })
  await expect(east).toBeInViewport({ ratio: 1 })
  await east.click()
  await page.getByRole('button', { name: 'Selecionar Nilo' }).click()
  await expect(door).toContainText('Inexplorada · 6, 3')
  expect(await saved()).toEqual(before)
  const approach = door.getByRole('button', { name: /Aproximar · 5, 4 · 1 Cena · \+1 segmento/ })
  await expect(door).toContainText('2 → 3/36')
  await expect(approach).toBeInViewport()
  await approach.click()
  const reached = await saved()
  expect(reached.exploration.progress).toBe(2)
  const open = door.getByRole('button', { name: /Abrir e reequipar · Arco Curto/i })
  await expect(open).toBeInViewport()
  await open.click()
  await expect(door.getByRole('button', { name: 'Atravessar porta' })).toBeEnabled()
  const opened = await saved()
  expect(opened.heroes).toEqual(before.heroes)
  expect(opened.exploration).toMatchObject({ scenes: 2, progress: 2, random: reached.exploration.random })
  await page.reload()
  await page.getByRole('button', { name: /Inexplorada · 6, 3/ }).click()
  await page.getByRole('button', { name: 'Selecionar Nilo' }).click()
  await expect(door.getByRole('button', { name: 'Atravessar porta' })).toBeEnabled()
  expect(await saved()).toEqual(opened)
  const cross = door.getByRole('button', { name: 'Atravessar porta' })
  await expect(cross).toBeInViewport({ ratio: 1 })
  await cross.click()
  await expect(page.getByRole('region', { name: 'Pista no piso' })).toBeInViewport()
  const cache = page.getByRole('button', { name: 'Esconderijo', exact: true })
  await expect(cache).toBeInViewport()
  const entered = await saved()
  await cache.click()
  expect(await saved()).toEqual(entered)
  const walk = page.getByRole('button', { name: /Aproximar .*1 Cena .*1 segmento/ })
  await expect(walk).toBeInViewport()
  await walk.click()
  await expect(page.getByRole('button', { name: /Procurar armadilhas .*1 segmento/ })).toBeEnabled()
  expect((await saved()).exploration.progress).toBe(entered.exploration.progress + 1)
})

test('consulta a ficha e libera uma mão para abrir a porta da masmorra', async ({ page, context }) => {
  const { saved } = await enterLeagueDungeon(page, 13, {
    ...advancedPlayClass('vanguard', 1), name: 'Lia',
    purchases: [{ id: 'dagger', quantity: 2 }],
    weapons: [{ item: 'dagger', copy: 1, grip: '1h', hand: 'left' }, { item: 'dagger', copy: 2, grip: '1h', hand: 'right' }],
  })
  const grid = page.locator('.gm-grid')
  await clickLeagueCell(grid, 4.5, 2.5)
  const marker = grid.locator('.gm-marker[data-token="3"]')
  await marker.click()
  const door = page.getByRole('region', { name: 'Porta selecionada' })
  const open = door.getByRole('button', { name: 'Abrir porta', exact: true })
  await expect(open).toBeDisabled()
  await door.getByRole('button', { name: 'Liberar uma mão' }).click()
  const sheet = page.getByRole('dialog', { name: 'Lia' })
  await expect(sheet.getByText('Resistências', { exact: true })).toBeVisible()
  await sheet.getByText('Perícias', { exact: true }).click()
  await expect(sheet.getByText('Sobrevivência', { exact: true })).toBeVisible()
  const before = await saved()
  await sheet.getByRole('combobox', { name: 'Mão direita' }).selectOption('')
  expect(await saved()).toEqual(before)
  await sheet.getByRole('button', { name: 'Trocar · Sem custo' }).click()
  await expect(sheet.getByRole('combobox', { name: 'Mão esquerda' })).toHaveValue('weapon:dagger|1|1h')
  await sheet.getByRole('button', { name: 'Fechar' }).click()
  expect((await saved()).exploration).toEqual(before.exploration)
  expect((await saved()).heroes[0].choices.weapons).toEqual([{ item: 'dagger', copy: 1, grip: '1h', hand: 'left' }])
  await expect(open).toBeEnabled()
  if (testInstalledLeague) {
    await waitForLeagueWorker(page)
    await context.setOffline(true)
    expect((await page.reload())?.fromServiceWorker()).toBe(true)
    await marker.click()
  }
  await open.click()
  await expect(door.getByRole('button', { name: 'Atravessar porta' })).toBeEnabled()
})

test('consulta a ficha e abre uma porta durante o combate ao abrir mão do movimento', async ({ page }) => {
  const initial = savedCombatFixture()
  initial.heroes[0].choices.purchases = [{ id: 'longsword', quantity: 1 }]
  initial.heroes[0].choices.weapons = [{ item: 'longsword', copy: 1, grip: '2h' }]
  initial.battle.encounter.tokens.push({
    id: 5, name: 'Porta de madeira', x: 1, y: 2, kind: 'object', symbol: 'door', color: 'ink', door: 'closed', terrain: 'wall',
  })
  await page.addInitScript((save) => localStorage.setItem('vagabond-ruinous-league', save), JSON.stringify(initial))
  await page.goto('/liga-ruinosa/index.html')
  await page.locator('.gm-grid .gm-marker[data-token="5"]').click()
  const door = page.getByRole('region', { name: 'Porta selecionada' })
  await door.getByRole('button', { name: 'Liberar uma mão' }).click()
  const sheet = page.getByRole('dialog', { name: 'Lia' })
  await expect(sheet.getByRole('combobox', { name: 'Custo da troca' })).toHaveValue('move')
  await sheet.getByRole('combobox', { name: 'Mão direita' }).selectOption('')
  await expect(sheet.getByRole('combobox', { name: 'Mão esquerda' })).toHaveValue('weapon:longsword|1|1h')
  await sheet.getByRole('button', { name: 'Cancelar' }).click()
  await expect(sheet.getByRole('combobox', { name: 'Mão esquerda' })).toHaveValue('weapon:longsword|1|2h')
  await sheet.getByRole('combobox', { name: 'Mão direita' }).press('Home')
  const planned = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  expect(planned.skippedMoves).toEqual([])
  expect(planned.encounter.acted?.heroIds ?? []).toEqual([])
  await sheet.getByRole('button', { name: 'Trocar · Movimento' }).click()
  await expect(sheet.getByText('Troca concluída · Movimento')).toBeVisible()
  await expect(sheet.getByRole('combobox', { name: 'Mão esquerda' })).toHaveValue('weapon:longsword|1|1h')
  await sheet.getByRole('button', { name: 'Fechar' }).click()
  await expect(sheet).not.toBeVisible()
  await door.getByRole('button', { name: 'Abrir porta', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Pular movimento' })).toBeDisabled()
  const { battle } = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  expect(battle.skippedMoves).toEqual([1])
  expect(battle.encounter.acted.heroIds).toEqual([])
  expect(battle.encounter.tokens.find(({ id }: { id: number }) => id === 5).door).toBe('open')
})

test('encontra oposição da Liga numa sala gerada de uma partida nova', async ({ page }) => {
  const { grid, road, saved } = await enterFirstGeneratedLeagueRoom(page, 13)
  const round = page.getByText('Rodada 1 · Turno dos heróis')
  await expect(round).toBeVisible()
  const opponent = (await saved()).exploration.rooms.find(({ id }: { id: number }) => id === 2).enemies
  expect(opponent).toMatchObject([{ profileId: 'potead-small' }])
  expect((await saved()).exploration.lastEncounterRoll).toEqual({ room: 2, faces: [1], result: 'encounter', distracted: true })
  await disconnectInstalledLeague(page)
  await page.reload()
  await expect(round).toBeVisible()
  expect((await saved()).exploration.rooms.find(({ id }: { id: number }) => id === 2).enemies).toEqual(opponent)
  await page.getByRole('button', { name: 'Recuar em grupo' }).click()
  await page.getByRole('button', { name: 'Concluir retirada', exact: true }).click()
  const entrance = page.getByRole('heading', { name: 'Área 1', exact: true })
  await expect(entrance).toBeVisible()
  expect((await saved()).exploration.lastEncounterRoll).toMatchObject({ room: 1, result: 'quiet' })
  await page.reload()
  await expect(entrance).toBeVisible()
  const staircase = grid.locator('.gm-marker[data-token="1"]')
  await clickLeagueCell(grid, 2.5, 4.5)
  await staircase.click()
  await page.getByRole('button', { name: 'Sair para o exterior' }).click()
  for (let shift = 0; shift < 2; shift++) {
    await road.getByRole('button', { name: 'Voltar a Llerirell' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Viajar por uma Jornada' }).click()
  }
  await expect(page.getByRole('region', { name: 'Llerirell' })).toBeVisible()
})

test('rastreia e surpreende um encontro da Liga mesmo sem 1 no dado de perigo', async ({ page, context }) => {
  const { saved } = await enterFirstGeneratedLeagueRoom(page, 12800, async () => {
    await page.getByRole('button', { name: 'Rastrear', exact: true }).click()
    await page.getByRole('button', { name: 'Rolar Sobrevivência' }).click()
    await page.getByRole('button', { name: 'Confirmar rastreamento' }).click()
    await expect(page.getByText(/Rastros encontrados/)).toBeVisible()
  })
  const encounter = page.getByText('Encontro localizado pelo rastreamento.')
  const surprise = page.getByText('Os inimigos estão surpresos e perdem o primeiro turno.')
  await expect(encounter).toBeVisible()
  await expect(surprise).toBeVisible()
  const battle = (await saved()).battle
  expect(battle.encounter.enemies).toMatchObject([{ profileId: 'potead-small' }])
  expect((await saved()).exploration).toMatchObject({
    lastEncounterRoll: { room: 2, faces: [2], result: 'encounter', tracked: true },
  })
  if (testInstalledLeague) {
    await waitForLeagueWorker(page)
    await context.setOffline(true)
    expect((await page.reload())?.fromServiceWorker()).toBe(true)
  }
  await expect(encounter).toBeVisible()
  await expect(surprise).toBeVisible()
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  await expect(page.getByText('Rodada 2 · Turno dos heróis')).toBeVisible()
  await expect(surprise).toHaveCount(0)
  expect((await saved()).battle.heroes[0].choices.tracking.hp).toBe(battle.heroes[0].choices.tracking.hp)
})

test('enfrenta os goblins sorteados numa expedição da Liga', async ({ page, context }) => {
  const { saved } = await enterFirstGeneratedLeagueRoom(page, 219)
  await expect(page.getByText('Os inimigos estão surpresos e perdem o primeiro turno.')).toBeVisible()
  const foes = (await saved()).battle.encounter.enemies
  expect(foes).toMatchObject([{ profileId: 'goblin', goblinRole: 'warrior' }, { profileId: 'goblin', goblinRole: 'mage' }])
  const endTurn = page.getByRole('button', { name: 'Encerrar turno dos heróis' })
  await endTurn.click()
  await expect(page.getByText('Rodada 2 · Turno dos heróis')).toBeVisible()
  await endTurn.click()
  const defense = page.getByRole('region', { name: 'Resistência pendente' })
  await expect(defense).toContainText('Arremessar adaga')
  expect((await saved()).battle.pending.exchange).toMatchObject({ enemyId: foes[0].id, queue: [{ action: 'creature-1' }] })
  if (testInstalledLeague) {
    await waitForLeagueWorker(page)
    await context.setOffline(true)
    expect((await page.reload())?.fromServiceWorker()).toBe(true)
  }
  await expect(defense).toContainText('Arremessar adaga')
})

async function spendEntranceScenes(page: Page, count: number) {
  const grid = page.locator('.gm-grid')
  for (let scene = 0; scene < count; scene++) {
    // The next square is the one the walking hero is leaving. Wait for its hit target to clear.
    await grid.evaluate(node => Promise.all(node.getAnimations({ subtree: true })
      .filter(animation => animation.id === 'gm-traversal').map(animation => animation.finished)))
    // At 390 px the hero at (2,4) can cover the square directly above with their head.
    await clickLeagueCell(grid, scene === 0 ? 1.5 : scene % 2 === 0 ? 2.5 : 3.5, 3.5)
    if (scene < 34) await expect(page.getByText('Cenas de exploração · ' + (scene + 2), { exact: true })).toBeVisible()
    else await expect(page.getByRole('dialog', { name: 'Último segmento' })).toBeVisible()
  }
}

test('chega ao Dungeonheart pelo sorteio da masmorra em uma partida nova', async ({ page, context }) => {
  const { saved } = await enterFirstGeneratedLeagueRoom(page, 5470, () => spendEntranceScenes(page, 15))
  await expect(page.getByText(/^Linha de energia · Na área/)).toBeVisible()
  const arrived = await saved()
  expect(arrived.exploration).toMatchObject({ progress: 18, lastEncounterRoll: { faces: [6, 5, 6, 1], result: 'encounter' } })
  const [heart] = arrived.battle.encounter.enemies
  expect(heart).toMatchObject({ profileId: 'dungeonheart', hp: 45 })
  expect(arrived.exploration.finale).toEqual({ room: arrived.battle.encounter.id, enemy: heart.id })
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  await expect.poll(async () => (await saved()).battle.encounter.enemies).toMatchObject([
    { profileId: 'dungeonheart', hp: 45 }, { profileId: 'rust-monster' },
  ])
  if (testInstalledLeague) {
    await waitForLeagueWorker(page)
    await context.setOffline(true)
    const battle = (await saved()).battle
    expect((await page.reload())?.fromServiceWorker()).toBe(true)
    await expect(page.getByText(/^Linha de energia · Na área/)).toBeVisible()
    expect((await saved()).battle).toEqual(battle)
  }
})

test('rompe offline a teia da Aranha Gigante invocada pelo Dungeonheart', async ({ page, context }) => {
  const choices = { ...advancedPlayClass('vanguard', 1), name: 'Lia',
    purchases: [{ id: 'longsword', quantity: 1 }], weapons: [{ item: 'longsword', copy: 1, grip: '1h' as const }] }
  const { saved } = await enterFirstGeneratedLeagueRoom(page, 26004, () => spendEntranceScenes(page, 15), choices)
  await expect(page.getByText(/^Linha de energia · Na área/)).toBeVisible()
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  const defense = page.getByRole('region', { name: 'Resistência pendente' })
  await expect(defense).toContainText('Disparo de teia')
  const first = (await saved()).battle
  expect(first.encounter.enemies[1].profileId).toBe('spider-giant')
  await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  const trapped = (await saved()).battle
  const web = trapped.encounter.tokens.find((token: { spiderWeb?: object }) => token.spiderWeb)
  expect(web.spiderWeb).toEqual({ hero: 1, hp: 4 })
  expect(trapped.effects[1]).toContainEqual(expect.objectContaining({ condition: 'restrained', webSource: web.id }))

  const actions = page.getByRole('region', { name: 'Ações do herói' })
  await actions.getByRole('combobox', { name: 'Arma', exact: true }).selectOption({ label: 'Espada longa' })
  await actions.getByRole('combobox', { name: 'Alvo', exact: true }).selectOption(`web-${web.id}`)
  await actions.getByRole('button', { name: 'Romper teia' }).click()
  const attack = page.getByRole('region', { name: 'Ataque pendente' })
  await attack.getByRole('button', { name: 'Rolar dano' }).click()
  if (testInstalledLeague) {
    await waitForLeagueWorker(page)
    await context.setOffline(true)
    expect((await page.reload())?.fromServiceWorker()).toBe(true)
  }
  await attack.getByRole('button', { name: 'Aplicar resultado' }).click()
  await expect(page.getByText('Teia rompida')).toBeVisible()
  const freed = (await saved()).battle
  expect(freed.encounter.tokens.some((token: { id: number }) => token.id === web.id)).toBe(false)
  expect(freed.heroes[0].choices.tracking.conditions).not.toContainEqual(expect.objectContaining({ id: 'restrained' }))
})

test('retoma a Fortitude da mordida da Aranha Gigante e mantém a paralisia offline', async ({ page, context }) => {
  const choices = { ...advancedPlayClass('vanguard', 1), name: 'Lia', armor: 'light-armor', purchases: [{ id: 'light-armor', quantity: 1 }] }
  const expedition = await enterFirstGeneratedLeagueRoom(page, 32073, () => spendEntranceScenes(page, 15), choices)
  const saved = async () => (await expedition.saved()).battle
  await expect(page.getByText(/^Linha de energia · Na área/)).toBeVisible()
  const endTurn = page.getByRole('button', { name: 'Encerrar turno dos heróis' })
  await endTurn.click()
  const defense = page.getByRole('region', { name: 'Resistência pendente' })
  await expect(defense).toContainText('Disparo de teia')
  await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  await endTurn.click()
  await expect(defense).toContainText('Mordida')
  await expect(defense).toContainText('Reflexo')
  await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  await expect(defense).toContainText('Fortitude')
  await defense.getByRole('button', { name: 'Rolar Resistência' }).click()
  const pending = await saved()
  if (testInstalledLeague) {
    await waitForLeagueWorker(page)
    await context.setOffline(true)
    expect((await page.reload())?.fromServiceWorker()).toBe(true)
  } else await page.reload()
  await expect(defense).toContainText('Fortitude')
  expect(await saved()).toEqual(pending)
  await defense.getByRole('button', { name: 'Confirmar Resistência' }).click()
  await expect(page.getByText('Dano adicional da mordida')).toBeVisible()
  const poisoned = await saved()
  expect(poisoned.lastDefense.venom.groups[0].dice).toEqual([[1]])
  expect(poisoned.heroes[0].choices.tracking.conditions).toEqual(expect.arrayContaining([
    expect.objectContaining({ id: 'sickened' }), expect.objectContaining({ id: 'paralyzed' }),
  ]))
  expect(poisoned.effects[1]).toContainEqual(expect.objectContaining({ die: 8, sicknessDamage: expect.objectContaining({ countdownOnly: true }) }))
  await page.reload()
  await expect(page.getByText('Dano adicional da mordida')).toBeVisible()
  expect(await saved()).toEqual(poisoned)
})

test('derrota o Dungeonheart e recebe o XP em Llerirell na mesma partida nova', async ({ page, context }) => {
  const choices = { ...advancedPlayClass('vanguard', 1), name: 'Lia',
    trainings: { 0: 'ranged' as const, 1: 'survival' as const },
    progress: { method: 'normal' as const, xp: 7, milestones: 0 },
    purchases: [{ id: 'arbalest', quantity: 1 }, { id: 'bolt-case', quantity: 1 }] }
  const { road, grid, saved } = await enterFirstGeneratedLeagueRoom(page, 310953, () => spendEntranceScenes(page, 15), choices)
  await expect(page.getByText(/^Linha de energia · Na área/)).toBeVisible()
  const entered = await saved()
  expect(entered.exploration.lastEncounterRoll.faces).toEqual([6, 6, 6, 1])
  expect(entered.battle.encounter.enemies[0]).toMatchObject({ profileId: 'dungeonheart', hp: 45 })
  await page.getByRole('button', { name: 'Ficha do herói', exact: true }).click()
  const sheet = page.getByRole('dialog', { name: 'Lia' })
  await sheet.getByRole('combobox', { name: 'Mão direita' }).selectOption('weapon:arbalest|1|2h')
  await sheet.getByRole('button', { name: /^Trocar · / }).click()
  await sheet.getByRole('button', { name: 'Fechar' }).click()
  const actions = page.getByRole('region', { name: 'Ações do herói' })
  const attack = page.getByRole('region', { name: 'Ataque pendente' })
  await actions.getByRole('combobox', { name: 'Arma', exact: true }).selectOption('arbalest-1')
  await actions.getByRole('combobox', { name: 'Fonte de dano' }).selectOption('pierce')
  for (const [index, hp] of [45, 24, 0].entries()) {
    await actions.getByRole('button', { name: 'Atacar', exact: true }).click()
    await attack.getByRole('button', { name: 'Rolar ataque' }).click()
    await attack.getByRole('button', { name: index === 0 ? 'Confirmar ataque' : 'Somar atributo ao dano' }).click()
    if (index === 0) {
      expect((await saved()).battle.lastAttack.strike.hit).toBe(false)
      await expect(attack.getByRole('button', { name: 'Aplicar resultado' })).toHaveCount(0)
    } else await attack.getByRole('button', { name: 'Aplicar resultado' }).click()
    expect((await saved()).battle.encounter.enemies[0].hp).toBe(hp)
    if (hp > 0) {
      const endTurn = page.getByRole('button', { name: 'Encerrar turno dos heróis', exact: true })
      await expect(endTurn).toBeInViewport({ ratio: 1 })
      await endTurn.click()
      await expect(page.getByText(`Rodada ${index + 2} · Turno dos heróis`)).toBeVisible()
    }
  }
  const conclusion = page.getByRole('region', { name: 'Aventura concluída' })
  await expect(conclusion).toBeVisible()
  await expect(page.getByText('O Coração da masmorra caiu')).toBeVisible()
  await expect(grid).toBeInViewport()
  if (testInstalledLeague) {
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)
    await context.setOffline(true)
    expect((await page.reload())?.fromServiceWorker()).toBe(true)
    await expect(conclusion).toBeVisible()
  }
  await page.getByRole('button', { name: 'Continuar exploração' }).click()
  await page.getByRole('button', { name: 'Atravessar porta' }).click()
  await expect(page.getByRole('heading', { name: 'Área 1', exact: true })).toBeVisible()
  await clickLeagueCell(grid, 2.5, 4.5)
  await grid.locator('.gm-marker[data-token="1"]').click()
  await page.getByRole('button', { name: 'Sair para o exterior' }).click()
  for (let shift = 0; shift < 2; shift++) {
    await road.getByRole('button', { name: 'Voltar a Llerirell' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Viajar por uma Jornada' }).click()
  }
  await expect(page.getByRole('region', { name: 'Llerirell' })).toBeVisible()
  const returned = await saved()
  expect(returned.lastExpedition.marks.sort()).toEqual(['boss', 'failed', 'quest'])
  expect(returned.heroes[0].choices.progress.xp).toBe(entered.heroes[0].choices.progress.xp + 3)
  expect(returned.exploration.progress).toBe(18)
  await page.getByRole('button', { name: 'Avançar Lia' }).click()
  const advancement = page.getByRole('dialog')
  await expect(advancement.getByRole('status')).toContainText('10 XP. Disponível: 10 XP.')
  await selectChoice(advancement.getByRole('combobox', { name: 'Atributo a aumentar' }), 'might')
  await advancement.getByRole('button', { name: 'Confirmar avanço' }).click()
  await expect(page.getByRole('list', { name: 'Heróis do grupo' })).toContainText('Nível 2')
  expect((await saved()).heroes[0].choices.progress).toMatchObject({ xp: 0, advances: [{ method: 'normal' }] })
})

test('ressuscita em Llerirell após o desabamento de uma partida nova', async ({ page, context }) => {
  const { saved } = await enterLeagueDungeon(page, 5470)
  await spendEntranceScenes(page, 35)
  await page.getByRole('button', { name: 'Prosseguir e desabar' }).click()
  const collapse = page.getByRole('region', { name: 'Desabamento' })
  await expect(collapse).toBeVisible()
  expect((await saved()).exploration).toMatchObject({ progress: 36, collapse: { dawn: 4 } })
  if (testInstalledLeague) {
    await waitForLeagueWorker(page)
    await context.setOffline(true)
    expect((await page.reload())?.fromServiceWorker()).toBe(true)
  }
  await collapse.getByRole('button', { name: 'Avançar até o amanhecer' }).click()
  await expect(page.getByRole('region', { name: 'Llerirell' })).toContainText('Dia 2 · Jornada 1')
  const revived = await saved()
  expect(revived.heroes[0].fallen).toBeUndefined()
  expect(revived.heroes[0].choices.tracking.hp).toBeGreaterThan(0)
  expect(revived.heroes[0].choices.tracking.fatigue).toBe(0)
  expect(revived.exploration).toMatchObject({ outside: true, collapse: { returned: true } })
})

test('mantém a conjuradora e seus recursos entre duas expedições da Liga', async ({ page, context }) => {
  const wizard = advancedPlayClass('wizard', 1)
  const choices = { ...wizard, name: 'Lia', spells: { ...wizard.spells, 'class-1': 'zap' },
    purchases: [{ id: 'trinket', quantity: 1 }], heldFocus: 'trinket', focusHand: 'left' as const }
  const { road, grid, saved } = await enterFirstGeneratedLeagueRoom(page, 13, undefined, choices)
  const initial = await saved()
  expect(initial.battle.encounter.enemies[0]).toMatchObject({ profileId: 'potead-small', hp: 1 })
  await page.locator('.league-cast-setup summary').click()
  await page.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('zap')
  await page.getByRole('combobox', { name: 'Entrega', exact: true }).selectOption('remote')
  await page.getByRole('combobox', { name: 'Dados adicionais', exact: true }).selectOption('1')
  await page.getByRole('button', { name: 'Preparar Conjuração' }).click()
  const cast = page.getByRole('region', { name: 'Conjuração pendente' })
  await cast.getByRole('button', { name: 'Rolar Conjuração' }).click()
  await cast.getByRole('button', { name: 'Confirmar teste' }).click()
  if (testInstalledLeague) {
    await waitForLeagueWorker(page)
    await context.setOffline(true)
    expect((await page.reload())?.fromServiceWorker()).toBe(true)
  }
  await cast.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  await expect(page.getByText('Rodada 1 · Vitória')).toBeVisible()
  const victory = await saved()
  expect(victory.battle.lastCast).toMatchObject({ mana: 1, damage: [{ hpLost: 1 }] })
  const travel = async (direction: 'Voltar a Llerirell' | 'Rumo às ruínas') => {
    for (let shift = 0; shift < 2; shift++) {
      await road.getByRole('button', { name: direction }).click()
      await page.getByRole('dialog').getByRole('button', { name: 'Viajar por uma Jornada' }).click()
    }
  }
  const leaveEntrance = async () => {
    await expect(page.getByRole('heading', { name: 'Área 1', exact: true })).toBeVisible()
    await clickLeagueCell(grid, 2.5, 4.5)
    await grid.locator('.gm-marker[data-token="1"]').click()
    await page.getByRole('button', { name: 'Sair para o exterior' }).click()
    await travel('Voltar a Llerirell')
  }
  await page.getByRole('button', { name: 'Continuar exploração' }).click()
  await page.getByRole('button', { name: 'Atravessar porta' }).click()
  await leaveEntrance()
  const town = page.getByRole('region', { name: 'Llerirell' })
  await expect(town).toContainText('Dia 2 · Jornada 1')
  const firstReturn = await saved()
  expect(firstReturn.lastExpedition).toMatchObject({ startedAt: 0, returnedAt: 4 })
  expect(firstReturn.heroes[0].choices.tracking).toMatchObject({ mana: 3, fatigue: 2 })
  await town.getByRole('button', { name: 'Descansar', exact: true }).click()
  await page.getByRole('button', { name: 'Pagar e descansar' }).click()
  const rested = await saved()
  expect(rested.heroes[0].choices.tracking).toMatchObject({ mana: 4, fatigue: 1 })
  await travel('Rumo às ruínas')
  await road.getByRole('button', { name: 'Entrar nas ruínas', exact: true }).click()
  const again = await saved()
  expect(again.exploration).toMatchObject({ cycle: { day: 2 }, progress: 1, visited: [1], rooms: [expect.objectContaining({ id: 1 })] })
  expect(again.exploration.random).not.toBe(firstReturn.exploration.random)
  expect(again.heroes[0].choices.tracking).toMatchObject({ mana: 4, fatigue: 1, currency: rested.heroes[0].choices.tracking.currency })
  expect(again.heroes[0].choices.heldFocus).toBe('trinket')
  await clickLeagueCell(grid, 4.5, 2.5)
  await grid.locator('.gm-marker[data-token="3"]').click()
  await page.getByRole('button', { name: 'Abrir porta', exact: true }).click()
  const cross = page.getByRole('button', { name: 'Atravessar porta' })
  await cross.click()
  await expect(page.getByRole('heading', { name: 'Área 2', exact: true })).toBeVisible()
  expect((await saved()).exploration).toMatchObject({ visited: [1, 2], floorTraps: [expect.objectContaining({ room: 2 })] })
  await cross.click()
  await leaveEntrance()
  await expect(town).toContainText('Dia 3 · Jornada 2')
  const secondReturn = await saved()
  expect(secondReturn.lastExpedition).toMatchObject({ startedAt: 5, returnedAt: 9 })
  expect(secondReturn.heroes[0].choices.tracking).toMatchObject({ mana: 4, fatigue: 3, currency: rested.heroes[0].choices.tracking.currency })
})

test('encontra e recolhe uma besta de mão pela tabela d66 em uma partida nova', async ({ page }) => {
  const { grid, saved } = await enterFirstGeneratedLeagueRoom(page, 2139356785)
  const marker = grid.getByRole('button', { name: /^Recipiente ·/ })
  const x = Number(await marker.getAttribute('data-x'))
  const y = Number(await marker.getAttribute('data-y'))
  await clickLeagueCell(grid, (x - 0.5), (y + 0.5))
  await marker.click()
  await page.getByRole('button', { name: 'Abrir recipiente' }).click()
  expect((await saved()).exploration.containers[0].items).toEqual([{ id: 'league-hand-crossbow', quantity: 1 }])
  await expect(page.getByRole('region', { name: 'Recipiente', exact: true }).getByRole('combobox', { name: 'Item' }))
    .toContainText('Besta de Mão')
  await page.getByRole('button', { name: 'Recolher item' }).click()
  const sheet = deriveCharacter((await saved()).heroes[0].choices)
  expect(sheet.gear.lines.find(({ item }) => item.id === 'league-hand-crossbow')).toMatchObject({
    carried: 1, item: { weapon: { grip: '1h', range: 'near' } },
  })
})

for (const { nextLevel, cost } of [{ nextLevel: 3, cost: 15 }, { nextLevel: 4, cost: 20 }]) {
  test(`extrai tesouro da Liga e avança ao Nível ${nextLevel} em Llerirell`, async ({ page, context }) => {
    const source = advancedPlayClass('vanguard', nextLevel - 1)
    const choices = { ...source, name: 'Lia', progress: { ...source.progress!, method: 'normal' as const, xp: cost - 1 } }
    const { grid, road, saved } = await enterFirstGeneratedLeagueRoom(page, 1071, undefined, choices)
    await expect(page.getByRole('heading', { name: 'Área 2', exact: true })).toBeVisible()
    const marker = grid.getByRole('button', { name: /^Recipiente ·/ })
    const x = Number(await marker.getAttribute('data-x'))
    const y = Number(await marker.getAttribute('data-y'))
    await clickLeagueCell(grid, (x - 0.5), (y + 0.5))
    await marker.click()
    await page.getByRole('button', { name: 'Abrir recipiente' }).click()
    const found = (await saved()).exploration.containers[0]
    expect(found.items).toEqual([{ id: 'league-diamond', quantity: 1 }])
    if (testInstalledLeague) {
      await waitForLeagueWorker(page)
      await context.setOffline(true)
      expect((await page.reload())?.fromServiceWorker()).toBe(true)
      await marker.click()
    }
    await expect(page.getByRole('region', { name: 'Recipiente', exact: true }).getByRole('combobox', { name: 'Item' }))
      .toContainText('Diamante')
    await page.getByRole('button', { name: 'Recolher item' }).click()
    expect((await saved()).expedition.marks).toContain('treasure')
    const approach = async (id: number, dx: number, dy: number) => {
      const door = grid.locator(`.gm-marker[data-token="${id}"]`)
      const doorX = Number(await door.getAttribute('data-x'))
      const doorY = Number(await door.getAttribute('data-y'))
      await clickLeagueCell(grid, (doorX + dx + 0.5), (doorY + dy + 0.5))
      await door.click()
    }
    const before = await saved()
    const back = before.exploration.passages[0][1].door
    await approach(back, 1, 0)
    await page.getByRole('button', { name: 'Atravessar porta' }).click()
    await expect(page.getByRole('heading', { name: 'Área 1', exact: true })).toBeVisible()
    await approach(1, 0, -1)
    await page.getByRole('button', { name: 'Sair para o exterior' }).click()
    for (let shift = 0; shift < 2; shift++) {
      await road.getByRole('button', { name: 'Voltar a Llerirell' }).click()
      await page.getByRole('dialog').getByRole('button', { name: 'Viajar por uma Jornada' }).click()
    }
    await expect(page.getByRole('region', { name: 'Llerirell' })).toBeVisible()
    const returned = await saved()
    expect(returned.lastExpedition.marks).toEqual(['treasure'])
    expect(returned.heroes[0].choices.progress.xp).toBe(cost)
    const receipt = page.locator('.league-expedition-summary')
    await expect(receipt).toContainText(`Lia ${cost - 1} → ${cost} XP`)
    await expect(receipt).toContainText('Tesouro coletado')
    await expect(receipt.getByRole('button')).toContainText(`Subir para o nível ${nextLevel}`)
    await page.getByRole('button', { name: 'Avançar Lia' }).click()
    const advancement = page.getByRole('dialog', { name: `Avançar para o Nível ${nextLevel}` })
    await expect(advancement.getByRole('status')).toContainText(`${cost} XP. Disponível: ${cost} XP.`)
    if (nextLevel === 3) await chooseCatalog(page, 'advance-perk', 'pack-mule')
    else await selectChoice(advancement.getByRole('combobox', { name: 'Atributo a aumentar' }), 'might')
    await advancement.getByRole('button', { name: 'Confirmar avanço' }).click()
    const party = page.getByRole('list', { name: 'Heróis do grupo' })
    await expect(party).toContainText(`Nível ${nextLevel}`)
    await page.reload()
    await expect(party).toContainText(`Nível ${nextLevel}`)
    const progress = (await saved()).heroes[0].choices.progress
    expect(progress.xp).toBe(0)
    expect(progress.advances.at(-1).method).toBe('normal')
    if (nextLevel === 4) await expect(page.getByRole('button', { name: 'Avançar Lia' })).toHaveCount(0)
  })
}

test('abre uma partida local salva antes do relógio da cidade e permite acampar em viagem solo', async ({ page }) => {
  const choices = { ...advancedPlayClass('vanguard', 1), name: 'Lia', purchases: [{ id: 'rations', quantity: 1 }] }
  const previous = JSON.stringify({ version: 1, heroes: [{ id: 1, choices }] })
  await page.addInitScript(useClearRoadSeed)
  await page.addInitScript((save) => localStorage.setItem('vagabond-ruinous-league', save), previous)
  await page.goto('/liga-ruinosa/index.html')
  await expect(page.getByRole('heading', { name: 'Lia' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Llerirell' })).toContainText('Dia 1 · Jornada 1')
  expect(await page.evaluate(() => localStorage.getItem('vagabond-ruinous-league'))).toBe(previous)
  await disconnectInstalledLeague(page)

  await page.getByRole('button', { name: 'Rumo às ruínas' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Viajar por uma Jornada' }).click()
  await page.getByRole('button', { name: 'Descansar na estrada' }).click()
  const rest = dialog.getByRole('button', { name: 'Consumir rações e descansar' })
  await expect(rest).toBeDisabled()
  await dialog.getByRole('checkbox', { name: 'O grupo tem água para beber.' }).check()
  await rest.click()
  await expect(page.getByRole('region', { name: 'Na estrada' })).toContainText('Dia 1 · Jornada 3')
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  expect((await saved()).heroes[0].choices.tracking.inventory).toContainEqual(expect.objectContaining({ id: 'rations', quantity: -1 }))
  await page.getByRole('button', { name: 'Voltar a Llerirell' }).click()
  await dialog.getByRole('button', { name: 'Viajar por uma Jornada' }).click()
  const returned = await saved()
  expect(returned.distanceFromTown).toBe(0)
  expect(returned.heroes[0].travelShifts).toBe(1)
  expect(returned.heroes[0].choices.tracking.fatigue).toBe(0)
})

test('preserva desvio e teste pendente ao recarregar e gasta Sorte uma única vez', async ({ page }, info) => {
  const choices = { ...advancedPlayClass('vanguard', 1), name: 'Lia' }
  const initial = JSON.stringify({ version: 1, heroes: [{ id: 1, choices }], road: { random: 21, weather: {} } })
  await page.addInitScript((save) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', save)
  }, initial)
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Rumo às ruínas' }).click()
  await page.getByRole('button', { name: 'Viajar por uma Jornada' }).click()
  const resolution = page.getByRole('region', { name: 'Complicação em resolução' })
  await expect(page.getByText(/Desvio\. Se o navegador/)).toBeVisible()
  await resolution.getByRole('button', { name: 'Rolar teste' }).click()
  await expect(resolution.getByRole('status')).toHaveText('Falha')
  await page.reload()
  await expect(resolution.getByRole('status')).toHaveText('Falha')
  await expect(resolution.locator('.quick-dice-result-die')).toHaveText('1')
  await expect(page.getByText('Última viagem · Ida · Lia · Normal')).toBeVisible()
  await page.screenshot({ path: info.outputPath('desvio.png'), animations: 'disabled', fullPage: true })
  await resolution.getByRole('button', { name: 'Rerrolar d20 · 1 Sorte' }).click()
  await expect(resolution.getByRole('status')).toHaveText('Sucesso')
  await resolution.getByRole('button', { name: 'Aplicar resultado' }).click()
  await expect(resolution).toHaveCount(0)
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  expect(saved.elapsedShifts).toBe(1)
  expect(saved.distanceFromTown).toBeGreaterThan(0)
  expect(saved.heroes[0].choices.tracking.luck).toBe(3)
})

test('separa o desvio resolvido da coleta do batedor', async ({ page }) => {
  const heroes = [
    { id: 1, choices: { ...advancedPlayClass('vanguard', 1), name: 'Iara' } },
    { id: 2, choices: leagueReferenceParty()[2] },
  ]
  await page.addInitScript((save) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', save)
  }, JSON.stringify({ version: 1, heroes, road: { random: 21, weather: {} } }))
  await page.goto('/liga-ruinosa/index.html')
  await page.getByRole('button', { name: 'Rumo às ruínas' }).click()
  await page.getByRole('checkbox', { name: /Nilo/ }).check()
  await page.getByRole('button', { name: 'Viajar por uma Jornada' }).click()
  await expect(page.getByText(/Desvio\. Se o navegador/)).toBeVisible()
  await page.getByRole('button', { name: 'Gastar 1 Sorte para obter Vantagem' }).click()
  await page.getByRole('button', { name: 'Rerrolar d20 · 1 Sorte' }).click()
  await page.getByRole('button', { name: 'Aplicar resultado' }).click()
  await expect(page.getByText('Navegação resolvida.')).toBeVisible()
  await expect(page.getByRole('heading', { name: /Coleta · Nilo · Sobrevivência/ })).toBeVisible()
  await expect(page.getByText(/Desvio\. Se o navegador/)).toHaveCount(0)
})

test('mantém os dois seletores de coleta e a opção de deixar o achado em 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  const heroes = leagueReferenceParty().map((choices, i) => ({ id: i + 1, choices }))
  const road = { random: 501, weather: {}, pending: { destination: 8, checks: [], find: { hero: 3, face: 2, doubled: false } } }
  await page.addInitScript((save) => localStorage.setItem('vagabond-ruinous-league', save),
    JSON.stringify({ version: 1, elapsedShifts: 1, heroes, road }))
  await page.goto('/liga-ruinosa/index.html')
  const find = page.getByRole('region', { name: 'Achado da coleta' })
  await selectChoice(find.getByRole('combobox', { name: /Quantidade a levar/ }), '1')
  await expect(find.getByRole('combobox', { name: /Quem vai carregar/ })).toBeInViewport({ ratio: 1 })
  await expect(find.getByRole('button', { name: 'Deixar achado' })).toBeInViewport({ ratio: 1 })
  await find.getByRole('button', { name: 'Levar materiais · 5 pratas' }).click()
  await expect(page.getByText('Nilo · Materiais · 5 pratas')).toBeInViewport({ ratio: 1 })
  await page.getByRole('button', { name: 'Voltar a Llerirell' }).click()
  const navigator = page.getByRole('combobox', { name: /Navegador/ }).locator('.choice-trigger-label')
  await expect(navigator).toContainText('Sobrevivência')
  expect(await navigator.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
})

test('mantém a coleta e o achado crítico offline e permite levar só uma parte', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const choices = { ...advancedPlayClass('vanguard', 1), name: 'Lia' }
  await page.addInitScript((save) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', save)
  }, JSON.stringify({ version: 1, heroes: [{ id: 1, choices }], road: { random: 5021, weather: {} } }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  await page.getByRole('button', { name: 'Rumo às ruínas' }).click()
  await page.getByRole('button', { name: 'Viajar por uma Jornada' }).click()
  const position = (await saved()).distanceFromTown
  expect(position).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Coletar na estrada' }).click()
  await expect(page.getByRole('checkbox', { name: 'Lia' })).toBeChecked()
  await page.getByRole('button', { name: 'Coletar por uma Jornada' }).click()
  const check = page.getByRole('region', { name: 'Coleta em resolução' })
  await check.getByRole('button', { name: 'Rolar teste' }).click()
  await expect(check.getByRole('status')).toHaveText('Crítico')
  await page.reload()
  await expect(check.getByRole('status')).toHaveText('Crítico')
  await check.getByRole('button', { name: 'Dobrar o achado' }).click()
  const find = page.getByRole('region', { name: 'Achado da coleta' })
  await expect(find).toContainText('12 rações ou materiais no valor de 60 pratas.')
  await page.reload()
  await expect(find).toContainText('12 rações ou materiais no valor de 60 pratas.')
  await find.scrollIntoViewIfNeeded()
  await page.screenshot({ path: info.outputPath('coleta-390.png'), animations: 'disabled', fullPage: true })
  await selectChoice(find.getByRole('combobox', { name: /Quantidade a levar/ }), '3')
  await expect(find.getByText(/Com rações.*Com materiais/)).toBeVisible()
  await find.getByRole('button', { name: 'Levar materiais · 15 pratas' }).click()
  await expect(page.getByText('Lia · Materiais · 15 pratas')).toBeVisible()
  await page.reload()
  await expect(find).toHaveCount(0)
  await expect(page.getByText('Lia · Materiais · 15 pratas')).toBeVisible()
  const result = await saved()
  expect(result).toMatchObject({ elapsedShifts: 2, distanceFromTown: position, heroes: [{ travelShifts: 1 }] })
  expect(result.heroes[0].choices.tracking.inventory).toContainEqual(expect.objectContaining({ id: 'materials', quantity: 3, materialValue: 500 }))
})

test('registra uma falha no questionário, entrega XP no retorno e preserva o total no reload', async ({ page }) => {
  const choices = { ...advancedPlayClass('vanguard', 1), name: 'Lia', progress: { method: 'epic', xp: 9, milestones: 0 } }
  await page.addInitScript((save) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', save)
  }, JSON.stringify({ version: 1, heroes: [{ id: 1, choices }], road: { random: 209, weather: {} } }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const travel = async (label: string) => {
    await page.getByRole('button', { name: label }).click()
    await page.getByRole('button', { name: 'Viajar por uma Jornada' }).click()
  }
  await travel('Rumo às ruínas')
  await page.getByRole('button', { name: 'Rolar teste' }).click()
  await expect(page.getByText('Se aceitar a falha · +1 XP por herói em Llerirell')).toBeInViewport()
  await expect(page.getByRole('region', { name: 'Complicação em resolução' }).getByRole('status')).toHaveText('Falha')
  await page.getByRole('button', { name: 'Aplicar resultado' }).click()
  await expect(page.getByText('Desvio · A expedição continua')).toBeVisible()
  await expect(page.getByText(/Saia e volte a Llerirell para receber \+1 XP por herói/)).toBeVisible()
  await travel('Rumo às ruínas')
  await travel('Voltar a Llerirell')
  const summary = page.getByText('Última expedição · +1 XP por herói')
  await expect(page.getByText('Resolveu um teste que falhou · +1 XP')).toBeVisible()
  await expect(page.getByText('Recolheu pelo menos 50 ouros em tesouro · 0 XP')).toBeHidden()
  await summary.click()
  await expect(page.getByText('Resolveu um teste que falhou · +1 XP')).toBeVisible()
  await expect(page.locator('.league-expedition-summary li')).toHaveCount(6)
  await expect(page.getByText('Recolheu pelo menos 50 ouros em tesouro · 0 XP')).toBeVisible()
  await page.reload()
  await expect(summary).toBeVisible()
  await page.getByRole('button', { name: 'Avançar Lia' }).click()
  await expect(page.getByRole('dialog').getByRole('status')).toContainText('10 XP. Disponível: 10 XP.')
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  expect(saved).toMatchObject({ lastExpedition: { startedAt: 0, returnedAt: 3, marks: ['failed'] },
    heroes: [{ choices: { progress: { method: 'normal', xp: 10 } } }] })
  expect(saved.expedition).toBeUndefined()
})

test('resolve uma Jornada comum sem fixar os dados da estrada', async ({ page }) => {
  const choices = { ...advancedPlayClass('vanguard', 4), name: 'Lia' }
  await page.addInitScript((save) => localStorage.setItem('vagabond-ruinous-league', save),
    JSON.stringify({ version: 1, heroes: [{ id: 1, choices }] }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  await page.getByRole('button', { name: 'Rumo às ruínas' }).click()
  await page.getByRole('button', { name: 'Viajar por uma Jornada' }).click()
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  const after = await stored()
  expect(after.road.last.faces).toHaveLength(2)
  expect(after.elapsedShifts).toBe(1)
  if (after.road.pending) {
    const resolution = page.getByRole('region', { name: 'Complicação em resolução' })
    await resolution.getByRole('button', { name: 'Rolar teste' }).click()
    const face = (await stored()).road.pending.checks[0].face
    await resolution.getByRole('button', { name: face === 20 ? 'Ganhar 1 Sorte' : 'Aplicar resultado' }).click()
    await expect(resolution).toHaveCount(0)
  }
  const final = await stored()
  expect(final.road.pending).toBeUndefined()
  expect(final.elapsedShifts).toBe(1)
})

for (const width of [1440, 390]) {
  test(`prepara e recupera um grupo local da Liga Ruinosa a ${width} px`, async ({ page, context }, info) => {
    await page.setViewportSize({ width, height: 900 })
    const vanguard = advancedPlayClass('vanguard', 1)
    const source = { ...vanguard, name: 'Lia', purchases: [
      { id: 'dagger', quantity: 1 }, { id: 'blacksmithing-tools', quantity: 1 },
      { id: 'materials', quantity: 1, materialValue: 1_000 },
    ],
      tracking: { ...vanguard.tracking, currency: 900 }, progress: { method: 'quick' as const, xp: 10, milestones: 0 } }
    await page.addInitScript(useClearRoadSeed)
    await page.addInitScript((draft) => {
      const key = 'vagabond-character-draft'
      if (!localStorage.getItem(key)) localStorage.setItem(key, draft)
    }, JSON.stringify({ version: 3, choices: source }))

    await page.goto('/#ficha')
    await expect(page.getByRole('main')).toBeVisible()
    const original = await page.evaluate(() => localStorage.getItem('vagabond-character-draft'))
    const nav = page.getByRole('navigation', { name: 'Navegação principal' })
    const leagueLink = nav.getByRole('link', { name: 'Liga Ruinosa', exact: true })
    const logo = page.getByRole('button', { name: 'Vagabond Codex', exact: true })
    await expect(leagueLink).toHaveCount(0)
    await logo.click({ clickCount: 3 })
    await page.locator('main').click({ position: { x: 1, y: 1 } })
    await logo.click({ clickCount: 3 })
    await expect(leagueLink).toHaveCount(0)
    await page.waitForTimeout(1100)
    if (width === 390) await logo.click({ clickCount: 5 })
    else for (let i = 0; i < 5; i++) await logo.press('Enter')
    await expect(page.locator('a[href*="liga-ruinosa"]')).toHaveCount(0)
    if (width === 390) await logo.click()
    else await logo.press('Enter')
    await expect(leagueLink).toBeVisible()
    await expect(nav.getByRole('link').first()).toHaveText('Ficha')
    await expect(nav.getByRole('link').nth(1)).toHaveText('Liga Ruinosa')
    await page.reload()
    if (width !== 390) await logo.press('Space')
    else await page.getByRole('button', { name: 'Abrir menu', exact: true }).click()
    await expect(leagueLink).toBeVisible()
    const apiRequests: string[] = []
    page.on('request', (request) => {
      if (new URL(page.url()).pathname.startsWith('/liga-ruinosa/') && new URL(request.url()).pathname.startsWith('/api/')) {
        apiRequests.push(request.url())
      }
    })
    await leagueLink.click()
    const league = page.getByRole('main')
    await expect(league.getByRole('heading', { name: 'Liga Ruinosa', level: 1 })).toBeVisible()
    await expect(league.getByText('O grupo está vazio.')).toBeVisible()
    if (testInstalledLeague) {
      await disconnectInstalledLeague(page)
      expect(await page.evaluate(async () => new URL((await navigator.serviceWorker.ready).scope).pathname)).toBe('/liga-ruinosa/')
    } else await context.setOffline(true)
    await league.getByRole('button', { name: 'Copiar ficha atual' }).click()
    const party = league.getByRole('list', { name: 'Heróis do grupo' })
    await expect(party.getByRole('heading', { name: 'Lia' })).toBeVisible()

    await league.getByRole('button', { name: 'Importar ficha' }).click()
    const picker = page.getByRole('dialog')
    const file = picker.locator('input[type=file]')
    const confirm = picker.getByRole('button', { name: 'Confirmar importação' })
    const upload = (level: number) => file.setInputFiles({ name: 'nilo.json', mimeType: 'application/json',
      buffer: Buffer.from(serializeSheet({ ...advancedPlayClass('wizard', level), name: 'Nilo' })) })
    await upload(5)
    await expect(picker.getByText('Use uma ficha completa de nível 1 a 4.')).toBeVisible()
    await expect(confirm).toBeDisabled()
    await upload(4)
    await confirm.click()
    await expect(party.getByRole('heading', { name: 'Nilo' })).toBeVisible()
    await expect(party.getByRole('button', { name: 'Avançar Nilo' })).toHaveCount(0)
    await party.getByRole('button', { name: 'Comprar suprimentos para Lia' }).click()
    await picker.getByRole('button', { name: /Comprar Rações de viagem/i }).click()
    await expect(picker.getByRole('status')).toContainText('Compra registrada')
    await picker.getByRole('button', { name: 'Concluir' }).click()
    await party.getByRole('button', { name: 'Equipamento de Lia' }).click()
    const equipment = picker.getByRole('checkbox', { name: 'Equipar · Adaga · Mão esquerda' })
    const wasEquipped = await equipment.isChecked()
    await equipment.setChecked(!wasEquipped)
    await expect(picker.getByRole('status')).toContainText('Mãos')
    await picker.getByRole('button', { name: 'Aplicar equipamento' }).click()
    await party.getByRole('button', { name: 'Avançar Lia' }).click()
    await expect(picker.getByRole('status')).toContainText('10 XP. Disponível: 10 XP.')
    await expect(picker.getByRole('button', { name: 'Confirmar avanço' })).toBeDisabled()
    await selectChoice(picker.getByRole('combobox', { name: 'Atributo a aumentar' }), 'might')
    await picker.getByRole('button', { name: 'Confirmar avanço' }).click()
    const lia = party.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Lia' }) })
    await expect(lia).toContainText('Nível 2')
    await party.getByRole('button', { name: 'Avançar Lia' }).click()
    await expect(picker.getByRole('status')).toContainText('15 XP. Disponível: 0 XP.')
    await expect(picker.getByRole('button', { name: 'Confirmar avanço' })).toBeDisabled()
    await picker.getByRole('button', { name: 'Cancelar' }).click()
    const town = league.getByRole('region', { name: 'Llerirell' })
    const rest = town.getByRole('button', { name: 'Descansar', exact: true })
    const storedParty = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
    expect((await storedParty()).heroes[0].choices.tracking.hp).toBe(4)
    expect((await storedParty()).heroes[0].choices.tracking.currency).toBe(800)
    await rest.click()
    await expect(picker.getByRole('listitem').filter({ hasText: 'Lia' })).toContainText('4 → 10')
    await picker.getByRole('button', { name: 'Cancelar' }).click()
    await expect(town).toContainText('Dia 1 · Jornada 1')
    expect((await storedParty()).heroes[0].choices.tracking.hp).toBe(4)
    await rest.click()
    await picker.getByRole('button', { name: 'Pagar e descansar' }).click()
    await expect(town).toContainText('Dia 1 · Jornada 2')
    expect((await storedParty()).heroes[0].choices.tracking.currency).toBe(600)
    for (const [label, balance] of [
      ['Dia 1 · Jornada 3', 500], ['Dia 1 · Jornada 4', 400],
      ['Dia 2 · Jornada 1', 300], ['Dia 2 · Jornada 2', 100],
    ] as const) {
      await rest.click()
      await picker.getByRole('button', { name: 'Pagar e descansar' }).click()
      await expect(town).toContainText(label)
      expect((await storedParty()).heroes[0].choices.tracking.currency).toBe(balance)
    }

    await lia.getByRole('button', { name: 'Vender item' }).click()
    await selectChoice(picker.getByRole('combobox', { name: 'Item para vender' }), 'rations')
    await picker.getByRole('button', { name: /Vender por/ }).click()
    expect((await storedParty()).heroes[0].choices.tracking.currency).toBe(150)

    const nilo = party.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Nilo' }) })
    await nilo.getByRole('button', { name: 'Estudar com Nilo' }).click()
    await picker.getByRole('button', { name: 'Estudar por uma Jornada' }).click()
    await expect(town).toContainText('Dia 2 · Jornada 3')
    expect((await storedParty()).heroes[1].choices.tracking.counters.study).toBe(2)
    await nilo.getByRole('button', { name: 'Estudar feitiço', exact: true }).click()
    await chooseCatalog(page, 'league-study-2', 'bless')
    await picker.getByRole('button', { name: 'Gastar 1 Dado de Estudo' }).click()
    await expect(nilo).toContainText(/Bênção · Esta Jornada/i)
    expect((await storedParty()).heroes[1].choices.tracking.counters.study).toBe(1)
    await lia.getByRole('button', { name: 'Estudar com Lia' }).click()
    await picker.getByRole('button', { name: 'Estudar por uma Jornada' }).click()
    await expect(town).toContainText('Dia 2 · Jornada 4')
    await expect(nilo).not.toContainText(/Bênção · Esta Jornada/i)
    expect((await storedParty()).heroes[0].choices.tracking.counters.study).toBe(1)

    await lia.getByRole('button', { name: 'Fabricar', exact: true }).click()
    const item = picker.getByRole('combobox', { name: 'Item' })
    await item.press('ArrowDown')
    await item.fill('Adaga')
    await page.getByRole('option').and(page.locator('[data-option-id="dagger"]')).click()
    await expect(picker.getByText(/10 Jornada/)).toBeVisible()
    await picker.getByRole('button', { name: 'Fabricar', exact: true }).click()
    await expect(town).toContainText('Dia 5 · Jornada 2')

    if (!testInstalledLeague) await context.setOffline(false)
    const resumed = await page.reload()
    if (testInstalledLeague) expect(resumed?.fromServiceWorker()).toBe(true)
    await expect(party.getByRole('listitem')).toHaveCount(2)
    const tracking = (await storedParty()).heroes[0].choices.tracking
    expect(tracking.currency).toBe(150)
    expect(tracking.hp).toBe(10)
    expect(tracking.counters.study).toBe(0)
    expect(tracking.inventory).not.toContainEqual(expect.objectContaining({ id: 'rations' }))
    expect(tracking.inventory).toContainEqual(expect.objectContaining({ id: 'dagger', quantity: 1 }))
    expect(tracking.inventory).toContainEqual(expect.objectContaining({ id: 'materials', materialSpent: 500 }))
    await expect(lia).toContainText('Nível 2')
    await expect(town).toContainText('Dia 5 · Jornada 2')
    await page.screenshot({ path: info.outputPath('llerirell.png'), animations: 'disabled', fullPage: true })
    if (testInstalledLeague) {
      const reopened = await context.newPage()
      try {
        const freshNavigation = await reopened.goto(page.url())
        expect(freshNavigation?.fromServiceWorker()).toBe(true)
        expect(await reopened.evaluate(() => navigator.onLine)).toBe(false)
        await expect(reopened.getByRole('list', { name: 'Heróis do grupo' }).getByRole('listitem')).toHaveCount(2)
      } finally { await reopened.close() }
    }
    await party.getByRole('button', { name: 'Equipamento de Lia' }).click()
    if (wasEquipped) await expect(equipment).not.toBeChecked()
    else await expect(equipment).toBeChecked()
    await picker.getByRole('button', { name: 'Fechar' }).click()

    const road = league.getByRole('region', { name: /Rota até as ruínas|Na estrada|Exterior das ruínas/ })
    const travel = async (direction: 'Rumo às ruínas' | 'Voltar a Llerirell') => {
      await road.getByRole('button', { name: direction }).click()
      await picker.getByRole('button', { name: 'Viajar por uma Jornada' }).click()
    }
    await travel('Rumo às ruínas')
    await expect(road).toContainText('14 km / 16 km')
    await expect(town).toHaveCount(0)
    await page.reload()
    await expect(road).toContainText('14 km / 16 km')
    await travel('Rumo às ruínas')
    await expect(road.getByRole('heading', { name: 'Exterior das ruínas' })).toBeVisible()
    await expect(road).toContainText('16 km / 16 km')
    await page.screenshot({ path: info.outputPath('exterior.png'), animations: 'disabled', fullPage: true })
    expect((await storedParty()).exploration).toBeUndefined()
    await road.getByRole('button', { name: 'Entrar nas ruínas', exact: true }).click()
    const entrance = league.getByRole('heading', { name: 'Área 1', exact: true })
    await expect(entrance).toBeVisible()
    const started = (await storedParty()).exploration
    expect(started).toMatchObject({ visited: [1], progress: 1, frontier: [{ room: 1, door: 2 }, { room: 1, door: 3 }, { room: 1, door: 4 }] })
    expect(started.rooms[0].heroIds).toEqual([1, 2])
    await page.reload()
    await expect(entrance).toBeVisible()
    expect((await storedParty()).exploration).toEqual(started)
    await league.getByRole('button', { name: 'Sair para o exterior' }).click()
    await road.getByRole('button', { name: 'Voltar a Llerirell' }).click()
    await expect(picker.getByText('1 Fadiga para Lia, Nilo', { exact: false })).toBeVisible()
    await picker.getByRole('button', { name: 'Viajar por uma Jornada' }).click()
    await expect(road).toContainText('2 km / 16 km')
    await travel('Voltar a Llerirell')
    await expect(town).toContainText('Dia 6 · Jornada 2')
    const returned = await storedParty()
    expect(returned.distanceFromTown).toBe(0)
    expect(returned.heroes.map(({ choices }: { choices: { tracking: { fatigue: number } } }) => choices.tracking.fatigue)).toEqual([2, 2])

    await party.getByRole('button', { name: 'Remover Nilo do grupo' }).click()
    await picker.getByRole('button', { name: 'Remover da Liga' }).click()
    await expect(party.getByRole('listitem')).toHaveCount(1)
    await league.getByRole('button', { name: 'Excluir partida local' }).click()
    await picker.getByRole('button', { name: 'Cancelar' }).click()
    await expect(party.getByRole('listitem')).toHaveCount(1)
    if (width === 390) await page.getByRole('button', { name: 'Abrir menu' }).click()
    await page.getByRole('button', { name: 'EN — English' }).click()
    if (width === 390) await page.getByRole('button', { name: 'Close menu' }).click()
    await expect(league.getByRole('heading', { name: 'Ruinous League', level: 1 })).toBeVisible()
    await league.getByRole('button', { name: 'Delete local save' }).click()
    await picker.getByRole('button', { name: 'Delete save', exact: true }).click()
    await expect(league.getByText('The party is empty.')).toBeVisible()
    expect(await page.evaluate(() => localStorage.getItem('vagabond-ruinous-league'))).toBeNull()
    expect(await page.evaluate(() => localStorage.getItem('vagabond-character-draft'))).toBe(original)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    expect(apiRequests).toEqual([])
  })
}

for (const immune of [true, false]) {
  test(immune ? 'Hunter sees immunity before choosing critical Luck' : 'Hunter keeps the arrow on the defeated target until contact', async ({ page }) => {
    const { battle: { encounter } } = savedCombatFixture()
    const heroes = [{ id: 1, choices: leagueReferenceParty()[2] }]
    encounter.tokens = encounter.tokens.slice(0, 2)
    encounter.tokens[0].name = 'Nilo'
    encounter.tokens[1].x = 7
    encounter.enemies.push({ ...encounter.enemies[0], id: 5 })
    encounter.tokens.push({ ...encounter.tokens[1], id: 8, enemyId: 5, y: 3 })
    if (immune) encounter.enemies[0].profileId = 'skeleton'
    else encounter.enemies[0].hp = 1
    const battle = beginLeagueBattle(encounter, heroes, 15500)!
    await page.addInitScript((save) => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', save)
    }, JSON.stringify({ version: 1, elapsedShifts: 2, distanceFromTown: 8, heroes, battle }))
    await page.goto('/liga-ruinosa/index.html')
    const board = page.locator('.gm-grid canvas[data-battlefield=ready]')
    await expect(board).toHaveAttribute('data-actor-ids', /8/)
    const targets = () => board.evaluate(element =>
      (element as HTMLCanvasElement & { battlefieldGuides: Guides }).battlefieldGuides.targets
        ?.filter(target => target.state === 'range').map(target => target.id))
    await page.getByRole('button', { name: 'Atacar', exact: true }).click()
    const attack = page.getByRole('region', { name: 'Ataque pendente' })
    await expect(attack).not.toContainText('Imune')
    await attack.getByRole('button', { name: 'Rolar ataque', exact: true }).click()
    if (immune) {
      await expect(attack).toContainText('Imune a Perfuração')
      await expect(attack).toContainText('Somar atributo ao dano · +0')
      await attack.getByRole('button', { name: 'Ganhar 1 Sorte' }).click()
      await expect(page.getByText('Nilo → #4 · Imune a Perfuração')).toBeVisible()
      await page.reload()
      await expect(page.getByText('Nilo → #4 · Imune a Perfuração')).toBeVisible()
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
      expect(saved.heroes[0].choices.tracking.luck).toBe(5)
      expect(saved.encounter.acted.heroIds).toEqual([1])
      expect(saved.encounter.enemies[0].hp).toBe(12)
    } else {
      await attack.getByRole('button', { name: 'Somar atributo ao dano · +6' }).click()
      await page.evaluate(() => document.documentElement.style.setProperty('--gm-tempo', '3'))
      await attack.getByRole('button', { name: 'Aplicar resultado' }).click()
      await expect(page.getByText(/Resolvendo ataque/)).toBeVisible()
      await expect.poll(targets).toEqual([2])
      await marks(page.locator('.gm-grid'), 'movement').toHaveLength(0)
      await expect(page.getByText(/Nilo → #4 · −1 PV/)).toBeVisible()
      await expect.poll(targets).toEqual([8])
    }
  })
}

test('move a conjuradora até uma linha livre e reúne a rolagem sem Sorte', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 700 })
  const { battle: { encounter } } = savedCombatFixture()
  const caster = leagueReferenceParty()[4]
  const heroes = [{ id: 1, choices: { ...caster, tracking: { ...caster.tracking, luck: 0 } } }]
  encounter.tokens[0].name = 'Cora'
  encounter.tokens[1].x = 7
  encounter.tokens[2].height = 1
  encounter.tokens.push({ id: 5, name: '', kind: 'object', symbol: 'mountain', color: 'amber', terrain: 'difficult', x: 7, y: 1 })
  const battle = beginLeagueBattle(encounter, heroes, 21)!
  await page.addInitScript((save) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', save)
  }, JSON.stringify({ version: 1, elapsedShifts: 2, distanceFromTown: 8, heroes, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await expect(page.locator('.gm-marker[data-token="5"]')).toHaveCSS('opacity', '0.18')
  const setup = page.locator('.league-cast-setup')
  await setup.locator('summary').click()
  await setup.getByRole('combobox', { name: 'Entrega' }).selectOption('remote')
  await expect(setup).toContainText('Linha de visão bloqueada')
  const move = setup.getByRole('button', { name: /Mover para conjurar/ })
  await expect(move).toBeInViewport()
  await move.click()
  await expect(setup.getByRole('combobox', { name: 'Entrega' })).toHaveValue('remote')
  await setup.getByRole('button', { name: 'Preparar Conjuração' }).click()
  await page.getByRole('button', { name: 'Rolar Conjuração' }).click()
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  const rolled = await saved()
  expect(rolled.pending.cast.check).toBeDefined()
  expect(rolled.pending.cast.outcome).toBeDefined()
  await page.reload()
  expect(await saved()).toEqual(rolled)
  await page.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  expect((await saved()).encounter.acted.heroIds).toEqual([1])
})

test('distingue linha de visão e limite por Conjuração da reserva de Mana', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 760 })
  const { battle: { encounter } } = savedCombatFixture()
  const heroes = [{ id: 1, choices: leagueReferenceParty()[4] }]
  encounter.tokens[0].name = 'Cora'
  encounter.tokens[1].x = 7
  encounter.enemies.push({ ...encounter.enemies[0], id: 5, name: 'Arqueiro' })
  encounter.tokens.push({ ...encounter.tokens[1], id: 5, enemyId: 5, name: 'Arqueiro', x: 2, y: 3 })
  const battle = beginLeagueBattle(encounter, heroes, 21)!
  await page.addInitScript((save) => localStorage.setItem('vagabond-ruinous-league', save),
    JSON.stringify({ version: 1, elapsedShifts: 2, distanceFromTown: 8, heroes, battle }))
  await page.goto('/liga-ruinosa/index.html')
  const setup = page.locator('.league-cast-setup')
  await setup.locator('summary').click()
  await setup.getByRole('combobox', { name: 'Entrega' }).selectOption('remote')
  const prepare = setup.getByRole('button', { name: 'Preparar Conjuração' })
  await expect(setup).toContainText('#4 · Linha de visão bloqueada')
  await expect(prepare).toBeDisabled()
  await setup.getByRole('checkbox', { name: 'Sentinela' }).uncheck()
  await expect(setup).toContainText('Selecione pelo menos um alvo')
  await setup.getByRole('checkbox', { name: 'Arqueiro' }).check()
  await setup.getByRole('combobox', { name: 'Modo de Conjuração' }).selectOption('both')
  const dice = setup.getByRole('combobox', { name: 'Dados adicionais' })
  await dice.selectOption('3')
  await expect(setup).toContainText('Limite por Conjuração · 3')
  await expect(prepare).toBeDisabled()
  await dice.selectOption('2')
  await expect(prepare).toBeEnabled()
  await expect(prepare).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('list', { name: 'PV dos heróis' })).toContainText('4 / 4 Mana')
})

test('mantém a câmera ao voltar à exploração com cinco heróis e uma condição', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 700 })
  const heroes = leagueReferenceParty().map((choices, i) => ({ id: i + 1, choices }))
  const caster = heroes[4].choices
  caster.tracking = { ...caster.tracking, fatigue: 1 }
  const party = enterExploration({ version: 1, heroes, elapsedShifts: 2, distanceFromTown: 8 }, readDungeonLayouts(layouts), 12800)!
  const encounter = party.exploration!.rooms.find(room => room.id === party.exploration!.current)!
  const sentry = savedCombatFixture().battle.encounter
  const battle = beginLeagueBattle({ ...encounter, enemies: sentry.enemies,
    tokens: [...encounter.tokens, { ...sentry.tokens[1], id: 100 }] }, heroes, 10492)!
  battle.encounter.enemies[0].hp = 0
  battle.phase = 'victory'
  await page.addInitScript(raw => localStorage.setItem('vagabond-ruinous-league', raw), JSON.stringify({ ...party, battle }))
  await page.goto('/liga-ruinosa/index.html')
  const board = page.locator('.gm-grid canvas[data-engine=three3d][data-battlefield=ready]')
  await expect(board).toBeInViewport()
  const actor = page.locator('.gm-grid [data-facing]').filter({ hasText: 'Bento' })
  const y = (await actor.boundingBox())!.y
  const scene = await board.elementHandle()
  const resume = page.getByRole('button', { name: 'Continuar exploração' })
  await expect(resume).toBeInViewport({ ratio: 1 })
  await resume.click()
  await expect(page.getByText('Área 1', { exact: true }).first()).toBeVisible()
  expect(await board.evaluate((node, previous) => node === previous, scene)).toBe(true)
  expect(Math.abs((await actor.boundingBox())!.y - y)).toBeLessThanOrEqual(1)
})

test('a 360 px o grupo, o alvo e as escolhas de ataque ficam em vista', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  const { battle: { encounter } } = savedCombatFixture()
  const heroes = leagueReferenceParty().map((choices, i) => ({ id: i + 1, choices }))
  encounter.heroIds = heroes.map(({ id }) => id)
  encounter.tokens = [
    { ...encounter.tokens[1], x: 7 },
    ...heroes.map(({ id, choices }, i) => ({ ...encounter.tokens[0], id: 10 + id,
      name: choices.name, heroId: id, y: i })),
  ]
  const battle = beginLeagueBattle(encounter, heroes, 15500)!
  await page.addInitScript((save) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', save)
  }, JSON.stringify({ version: 1, elapsedShifts: 2, distanceFromTown: 8, heroes, battle }))
  await page.goto('/liga-ruinosa/index.html')
  const roster = page.getByRole('list', { name: 'PV dos heróis' })
  for (const { choices } of heroes) {
    await expect(roster.getByRole('button', { name: 'Selecionar ' + choices.name })).toBeInViewport({ ratio: 1 })
  }
  await roster.getByRole('button', { name: 'Selecionar Cora' }).click()
  const setup = page.locator('.league-cast-setup')
  await setup.getByText('Conjurar', { exact: true }).click()
  const delivery = setup.getByRole('combobox', { name: 'Entrega', exact: true })
  await expect(delivery).toHaveValue('remote')
  await expect(setup.getByRole('button', { name: 'Preparar Conjuração' })).toBeEnabled()
  await delivery.selectOption('touch')
  await expect(setup).toContainText('Tente a entrega Remota')
  await expect(setup.getByRole('button', { name: /Mover para conjurar/ })).toBeInViewport()
  await delivery.selectOption('remote')
  const prepare = setup.getByRole('button', { name: 'Preparar Conjuração' })
  await expect(setup.getByText(/Alvo · Sentinela/)).toBeInViewport({ ratio: 1 })
  await expect(setup.getByText(/1d6 · 0 Mana · Dificuldade 8/)).toBeInViewport({ ratio: 1 })
  await expect(prepare).toBeInViewport({ ratio: 1 })
  await prepare.click()
  const pending = page.getByRole('region', { name: 'Conjuração pendente' })
  await expect(pending.getByText(/Alvos · #4 · Sentinela/)).toBeInViewport({ ratio: 1 })
  await expect(pending.getByRole('button', { name: /Usar Sorte · 1 · Vantagem/ })).toBeInViewport({ ratio: 1 })
  await pending.getByRole('button', { name: 'Cancelar Conjuração' }).click()
  await roster.getByRole('button', { name: 'Selecionar Nilo' }).click()
  const actions = page.getByRole('region', { name: 'Ações do herói' })
  const attack = actions.getByRole('button', { name: 'Atacar', exact: true })
  await expect(actions.getByRole('combobox', { name: 'Alvo', exact: true })).toBeInViewport({ ratio: 1 })
  await expect(attack).toBeInViewport({ ratio: 1 })
  await actions.getByRole('checkbox', { name: 'Marcar ao atacar' }).check()
  await attack.click()
  await expect(page.getByRole('button', { name: 'Cancelar ataque' })).toBeInViewport({ ratio: 1 })
  await page.getByRole('button', { name: 'Rolar ataque', exact: true }).click()
  const add = page.getByRole('button', { name: /Somar atributo ao dano/ })
  await expect(add).toBeInViewport({ ratio: 1 })
  await add.click()
  await expect(page.getByRole('button', { name: 'Aplicar resultado' })).toBeInViewport({ ratio: 1 })
})

test('Hunter sees a repeated damage face, then stows the bow for the remaining Move', async ({ page }) => {
  await page.setViewportSize({ width: 1060, height: 720 })
  const save = savedCombatFixture()
  const { encounter } = save.battle
  const heroes = [{ id: 1, choices: leagueReferenceParty()[2] }]
  encounter.tokens[0].name = 'Nilo'
  const battle = beginLeagueBattle(encounter, heroes, 15500)!
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify({ ...save, heroes, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await page.getByRole('button', { name: 'Atacar', exact: true }).click()
  await page.getByRole('button', { name: 'Rolar ataque', exact: true }).click()
  await page.getByRole('button', { name: 'Rerrolar d6 · 1 Sorte' }).click()
  await expect(page.getByText('Nova rolagem · d6 · 5 → 4 · −1 Sorte')).toBeVisible()
  await page.getByRole('button', { name: /Somar atributo ao dano/ }).click()
  for (const [from, to] of [[6, 5], [5, 6], [6, 6]]) {
    await page.getByRole('button', { name: `Rerrolar d6 (${from}) · 1 Sorte` }).click()
    await expect(page.getByText(`Nova rolagem · d6 · ${from} → ${to} · −1 Sorte`)).toBeInViewport()
  }
  await expect(page.getByRole('button', { name: /Rerrolar/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Aplicar resultado' }).click()
  await expect(page.locator('.league-impact-result')).toContainText('−11 PV')
  const stow = page.getByRole('button', { name: 'Guardar Arco Curto · abrir mão do Movimento' })
  await expect(stow).toBeInViewport({ ratio: 1 })
  await stow.click()
  await page.reload()
  const roster = page.getByRole('list', { name: 'PV dos heróis' })
  await expect(roster).toContainText('Sorte 0')
  await expect(roster).toContainText('Movimento 0 m')
  await expect(page.getByRole('combobox', { name: 'Arma', exact: true })).toHaveValue('unarmed')
  await expect(page.getByRole('button', { name: 'Encerrar turno dos heróis' })).toBeInViewport({ ratio: 1 })
})

test('Lethal Precision · two allies share the Mark after reload', async ({ page }) => {
  await page.setViewportSize({ width: 1060, height: 720 })
  const save = savedCombatFixture()
  const members = leagueReferenceParty(4)
  const map = save.battle.encounter
  save.heroes = [members[2], members[4], members[1]].map((choices, i) => ({ id: i + 1, choices }))
  Object.assign(map.tokens[0], { name: 'Nilo', x: 0 })
  map.heroIds = [1, 2, 3]
  map.tokens.push({ id: 5, name: 'Cora', heroId: 2, x: 1, y: 2, kind: 'hero', color: 'green', symbol: 'initials' },
    { id: 6, name: 'Iara', heroId: 3, x: 2, y: 2, kind: 'hero', color: 'green', symbol: 'initials' })
  map.enemies[0].profileId = 'wolf'
  save.battle = beginLeagueBattle(map, save.heroes, 15260)!
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const mark = button('Marcar · abrir mão do Movimento')
  await expect(mark).toBeInViewport({ ratio: 1 })
  await mark.click()
  await page.getByRole('button', { name: 'Selecionar Cora' }).click()
  await page.getByText('Conjurar', { exact: true }).first().click()
  await button('Preparar Conjuração · Ação').click()
  await expect(page.getByText('Precisão letal · +1 se causar dano após Armadura')).toBeInViewport()
  await button('Rolar Conjuração').click()
  await button('Ganhar 1 Sorte').click()
  await page.reload()
  await button('Aplicar Conjuração').click()
  await expect(page.getByText('Dano rolado 6 · Armadura −1 · Precisão letal +1')).toBeInViewport()
  await page.getByRole('button', { name: 'Selecionar Iara' }).click()
  await button('Atacar').click()
  await button('Rolar ataque').click()
  await button('Confirmar ataque').click()
  await button('Aplicar resultado').click()
  await expect(page.getByText('Dano rolado 10 · Precisão letal +1 · 5 além dos PV restantes')).toBeInViewport()
  await page.reload()
  await expect(button('Voltar ao exterior')).toBeVisible()
  await expect(page.getByText('Dano rolado 10 · Precisão letal +1 · 5 além dos PV restantes')).toBeVisible()
})

test('Hunter fires a shortbow across the room with a quiver', async ({ page }) => {
  const { battle: { encounter } } = savedCombatFixture()
  const heroes = [{ id: 1, choices: leagueReferenceParty()[2] }]
  encounter.tokens = encounter.tokens.slice(0, 2)
  encounter.tokens[0].name = 'Nilo'
  encounter.tokens[1].x = 9
  const battle = beginLeagueBattle(encounter, heroes, 15500)!
  await page.addInitScript((save) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', save)
  }, JSON.stringify({ version: 1, elapsedShifts: 2, distanceFromTown: 8, heroes, battle }))
  await page.goto('/liga-ruinosa/index.html')
  const actions = page.getByRole('region', { name: 'Ações do herói' })
  await expect(actions.getByRole('combobox', { name: 'Arma', exact: true })).toHaveValue('shortbow-1')
  await expect(actions.getByRole('combobox', { name: 'Fonte de dano' })).toHaveValue('pierce')
  await expect(actions.getByText('Aljava de flechas')).toBeVisible()
  await actions.getByRole('checkbox', { name: 'Marcar ao atacar' }).check()
  await actions.getByRole('button', { name: 'Atacar', exact: true }).click()
  const attack = page.getByRole('region', { name: 'Ataque pendente' })
  await attack.getByRole('button', { name: 'Rolar ataque', exact: true }).click()
  await page.reload()
  await attack.getByRole('button', { name: 'Somar atributo ao dano' }).click()
  await attack.getByRole('button', { name: 'Aplicar resultado' }).click()
  const result = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
  expect(result.encounter.enemies[0].hp).toBeLessThan(12)
  expect(result.encounter.acted.heroIds).toEqual([1])
})

test('Sorcerer casts Fade and avoids the archer through an offline reload', async ({ page, context }) => {
  const { battle: { encounter } } = savedCombatFixture()
  const heroes = [{ id: 1, choices: leagueReferenceParty()[4] }]
  encounter.tokens[0].name = 'Cora'
  const battle = beginLeagueBattle(encounter, heroes, 15500)!
  await page.addInitScript((save) => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', save)
  }, JSON.stringify({ version: 1, elapsedShifts: 2, distanceFromTown: 8, heroes, battle }))
  await page.goto('/liga-ruinosa/index.html')
  await page.locator('summary').filter({ hasText: 'Conjurar' }).click()
  await page.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('fade')
  await page.getByRole('checkbox', { name: 'Manter Concentração' }).check()
  await page.getByRole('button', { name: 'Preparar Conjuração' }).click()
  await page.getByRole('button', { name: 'Aplicar Conjuração' }).click()
  if (testInstalledLeague) {
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)
    await context.setOffline(true)
  }
  await page.reload()
  await expect(page.getByRole('list', { name: 'PV dos heróis' })).toContainText('Invisível')
  await page.getByRole('button', { name: 'Encerrar turno dos heróis' }).click()
  await expect(page.getByText('Rodada 2 · Turno dos heróis')).toBeVisible()
  await expect(page.getByRole('list', { name: 'PV dos heróis' })).toContainText('Invisível')
})

for (const wall of [true, false]) {
  test(`Hunter sees why the shot is unavailable with ${wall ? 'a wall' : 'no ammunition'}`, async ({ page }) => {
    const { battle: { encounter } } = savedCombatFixture()
    const choices = leagueReferenceParty()[2]
    if (!wall) choices.purchases = choices.purchases?.filter(({ id }) => id !== 'quiver')
    const heroes = [{ id: 1, choices }]
    encounter.tokens[0].name = 'Nilo'
    encounter.tokens[1].x = wall ? 8 : 3
    if (wall) {
      encounter.enemies.push({ ...encounter.enemies[0], id: 5, name: 'Batedor' })
      encounter.tokens.push({ ...encounter.tokens[1], id: 5, enemyId: 5, name: 'Batedor', x: 1, y: 4 })
    }
    const battle = beginLeagueBattle(encounter, heroes, 15500)!
    await page.addInitScript((save) => localStorage.setItem('vagabond-ruinous-league', save),
      JSON.stringify({ version: 1, elapsedShifts: 2, distanceFromTown: 8, heroes, battle }))
    await page.goto('/liga-ruinosa/index.html')
    const actions = page.getByRole('region', { name: 'Ações do herói' })
    if (wall) {
      const target = actions.getByRole('combobox', { name: 'Alvo', exact: true })
      await expect(target).toHaveValue('5')
      await expect(actions.getByRole('button', { name: 'Atacar', exact: true })).toBeEnabled()
      await target.selectOption(String(encounter.enemies[0].id))
    }
    await expect(actions.getByRole('button', { name: 'Atacar', exact: true })).toBeDisabled()
    await expect(actions).toContainText(wall ? 'Linha de visão bloqueada' : 'Sem munição compatível na carga.')
    if (wall) {
      await actions.getByRole('button', { name: 'Mirar #5 · Batedor' }).click()
      await expect(actions.getByRole('combobox', { name: 'Alvo', exact: true })).toHaveValue('5')
      await expect(actions.getByRole('button', { name: 'Atacar', exact: true })).toBeEnabled()
    }
  })
}

for (const thrown of [true, false]) {
  test(`Dual wielding resolves two ${thrown ? 'thrown daggers' : 'light crossbows'} with one Action offline`, async ({ page, context }) => {
    const { battle: { encounter } } = savedCombatFixture()
    const item = thrown ? 'dagger' : 'light-crossbow'
    const choices = leagueReferenceParty()[thrown ? 1 : 2]
    choices.armor = ''
    choices.purchases = [{ id: item, quantity: 2 }, ...thrown ? [] : [{ id: 'bolt', quantity: 2 }]]
    choices.weapons = [{ item, copy: 1, grip: '1h', hand: 'left' }, { item, copy: 2, grip: '1h', hand: 'right' }]
    const heroes = [{ id: 1, choices }]
    encounter.tokens[0].name = choices.name
    encounter.tokens[1].x = 3
    expect(deriveCharacter(choices).ready).toBe(true)
    encounter.enemies[0].hp = encounter.enemies[0].maxHp = 40
    const battle = beginLeagueBattle(encounter, heroes, 1)!
    await page.addInitScript((save) => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', save)
    }, JSON.stringify({ version: 1, elapsedShifts: 2, distanceFromTown: 8, heroes, battle }))
    await page.goto('/liga-ruinosa/index.html')
    const actions = page.getByRole('region', { name: 'Ações do herói' })
    const select = actions.getByRole('combobox', { name: 'Arma', exact: true })
    const attack = page.getByRole('region', { name: 'Ataque pendente' })
    const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle)
    for (const copy of [1, 2]) {
      if (thrown) await select.selectOption('dagger-1:throw')
      else await expect(select).toHaveValue(`light-crossbow-${copy}`)
      await actions.getByRole('button', { name: thrown ? 'Arremessar' : 'Atacar', exact: true }).click()
      await attack.getByRole('button', { name: 'Rolar ataque', exact: true }).click()
      if (copy === 2) {
        if (testInstalledLeague) {
          await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)
          await context.setOffline(true)
        }
        const rolled = await stored()
        await page.reload()
        expect(await stored()).toEqual(rolled)
      }
      await expect(attack.getByText(/Dificuldade.*(Acerto|Erro|Crítico)/)).toBeVisible()
      const miss = await attack.getByText('Erro', { exact: true }).isVisible()
      await attack.getByRole('button', { name: /Confirmar ataque|Ganhar 1 Sorte/ }).click()
      if (miss) {
        expect((await stored()).lastAttack.strike.hit).toBe(false)
        await expect(attack.getByRole('button', { name: 'Aplicar resultado' })).toHaveCount(0)
      } else {
        await attack.getByRole('button', { name: 'Aplicar resultado' }).click()
        expect((await stored()).lastAttack.strike.hit).toBe(true)
      }
      if (copy === 1) await expect(actions).toContainText('Segunda arma')
    }
    const result = await stored()
    expect(result.encounter.acted.heroIds).toEqual([1])
    expect(result.secondWeapons).toBeUndefined()
    if (thrown) expect(result.thrownWeapons).toHaveLength(2)
    else await expect(actions).toContainText('Ação já usada.')
    await expect(actions.getByRole('button', { name: 'Atacar', exact: true })).toBeDisabled()
  })
}

test('League diorama keeps the party, hides private markers and works offline in either projection', async ({ page, context }, info) => {
  const save = savedCombatFixture()
  await page.addInitScript((data) => localStorage.setItem('vagabond-ruinous-league', data), JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  if (testInstalledLeague) {
    await waitForLeagueWorker(page, 30_000)
    await context.setOffline(true)
    await page.reload()
  }
  const map=page.locator('.gm-map-panel')
  const grid=map.locator('.gm-grid')
  await expect(grid).toHaveAttribute('data-diorama','true')
  const stage = grid.locator('canvas[data-battlefield=ready]')
  await expect(stage).toHaveAttribute('data-board','diorama')
  for (const kind of ['hero','enemy']) {
    const actor = grid.locator(`[data-kind=${kind}][data-world-actor]`)
    await expect(actor).toBeVisible()
    await expect(stage).toHaveAttribute('data-actor-ids',new RegExp(`(^|,)${await actor.getAttribute('data-token')}(,|$)`))
  }
  await expect(stage).not.toHaveAttribute('data-actor-ids',/(^|,)4(,|$)/)
  await expect(grid.locator('[data-token="4"]')).toHaveCount(0)
  await expect(map.locator('.gm-map-navigation')).toHaveCount(0)
  await expect(map.getByRole('button',{name:'Inspecionar mapa'})).toHaveCount(0)
  const bright = await stage.screenshot()
  await map.getByLabel('Luz ambiente').selectOption('dark')
  await expect(stage).toHaveAttribute('data-ambient','dark')
  await expect.poll(async () => (await stage.screenshot()).equals(bright)).toBe(false)
  await map.screenshot({path:info.outputPath('league-dark.png')})
  await map.getByRole('button',{name:'Tática',exact:true}).click()
  await expect(stage).toHaveAttribute('data-board','flat')
  await expect(grid).not.toHaveAttribute('data-diorama','true')
  await map.getByRole('button',{name:'Diorama',exact:true}).click()
  await expect(grid).toHaveAttribute('data-diorama','true')
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('vagabond-ruinous-league')!).battle.encounter.tokens)).toEqual(save.battle.encounter.tokens)
})

test('grupo entra na sala sem cobrir a porta nem o mercador', async ({ page }, info) => {
  const save = savedProceduralWaresExploration(5440)
  const room = save.exploration!.rooms[0]
  save.heroes[0].choices.name = room.tokens[0].name = 'Lyria Laurewind'
  save.heroes.push({ id: 2, choices: { ...advancedPlayClass('rogue', 1), name: 'Luna Laurewind' } })
  room.heroIds.push(2)
  room.tokens.push({ ...room.tokens[0], id: 3, heroId: 2, x: 1, y: 2, name: 'Luna Laurewind' })
  await page.setViewportSize({ width: 1460, height: 950 })
  await page.addInitScript((data) => localStorage.setItem('vagabond-ruinous-league', data), JSON.stringify(save))
  await page.goto('/liga-ruinosa/index.html')
  const grid = page.locator('.gm-grid')
  await grid.getByRole('button', { name: /Porta de ferro/ }).click()
  await page.getByRole('button', { name: 'Atravessar porta' }).click()
  const merchant = grid.getByRole('button', { name: /Mercador/ })
  await expect(merchant).toHaveAttribute('data-world-actor','true')
  await expect(grid.locator('canvas[data-battlefield=ready]')).toHaveAttribute('data-actor-ids',new RegExp(`(^|,)${await merchant.getAttribute('data-token')}(,|$)`))
  const actors = grid.locator('.gm-marker[data-kind=hero]')
  await expect(actors).toHaveCount(2)
  expect(await actors.evaluateAll((nodes) => nodes.every((el) => Number(el.getAttribute('data-x')) > 0))).toBe(true)
  await page.mouse.move(0, 0)
  await page.locator('.gm-map-panel').screenshot({ path: info.outputPath('party-entry.png'), animations: 'disabled' })
})

test('alternar herói mantém um único Imbuir e permite arremessar azagaia', async ({ page }, info) => {
  const {
    battle: { encounter },
  } = savedCombatFixture()
  const heroes = [1, 2].map((id) => ({
    id,
    choices: {
      ...advancedPlayClass('revelator', 1),
      name: id === 1 ? 'Lia' : 'Lu',
      purchases: [
        { id: 'dagger', quantity: 1 },
        { id: 'javelin', quantity: 1 },
      ],
      weapons: [{ item: 'dagger', copy: 1, grip: '1h' as const }],
    },
  }))
  encounter.heroIds.push(2)
  encounter.tokens.push({ ...encounter.tokens[0], id: 5, heroId: 2, y: 3, name: 'Lu' })
  encounter.tokens[1].x = 3
  encounter.enemies[0].hp = 6
  const battle = beginLeagueBattle(encounter, heroes, 21)!
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.addInitScript(
    (data) => localStorage.setItem('vagabond-ruinous-league', data),
    JSON.stringify({ version: 1, elapsedShifts: 2, distanceFromTown: 8, heroes, battle }),
  )
  await page.goto('/liga-ruinosa/index.html')
  const actions = page.getByRole('region', { name: 'Ações do herói' })
  for (const id of ['2', '1', '2', '1']) {
    await actions.getByRole('combobox', { name: 'Herói', exact: true }).selectOption(id)
    await expect(page.locator('.league-imbue-setup')).toHaveCount(1)
  }
  await actions.getByRole('button', { name: /Mirar arremesso.*Azagaia/ }).click()
  const bar = page.locator('.gm-marker-health[data-estimate]')
  await expect(bar).toBeVisible()
  expect(
    await bar.evaluate((el) => el.getBoundingClientRect().top >= el.closest('button')!.getBoundingClientRect().bottom),
  ).toBe(true)
  expect(
    await bar.evaluate((el) => el.firstElementChild!.getBoundingClientRect().width / el.getBoundingClientRect().width),
  ).toBeCloseTo(0.5, 1)
  await page.locator('.gm-map-panel').screenshot({ path: info.outputPath('life-bar.png'), animations: 'disabled' })
  await actions.getByRole('button', { name: 'Arremessar', exact: true }).click()
  await expect(page.getByRole('region', { name: 'Ataque pendente' })).toBeVisible()
})

for (const where of ['room', 'combat', 'road'] as const) {
  test(`petrificação contínua · ${where} · conserva ações, tempo e maldição no retorno offline`, async ({ page }) => {
    const party = stoneParty(where)
    if (where === 'road') {
      party.heroes[0].choices = { ...advancedPlayClass('vanguard', 1), name: 'Nara' }
      party.road = { random: 10492, weather: {} }
    }
    if (where === 'room') party.exploration!.progress = 35
    if (where !== 'combat') await page.setViewportSize({ width: 360, height: 780 })
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify(party))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    if (where === 'road') {
      await page.getByRole('button', { name: 'Voltar a Llerirell' }).click()
      await selectChoice(page.getByRole('combobox', { name: 'Ritmo' }), 'fast')
      await page.getByRole('button', { name: 'Viajar por uma Jornada' }).click()
      await expect(page.getByRole('heading', { name: 'Llerirell', exact: true })).toBeVisible()
      await page.reload()
      await expect(page.getByText('Lia · Petrificação')).toBeVisible()
      await expect(page.getByRole('button', { name: 'Rumo às ruínas' })).toBeDisabled()
      return
    }
    if (where === 'room') {
      await page.getByRole('button', { name: /Encarnar · Toque · 0 Mana · 1 Cena/ }).click()
      const warning = page.getByRole('dialog', { name: 'Último segmento' })
      await expect(warning).toContainText('35/36')
      await warning.getByRole('button', { name: 'Cancelar' }).click()
    }
    const needle = page.getByRole('button', { name: /−1 Agulha dourada/ })
    await needle.click()
    await expect(page.getByText(/Petrificação desfeita · Lia/)).toBeVisible()
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Galeria baixa' })).toBeVisible()
    await expect(needle).toHaveCount(0)
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
    expect(saved.heroes[1].stoneCurse).toBeUndefined()
    expect(saved.heroes[1].choices.tracking.conditions).toEqual([])
    if (where === 'combat') {
      expect(saved.battle.encounter.acted.heroIds).toEqual([1])
      await page.getByRole('button', { name: 'Selecionar Lia', exact: true }).click()
      await page.getByRole('button', { name: /Aproximar de #1/ }).click()
      await expect(page.getByRole('button', { name: 'Atacar', exact: true })).toBeEnabled()
    } else expect(saved.exploration).toMatchObject({ scenes: 0, progress: 35 })
  })
}

for (const where of ['room', 'road', 'empty'] as const) {
  test(`expedição sem viajantes · ${where} · retoma o mundo sem excluir a partida offline`, async ({ page }) => {
    const party = stoneParty(where === 'room' ? 'room' : 'road')
    party.heroes[0].choices.tracking!.hp = 0
    party.heroes[0].fallen = true
    if (where === 'room') {
      party.heroes[0].dungeonDeathDawn = 4
      party.exploration!.progress = 28
    } else party.heroes = where === 'empty' ? [] : [party.heroes[0]]
    await page.setViewportSize({ width: where === 'room' ? 1060 : 360, height: 720 })
    await page.addInitScript(initial => {
      if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', initial)
    }, JSON.stringify(party))
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const start = page.getByRole('button', { name: where === 'room' ? 'Aguardar o desabamento' : 'Formar outro grupo' })
    await start.click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Cancelar' }).click()
    await page.reload()
    await start.click()
    if (where === 'room') {
      await dialog.getByRole('button', { name: 'Prosseguir e desabar' }).click()
      await expect(page.getByText('Petrificação do grupo · 28 → 36/36')).toBeVisible()
      await page.reload()
      await page.getByRole('button', { name: 'Avançar até o amanhecer' }).click()
      await expect(page.getByText('Lia · Petrificação')).toBeVisible()
      await page.getByRole('button', { name: /Nara · Encarnar · Toque/ }).click()
      await expect(page.getByRole('button', { name: 'Rumo às ruínas' })).toBeEnabled()
    } else {
      if (where === 'road') await expect(dialog).toContainText('Nara · 15 XP')
      await dialog.getByRole('button', { name: 'Encerrar expedição' }).click()
      await page.reload()
      await expect(page.getByRole('button', { name: 'Revisar grupo pronto' })).toBeVisible()
    }
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
    expect(saved.distanceFromTown).toBe(0)
    expect(saved.exploration.rooms).toHaveLength(2)
    expect(saved.heroes).toHaveLength(where === 'room' ? 2 : 0)
  })
}

test('Em alta · fabricação e viagem consecutivas conservam a Sorte', async ({ page }) => {
  const base = advancedPlayClass('vanguard', 2)
  const choices = { ...base, heroClass: 'merchant', name: 'Zeca', trainings: { 0: 'detect', 1: 'brawl' },
    tracking: { ...base.tracking, inventory: [{ id: 'longsword', quantity: 1 }, { id: 'rations', quantity: 4 },
      { id: 'blacksmithing-tools', quantity: 1 }, { id: 'materials', quantity: 2 }] } }
  await page.addInitScript(raw => {
    if (!localStorage.getItem('vagabond-ruinous-league')) localStorage.setItem('vagabond-ruinous-league', raw)
  }, JSON.stringify({ version: 1, elapsedShifts: 2, distanceFromTown: 0, road: { weather: {}, random: 10492 }, heroes: [{ id: 1, choices }] }))
  await page.goto('/liga-ruinosa/index.html')
  await disconnectInstalledLeague(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const panel = page.getByRole('dialog')
  await button('Fabricar').click()
  const item = panel.getByRole('combobox', { name: 'Item' })
  await item.press('ArrowDown')
  await item.fill('Garrafa de Vidro')
  await page.getByRole('option', { name: 'Garrafa de Vidro', exact: true }).click()
  await panel.getByLabel('Quantidade').fill('11')
  await expect(panel).toContainText('Carga atual 8/17. Sem espaço')
  await expect(panel.getByRole('button', { name: 'Fabricar', exact: true })).toBeDisabled()
  await panel.getByLabel('Quantidade').fill('1')
  await expect(panel).toContainText('Zeca · Carga 8 → 8/17 · Em alta · +1 Sorte')
  await panel.getByRole('button', { name: 'Fabricar', exact: true }).click()
  await expect(page.getByText('Fabricou · Garrafa de Vidro ×1 · Em alta · +1 Sorte')).toBeVisible()
  const stats = page.locator('.league-hero-resources')
  await expect(stats).toContainText('5 (base 4)')
  await button('Rumo às ruínas').click()
  await expect(panel).toContainText('Zeca · Em alta · +1 Sorte')
  await button('Cancelar').click()
  await expect(stats).toContainText('5 (base 4)')
  await button('Rumo às ruínas').click()
  await button('Viajar por uma Jornada').click()
  await expect(stats).toContainText('6 (base 4)')
  await expect(page.getByText(/Fabricou · Garrafa/)).toHaveCount(0)
  await page.reload()
  await expect(stats).toContainText('6 (base 4)')
  await expect(page.getByText('Faltam 2 km até as ruínas.')).toBeVisible()
})

test.describe('Preparação em Llerirell', () => {
  test.use({ hasTouch: true })
  test('acompanha o herói por toque e teclado sem gastar recursos nem criar outra cópia', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto('/liga-ruinosa/index.html')
    await disconnectInstalledLeague(page)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await button('Revisar grupo pronto').tap()
    await button('Preparar em Llerirell · 5').tap()
    const saved = () => page.evaluate(() => localStorage.getItem('vagabond-ruinous-league'))
    const initial = await saved()
    for (const name of ['Bento', 'Iara', 'Nilo', 'Lia', 'Cora']) {
      await expect(button('Preparar ' + name)).toBeInViewport({ ratio: 1 })
    }
    await button('Preparar Cora').tap()
    const shop = button('Comprar suprimentos para Cora')
    await expect(shop).toBeInViewport({ ratio: 1 })
    await shop.tap()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByRole('combobox', { name: 'Quem compra e carrega?' })).toHaveValue('5')
    await dialog.getByRole('combobox', { name: 'Quem compra e carrega?' }).selectOption('2')
    await button('Concluir').tap()
    await expect(button('Preparar Cora')).toHaveAttribute('aria-pressed', 'true')
    await expect(shop).toBeFocused()
    await page.setViewportSize({ width: 1366, height: 768 })
    await expect(shop).toBeInViewport({ ratio: 1 })
    await button('Preparar Lia').press('Enter')
    await expect(page.getByRole('heading', { name: 'Lia', exact: true })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(button('Comprar suprimentos para Lia')).toBeFocused()
    await expect(button('Comprar suprimentos para Lia')).toBeInViewport()
    expect(await saved()).toBe(initial)
    await expect(button('Rumo às ruínas')).toBeInViewport()
  })
})
