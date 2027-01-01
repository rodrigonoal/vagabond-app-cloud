import { leagueReferenceParty } from './fixtures/league-reference-party'
import { leagueParticipantMovement } from '../apps/web/src/ruinous-league/enemy-antimagic'
import { flaskContact, flaskSource, type Flask } from '../apps/web/src/ruinous-league/alchemy-flask'
import { startLeagueBurnTurn, douseLeagueBurns } from '../apps/web/src/ruinous-league/combat-conditions'
import { leagueDice } from '../apps/web/src/ruinous-league/league-dice'
import { describe, expect, it, vi } from 'vitest'
import { readPartySave } from '../apps/web/src/ruinous-league/party-save'
import { saveExplorationBattle } from '../apps/web/src/ruinous-league/exploration'
import { advanceTownTime } from '../apps/web/src/ruinous-league/town-time'
import { deriveCharacter } from '@vagabond/domain/character'
import { newEncounter } from '@vagabond/domain/gm-table'
import { advanceLeagueBattle, beginLeagueBattle } from '../apps/web/src/ruinous-league/combat-round'
import { readLeagueBattle } from '../apps/web/src/ruinous-league/combat-save'
import { alchemyPlan, prepareAlchemy } from '../apps/web/src/ruinous-league/alchemy'
import { advancedPlayClass } from './fixtures/class-play'

function fixture(level = 1) {
  const choices = advancedPlayClass('alchemist', level)
  choices.name = 'Lia'
  choices.tracking = { ...choices.tracking, currency: 0, inventory: [
    { id: 'alchemy-tools', quantity: 1 }, { id: 'materials', materialValue: 500, quantity: 2 },
  ] }
  const hero = { id: 1, choices }
  const board = newEncounter(1)
  board.heroIds = [1]
  board.enemies = [{ id: 4, profileId: 'archer', name: 'Archer', hp: 12, maxHp: 12, armor: 1, morale: null, attacks: '', conditions: [] }]
  board.tokens = [
    { id: 1, heroId: 1, name: 'Lia', x: 1, y: 1, kind: 'hero', color: 'green', symbol: 'initials' },
    { id: 2, enemyId: 4, name: 'Archer', x: 2, y: 1, kind: 'enemy', color: 'red', symbol: 'skull' },
  ]
  return beginLeagueBattle(board, [hero], 10492)!
}
const restore = (battle: ReturnType<typeof fixture>) =>
  readLeagueBattle(JSON.parse(JSON.stringify(battle)), battle.heroes, () => battle.heroes[0])!
const craft = { kind: 'catalyze', hero: 1, item: 'acid-basic', mana: 0, cost: 'move' } as const

describe('Alchemist', () => {
  it('uses Deft Hands once, preserves the Action and does not manufacture another Move after reload', () => {
    const battle = fixture()
    expect(advanceLeagueBattle(battle, { ...craft, mana: 1 })).toBeUndefined()
    expect(advanceLeagueBattle(battle, { ...craft, item: 'dagger' })).toBeUndefined()
    const first = restore(advanceLeagueBattle(battle, craft)!)
    expect(first.skippedMoves).toEqual([1])
    expect(first.encounter.acted?.heroIds ?? []).toEqual([])
    expect(advanceLeagueBattle(first, craft)).toBeUndefined()
    const second = restore(advanceLeagueBattle(first, { ...craft, cost: 'action' })!)
    expect(second.encounter.acted?.heroIds).toEqual([1])
    const sheet = deriveCharacter(second.heroes[0].choices)
    expect(sheet.gear.lines.find(line => line.item.id === 'acid-basic')?.carried).toBe(2)
    expect(advanceLeagueBattle(second, { ...craft, cost: 'action' })).toBeUndefined()
    expect(alchemyPlan(second.heroes[0], craft.item, 0)?.error).toBe('materials')
    expect(second.random).toBe(battle.random)
  })

  it('spends carried stock without advancing a Shift, marking loot or charging cash', () => {
    const hero = fixture().heroes[0]
    const party = { version: 1 as const, heroes: [hero], elapsedShifts: 2, distanceFromTown: 0 }
    const made = prepareAlchemy(party, craft)!
    expect(made.elapsedShifts).toBe(2)
    expect(made.heroes[0].choices.progress).toEqual(hero.choices.progress)
    expect(made.heroes[0].choices.tracking?.currency).toBe(0)
    const candle = alchemyPlan(made.heroes[0], 'candle-basic', 0)!
    expect(candle).toMatchObject({ materials: 500, cost: 1, formula: false })
    expect(alchemyPlan(candle.hero!, craft.item, 0)).toMatchObject({ error: 'materials', materials: 499 })
    expect(alchemyPlan({ ...hero, choices: { ...hero.choices, stored: { 'alchemy-tools': 1 } } }, craft.item, 0)?.error).toBe('tools')
    expect(alchemyPlan({ ...hero, choices: advancedPlayClass('wizard', 1) }, craft.item, 0)).toBeUndefined()
  })
})

function aim(item: Flask, seed = 10492, level = 1, profileId = 'archer', distance = 1, swimming = false) {
  const battle = fixture(level)
  battle.encounter.enemies[0].profileId = profileId
  battle.encounter.tokens[1].x = 1 + distance
  if (swimming) {
    battle.encounter.tokens[1].movementMode = 'swim'
    battle.encounter.tokens.push({ id: 8, x: 1 + distance, y: 1, kind: 'object', terrain: 'water', color: 'blue', symbol: 'waves', name: 'Pool' })
  }
  battle.heroes[0].choices.tracking!.inventory = [{ id: item, quantity: 1 }]
  const request = { weapon: item + '-1', thrown: true, source: flaskSource(item), skill: 'craft', target: 4 } as const
  expect(advanceLeagueBattle(battle, { kind: 'weapon', hero: 1, request: { ...request, source: 'slash' } })).toBeUndefined()
  return restore(advanceLeagueBattle({ ...battle, random: seed }, { kind: 'weapon', hero: 1, request })!)
}

function apply(aimed: ReturnType<typeof fixture>, favor = false) {
  const rolled = restore(advanceLeagueBattle(aimed, { kind: 'weapon-roll', choice: favor ? 'favor' : 'roll' })!)
  const accepted = restore(advanceLeagueBattle(rolled, { kind: 'weapon-accept' })
    ?? advanceLeagueBattle(rolled, { kind: 'weapon-accept', benefit: 'luck' })!)
  const applied = restore(advanceLeagueBattle(accepted, { kind: 'weapon-apply' })!)
  expect(applied.thrownWeapons ?? []).toHaveLength(0)
  expect(applied.heroes[0].choices.tracking?.inventory ?? []).toHaveLength(0)
  expect(advanceLeagueBattle(applied, { kind: 'weapon-apply' })).toBeUndefined()
  return applied
}

describe('Glass Bottle attacks', () => {
  it('can cancel for free but consumes one dose even on a miss', () => {
    const aimed = aim('acid-basic', 1)
    expect(advanceLeagueBattle(aimed, { kind: 'weapon-cancel' })?.heroes[0].choices.tracking?.inventory).toHaveLength(1)
    const result = apply(aimed)
    expect(result.lastAttack?.strike?.hit).toBe(false)
    expect(result.encounter.enemies[0].conditions).toEqual([])
  })

  it('replays the d6 hit, armor, single Cd4, dousing and nonmagical source', () => {
    const battle = apply(aim('acid-basic'), true)
    expect(battle.lastAttack).toMatchObject({ flask: 'acid-basic', hpLost: 4 })
    const actor = flaskContact(battle.encounter.enemies[0], 'acid-basic', false, 1, 0)
    expect(actor.effects).toHaveLength(1)
    const burn = startLeagueBurnTurn(actor, leagueDice(battle.random), true)
    expect(burn).toMatchObject({ damage: 2, casters: [1], enemySources: [] })
    expect(douseLeagueBurns(burn.actor, true).conditions).not.toContain('burning')
  })

  it.each(['acid-defoliator', 'acid-oxidizing', 'holy-water', 'dwarfblind-stone'] as const)('checks the actual recipient of %s', item => {
    const battle = apply(aim(item), true)
    expect(battle.encounter.enemies[0].conditions).toEqual([])
    expect(battle.lastAttack?.hpLost).toBe(item.startsWith('acid') ? 4 : 0)
  })

  it('only burns qualifying creatures with holy water', () => {
    expect(apply(aim('holy-water', 10492, 1, 'skeleton'), true).encounter.enemies[0].conditions).toContain('burning')
  })

  it('keeps fixed fire even on a 1 and preserves other sources when applying acid', () => {
    const enemy = apply(aim('alchemists-fire'), true).encounter.enemies[0]
    const { actor } = startLeagueBurnTurn(enemy, leagueDice(1))
    expect(actor.effects?.[0].die).toBe(6)
    expect(flaskContact(actor, 'acid-basic', false, 1, 0).effects).toHaveLength(2)
  })

  it('halves movement before subtracting feet already spent', () => {
    const { encounter } = apply(aim('frigid-azote'), true)
    const foe = encounter.enemies[0]
    const token = { ...encounter.tokens[1], speeds: { walk: 30 }, movement: { enabled: true, spent: 5 } }
    expect(leagueParticipantMovement(encounter, token, undefined, foe)).toMatchObject({ effective: 15, remaining: 10 })
  })

  it.each(['favor', 'study'] as const)('dates Eureka after paying with %s and recovers only a matching receipt', choice => {
    const aimed = aim('acid-basic', 15260, 4)
    if (aimed.pending?.kind !== 'weapon') throw Error('expected attack')
    const old = { count: 1, expiresAt: 3 }
    const fresh = { count: 1, expiresAt: 6 }
    for (const hero of [aimed.heroes[0], aimed.pending.attack.hero]) {
      hero.choices.tracking!.counters = { study: 1 }
      hero.studied = [old]
    }
    const party = { version: 1 as const, heroes: aimed.heroes, elapsedShifts: 2, distanceFromTown: 8, battle: aimed }
    const rolled = advanceLeagueBattle(aimed, { kind: 'weapon-roll', choice })!
    const accepted = advanceLeagueBattle(rolled, { kind: 'weapon-accept' })!
    const result = advanceLeagueBattle(accepted, { kind: 'weapon-apply' })!
    let raw = ''
    const read = (save: unknown) => {
      raw = JSON.stringify(save)
      return readPartySave()
    }
    vi.stubGlobal('localStorage', { getItem: () => raw })
    try {
      const expected = choice === 'favor' ? [old, fresh] : [fresh]
      const saved = saveExplorationBattle(party, result)
      const restored = read(saved).party!
      expect(restored.heroes[0].studied).toEqual(expected)
      expect(restored.battle!.heroes[0].studied).toEqual(expected)
      expect(saveExplorationBattle(restored, restored.battle!).heroes[0].studied).toEqual(expected)
      const after = advanceTownTime({ ...restored, battle: undefined }, 1)!
      expect(after.heroes[0].studied).toEqual([fresh])
      expect(after.heroes[0].choices.tracking?.counters?.study).toBe(1)
      expect(advanceTownTime(after, 3)!.heroes[0].choices.tracking?.counters?.study).toBe(0)
      const legacy = { ...party, battle: result, heroes: result.heroes }
      expect(read(legacy).party?.heroes[0].studied).toEqual(expected)
      expect(read({ ...legacy, battle: { ...result, lastAttack: undefined } }).error).toBe('invalid')
      result.heroes[0].choices.tracking!.counters!.study!++
      expect(read(legacy).error).toBe('invalid')
    } finally { vi.unstubAllGlobals() }
  })

  it('awards Eureka once for Craft by 10 and applies Potency to the initial and ongoing damage', () => {
    const battle = apply(aim('acid-basic', 15260, 4), true)
    expect(battle.lastAttack).toMatchObject({ eureka: true, hpLost: 2 })
    expect(battle.heroes[0].choices.tracking?.counters?.study).toBe(1)
    const enemy = battle.encounter.enemies[0]
    expect(enemy.effects?.[0].name).toBe('flask:acid-basic:1:1')
    expect(startLeagueBurnTurn(enemy, leagueDice(1)).damage).toBe(2)
  })
})

describe('Blast radius', () => {
  it('only adds Lethal Precision to the marked secondary target of a shock blast', () => {
    const ready = aim('levin-shell')
    const board = ready.encounter
    board.enemies.push({ ...board.enemies[0], id: 5, hp: 12, armor: 0 })
    board.tokens.push({ ...board.tokens[1], id: 3, enemyId: 5, x: 3 })
    board.heroIds.push(2)
    board.tokens.push({ ...board.tokens[0], heroId: 2, id: 6, x: 0, name: 'Nilo' })
    const joined = beginLeagueBattle(board, [...ready.heroes, { id: 2, choices: leagueReferenceParty(4)[2] }], 10492)!
    const marked = advanceLeagueBattle(joined, { kind: 'hunters-mark', hero: 2, target: 5 })!
    const opened = advanceLeagueBattle(marked, { kind: 'weapon', hero: 1, request: {
      weapon: 'levin-shell-1', thrown: true, source: flaskSource('levin-shell'), skill: 'craft', target: 4 } })!
    const rolled = advanceLeagueBattle(opened, { kind: 'weapon-roll', choice: 'favor' })!
    const accepted = advanceLeagueBattle(rolled, { kind: 'weapon-accept', benefit: 'luck' })
      ?? advanceLeagueBattle(rolled, { kind: 'weapon-accept' })!
    const applied = advanceLeagueBattle(accepted, { kind: 'weapon-apply' })!
    expect(applied.lastAttack?.blast).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'hero', target: 1, hpLost: 1 }),
      expect.objectContaining({ kind: 'enemy', target: 4, hpLost: 4 }),
      expect.objectContaining({ kind: 'enemy', target: 5, hpLost: 3, precision: 1 }),
    ]))
    expect(applied.encounter.enemies[1].hp).toBe(9)
  })

  it('hits the thrower once, halves before Armor, preserves paid Luck and applies Dazed only after HP loss', () => {
    const battle = apply(aim('levin-shell'), true)
    expect(battle.lastAttack?.blast).toEqual(expect.arrayContaining([
      { kind: 'hero', target: 1, hpLost: 1, status: 'dazed' },
      { kind: 'enemy', target: 4, hpLost: 4, status: 'dazed' },
    ]))
    expect(battle.heroes[0].choices.tracking).toMatchObject({ hp: 3, luck: 3 })
    expect(battle.effects[1]).toMatchObject([{ condition: 'dazed', remaining: 2 }])
    expect(battle.encounter.enemies[0].effects).toMatchObject([{ condition: 'dazed', remaining: 1 }])
    const next = advanceLeagueBattle({ ...battle, surprisedEnemies: true }, { kind: 'end-turn' })!
    expect(next.effects[1]).toMatchObject([{ condition: 'dazed', remaining: 1 }])
    expect(next.encounter.enemies[0].conditions).not.toContain('dazed')
    const after = advanceLeagueBattle(next, { kind: 'end-turn' })!
    expect(after.heroes[0].choices.tracking?.conditions?.some(c => c.id === 'dazed')).toBeFalsy()
    expect(after.effects[1]).toHaveLength(0)
    const miss = apply(aim('levin-shell', 1))
    expect(miss.lastAttack?.blast).toBeUndefined()
    expect(miss.heroes[0].choices.tracking?.hp).toBe(4)
  })

  it('deafens without damage and recovers after the next turn', () => {
    const battle = apply(aim('thunderstone'), true)
    expect(battle.lastAttack?.blast).toEqual(expect.arrayContaining([
      { kind: 'hero', target: 1, hpLost: 0, status: 'deafened' },
      { kind: 'enemy', target: 4, hpLost: 0, status: 'deafened' },
    ]))
    expect(battle.effects[1]).toMatchObject([{ name: 'thunderstone', remaining: 2 }])
    expect(battle.encounter.enemies[0].effects).toMatchObject([{ name: 'thunderstone', remaining: 1 }])
  })
})

describe('Tanglefoot Bag', () => {
  it('forces a real contest after spending the enemy Action and holds through reload', () => {
    const bound = apply(aim('tanglefoot-bag', 10492, 1, 'wolf', 2))
    expect(bound.lastAttack).toMatchObject({ bound: true, hpLost: 0 })
    const contest = restore(advanceLeagueBattle(bound, { kind: 'end-turn' })!)
    expect(contest.pending).toMatchObject({ kind: 'tar', hero: 1, enemy: 4 })
    expect(advanceLeagueBattle(contest, { kind: 'tar-accept' })).toBeUndefined()
    const rolled = restore(advanceLeagueBattle(contest, { kind: 'tar-roll', choice: 'roll' })!)
    expect(advanceLeagueBattle(rolled, { kind: 'tar-release' })).toBeUndefined()
    expect(advanceLeagueBattle(rolled, { kind: 'tar-accept', takeLuck: true })).toBeUndefined()
    const held = restore(advanceLeagueBattle(rolled, { kind: 'tar-accept' })!)
    expect(held.encounter.enemies[0].conditions).toContain('restrained')
    expect(held.encounter.tokens[1].x).toBe(3)
    expect(held.encounter.time.round).toBe(2)
    expect(advanceLeagueBattle(held, { kind: 'tar-accept' })).toBeUndefined()
    const released = restore(advanceLeagueBattle(contest, { kind: 'tar-release' })!)
    expect(released.encounter.enemies[0].conditions).not.toContain('restrained')
    expect(released.encounter.tokens[1].x).toBe(2)
    expect(released.phase).toBe('heroes')
    expect(released.random).toBe(contest.random)
  })

  it('does not prevent an adjacent attack and does not bind underwater', () => {
    const close = apply(aim('tanglefoot-bag', 10492, 1, 'wolf'))
    expect(advanceLeagueBattle(close, { kind: 'end-turn' })?.pending?.kind).toBe('defense')
    const wet = apply(aim('tanglefoot-bag', 10492, 1, 'wolf', 2, true))
    expect(wet.lastAttack?.bound).toBeUndefined()
    expect(wet.encounter.enemies[0].conditions).not.toContain('restrained')
  })
})
