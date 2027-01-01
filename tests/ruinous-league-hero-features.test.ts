import { handsOptions, partyLayHands, validHandsLog } from '../apps/web/src/ruinous-league/lay-hands'
import { readPartySave } from '../apps/web/src/ruinous-league/party-save'
import { describe, expect, it, vi } from 'vitest'
import { initialGmTable } from '@vagabond/domain/gm-table'
import { contextualDamageTotal } from '@vagabond/domain/quick-roll'
import { deriveCharacter } from '@vagabond/domain/character'
import { readLeagueBattle } from '../apps/web/src/ruinous-league/combat-save'
import { takeLeagueInk } from '../apps/web/src/ruinous-league/combat-ink'
import { advanceLeagueBattle, beginLeagueBattle, beginLeagueContact, leagueBattleHeroes } from '../apps/web/src/ruinous-league/combat-round'
import type { LeagueBattle } from '../apps/web/src/ruinous-league/combat-round'
import { advanceExploration, enterExploration, readExploration } from '../apps/web/src/ruinous-league/exploration'
import { lethalPrecision, leagueVirtuoso } from '../apps/web/src/ruinous-league/hero-features'
import { savedExploration, savedTrappedContainerExploration } from './fixtures/league-exploration'
import { advancedPlayClass } from './fixtures/class-play'
import { leagueReferenceParty } from './fixtures/league-reference-party'

const sword = { weapon: 'longsword-1', skill: 'melee', target: 8, source: 'slash' } as const
const caster = (heroClass: 'magus' | 'revelator' | 'wizard' | 'luminary') => ({ ...advancedPlayClass('revelator', 1), heroClass,
  spells: { 'class-1': 'burn', 'class-2': 'cure' }, purchases: [{ id: 'longsword', quantity: 1 }, { id: 'trinket', quantity: 1 }],
  weapons: [{ item: 'longsword', copy: 1, grip: '1h' as const }], heldFocus: 'trinket',
})

function fixture(choices = advancedPlayClass('vanguard', 1), seed = 15500) {
  const encounter = initialGmTable().sessions[0].encounters[0]
  encounter.enemies = [{ id: 8, profileId: 'archer', name: 'Arqueiro', hp: 40, maxHp: 40, armor: 2, morale: null, attacks: '', conditions: [] }]
  encounter.heroIds = [1]
  encounter.tokens = [{ id: 1, heroId: 1, kind: 'hero', name: 'Lia', x: 1, y: 1, color: 'blue', symbol: 'initials' },
    { id: 2, enemyId: 8, kind: 'enemy', name: 'Arqueiro', x: 2, y: 1, color: 'red', symbol: 'skull' }]
  return beginLeagueBattle(encounter, [{ id: 1, choices }], seed)!
}

function rollAttack(battle: LeagueBattle, request: Extract<Parameters<typeof advanceLeagueBattle>[1], { kind: 'weapon' }>['request'] = sword) {
  const opened = advanceLeagueBattle(battle, { kind: 'weapon', hero: 1, request })!
  const rolled = advanceLeagueBattle(opened, { kind: 'weapon-roll', choice: 'roll' })!
  const ready = advanceLeagueBattle(rolled, { kind: 'weapon-accept', benefit: 'luck' })!
  return { ready, applied: advanceLeagueBattle(ready, { kind: 'weapon-apply' })! }
}

describe('habilidades de herói da Liga Ruinosa', () => {
  it.each(['rogue', 'jester'] as const)('awards the level-four %s critical benefit only once, for either choice', heroClass => {
    for (const level of [1, 2, 3, 4]) {
      const choices = { ...advancedPlayClass('rogue', level), heroClass, jesterPath: 'sneak-attack' as const }
      choices.tracking = { ...choices.tracking, inventory: [{ id: 'dagger', quantity: 1 }] }
      choices.weapons = [{ item: 'dagger', copy: 1, grip: '1h' }]
      const opened = advanceLeagueBattle(fixture(choices), { kind: 'weapon', hero: 1,
        request: { weapon: 'dagger-1', skill: 'finesse', target: 8, source: 'pierce' } })!
      const rolled = advanceLeagueBattle(opened, { kind: 'weapon-roll', choice: 'roll' })!
      for (const benefit of ['damage', 'luck'] as const) {
        const ready = advanceLeagueBattle(rolled, { kind: 'weapon-accept', benefit })!
        const resumed = readLeagueBattle(JSON.parse(JSON.stringify(ready)), ready.heroes, () => ready.heroes[0])!
        expect(advanceLeagueBattle(resumed, { kind: 'weapon-accept', benefit })).toBeUndefined()
        const applied = advanceLeagueBattle(resumed, { kind: 'weapon-apply' })!
        const expected = 4 + Number(benefit === 'luck') + Number(level === 4 && (heroClass === 'rogue' || benefit === 'luck'))
        expect(applied.heroes[0].choices.tracking?.luck).toBe(expected)
      }
    }
  })

  it('keeps trap avoidance and Luck mutually exclusive, including a Jester Reflex 19', () => {
    const save = savedTrappedContainerExploration()
    save.heroes[0].choices = { ...advancedPlayClass('rogue', 4), heroClass: 'jester', jesterPath: 'sneak-attack' }
    save.exploration!.containers![0].trap = { save: 'reflex', die: 6, count: 2, damageType: 'fire', halfOnSave: true }
    const open = advanceExploration(enterExploration(save)!, { kind: 'container-open', token: 11, hero: 1 })!
    const rolled = advanceExploration(open, { kind: 'trap-roll', choice: 'roll' })!
    const face = rolled.exploration!.trap!.check!.groups[0].dice[0]
    const take = { kind: 'trap-resolve', takeLuck: true } as const
    face[0] = 18
    expect(advanceExploration(rolled, take)).toBeUndefined()
    face[0] = 19
    const saved = advanceExploration(rolled, { kind: 'trap-resolve' })!
    expect(saved.exploration?.lastTrap).toMatchObject({ passed: true, lost: 0 })
    expect(saved.heroes[0].choices.tracking?.luck).toBe(4)
    const lucky = advanceExploration(rolled, take)!
    expect(lucky.exploration?.lastTrap).toMatchObject({ passed: true, half: true })
    expect(lucky.exploration?.lastTrap?.lost).toBeGreaterThan(0)
    expect(lucky.heroes[0].choices.tracking?.luck).toBe(6)
    expect(advanceExploration(lucky, take)).toBeUndefined()
  })

  it('resolves a failed lockpick and its encounter check in one Scene', () => {
    const party = savedExploration()
    party.heroes[0].choices = leagueReferenceParty()[1]
    party.exploration = { ...party.exploration!, random: 21, progress: 5, frontier: [],
      generatedEncounters: [{ through: 36, enemies: [{ profile: 'archer', count: 1 }] }] }
    const attempt = advanceExploration(party, { kind: 'door-pick', hero: 1, door: 2 })!
    const rolled = advanceExploration(attempt, { kind: 'door-roll', choice: 'roll' })!
    const resolved = advanceExploration(rolled, { kind: 'door-accept' })!
    expect(resolved.exploration).toMatchObject({ progress: 6, scenes: 1,
      lastEncounterRoll: { noise: true, faces: [expect.any(Number), expect.any(Number)] },
      lastDoor: { result: 'failed', noise: true, brokenPick: true } })
    expect(resolved.exploration?.rooms[0].tokens.find(({ id }) => id === 2)?.door).toBe('locked')
  })

  it('resolves parley once, preserving Luck, Influence and the living group through a reload', () => {
    const initial = fixture(leagueReferenceParty()[4])
    expect(beginLeagueContact(initial)).toBe(initial)
    initial.encounter.enemies[0].profileId = 'goblin'
    const contact = beginLeagueContact(initial)
    expect(beginLeagueContact(contact)).toBe(contact)
    const battle = { ...contact, contact: { faces: [3, 5] }, random: 15500 }
    expect(advanceLeagueBattle(battle, { kind: 'passage' })).toBeUndefined()
    const rolled = advanceLeagueBattle(battle, { kind: 'parley-roll', hero: 1, choice: 'favor' })!
    const resumed = readLeagueBattle(JSON.parse(JSON.stringify(rolled)), rolled.heroes, () => rolled.heroes[0])!
    expect(resumed.pending).toEqual(rolled.pending)
    expect(advanceLeagueBattle(resumed, { kind: 'parley-roll', hero: 1, choice: 'roll' })).toBeUndefined()
    const resolved = advanceLeagueBattle(resumed, { kind: 'parley-accept', hero: 1 })!
    expect(resolved.contact).toMatchObject({ speaker: 1, bonus: 6 })
    expect(advanceLeagueBattle(resolved, { kind: 'parley-roll', hero: 1, choice: 'roll' })).toBeUndefined()
    const passed = advanceLeagueBattle(resolved, { kind: 'passage' })!
    expect(passed.phase).toBe('victory')
    expect(passed.encounter.tokens[1].side).toBe('neutral')
    expect(passed.encounter.enemies[0].hp).toBe(40)
    expect(passed.surrendered).toBeUndefined()
    expect(readLeagueBattle(JSON.parse(JSON.stringify(passed)), passed.heroes, () => passed.heroes[0])?.contact?.passage).toBe(true)
  })

  it('lets a nearby ally set up Sneak Attack and adds two damage once, until the ally moves away', () => {
    const [pugilist, rogue] = leagueReferenceParty()
    const { encounter } = fixture(rogue)
    encounter.heroIds.push(2)
    encounter.tokens.push({ ...encounter.tokens[0], heroId: 2, id: 3, x: 2, y: 2 })
    const heroes = [{ id: 1, choices: rogue }, { id: 2, choices: pugilist }]
    const dagger = { weapon: 'dagger-1', skill: 'finesse', target: 8, source: 'pierce' } as const
    const { ready, applied } = rollAttack(beginLeagueBattle(encounter, heroes, 15500)!, dagger)
    expect(applied.lastAttack).toMatchObject({ flanked: true, sneak: 1 })
    expect(ready.pending?.kind === 'weapon' && ready.pending.attack.damage?.groups[0].damage?.fixed).toBe(2)
    encounter.tokens[2].x = 5
    const alone = rollAttack(beginLeagueBattle(encounter, heroes, 15500)!, dagger)
    expect(alone.applied.lastAttack?.flanked).toBeUndefined()
    expect(alone.applied.lastAttack?.sneak).toBeUndefined()
  })

  it('animates a carried throw once with the drawn weapon and leaves the actual loadout alone', () => {
    const battle = fixture({ ...advancedPlayClass('rogue', 1), purchases: [{ id: 'dagger', quantity: 1 }], weapons: [] })
    const { applied } = rollAttack(battle, { weapon: 'dagger-1', skill: 'finesse', target: 8, source: 'pierce', thrown: true })
    expect(takeLeagueInk(structuredClone(applied.lastAttack))).toEqual([])
    expect(takeLeagueInk(applied.lastAttack)).toMatchObject([{ attacker: 1, targets: [2],
      flight: { prop: expect.anything(), returning: false } }])
    expect(takeLeagueInk(applied.lastAttack)).toEqual([])
    expect(deriveCharacter(applied.heroes[0].choices).gear.equipped).toHaveLength(0)
  })

  it('lets the Pugilist choose exploding d4s for a Brawl attack', () => {
    const request = { weapon: 'caestus-1', skill: 'brawl', target: 8, source: 'blunt', dustedKnuckle: true } as const
    const { ready } = rollAttack(fixture(leagueReferenceParty()[0]), request)
    expect(ready.pending?.kind === 'weapon' && ready.pending.attack.pool).toEqual([
      expect.objectContaining({ sides: 4, count: 2, explosion: { from: 4, to: 4 } }),
    ])
    expect(advanceLeagueBattle(fixture(), { kind: 'weapon', hero: 1, request: { ...sword, dustedKnuckle: true } })).toBeUndefined()
  })
  it('unlocks Haymaker at level 2 and expires Dazed at the start of the next Heroes’ Turn', () => {
    const request = { weapon: 'caestus-1', skill: 'brawl', target: 8, source: 'blunt' } as const
    const levelOne = rollAttack(fixture(leagueReferenceParty()[0]), request).applied
    expect(levelOne.encounter.enemies[0].conditions).not.toContain('dazed')
    const levelTwo = rollAttack(fixture(leagueReferenceParty(2)[0]), request).applied
    expect(levelTwo.lastAttack?.haymaker).toBe(true)
    expect(levelTwo.encounter.enemies[0].conditions).toContain('dazed')
    const afterRound = advanceLeagueBattle({ ...levelTwo, surprisedEnemies: true }, { kind: 'end-turn' })!
    expect(afterRound.phase).toBe('heroes')
    expect(afterRound.encounter.enemies[0].conditions).not.toContain('dazed')
  })
  it.each(['wizard', 'magus', 'revelator'] as const)('uses the attack roll for %s Imbue and applies armor once', (heroClass) => {
    const battle = fixture(caster(heroClass))
    const prepared = advanceLeagueBattle(battle, { kind: 'imbue-prepare', hero: 1, weapon: sword.weapon, spell: 'burn', steps: 0 })!
    expect(prepared.heroes[0].choices.tracking?.mana).toBe(2)
    const reset = { ...prepared, encounter: { ...prepared.encounter, acted: undefined } }
    const { ready, applied } = rollAttack(reset, { ...sword, imbue: true } as typeof sword)
    expect(ready.pending?.kind).toBe('weapon')
    const damage = ready.pending?.kind === 'weapon' ? ready.pending.attack.damage! : undefined!
    expect(damage.groups).toHaveLength(2)
    expect(applied.lastAttack?.hpLost).toBe(contextualDamageTotal(damage)! - 2)
    expect(applied.lastAttack?.imbue).toEqual({ spell: 'burn', passed: true, mana: 1 })
    expect(takeLeagueInk(prepared.lastAttack)).toEqual([])
    expect(takeLeagueInk(structuredClone(applied.lastAttack))).toEqual([])
    expect(takeLeagueInk(applied.lastAttack)).toMatchObject([
      {visual:'burn',method:'imbue',mode:'damage',gesture:'swing',damageType:'slash'},
    ])
    expect(takeLeagueInk(applied.lastAttack)).toEqual([])
    expect(applied.heroes[0].choices.tracking?.mana).toBe(1)
    expect(applied.heroes[0].choices.tracking?.details?.['imbued-spell']).toBe(heroClass === 'wizard' ? undefined : 'burn')
  })

  it('switches Magus continual Imbue by skipping movement', () => {
    const first = fixture({ ...caster('magus'), spells: { 'class-1': 'burn', 'class-2': 'zap' } })
    const armed = advanceLeagueBattle(first, { kind: 'imbue-prepare', hero: 1, weapon: sword.weapon, spell: 'burn', steps: 0 })!
    const swapped = advanceLeagueBattle(armed, { kind: 'imbue-prepare', hero: 1, weapon: sword.weapon, spell: 'zap', steps: 0 })!
    expect(swapped.skippedMoves).toEqual([1])
    expect(swapped.heroes[0].choices.tracking?.details?.['imbued-spell']).toBe('zap')
  })

  it('uses the heroes’ shared Turn for Lethal Precision and never pierces fully absorbed damage', () => {
    const choices = { ...advancedPlayClass('vanguard', 1), purchases: [{ id: 'longsword', quantity: 1 }],
      weapons: [{ item: 'longsword', copy: 1, grip: '1h' as const }] }
    const base = fixture(choices)
    const board = base.encounter
    board.heroIds.push(2)
    board.tokens.push({ ...board.tokens[0], heroId: 2, id: 3, x: 0, name: 'Nilo' })
    const start = beginLeagueBattle(board, [...base.heroes, { id: 2, choices: leagueReferenceParty(4)[2] }], 15500)!
    expect(lethalPrecision(start, 8)).toBe(0)
    expect(lethalPrecision(start, 8, 2)).toBe(1)
    const marked = advanceLeagueBattle(start, { kind: 'hunters-mark', hero: 2, target: 8 })!
    expect(lethalPrecision(marked, 8)).toBe(1)
    expect(lethalPrecision(marked, 7)).toBe(0)
    expect(lethalPrecision({ ...marked, phase: 'enemies' }, 8)).toBe(0)
    expect(lethalPrecision({ ...marked, heroes: [{ id: 2, choices: leagueReferenceParty(3)[2] }] }, 8)).toBe(0)
    const plain = rollAttack(start).applied
    const boosted = rollAttack(marked).applied
    expect(boosted.lastAttack?.damageSummary?.precision).toBe(1)
    expect(boosted.lastAttack!.hpLost).toBe(plain.lastAttack!.hpLost + 1)
    expect(boosted.random).toBe(plain.random)
    expect(takeLeagueInk(boosted.lastAttack)[0].cues).toContain('precision')
    const blocked = rollAttack({ ...marked, encounter: { ...board, enemies: [{ ...board.enemies[0], armor: 40 }] } }).applied
    expect(blocked.lastAttack?.hpLost).toBe(0)
    expect(blocked.lastAttack?.damageSummary?.precision).toBeUndefined()
  })

  it('spends a Move for Hunter’s Mark and gives a Keen weapon its additional critical die', () => {
    const choices = { ...advancedPlayClass('vanguard', 1), heroClass: 'hunter' as const,
      trainings: { 0: 'finesse' as const, 1: 'detect' as const }, purchases: [{ id: 'dagger', quantity: 1 }],
      weapons: [{ item: 'dagger', copy: 1, grip: '1h' as const }] }
    const marked = advanceLeagueBattle(fixture(choices), { kind: 'hunters-mark', hero: 1, target: 8 })!
    expect(marked.hunterMarks).toEqual({ 1: 8 })
    expect(marked.skippedMoves).toEqual([1])
    const attack = { ...sword, weapon: 'dagger-1', skill: 'finesse' as const }
    const start = advanceLeagueBattle(marked, { kind: 'weapon', hero: 1, request: attack })!
    const rolled = advanceLeagueBattle(start, { kind: 'weapon-roll', choice: 'roll' })!
    const ready = advanceLeagueBattle(rolled, { kind: 'weapon-accept', benefit: 'luck' })!
    expect(ready.pending?.kind === 'weapon' && ready.pending.attack.damage?.groups[0].dice).toHaveLength(2)
  })

  it('starts Rage on an attack and exposes the light-armor protection to enemy resolution', () => {
    const choices = { ...advancedPlayClass('barbarian', 1), purchases: [{ id: 'longsword', quantity: 1 }],
      weapons: [{ item: 'longsword', copy: 1, grip: '1h' as const }] }
    const { ready, applied } = rollAttack(fixture(choices), { ...sword, rage: true } as typeof sword)
    expect(ready.pending?.kind === 'weapon' && ready.pending.attack.damage?.groups[0].sides).toBe(10)
    expect(leagueBattleHeroes(applied)[0].combat?.rageReduction).toBe(1)
    expect(leagueBattleHeroes(applied)[0].conditions).toContain('berserk')
  })

  it('uses the higher d20 to track a marked enemy in a previously visited room', () => {
    const party = savedExploration()
    party.exploration!.visited.push(2)
    const room = party.exploration!.rooms[1]
    room.enemies.push({ id: 8, name: 'Arqueiro', profileId: 'archer', hp: 4, maxHp: 4, armor: 0, morale: null, attacks: '', conditions: [] })
    room.tokens.push({ id: 9, enemyId: 8, name: 'Arqueiro', kind: 'enemy', x: 2, y: 2, color: 'red', symbol: 'skull' })
    party.heroes[0].choices = { ...party.heroes[0].choices, heroClass: 'hunter',
      tracking: { details: { 'league-hunter-mark': '0:2:8' } } }
    const started = advanceExploration(party, { kind: 'track-start', hero: 1 })!
    const rolled = advanceExploration(started, { kind: 'track-roll', choice: 'roll' })!
    const pending = rolled.exploration!.tracking!
    expect(pending.markedRoom).toBe(2)
    expect(pending.markedDice).toHaveLength(2)
    expect(pending.check?.groups[0].dice[0][0]).toBe(Math.max(...pending.markedDice!))
    expect(readExploration(JSON.parse(JSON.stringify(rolled.exploration)), rolled.heroes)?.tracking).toEqual(pending)
    const followed = advanceExploration(rolled, { kind: 'track-confirm' })!
    expect(followed.exploration).toMatchObject({ tracks: 'found', tracksRoom: 2 })
    room.enemies[0].hp = 0
    expect(advanceExploration(party, { kind: 'track-start', hero: 1 })).toBeUndefined()
  })

  it('grants Bard Inspiration through Performance and rolls its die for a healing potion', () => {
    const choices = { ...advancedPlayClass('bard', 1), purchases: [{ id: 'potion-healing-i', quantity: 1 }], tracking: { hp: 1 } }
    const performed = advanceLeagueBattle(fixture(choices), { kind: 'perform', hero: 1, benefit: 'inspiration', cost: 'move' })!
    expect(performed.lastPerformance).toMatchObject({ passed: true, benefit: 'inspiration' })
    expect(leagueVirtuoso(performed.effects[1], 'inspiration')).toBe(true)
    expect(advanceLeagueBattle(performed, { kind: 'perform', hero: 1, benefit: 'valor', cost: 'move' })).toBeUndefined()
    const cured = advanceLeagueBattle(performed, { kind: 'recovery', hero: 1, key: 'potion-healing-i' })!
    expect(cured.lastRecovery?.roll.groups.flatMap(({ dice }) => dice)).toHaveLength(2)
  })

  it('lets a Luminary use Cure while exploring and applies the spell costs and condition changes', () => {
    const party = savedExploration()
    const choices = caster('luminary')
    party.heroes[0].choices = { ...choices, tracking: { hp: 1, mana: 3, conditions: [{ id: 'sickened', note: '' }] } }
    const cured = advanceExploration(party, { kind: 'explore-cure', hero: 1, target: 1, delivery: 'touch', steps: 0 })!
    expect(cured.heroes[0].choices.tracking?.hp).toBe(1)
    expect(cured.heroes[0].choices.tracking?.mana).toBe(3)
    expect(cured.heroes[0].choices.tracking?.conditions).toEqual([])
    expect(deriveCharacter(cured.heroes[0].choices).spells.some(({ entry }) => entry.id === 'cure')).toBe(true)
  })
})

describe('Lay on Hands', () => {
  const heal = { kind: 'lay-hands', hero: 1, target: 2, cost: 'move' } as const
  function group(level = 4) {
    const base = fixture({ ...advancedPlayClass('revelator', level), name: 'Lia' })
    const ally = advancedPlayClass('vanguard', 1)
    ally.name = 'Leo'
    ally.tracking = { hp: 1, conditions: [{ id: 'sickened', note: '' }, { id: 'blinded', note: '' }, { id: 'paralyzed', note: '' }] }
    const board = base.encounter
    board.heroIds.push(2)
    board.tokens.push({ id: 5, heroId: 2, kind: 'hero', name: 'Leo', x: 0, y: 1, color: 'blue', symbol: 'initials' })
    return beginLeagueBattle(board, [...base.heroes, { id: 2, choices: ally }], 15260)!
  }
  it.each([2, 3, 4])('spends Move once at level %i, cleanses with Paragon and resumes after the roll', level => {
    const start = group(level)
    const result = advanceLeagueBattle(start, heal)!
    expect(start.heroes[0].choices.tracking?.mana).toBe(2)
    expect(result.heroes[0].choices.tracking?.mana).toBe(1)
    expect(result.skippedMoves).toContain(1)
    expect(result.encounter.acted?.heroIds ?? []).not.toContain(1)
    expect(result.lastHands).toMatchObject({ level, dice: [4], penalty: 2, restored: 3, cost: 'move' })
    expect(leagueBattleHeroes(result)[1].conditions.sort()).toEqual(level === 4 ? [] :
      ['blinded', 'incapacitated', 'paralyzed', 'sickened', 'vulnerable'])
    const restored = readLeagueBattle(JSON.parse(JSON.stringify(result)), result.heroes, () => undefined)!
    expect(restored.lastHands).toEqual(result.lastHands)
    expect(takeLeagueInk(restored.lastHands)).toEqual([])
    expect(takeLeagueInk(result.lastHands)).toMatchObject([{ attacker: 1, targets: [5], recovered: 3, cues: ['revelator-lay-on-hands','heal'] }])
    expect(takeLeagueInk(result.lastHands)).toEqual([])
    expect(advanceLeagueBattle(restored, { ...heal, target: 1 })).toBeUndefined()
    const self = advanceLeagueBattle(restored, { ...heal, cost: 'action', target: 1 })!
    expect(self.heroes[0].choices.tracking).toMatchObject({ hp: 4 + level + 3, mana: 0 })
    expect(self.encounter.acted?.heroIds).toContain(1)
    expect(advanceLeagueBattle(self, { ...heal, cost: 'action', target: 1 })).toBeUndefined()
  })
  it('respects level, range, incapacitation, missing mana, fallen targets, Doom and public tokens', () => {
    expect(advanceLeagueBattle(group(1), heal)).toBeUndefined()
    const start = group()
    const token = start.encounter.tokens.find(t => t.heroId === 2)!
    token.x = 6
    expect(handsOptions(start, 1)?.options[1].reason).toBe('range')
    expect(advanceLeagueBattle(start, heal)).toBeUndefined()
    token.x = 0
    start.effects[2] = [{ id: 1, name: 'doom', timing: 'round', remaining: 1 }]
    expect(advanceLeagueBattle(start, heal)).toBeUndefined()
    start.effects[2] = []
    start.heroes[1].fallen = true
    expect(advanceLeagueBattle(start, heal)).toBeUndefined()
    start.heroes[1].fallen = undefined
    start.heroes[0].choices.tracking!.mana = 0
    expect(advanceLeagueBattle(start, heal)).toBeUndefined()
    start.heroes[0].choices.tracking = { hp: 1, mana: 1, conditions: [{ id: 'incapacitated', note: '' }] }
    expect(advanceLeagueBattle(start, heal)).toBeUndefined()
    start.heroes[0].choices.tracking.conditions = []
    const creature = { ...heal, target: 8, creature: true as const }
    expect(advanceLeagueBattle(start, creature)).toBeUndefined()
    start.encounter.enemies[0].hp = 10
    expect(advanceLeagueBattle(start, creature)?.encounter.enemies[0].hp).toBe(18)
    start.encounter.tokens[1].publication = { visible: false }
    expect(advanceLeagueBattle(start, creature)).toBeUndefined()
    expect(handsOptions(start, 1)?.options).toHaveLength(2)
  })
  it('pays both while Dazed and accounts for Sickened on both dice of an inspired heal', () => {
    const start = group()
    start.heroes[0].choices.tracking!.conditions = [{ id: 'dazed', note: '' }]
    start.effects[1] = [{ id: 1, name: 'virtuoso-inspiration', timing: 'round', remaining: 1 }]
    start.effects[2] = [{ id: 1, name: 'poison', timing: 'round', condition: 'sickened', remaining: 1 }]
    const result = advanceLeagueBattle(start, heal)!
    expect(result.encounter.acted?.heroIds).toContain(1)
    expect(result.skippedMoves).toContain(1)
    expect(result.lastHands).toMatchObject({ cost: 'both', penalty: 4, restored: 3 })
    expect(result.lastHands!.dice).toHaveLength(2)
    expect(result.effects[2]).toEqual([])
    expect(validHandsLog(result.lastHands)).toBe(true)
    expect(validHandsLog({ ...result.lastHands, dice: [5, 6] })).toBe(false)
    expect(validHandsLog({ ...result.lastHands, restored: 40 })).toBe(false)
  })
  it('returns from a held Action with the same incoming attack and one healing payment', () => {
    const start = group()
    const held = advanceLeagueBattle(start, { kind: 'hold', hero: 1, choice: 'action' })!
    const pending = advanceLeagueBattle(held, { kind: 'end-turn' })!
    if (pending.pending?.kind !== 'defense') throw Error('Expected incoming attack')
    const { queue } = pending.pending.exchange
    expect(pending.pending.exchange.reaction).toBe(1)
    expect(advanceLeagueBattle(pending, heal)).toBeUndefined()
    const used = advanceLeagueBattle(pending, { ...heal, cost: 'action' })!
    expect(used.pending).toMatchObject({ kind: 'defense', exchange: { queue, reaction: undefined } })
    expect(used.holds ?? []).toHaveLength(0)
    expect(used.heroes[0].choices.tracking?.mana).toBe(1)
    expect(used.heroes[1].choices.tracking?.hp).toBe(4)
    expect(readLeagueBattle(JSON.parse(JSON.stringify(used)), used.heroes, () => undefined)?.lastHands).toEqual(used.lastHands)
    expect(advanceLeagueBattle(used, { ...heal, target: 1, cost: 'action' })).toBeUndefined()
  })
  it('heals in the traveling party without changing time or bypassing a pending combat', () => {
    const start = group()
    const party = { version: 1 as const, heroes: start.heroes, elapsedShifts: 2, distanceFromTown: 8 }
    const result = partyLayHands(party, heal, 15260)!
    expect(result.heroes[1].choices.tracking?.hp).toBe(4)
    expect(result.heroes[0].choices.tracking?.mana).toBe(1)
    expect(result.elapsedShifts).toBe(2)
    expect(result.recoveryRandom).not.toBe(15260)
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(result) })
    try {
      expect(readPartySave().party?.lastHands).toEqual(result.lastHands)
    } finally { vi.unstubAllGlobals() }
    expect(partyLayHands({ ...party, battle: start }, heal, 15260)).toBeUndefined()
    expect(partyLayHands(result, heal, 15260)).toBeUndefined()
  })
})
