import { describe, expect, it } from 'vitest'
import { confirmAdvance } from '@vagabond/domain/advance'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { planHex } from '@vagabond/domain/hex'
import { planCustomInventoryChange, planInventoryChange, planTransfiguration } from '@vagabond/domain/sheet-inventory'
import { currentResources, migrateLegacyTracking, modifierTotal, planSheetRecovery, readSheetTracking } from '@vagabond/domain/sheet-tracking'
import { advancedPlayClass } from './fixtures/class-play'
import { buyer } from './fixtures/purchases'

describe('Ficha manual · Alpha 4', () => {
  it('respeita o limite da Maldição e só transfere efeitos anteriores a partir do nível 4', () => {
    const hero = deriveCharacter({ ...advancedPlayClass('wizard', 1), heroClass: 'witch' })
    const first = planHex(hero, undefined, ' Sentinela ', { spellId: 'sleep', delivery: 'remote' })
    expect(first.hex).toEqual({ target: 'Sentinela', effects: [{ spellId: 'sleep', delivery: 'remote' }] })
    expect(planHex(hero, first.hex, 'sentinela', { spellId: 'light' })).toEqual({ error: 'full' })
    expect(planHex(hero, first.hex, 'Guarda', { spellId: 'light' }).hex?.effects).toEqual([{ spellId: 'light' }])
    const levelFour = { ...hero, level: 4 }
    const transferred = planHex(levelFour, first.hex, 'Guarda', { spellId: 'light' })
    expect(transferred.hex).toEqual({ target: 'Guarda', effects: [{ spellId: 'sleep', delivery: 'remote' }, { spellId: 'light' }] })
    expect(planHex(levelFour, transferred.hex, 'Guarda', { spellId: 'burn' })).toEqual({ error: 'full' })
    expect(planHex({ ...levelFour, level: 8 }, transferred.hex, 'Guarda', { spellId: 'burn' }).hex?.effects).toHaveLength(3)
  })

  it('aplica Fúria às armas do bárbaro e só reduz dano com armadura leve ou nenhuma', () => {
    const hero = advancedPlayClass('barbarian', 8)
    const state: Decisions = {
      ...hero, purchases: [{ id: 'dagger', quantity: 2 }, { id: 'medium-armor', quantity: 1 }, { id: 'light-armor', quantity: 1 }],
      weapons: [{ item: 'dagger', copy: 1, grip: '1h' }],
      tracking: { ...hero.tracking, conditions: [{ id: 'berserk', note: '' }] },
    }
    const raging = deriveCharacter(state).gear
    expect(raging.attacks.find(({ id }) => id === 'dagger-1')).toMatchObject({
      damage: 'd6! + 2', mechanics: { damage: { bonusPerDie: 2, exploding: true } },
    })
    expect(raging.throwableAttacks.find(({ id }) => id === 'dagger-2')?.damage).toBe('d6! + 2')
    expect(raging.attacks.find(({ id }) => id === 'unarmed')?.damage).toBe(
      deriveCharacter({ ...state, tracking: {} }).gear.attacks.find(({ id }) => id === 'unarmed')?.damage,
    )
    expect(raging.rageDamageReduction).toBe(1)
    expect(deriveCharacter({ ...state, armor: 'light-armor' }).gear.rageDamageReduction).toBe(1)
    expect(deriveCharacter({ ...state, armor: 'medium-armor' }).gear.rageDamageReduction).toBe(0)
    expect(deriveCharacter({ ...state, heroClass: 'vanguard' }).gear.attacks.find(({ id }) => id === 'dagger-1')?.damage).toBe('d4')
  })

  it('em não conjuradores, o Descanso recupera PV ou reduz Fadiga se já estavam completos', () => {
    const sheet = deriveCharacter(buyer)
    const tracking = { hp: 2, luck: 1, fatigue: 2, currency: 45 }
    const rested = planSheetRecovery(sheet, tracking, 'rest')
    expect(rested).toMatchObject({ hp: 4, luck: 4, fatigue: 2, currency: 45 })
    expect(rested?.mana).toBeUndefined()
    expect(planSheetRecovery(sheet, rested, 'rest')).toMatchObject({ hp: 4, fatigue: 1 })
  })

  it('mantém PV, Fadiga, Sorte e moedas independentes e aplica só os valores informados', () => {
    const sheet = deriveCharacter(buyer)
    expect(currentResources(sheet)).toMatchObject({ hp: 4, maxHp: 4, mana: null, luck: 4, fatigue: 0 })
    const tracking = { hp: 2, hpMaxOffset: -1, luck: 10, fatigue: 5, currency: 0 }
    const recorded = deriveCharacter({ ...buyer, tracking })
    expect(currentResources(recorded, tracking)).toMatchObject({
      hp: 2, maxHp: 3, luck: 10, fatigue: 5, currency: 0,
    })
    expect(recorded.gear.occupied).toBe(sheet.gear.occupied! + 5)
    expect(currentResources(recorded, { ...tracking, fatigue: 0 })).toMatchObject({ hp: 2, maxHp: 3, luck: 10 })
  })

  it('conserva os recursos manuais quando a progressão altera os máximos', () => {
    const state: Decisions = {
      ...buyer,
      progress: { method: 'quick', xp: 5, milestones: 0 },
      tracking: { hp: 2, hpMaxOffset: -1, fatigue: 1, currency: 9, luck: 7 },
    }
    const advanced = confirmAdvance(state, 2, { stat: 'might' })
    expect(deriveCharacter(advanced).level).toBe(2)
    expect(currentResources(deriveCharacter(advanced), advanced.tracking)).toMatchObject({
      hp: 2, maxHp: 9, fatigue: 1, currency: 9, luck: 7,
    })
  })

  it('migra os recursos, o inventário e as anotações úteis de um rascunho anterior', () => {
    const tracking = migrateLegacyTracking({
      hp: 2, mana: 1, luck: 5, fatigue: 3, conditions: ['burning'], rounds: 81,
      effects: [{ id: 'frightened', source: 'Caverna', duration: { kind: 'countdown', sides: 6 } }],
      wizard: { learned: ['sleep', 'burn', 'sleep'] }, focuses: ['ward'], studyDice: [1, 0, 0, 2],
      gunslinger: { deadeye: 2 }, sorcery: { spentHp: 1, burst: 2 },
      moxie: { sides: 4, cause: 'damage' },
      preparedSpells: { entries: [{ delivery: 'imbue', spell: 'burn', label: 'Longa', duration: 'nimbus' }] },
      supplies: { rations: { usedStarting: 2, received: 3, usedReceived: 1 } },
      alchemy: { materialSpent: { materials: 7_000 } },
    })
    expect(tracking).toMatchObject({
      hp: 2, mana: 1, luck: 5, fatigue: 3, hpMaxOffset: -1,
      conditions: [{ id: 'burning', note: '' }, { id: 'frightened', note: 'Caverna · Cd6' }],
      concentration: ['ward'], temporarySpells: ['sleep', 'burn'],
      counters: { study: 3, deadeye: 2 },
      details: { 'imbued-spell': 'burn', moxie: 'Cd4' },
      preparations: [{ delivery: 'imbue', spell: 'burn', note: 'Longa' }],
      inventory: [{ id: 'rations', quantity: 0 }, { id: 'materials', quantity: 0, materialSpent: 7_000 }],
    })
    expect(tracking).not.toHaveProperty('rounds')
    expect(modifierTotal(tracking, 'cast-max')).toBe(2)
    expect(readSheetTracking(JSON.parse(JSON.stringify(tracking)))).toEqual(JSON.parse(JSON.stringify(tracking)))
  })

  it('recupera entradas válidas de um registro parcialmente inválido', () => {
    expect(readSheetTracking({
      hp: 0, mana: -1, fatigue: 6, currency: Number.MAX_SAFE_INTEGER + 1,
      conditions: [{ id: 'dazed', note: 'Ritual' }, { id: 'unknown', note: 12 }],
      modifiers: [{ kind: 'speed', amount: -5, note: 'Barro' }, { kind: 'armor', amount: Infinity }],
    })).toEqual({
      hp: 0, conditions: [{ id: 'dazed', note: 'Ritual' }], modifiers: [{ kind: 'speed', amount: -5, note: 'Barro' }],
    })
  })

  it('copia o máximo já resolvido de uma ficha antiga com 5 Fadiga', () => {
    const tracking = migrateLegacyTracking({ hp: 0, fatigue: 5 }, 4)
    expect(currentResources(deriveCharacter(buyer), tracking)).toMatchObject({ hp: 0, maxHp: 0, fatigue: 5 })
    expect(currentResources(deriveCharacter(buyer), { ...tracking, fatigue: 4 })).toMatchObject({ hp: 0, maxHp: 0, fatigue: 4 })
  })

  it('registra equipamento, altera a carga e retira o item das mãos se deixar de estar disponível', () => {
    const state: Decisions = { ...buyer, purchases: [{ id: 'dagger', quantity: 2 }],
      weapons: [{ item: 'dagger', copy: 2, grip: '1h' }], tracking: { hp: 1, currency: 20 } }
    const original = deriveCharacter(state)
    const edit = planInventoryChange(state, original, { id: 'dagger', quantity: 2, carried: 1 })
    expect(edit.patch).toBeDefined()
    const stored = { ...state, ...edit.patch }
    const sheet = deriveCharacter(stored)
    expect(sheet.gear.lines.find(({ key }) => key === 'dagger')).toMatchObject({ quantity: 2, carried: 1, startingQuantity: 2 })
    expect(sheet.gear.equipped).toEqual([])
    expect(sheet.gear.balance).toBe(original.gear.balance)
    expect(currentResources(sheet, stored.tracking)).toMatchObject({ hp: 1, currency: 20 })
    expect(planInventoryChange(stored, sheet, { id: 'dagger', quantity: 100, carried: 100 })).toEqual({ error: 'capacity' })
    expect(planInventoryChange(stored, sheet, { id: 'dagger', quantity: 100, carried: 1 }).patch).toBeDefined()
  })

  it('preserva lotes parcialmente gastos e conta só os espaços dos lotes restantes', () => {
    const starting = { ...buyer, purchases: [{ id: 'materials', quantity: 2 }] }
    const result = planInventoryChange(starting, deriveCharacter(starting), {
      id: 'materials', quantity: 1, carried: 1, remainingValue: 3_000,
    })

    expect(result.patch).toBeDefined()
    const updated = deriveCharacter({ ...starting, ...result.patch })
    expect(updated.gear.lines.find(({ key }) => key === 'materials')).toMatchObject({
      startingQuantity: 2, quantity: 1, carried: 1, materialsRemaining: 3_000, carriedMaterials: 3_000,
    })
  })

  it('transfigura uma fórmula conhecida com material de dois lotes carregados, sem mexer em moedas ou no depósito', () => {
    const hero = advancedPlayClass('alchemist', 1)
    const state: Decisions = {
      ...hero, stored: { 'materials:300': 1 }, rulings: { 'slots-materials:300': '1', 'slots-materials:400': '1' },
      tracking: { ...hero.tracking, currency: 700, inventory: [
        { id: 'materials', materialValue: 300, quantity: 2 },
        { id: 'materials', materialValue: 400, quantity: 1 },
        { id: 'acid-basic', quantity: 1 },
      ] },
    }
    const sheet = deriveCharacter(state)
    expect(planTransfiguration(state, sheet, 'antitoxin')).toEqual({ error: 'invalid' })
    const result = planTransfiguration(state, sheet, 'acid-basic')
    if (result.error) throw new Error(result.error)
    const crafted = { ...state, ...result.patch }
    const updated = deriveCharacter(crafted)
    expect(crafted.tracking?.currency).toBe(700)
    expect(updated.gear.lines.filter(({ item }) => item.id === 'materials')).toEqual(expect.arrayContaining([
      expect.objectContaining({ materialValue: 300, quantity: 1, carriedMaterials: 0, materialsRemaining: 300 }),
      expect.objectContaining({ materialValue: 400, quantity: 1, carriedMaterials: 200 }),
    ]))
    expect(updated.gear.lines.find(({ item }) => item.id === 'acid-basic')).toMatchObject({ quantity: 2, carried: 2 })
    expect(planTransfiguration(crafted, updated, 'acid-basic')).toEqual({ error: 'materials' })
  })

  it.each([[6, 'd6!', '5 ou 6'], [10, 'd8!', '7 ou 8']] as const)(
    'p. 51 usa o dado e a faixa de explosão de Campeão no nível %i',
    (level, damage, threshold) => {
      const sheet = deriveCharacter(advancedPlayClass('pugilist', level))
      expect(sheet.ready).toBe(true)
      const unarmed = sheet.gear.attacks.find(({ id }) => id === 'unarmed')!
      expect(unarmed.damage).toBe(damage)
      expect(unarmed.notes.find(({ id }) => id === 'title-holder')?.pt).toContain(threshold)
    },
  )

  it('p. 74 conta os itens da mesa por lote ou unidade e conserva saldo e chaves', () => {
    let state: Decisions = { ...buyer, tracking: { currency: 34 } }
    const base = deriveCharacter(state).gear.occupied!
    const bead = { name: 'Selo de bronze', quantity: 11, carried: 11, slots: 0, note: 'Marca de Windara' }
    const result = planCustomInventoryChange(state, deriveCharacter(state), bead)
    expect(result.patch).toBeDefined()
    state = { ...state, ...result.patch }
    let sheet = deriveCharacter(state)
    expect(sheet.gear.customItems).toEqual([{ ...bead, id: 1, occupancy: 2 }])
    expect(sheet.gear.occupied).toBe(base + 2)
    expect(currentResources(sheet, state.tracking).currency).toBe(34)

    const large = { name: 'Estátua rachada', quantity: 3, carried: 3, slots: 5, note: '' }
    expect(planCustomInventoryChange(state, sheet, large)).toEqual({ error: 'capacity' })
    state = { ...state, ...planCustomInventoryChange(state, sheet, { ...large, carried: 0 }).patch }
    sheet = deriveCharacter(state)
    expect(sheet.gear.occupied).toBe(base + 2)
    expect(sheet.gear.customItems.map(({ id }) => id)).toEqual([1, 2])

    state = { ...state, ...planCustomInventoryChange(state, sheet, { ...bead, id: 1, quantity: 0, carried: 0 }).patch }
    sheet = deriveCharacter(state)
    expect(sheet.gear.occupied).toBe(base)
    expect(sheet.gear.customItems.map(({ id }) => id)).toEqual([2])
    expect(planCustomInventoryChange(state, sheet, bead).patch?.tracking?.customInventory?.map(({ id }) => id)).toEqual([2, 3])
  })

  it('recupera notas por item e registros da mesa válidos com identificadores estáveis', () => {
    const entry = { id: 8, name: 'Véu de âmbar', quantity: 2, carried: 1, slots: 1, note: 'Vinculado' }
    expect(readSheetTracking({
      gearNotes: { 'dagger@silver': 'Vinculado à personagem', 'materials:500': 'Reagente raro', 'invalid{': 'ignored' },
      customInventory: [entry, { ...entry, name: 'duplicate' }, { ...entry, id: 9, carried: 3 }],
      nextCustomItemId: 13,
    })).toEqual({
      gearNotes: { 'dagger@silver': 'Vinculado à personagem', 'materials:500': 'Reagente raro' },
      customInventory: [entry], nextCustomItemId: 13,
    })
  })
})
