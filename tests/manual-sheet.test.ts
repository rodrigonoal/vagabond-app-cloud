import { describe, expect, it } from 'vitest'
import { confirmAdvance } from '@vagabond/domain/advance'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { planHex } from '@vagabond/domain/hex'
import { planRaisedGroup, raiseSpell, recordRaisedGroup, summonFocus } from '@vagabond/domain/play-creatures'
import { planCustomInventoryChange, planInventoryChange, planInventoryPurchase, planMerchantTransmutation, planTransfiguration, transmutationValue } from '@vagabond/domain/sheet-inventory'
import { addSheetConditions, currentResources, endLocalSpell, migrateLegacyTracking, modifierTotal, planSheetRecovery, readSheetTracking, sheetConditionEffects, trackConcentration } from '@vagabond/domain/sheet-tracking'
import { advancedPlayClass } from './fixtures/class-play'
import { buyer } from './fixtures/purchases'

describe('Ficha manual · Alpha 4', () => {
  it('descarta um layout incompleto ou duplicado sem apagar recursos ou o outro layout válido', () => {
    const wide = [
      ['resources', 'attacks', 'inventory'],
      ['speeds', 'saves', 'skills', 'attributes', 'conditions'],
      ['hex', 'wild-shape', 'spells', 'focus', 'formulas', 'virtuoso', 'traits'],
    ]
    expect(readSheetTracking({ hp: 3, playLayout: { wide, compact: [['resources'], ['resources']] } }))
      .toEqual({ hp: 3, playLayout: { wide: [
        ['resources', 'attacks', 'creatures', 'inventory'], wide[1],
        ['hex', 'wild-shape', 'spells', 'focus', 'formulas', 'virtuoso', 'hunter-mark', 'traits'],
      ] } })
  })

  it('aplica o orçamento de DV aos corpos e só permite a variante explosiva com a Habilidade', () => {
    const hero = advancedPlayClass('wizard', 3)
    const bodies = [{ id: 'corpo-1', bodyId: 'wolf', name: '', explosive: true }, { id: 'corpo-2', bodyId: 'rat', name: '' }]
    const ordinary = deriveCharacter(hero)
    const explosive = deriveCharacter({ ...hero, progress: { ...hero.progress!,
      advances: [hero.progress!.advances![0], { method: 'quick', choices: { spell: 'raise', perk: { id: 'infesting-burst' } } }],
    } })
    expect(planRaisedGroup(ordinary, bodies, 3, false)).toBeUndefined()
    expect(planRaisedGroup(explosive, bodies, 2, true)).toBeUndefined()
    expect(planRaisedGroup(explosive, bodies, 3, true)?.creatures).toMatchObject([
      { bodyId: 'wolf', profileId: 'zombie-boomer', hp: 13 }, { bodyId: 'rat', profileId: 'rat', hp: 1 },
    ])
  })

  it('preserva o ritual e os usos ao perder a Concentração, mas não reativa a invocação', () => {
    const summon = { profileId: 'rat-giant', name: 'Sombra', hp: 2, uses: '1 uso restante' }
    const companions = { summon, summonActive: true as const, companion: { profileId: 'rat', name: 'Faísca', hp: 1 } }
    const tracking = { creatures: companions, concentration: [summonFocus] }
    expect(readSheetTracking(tracking)?.creatures).toEqual(companions)
    const ended = trackConcentration(tracking, [])
    expect(ended.creatures).toEqual({ summon, companion: companions.companion })
    expect(trackConcentration(ended, [summonFocus]).creatures?.summonActive).toBeUndefined()
  })

  it('encerra apenas o grupo sustentado e guarda os outros mortos até o encerramento manual', () => {
    const sheet = deriveCharacter(advancedPlayClass('wizard', 3))
    const sustained = planRaisedGroup(sheet, [{ id: 'corpo-1', bodyId: 'rat', name: '' }], 3, true)!
    const round = planRaisedGroup(sheet, [{ id: 'corpo-2', bodyId: 'wolf', name: '' }], 3, false)!
    const creatures = recordRaisedGroup(recordRaisedGroup(undefined, sustained), round)
    const reanimated = { profileId: 'rat', name: 'Reanimado', hp: 1 }
    const tracking = { creatures: { ...creatures, reanimated }, concentration: [raiseSpell] }
    expect(readSheetTracking(tracking)?.creatures?.raised).toEqual([sustained, round])
    expect(trackConcentration(tracking, []).creatures).toEqual({ raised: [round], reanimated })
  })

  it('usa o preço final do personalizado e limpa a mão ao transmudar a arma equipada', () => {
    const state: Decisions = { ...buyer, heroClass: 'merchant', tracking: { currency: 8 } }
    const created = planCustomInventoryChange(state, deriveCharacter(state), {
      name: 'Dardo do Mercador', quantity: 1, carried: 1, slots: 1, note: '',
      profile: { kind: 'weapon', material: 'adamant', price: 500, weapon: {
        skills: ['melee'], damage: 6, die: true, properties: ['thrown'], grip: '1h', range: 'near',
      } },
    })
    if (!created.patch) throw new Error(`Item não criado: ${created.error}`)
    const equipped: Decisions = { ...state, ...created.patch, weapons: [{ item: 'custom-gear-1@adamant', grip: '1h', copy: 1, hand: 'right' }] }
    const sheet = deriveCharacter(equipped)
    const line = sheet.gear.equipped[0].line
    expect(transmutationValue(line, 1, equipped.rulings)).toBe(500)
    const result = planMerchantTransmutation(equipped, sheet, [{ key: line.key, quantity: 1 }], 'bucket')
    expect(result.patch).toMatchObject({ weapons: [], tracking: { currency: 8, customInventory: [] } })
    expect(deriveCharacter({ ...equipped, ...result.patch }).gear.lines.some(({ item }) => item.id === 'bucket')).toBe(true)
  })

  it('encerra a Forma Selvagem ao ficar Atordoado sem apagar preparos independentes', () => {
    const state = advancedPlayClass('druid', 1)
    const sheet = deriveCharacter(state)
    const preparations = [{ spell: 'burn', delivery: 'glyph' as const, note: 'Porta' }]
    const tracking = { ...trackConcentration({ preparations }, ['polymorph'], { spellId: 'polymorph', delivery: 'touch' }), wildShape: 'cat' }
    const next = addSheetConditions(sheet, tracking, [{ id: 'dazed', note: '' }])
    expect(next.concentration).toEqual([])
    expect(next.concentrationDeliveries).toBeUndefined()
    expect(next.wildShape).toBeUndefined()
    expect(next.preparations).toEqual(preparations)
  })

  it('restaura o alvo válido de Imbuir e o descarta quando a concentração termina ou troca de entrega', () => {
    const tracking = trackConcentration(undefined, ['ward', 'burn'], {
      spellId: 'burn', delivery: 'imbue', imbueTarget: { item: 'dagger@silver', copy: 2 },
    })
    const restored = readSheetTracking({ ...tracking, concentrationImbueTargets: {
      ...tracking.concentrationImbueTargets, ward: { description: 'Arma de Nara' },
    } })
    expect(restored?.concentrationImbueTargets).toEqual({ burn: { item: 'dagger@silver', copy: 2 } })
    expect(trackConcentration(restored, ['ward']).concentrationImbueTargets).toBeUndefined()
    expect(trackConcentration(restored, ['ward', 'burn'], { spellId: 'burn', delivery: 'glyph' }).concentrationImbueTargets).toBeUndefined()
    expect(readSheetTracking({ ...tracking, concentrationImbueTargets: { burn: { description: '   ' } } })?.concentrationImbueTargets).toBeUndefined()
  })

  it('ignora estados aos quais o personagem é totalmente imune sem encerrar a Concentração', () => {
    const sheet = deriveCharacter(advancedPlayClass('revelator', 6))
    const tracking = { concentration: ['ward'] }
    const next = addSheetConditions(sheet, tracking, [{ id: 'paralyzed', note: '' }, { id: 'prone', note: '' }])
    const effects = sheetConditionEffects(sheet, next)
    expect([...effects.active]).toEqual(['prone'])
    expect(effects.movementBlocked).toBe(false)
    expect(next.concentration).toEqual(['ward'])
  })

  it('um Bárbaro de nível 4 só fica imune a Amedrontado enquanto estiver Em Fúria', () => {
    const sheet = deriveCharacter(advancedPlayClass('barbarian', 4))
    const states = [{ id: 'frightened' as const, note: '' }, { id: 'confused' as const, note: '' }, { id: 'charmed' as const, note: '' }]
    const normal = addSheetConditions(sheet, undefined, states)
    expect(normal.conditions).toEqual(states)
    const rage = addSheetConditions(sheet, normal, [{ id: 'berserk', note: '' }])
    expect(rage.conditions.map(({ id }) => id)).toEqual(['confused', 'charmed', 'berserk'])
    expect(sheetConditionEffects(sheet, rage).immune.has('frightened')).toBe(true)
  })

  it.each(['incapacitated', 'paralyzed', 'unconscious'] as const)('%s encerra Em Fúria e impede reativá-lo', (id) => {
    const sheet = deriveCharacter(advancedPlayClass('barbarian', 1))
    const berserk = { id: 'berserk', note: '' } as const
    const frightened = { id: 'frightened', note: '' } as const
    const tracking = addSheetConditions(sheet, { conditions: [berserk] }, [{ id, note: '' }, frightened])
    expect(tracking.conditions).toEqual([{ id, note: '' }, frightened])
    const next = addSheetConditions(sheet, tracking, [berserk])
    expect(next.conditions).toEqual(tracking.conditions)
    const effects = sheetConditionEffects(sheet, next)
    expect(effects.active.has('berserk')).toBe(false)
    expect(effects.active.has('frightened')).toBe(true)
  })

  it('troca itens da carga, preserva os armazenados e gasta Sorte só acima de 1 ouro', () => {
    const state: Decisions = {
      ...buyer, heroClass: 'merchant', purchases: [{ id: 'dagger', quantity: 3 }, { id: 'materials', quantity: 2 }],
      stored: { dagger: 1 }, weapons: [{ item: 'dagger', copy: 1, grip: '1h' }],
      tracking: { luck: 1, currency: 42 },
    }
    const sheet = deriveCharacter(state)
    const deposit = [{ key: 'dagger', quantity: 2 }, { key: 'materials', quantity: 2 }]
    expect(planMerchantTransmutation(state, sheet, [{ key: 'dagger', quantity: 3 }], 'rope')).toEqual({ error: 'invalid' })
    expect(planMerchantTransmutation(state, sheet, deposit.slice(0, 1), 'periscope')).toEqual({ error: 'value' })
    const equal = planMerchantTransmutation(state, sheet, deposit.slice(0, 1), 'rope')
    expect(equal.patch?.tracking?.luck).toBe(1)
    expect(equal.patch?.weapons).toEqual([])
    expect(planMerchantTransmutation(state, sheet, [{ key: 'materials', quantity: 1 }], 'materials').patch?.tracking?.luck).toBe(1)
    const costly = planMerchantTransmutation(state, sheet, deposit, 'periscope')
    expect(costly.patch?.tracking).toMatchObject({ luck: 0, currency: 42 })
    const updated = deriveCharacter({ ...state, ...costly.patch })
    expect(updated.gear.lines.find(({ key }) => key === 'dagger')).toMatchObject({ quantity: 1, carried: 0 })
    expect(updated.gear.lines.find(({ key }) => key === 'periscope')).toMatchObject({ carried: 1 })
    const outOfLuck = { ...state, tracking: { luck: 0 } }
    expect(planMerchantTransmutation(outOfLuck, deriveCharacter(outOfLuck), deposit, 'periscope')).toEqual({ error: 'luck' })
  })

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
    const incapacitated = deriveCharacter({ ...state,
      tracking: { conditions: [{ id: 'berserk', note: '' }, { id: 'paralyzed', note: '' }] },
    }).gear
    expect(incapacitated.rageDamageReduction).toBe(0)
    expect(incapacitated.attacks.find(({ id }) => id === 'dagger-1')?.damage).toBe('d4')
  })

  it('em não conjuradores, o Descanso recupera PV ou reduz Fadiga se já estavam completos', () => {
    const sheet = deriveCharacter(buyer)
    const tracking = { hp: 2, luck: 1, fatigue: 2, currency: 45 }
    const rested = planSheetRecovery(sheet, tracking, 'rest')
    expect(rested).toMatchObject({ hp: 4, luck: 4, fatigue: 2, currency: 45 })
    expect(rested?.mana).toBeUndefined()
    expect(planSheetRecovery(sheet, rested, 'rest')).toMatchObject({ hp: 4, fatigue: 1 })
  })

  it('só zera os PV atuais e máximos ao chegar a 5 de Fadiga', () => {
    const sheet = deriveCharacter(buyer)
    expect(currentResources(sheet)).toMatchObject({ hp: 4, maxHp: 4, mana: null, luck: 4, fatigue: 0 })
    const tracking = { hp: 2, hpMaxOffset: -1, luck: 10, fatigue: 4, currency: 0 }
    const recorded = deriveCharacter({ ...buyer, tracking })
    expect(currentResources(recorded, tracking)).toMatchObject({
      hp: 2, maxHp: 3, luck: 10, fatigue: 4, currency: 0,
    })
    expect(recorded.gear.occupied).toBe(sheet.gear.occupied! + 4)
    expect(currentResources(recorded, { ...tracking, fatigue: 0 })).toMatchObject({ hp: 2, maxHp: 3, luck: 10 })
    const exhausted = { ...tracking, fatigue: 5 }
    expect(currentResources(recorded, exhausted)).toMatchObject({ hp: 0, maxHp: 0, luck: 10, fatigue: 5 })
    expect(planSheetRecovery(recorded, exhausted, 'rest')).toBeUndefined()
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

  it.each([[1, 1], [10, 1], [11, 2]])('agrupa %i garrote(s) em %i espaço(s)', (quantity, occupancy) => {
    const spy = deriveCharacter({ ...buyer, pack: 'spy', rulings: { 'slots-garrote': '1' },
      tracking: { inventory: [{ id: 'garrote', quantity: quantity - 1 }] } })
    expect(spy.gear.lines.find(({ key }) => key === 'garrote')).toMatchObject({ quantity, occupancy })
  })

  it('não cobra um espaço por meio ouro de materiais do pacote', () => {
    const physician = deriveCharacter({ ...buyer, pack: 'physician' })
    expect(physician.gear.lines.find(({ key }) => key === 'materials:1000')).toMatchObject({
      quantity: 5, carriedMaterials: 5_000, occupancy: 0,
    })
  })

  it.each([['alchemist', 'materials'], ['cook', 'ingredients']])('usa uma porção de 10 pratas do pacote %s', (pack, id) => {
    const state = { ...buyer, heroClass: 'merchant', pack }
    const sheet = deriveCharacter(state)
    const key = `${id}:1000`
    expect(sheet.gear.lines.find((line) => line.key === key)).toMatchObject({
      quantity: 10, carriedMaterials: 10_000, occupancy: 1,
    })
    const trade = planMerchantTransmutation(state, sheet, [{ key, quantity: 1 }], 'dagger')
    expect(trade.patch).toBeDefined()
    expect(deriveCharacter({ ...state, ...trade.patch }).gear.lines.find((line) => line.key === key)).toMatchObject({
      quantity: 9, carriedMaterials: 9_000, occupancy: 0,
    })
  })

  it('preserva estoque antigo de pacote quando o gasto ou o armazenamento depende da chave antiga', () => {
    const cook = { ...buyer, pack: 'cook', stored: { 'ingredients:10000': 1 } }
    expect(deriveCharacter(cook).gear.lines.find(({ key }) => key === 'ingredients:10000')).toMatchObject({
      carried: 0, materialsRemaining: 10_000,
    })
    const physician = { ...buyer, pack: 'physician', tracking: {
      inventory: [{ id: 'materials', materialValue: 5_000, quantity: 0, materialSpent: 2_500 }],
    } }
    expect(deriveCharacter(physician).gear.lines.find(({ key }) => key === 'materials:5000')).toMatchObject({
      carried: 1, carriedMaterials: 2_500,
    })
  })

  it('soma lotes carregados do mesmo insumo antes de contar cada ouro completo', () => {
    const purchases = [
      { id: 'materials', materialValue: 9_999, quantity: 1 },
      { id: 'ingredients', materialValue: 1_000, quantity: 9 },
    ]
    const occupancy = (entries: typeof purchases, stored = {}) => {
      const { gear } = deriveCharacter({ ...buyer, purchases: entries, stored })
      const lines = gear.lines.filter(({ item }) => item.id === 'materials' || item.id === 'ingredients')
      return { lines: lines.map(({ occupancy }) => occupancy), total: (gear.occupied ?? 0) - (deriveCharacter(buyer).gear.occupied ?? 0) }
    }
    expect(occupancy(purchases)).toEqual({ lines: [0, 0], total: 0 })
    const copper = { id: 'materials', materialValue: 1, quantity: 1 }
    expect(occupancy([...purchases, copper])).toEqual({ lines: [0, 0, 1], total: 1 })
    expect(occupancy([...purchases, copper], { 'materials:1': 1 })).toEqual({ lines: [0, 0, 0], total: 0 })
    expect(occupancy([...purchases, { ...copper, quantity: 10_000 }]).total).toBe(1)
  })

  it.each([['materials', 5_000, 1, 0], ['ingredients', 1_000, 5, 0], ['ingredients', 1_000, 10, 1]] as const)(
    'compra %s com valor unitário de %i cobres, quantidade %i, e ocupa %s espaço(s)', (id, materialValue, quantity, occupancy) => {
      const hero = advancedPlayClass('alchemist', 1)
      const state = { ...hero, tracking: { ...hero.tracking, currency: 10_000 } }
      const purchase = { id, materialValue, quantity }
      const sheet = deriveCharacter(state)
      const result = planInventoryPurchase(state, sheet, purchase)
      expect(result.patch?.tracking?.currency).toBe(10_000 - materialValue * quantity)
      const updated = { ...state, ...result.patch }
      const stock = deriveCharacter(updated)
      expect(readSheetTracking(updated.tracking)?.inventory).toContainEqual(purchase)
      expect(stock.gear.lines.find(({ key }) => key === `${id}:${materialValue}`)?.occupancy).toBe(occupancy)
      expect(stock.gear.occupied).toBe((sheet.gear.occupied ?? 0) + occupancy)
      const edit = deriveCharacter({ ...buyer, purchases: [purchase] })
      expect(edit.gear.lines.find(({ key }) => key === `${id}:${materialValue}`)).toMatchObject({ occupancy, paid: materialValue * quantity })
    },
  )

  it('persiste Escudo Arcano e (Des)Acelerar, com ajustes independentes e término explícito', () => {
    const tracking = readSheetTracking({ concentration: ['ward'], localSpellEffects: {
      ward: { target: 'self', sustained: true }, tempo: { target: 'self', speedFeet: -10, minute: true },
    }, modifiers: [{ kind: 'armor', amount: 2, note: 'outro efeito' }] })
    expect(tracking?.localSpellEffects?.tempo).toEqual({ target: 'self', speedFeet: -10, minute: true })
    expect(modifierTotal(tracking, 'speed')).toBe(-10)
    expect(modifierTotal(tracking, 'armor')).toBe(3)
    const noFocus = trackConcentration(tracking, [])
    expect(modifierTotal(noFocus, 'armor')).toBe(2)
    expect(modifierTotal(noFocus, 'speed')).toBe(-10)
    expect(modifierTotal(endLocalSpell(noFocus, 'tempo'), 'speed')).toBe(0)
    expect(readSheetTracking({ localSpellEffects: { tempo: { target: 'self', speedFeet: 3 } } })?.localSpellEffects).toBeUndefined()
  })

  it('fabrica gastando ingredientes carregados e preserva o punhado parcial', () => {
    const hero = advancedPlayClass('alchemist', 1)
    const state = { ...hero, stored: { 'ingredients:1000': 1 },
      purchases: [{ id: 'ingredients', materialValue: 1_000, quantity: 2 }, { id: 'alchemy-tools', quantity: 1 }] }
    expect(planTransfiguration({ ...state, stored: { ...state.stored, 'alchemy-tools': 1 } },
      deriveCharacter({ ...state, stored: { ...state.stored, 'alchemy-tools': 1 } }), 'acid-basic')).toEqual({ error: 'tools' })
    const result = planTransfiguration(state, deriveCharacter(state), 'acid-basic')
    expect(result.patch).toBeDefined()
    const sheet = deriveCharacter({ ...state, ...result.patch })
    expect(sheet.gear.lines.find(({ key }) => key === 'ingredients:1000')).toMatchObject({
      quantity: 2, carried: 1, materialsRemaining: 1_500, carriedMaterials: 500, occupancy: 0,
    })
    expect(sheet.gear.lines.find(({ key }) => key === 'acid-basic')?.quantity).toBe(1)
  })

  it('troca punhados pelo valor restante e cria um punhado por 10 pratas', () => {
    const state = { ...buyer, heroClass: 'merchant',
      purchases: [{ id: 'ingredients', materialValue: 1_000, quantity: 2 }, { id: 'dagger', quantity: 1 }] }
    const sheet = deriveCharacter(state)
    const outgoing = planMerchantTransmutation(state, sheet, [{ key: 'ingredients:1000', quantity: 1 }], 'dagger')
    expect(outgoing.patch).toBeDefined()
    expect(deriveCharacter({ ...state, ...outgoing.patch }).gear.lines.find(({ key }) => key === 'ingredients:1000')?.quantity).toBe(1)
    const incoming = planMerchantTransmutation(state, sheet, [{ key: 'dagger', quantity: 1 }], 'ingredients')
    expect(incoming.patch).toBeDefined()
    expect(deriveCharacter({ ...state, ...incoming.patch }).gear.lines.find(({ key }) => key === 'ingredients:1000')).toMatchObject({
      quantity: 3, carriedMaterials: 3_000, occupancy: 0,
    })
  })

  it('preserva lotes parcialmente gastos e conta espaços pelo valor carregado restante', () => {
    const starting = { ...buyer, purchases: [{ id: 'materials', quantity: 2 }] }
    const result = planInventoryChange(starting, deriveCharacter(starting), {
      id: 'materials', quantity: 1, carried: 1, remainingValue: 3_000,
    })

    expect(result.patch).toBeDefined()
    const updated = deriveCharacter({ ...starting, ...result.patch })
    expect(updated.gear.lines.find(({ key }) => key === 'materials')).toMatchObject({
      startingQuantity: 2, quantity: 1, carried: 1, materialsRemaining: 3_000, carriedMaterials: 3_000, occupancy: 0,
    })
  })

  it('transfigura uma fórmula conhecida com material de dois lotes carregados, sem mexer em moedas ou no depósito', () => {
    const hero = advancedPlayClass('alchemist', 1)
    const state: Decisions = {
      ...hero, stored: { 'materials:300': 1 },
      tracking: { ...hero.tracking, currency: 700, inventory: [
        { id: 'alchemy-tools', quantity: 1 },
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
      expect.objectContaining({ materialValue: 300, quantity: 1, carriedMaterials: 0, materialsRemaining: 300, occupancy: 0 }),
      expect.objectContaining({ materialValue: 400, quantity: 1, carriedMaterials: 200, occupancy: 0 }),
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
