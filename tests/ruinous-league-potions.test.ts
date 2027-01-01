import { leagueReferenceParty } from './fixtures/league-reference-party'
import { changeLeagueHand } from '../apps/web/src/ruinous-league/hero-hands'
import { changeLeagueArmor } from '../apps/web/src/ruinous-league/hero-armor'
import { leagueSpellProfile } from '../apps/web/src/ruinous-league/hero-spell'
import { beginLeagueWeaponAttack } from '../apps/web/src/ruinous-league/hero-attack'
import { controlType } from '../apps/web/src/ruinous-league/control-dose'
import { controlTargets } from '../apps/web/src/ruinous-league/potion-control'
import { beingOptions } from '../apps/web/src/ruinous-league/summon-turn'
import { canHear, perceptionFor, senseOptions, sensesBeing, focusedSight } from '../apps/web/src/ruinous-league/hero-senses'
import { potionBeastForms, randomPotionEntry, randomPotionForm } from '@vagabond/domain/item-use'
import { gmHeroActions } from '@vagabond/domain/gm-action-range'
import { beastArea } from '../apps/web/src/ruinous-league/beast-area'
import { settlePotionProfile } from '../apps/web/src/ruinous-league/potion-profile'
import { needsProfile, shapeDose } from '../apps/web/src/ruinous-league/potion-time'
import { leagueBattleHeroes } from '../apps/web/src/ruinous-league/combat-round'
import { gmRecipientImmune, gmResolutionPreview, newGmResolution } from '@vagabond/domain/gm-resolution'
import { expireLeagueCombatConditions, startLeagueBurnTurn } from '../apps/web/src/ruinous-league/combat-conditions'
import { leagueWeaponPreview } from '../apps/web/src/ruinous-league/hero-attack'
import { formAttacks } from '../apps/web/src/ruinous-league/spell-form'
import { leagueDice } from '../apps/web/src/ruinous-league/league-dice'
import { roadCheckData } from '../apps/web/src/ruinous-league/road-rules'
import { explorationTrapProfile, trapProtection, trapCheckProfile } from '../apps/web/src/ruinous-league/exploration-traps'
import { returnFromDungeonDefeat } from '../apps/web/src/ruinous-league/exploration'
import { leagueEnemySave, leagueSaveRisk } from '../apps/web/src/ruinous-league/enemy-defense'
import { pickpocketProfile } from '../apps/web/src/ruinous-league/exploration-merchants'
import { savedFloorTrapExploration, savedMerchantExploration } from './fixtures/league-exploration'
import { advanceExploration, enterExploration } from '../apps/web/src/ruinous-league/exploration'
import { advanceLeagueBattle, altitudePlan, beginLeagueBattle, leagueBattleMoves, leagueWithdrawal, potionFallRisks } from '../apps/web/src/ruinous-league/combat-round'
import { leagueDiorama } from '../apps/web/src/ruinous-league/league-diorama'
import { newEncounter } from '@vagabond/domain/gm-table'
import { describe, expect, it, vi } from 'vitest'
import { deriveCharacter } from '@vagabond/domain/character'
import { advancedPlayClass } from './fixtures/class-play'
import { agePotions, tickAnger } from '../apps/web/src/ruinous-league/potion-time'
import { readPartySave, type PartyHero, type PartySave } from '../apps/web/src/ruinous-league/party-save'
import { advanceExplorationScene } from '../apps/web/src/ruinous-league/exploration-clock'
import { advanceTownTime } from '../apps/web/src/ruinous-league/town-time'
import { leagueCombatHero, recordLeagueCombatHero } from '../apps/web/src/ruinous-league/combat-hero'
import { availableLeagueRecovery, usePartyRecovery } from '../apps/web/src/ruinous-league/recovery-potions'

function stock(...ids: string[]): PartySave {
  const choices = advancedPlayClass('vanguard', 1)
  choices.name = 'Lia'
  choices.tracking = { ...choices.tracking, inventory: ids.map(id => ({ id, quantity: 2 })) }
  return { version: 1, elapsedShifts: 2, heroes: [{ id: 1, choices }], distanceFromTown: 0 }
}

function drink(party: PartySave, item: string) {
  const key = availableLeagueRecovery(party.heroes[0]).find(o => o.line.item.id === item)!.line.key
  return usePartyRecovery(party, 1, key, 19)
}

function reload(party: PartySave) {
  vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(party) })
  try { return readPartySave().party } finally { vi.unstubAllGlobals() }
}

describe('League potion durations', () => {
  it.each(['i','ii','iii'])('applies rank %s until the sixth round, retains the shared daily limit until dawn', rank => {
    const id = 'potion-invulnerability-' + rank
    const other = rank === 'i' ? 'potion-invulnerability-ii' : 'potion-invulnerability-i'
    const party = stock(id, other)
    const before = leagueCombatHero(party.heroes[0])
    const used = reload(drink(party, id)!)!
    const hero = used.heroes[0]
    const after = leagueCombatHero(agePotions(hero, 5))
    expect(after.armor).toBe(before.armor! + rank.length)
    expect(after.saves.reflex).toBe(before.saves.reflex! - rank.length)
    expect(after.saves.fortitude).toBe(before.saves.fortitude! - rank.length)
    expect(after.saves.will).toBe(before.saves.will! - rank.length)
    expect(leagueCombatHero(agePotions(hero, 6)).armor).toBe(before.armor)
    expect(drink(used, other)).toBeUndefined()
    const next = reload(advanceTownTime(used, 1)!)!
    expect(next.heroes[0].potions).toBeUndefined()
    expect(drink(next, id)).toBeUndefined()
    expect(drink(advanceTownTime(next, 1)!, other)).toBeDefined()
  })

  it.each(['i','ii','iii'])('keeps Speed %s for six scenes and rejects duplicates and invalid timers', rank => {
    const id = 'potion-speed-' + rank
    const party = stock(id)
    const before = leagueCombatHero(party.heroes[0]).speed!
    const used = drink(party, id)!
    expect(drink(used, id)).toBeUndefined()
    let later = reload(used)!
    for (let i = 0; i < 6; i++) {
      expect(leagueCombatHero(later.heroes[0]).speed).toBe(before + 2 * rank.length)
      later = advanceExplorationScene(later, 0)
    }
    expect(leagueCombatHero(later.heroes[0]).speed).toBe(before)
    expect(drink(later, id)).toBeDefined()
    for (const potions of [[], [{ id, rounds: 361 }], [{ id, rounds: 0 }], [{ id: 'potion-growth', rounds: 1 }]]) {
      expect(reload({ ...used, heroes: [{ ...used.heroes[0], potions }] })).toBeUndefined()
    }
  })

  it('resumes the weaker Speed when the stronger expires without adding ranks', () => {
    const party = stock('potion-speed-i', 'potion-speed-iii')
    const before = leagueCombatHero(party.heroes[0]).speed!
    const first = advanceExplorationScene(drink(party, 'potion-speed-iii')!, 0)
    const both = reload(drink(first, 'potion-speed-i')!)!.heroes[0]
    expect(leagueCombatHero(both).speed).toBe(before + 6)
    expect(leagueCombatHero(agePotions(both, 300)).speed).toBe(before + 2)
  })

  it('steps a melee damage die for Giant Strength without changing ranged damage or the source character', () => {
    const id = 'potion-giant-strength'
    const initial = stock(id)
    const original = initial.heroes[0]
    const after = drink(initial, id)!.heroes[0]
    const steps = (hero: PartyHero, item: string) => deriveCharacter({ ...hero.choices,
      purchases: [{ id: item, quantity: 1 }], weapons: [{ item, copy: 1, grip: item === 'longbow' ? '2h' : '1h' }],
    }).gear.attacks.find(a => a.id === item + '-1')!.mechanics.damage.steps ?? 0
    expect(steps(after, 'longsword')).toBe(steps(original, 'longsword') + 1)
    expect(steps(after, 'longbow')).toBe(steps(original, 'longbow'))
    expect(steps(agePotions(after, 360), 'longsword')).toBe(steps(original, 'longsword'))
    expect(original.choices.tracking?.inventory?.[0].quantity).toBe(2)
  })
})

describe('Flight from the pack', () => {
  const potion = 'potion-flying'
  it('uses the GM path cost and locks the mode after a move, with a durable floor under the figure', () => {
    const party = drink(stock(potion), potion)!
    const board = newEncounter(1)
    board.heroIds = [1]
    board.tokens = [
      { id: 1, heroId: 1, x: 1, y: 1, name: 'Lia', kind: 'hero', color: 'green', symbol: 'initials' },
      { id: 2, enemyId: 4, name: 'Archer', x: 2, y: 1, kind: 'enemy', color: 'red', symbol: 'skull' },
      { id: 8, name: 'Mud', kind: 'object', color: 'ink', symbol: 'wall', terrain: 'difficult', x: 1, y: 2, width: 3, height: 2 },
    ]
    board.enemies = [{ id: 4, profileId: 'archer', name: 'Archer', hp: 12, maxHp: 12, armor: 1, morale: null, attacks: '', conditions: [] }]
    const battle = beginLeagueBattle(board, party.heroes, 15260)!
    const change = { kind: 'movement-mode', hero: 1, mode: 'fly' } as const
    expect(advanceLeagueBattle(battle, { ...change, mode: 'phase' })).toBeUndefined()
    const flying = advanceLeagueBattle(battle, change)!
    const point = { x: 1, y: 4 }
    expect(leagueBattleMoves(battle, 1, 'walk').find(p => p.x === 1 && p.y === 4)?.cost).toBeGreaterThan(15)
    const moved = advanceLeagueBattle(flying, { kind: 'move', hero: 1, point, mode: 'fly' })!
    expect(moved.encounter.tokens[0].movement?.spent).toBe(15)
    expect(advanceLeagueBattle(moved, { ...change, mode: 'walk' })).toBeUndefined()
    expect(leagueDiorama(moved.encounter, [], true, 'lit', {}).tokens[2].surface).toBe('dirt')
    expect(board.tokens[2].surface).toBeUndefined()
    const last = advanceLeagueBattle({ ...flying, heroes: [agePotions(party.heroes[0], 359)] }, { kind: 'end-turn' })!
    if (last.pending?.kind !== 'defense') throw new Error('Expected the shot')
    const key = last.pending.exchange.queue[0].key
    const rolled = advanceLeagueBattle(last, { key, kind: 'save-roll', choice: 'roll' })!
    const saved = advanceLeagueBattle(rolled, { key, kind: 'save-accept' })!
    const next = saved.pending ? advanceLeagueBattle(saved, { key, kind: 'save-apply' })! : saved
    expect(next.encounter.time.round).toBe(2)
    expect(next.heroes[0].potions).toBeUndefined()
    expect(next.encounter.tokens[0].movementMode).toBeUndefined()
    expect(advanceLeagueBattle(next, change)).toBeUndefined()
  })

  it('flies over a concealed trap without discovering or spending it, then triggers on landing', () => {
    const entered = enterExploration(savedFloorTrapExploration())!
    const move = { kind: 'explore-move', hero: 1, mode: 'fly', point: { x: 1, y: 3 } } as const
    expect(advanceExploration(entered, move)).toBeUndefined()
    const equipped = drink(stock(potion), potion)!
    const over = advanceExploration({ ...entered, heroes: equipped.heroes }, move)!
    expect(over.exploration?.trap).toBeUndefined()
    expect(over.heroes[0].potions?.[0].rounds).toBe(300)
    expect(over.exploration?.rooms[0].tokens.find(t => t.id === 11)?.publication?.visible).toBe(false)
    const land = { ...move, point: { x: 1, y: 2 } }
    const triggered = advanceExploration(over, land)!
    expect(triggered.exploration?.trap?.token).toBe(11)
    expect(triggered.heroes[0].potions?.[0].rounds).toBe(240)
    expect(advanceExploration(triggered, move)).toBeUndefined()
  })
})

describe('Protection against incoming effects', () => {
  function eel(hero: PartyHero) {
    const board = newEncounter(1)
    board.heroIds = [1]
    board.tokens = [
      { id: 1, heroId: 1, x: 1, y: 1, name: 'Lia', kind: 'hero', color: 'green', symbol: 'initials' },
      { id: 2, enemyId: 4, name: 'Eel', x: 2, y: 1, kind: 'enemy', color: 'red', symbol: 'skull' },
    ]
    board.enemies = [{ id: 4, profileId: 'electric-eel', name: 'Eel', hp: 12, maxHp: 12, armor: 1, morale: null, attacks: '', conditions: [] }]
    return beginLeagueBattle(board, [hero], 113)!
  }

  it.each(['fire', 'cold', 'shock'] as const)('protects against %s per die, independently of other potions', type => {
    const id = 'potion-' + type + '-resistance'
    const party = stock(id, 'potion-speed-ii')
    const together = drink(drink(party, id)!, 'potion-speed-ii')!
    expect(drink(together, id)).toBeUndefined()
    const hero = reload(together)!.heroes[0]
    expect(hero.choices.tracking?.activePotions).toEqual(['potion-speed-ii'])
    const target = { type: 'hero' as const, id: 1, name: 'Lia', participant: leagueCombatHero(hero) }
    const enemy = eel(hero).encounter.enemies[0]
    const attack = { id: type, names: [type, type] as [string, string], header: type, kind: 'cast' as const,
      procedure: '10 (3d6) ' + type, save: 'reflex' as const, range: { feet: 30 } }
    const draft = { ...newGmResolution(attack, 'element'), outcome: 'fail' as const, rawDamage: 10 }
    const raw = gmResolutionPreview(draft, attack, enemy, { ...target, participant: leagueCombatHero(party.heroes[0]) })
    const after = gmResolutionPreview(draft, attack, enemy, target)
    expect(after.potionReduction).toBe(3)
    expect(after.damage).toBe(Math.floor((10 - (target.participant.armor ?? 0) - 3) / (raw.ancestryHalf ? 2 : 1)))
    const trap = { save: 'reflex' as const, count: 2 as const, damageType: 'fire' as const, die: 6 as const }
    expect(trapCheckProfile(hero, trap)?.difficulty).toBe(target.participant.saves.reflex! - (type === 'fire' ? 2 : 0))
    expect(leagueCombatHero(agePotions(hero, 359)).potionResistances).toEqual([type])
    expect(leagueCombatHero(agePotions(hero, 360)).potionResistances).toBeUndefined()
    expect(reload({ ...together, heroes: [{ ...hero, potions: [...hero.potions!, { id: 'potion-unknown', rounds: 1 }] }] })).toBeUndefined()
  })

  it('distinguishes Burning, cold moonlight and acid ground', () => {
    const cold = 'potion-cold-resistance'
    const fire = 'potion-fire-resistance'
    const party = stock(cold, fire)
    const burn = { id: 1, condition: 'burning', name: '', timing: 'turn-start', die: 4, burnSource: 7 } as const
    const acid = { id: 2, condition: 'burning', name: 'goop', timing: 'manual', fieldContact: { zone: 1, caster: 2, die: 6 } } as const
    function loss(hero: PartyHero) {
      const actor = { ...leagueCombatHero(hero, [burn, acid]), hp: 50 }
      return startLeagueBurnTurn(actor, leagueDice(81), false, actor.effects, () => 0, 3).damage
    }
    const both = drink(drink(party, cold)!, fire)!
    expect(loss(both.heroes[0])).toBe(loss(party.heroes[0]) - 2)
  })

  it.each(['potion-shock-resistance', 'potion-freedom', 'potion-cold-resistance'])('resumes Shock, pays %s once and can travel at dawn', id => {
    const party = drink(stock(id), id)!
    const battle = advanceLeagueBattle(eel(party.heroes[0]), { kind: 'end-turn' })!
    const pending = reload({ ...party, battle, distanceFromTown: 8 })!.battle!.pending
    if (pending?.kind !== 'defense') throw new Error('Expected Shock')
    const { exchange } = pending
    const { key } = exchange.queue[0]
    const shock = id === 'potion-shock-resistance'
    const freedom = id === 'potion-freedom'
    const target = { type: 'hero' as const, id: 1, name: 'Lia', participant: exchange.heroes[0] }
    expect(gmRecipientImmune(target, 'restrained')).toBe(freedom)
    expect(gmRecipientImmune(target, 'paralyzed')).toBe(freedom)
    expect(leagueEnemySave(exchange, key)?.difficulty).toBe(target.participant.saves.fortitude! - (shock ? 2 : 0))
    expect(leagueSaveRisk(exchange, key)?.potionReduction).toBe(shock ? 2 : 0)
    const rolled = advanceLeagueBattle(battle, { key, kind: 'save-roll', choice: 'roll' })!
    const saved = advanceLeagueBattle(rolled, { key, kind: 'save-accept' })!
    const lost = saved.pending ? advanceLeagueBattle(saved, { key, kind: 'save-apply' })! : saved
    expect(lost.phase).toBe('defeat')
    expect(lost.lastDefense?.receipt.confirmedDamage).toBe(shock ? 8 : 10)
    expect(lost.lastDefense?.receipt.confirmedCondition).toBe(freedom ? undefined : 'paralyzed')
    expect(leagueCombatHero(lost.heroes[0]).conditions).not.toContain('paralyzed')
    const dead = reload({ ...party, distanceFromTown: 8, heroes: lost.heroes, battle: lost })!
    const revived = returnFromDungeonDefeat(dead)!
    const restored = reload(revived)!.heroes[0]
    expect(restored.potions).toBeUndefined()
    expect(leagueCombatHero(restored).speed).toBeGreaterThan(0)
    const old = (note: string) => reload({ ...revived, heroes: [{ ...restored, choices: { ...restored.choices,
      tracking: { ...restored.choices.tracking, conditions: [{ id: 'paralyzed', note }] } } }] })!.heroes[0]
    expect(leagueCombatHero(old('')).conditions).not.toContain('paralyzed')
    expect(leagueCombatHero(old('independent')).conditions).toContain('paralyzed')
  })

  it('ends a battle countdown without clearing an independent condition, petrification or living venom', () => {
    const hero = stock().heroes[0]
    hero.choices.tracking!.conditions = ['dazed', 'paralyzed', 'sickened', 'incapacitated'].map(id => ({ id, note: '' })) as NonNullable<typeof hero.choices.tracking>['conditions']
    const battle = eel(stock().heroes[0])
    const after = expireLeagueCombatConditions({ ...battle, heroes: [hero], effects: { 1: [
      { id: 1, name: '', timing: 'round', die: 4, condition: 'dazed', endsCondition: true },
      { id: 2, name: '', timing: 'round', die: 4, condition: 'paralyzed', endsCondition: false },
      { id: 3, name: 'venom', timing: 'round', die: 4, condition: 'sickened', endsCondition: true,
        sicknessDamage: { interval: 1, untilRoll: 1, poison: true } },
      { id: 4, name: 'petrification', timing: 'manual', condition: 'incapacitated', endsCondition: true },
    ] } })
    expect(after.effects[1].map(e => e.id)).toEqual([3, 4])
    expect(after.heroes[0].choices.tracking?.conditions?.map(c => c.id)).toEqual(['paralyzed', 'sickened', 'incapacitated'])
  })
})

describe('Invisibility from a potion', () => {
  const potion = 'potion-invisibility'
  it('removes the merchant’s visual Hinder, never writes invisibility to the imported sheet and wears off', () => {
    const party = enterExploration(savedMerchantExploration())!
    const test = { hero: 1, token: 11, item: 'rations' }
    const before = { ...party, heroes: stock(potion).heroes }
    expect(pickpocketProfile(before, test)?.edge).toBe(-1)
    const hidden = reload(drink(before, potion)!)!
    expect(pickpocketProfile(hidden, test)?.edge).toBe(0)
    const actor = leagueCombatHero(hidden.heroes[0])
    expect(actor.conditions).toContain('invisible')
    const after = recordLeagueCombatHero(hidden.heroes[0], actor)
    const expired = agePotions(after, 360)
    expect(leagueCombatHero(expired).conditions).not.toContain('invisible')
    expect(pickpocketProfile({ ...party, heroes: [expired] }, test)?.edge).toBe(-1)
    expect(leagueCombatHero(before.heroes[0]).conditions).not.toContain('invisible')
  })

  it('a committed Cast ends the potion while a new Fade keeps its own duration', () => {
    const choices = advancedPlayClass('sorcerer', 1)
    choices.spells = { ...choices.spells, 'class-1': 'fade' }
    choices.tracking = { ...choices.tracking, inventory: [{ id: potion, quantity: 1 }] }
    const party = drink({ ...stock(), heroes: [{ id: 1, choices }] }, potion)!
    const board = newEncounter(1)
    board.heroIds = [1]
    board.tokens = [
      { id: 1, heroId: 1, x: 1, y: 1, name: 'Lia', kind: 'hero', color: 'green', symbol: 'initials' },
      { id: 2, enemyId: 4, name: 'Archer', x: 2, y: 1, kind: 'enemy', color: 'red', symbol: 'skull' },
    ]
    board.enemies = [{ id: 4, profileId: 'archer', name: 'Archer', hp: 12, maxHp: 12, armor: 1, morale: null, attacks: '', conditions: [] }]
    const battle = beginLeagueBattle(board, party.heroes, 113)!
    const aim = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request: {
      spell: 'fade', delivery: 'touch', targets: [1], source: 0, damageSteps: 0, tap: 0,
    } })!
    expect(advanceLeagueBattle(aim, { kind: 'cast-cancel' })!.heroes[0].potions).toEqual(party.heroes[0].potions)
    const hidden = advanceLeagueBattle(aim, { kind: 'cast-apply' })!
    expect(hidden.heroes[0].potions).toBeUndefined()
    expect(leagueCombatHero(hidden.heroes[0]).conditions).toContain('invisible')
    const next = advanceLeagueBattle(hidden, { kind: 'end-turn' })!
    expect(leagueCombatHero(next.heroes[0]).conditions).not.toContain('invisible')
  })
})

describe('Size potions', () => {
  const grow = 'potion-growth'
  const shrink = 'potion-diminution'
  it('prevents duplicate doses, combines different effects and expires each independently', () => {
    const party = stock(grow, shrink)
    const first = reload(drink(party, grow)!)!
    expect(drink(first, grow)).toBeUndefined()
    const both = reload(drink(advanceExplorationScene(first, 0), shrink)!)!.heroes[0]
    const profile = (hero: PartyHero) => {
      const sheet = deriveCharacter({ ...hero.choices, purchases: [{ id: 'longsword', quantity: 1 }],
        weapons: [{ item: 'longsword', copy: 1, grip: '1h' }] })
      return [leagueCombatHero(hero).combat?.size, sheet.gear.attacks.find(a => a.id === 'longsword-1')?.damage]
    }
    expect(profile(party.heroes[0])).toEqual([1, 'd8'])
    expect(profile(first.heroes[0])).toEqual([2, '2d8'])
    expect(profile(both)).toEqual([1, '2d6'])
    expect(profile(agePotions(both, 300))).toEqual([0, 'd6'])
    expect(profile(agePotions(both, 360))).toEqual([1, 'd8'])
  })

  it('two Small foes can flank Medium but cannot flank Large, and a beast attack also gets the die', () => {
    const party = stock(grow)
    const normal = party.heroes[0]
    const grown = drink(party, grow)!.heroes[0]
    const board = newEncounter(1)
    board.heroIds = [1]
    board.tokens = [
      { id: 1, heroId: 1, x: 1, y: 1, name: 'Lia', kind: 'hero', color: 'green', symbol: 'initials' },
      { id: 2, enemyId: 4, name: 'A', x: 2, y: 1, size: 'small', kind: 'enemy', color: 'red', symbol: 'skull' },
      { id: 3, enemyId: 5, name: 'B', x: 0, y: 1, size: 'small', kind: 'enemy', color: 'red', symbol: 'skull' },
    ]
    board.enemies = [4,5].map(id => ({ id, profileId: 'goblin', name: String(id), hp: 4, maxHp: 4, armor: 0, morale: null, attacks: '', conditions: [] }))
    const edge = (hero: PartyHero) => leagueWeaponPreview({ encounter: board, hero, random: 123,
      request: { weapon: 'unarmed', target: 4, skill: 'brawl', source: 'blunt' } })?.edge
    expect(edge(normal)).toBe(-1)
    expect(edge(grown)).toBe(0)
    board.druidForms = [{ heroId: 1, profileId: 'wolf', variant: 0 }]
    const bite = (hero: PartyHero) => formAttacks(board, hero)[0].mechanics.damage
    expect(bite(grown).count).toBe((bite(normal).count ?? 1) + 1)
    expect(bite(agePotions(grown, 360))).toEqual(bite(normal))
  })
})

describe('Vertical potion movement', () => {
  function courtyard(rounds = 360) {
    const item = 'potion-levitation'
    const party = drink(stock(item), item)!
    const board = newEncounter(1)
    board.heroIds = [1]
    board.tokens = [
      { id: 1, heroId: 1, x: 1, y: 1, name: 'Lia', kind: 'hero', color: 'green', symbol: 'initials' },
      { id: 2, enemyId: 4, name: 'Wolf', x: 2, y: 1, kind: 'enemy', color: 'red', symbol: 'skull' },
    ]
    board.enemies = [{ id: 4, profileId: 'wolf', name: 'Wolf', hp: 12, maxHp: 12, armor: 1, morale: null, attacks: '', conditions: [] }]
    const hero = agePotions(party.heroes[0], 360 - rounds)
    return beginLeagueBattle(board, [hero], 15260)!
  }
  const altitude = (feet: number) => ({ kind: 'altitude', hero: 1, feet } as const)

  it('pays both directions with one Move, validates a reload and withholds horizontal flight', () => {
    const initial = courtyard()
    const max = altitudePlan(initial, 1)!.rules.remaining!
    expect(max).toBe(35)
    for (const feet of [0, -5, 6, 40, Infinity]) expect(advanceLeagueBattle(initial, altitude(feet))).toBeUndefined()
    const up = advanceLeagueBattle(initial, altitude(15))!
    const file = { ...stock(), distanceFromTown: 8, heroes: up.heroes, battle: up }
    const restored = reload(file)!.battle!
    expect(restored.encounter.tokens[0]).toMatchObject({ levitating: 15, movement: { spent: 15 } })
    expect(reload({ ...file, battle: { ...up, potionHeights: { 1: 20 } } })).toBeUndefined()
    expect(advanceLeagueBattle(restored, { kind: 'skip-move', hero: 1 })).toBeUndefined()
    expect(leagueBattleMoves(restored, 1, 'walk')).toHaveLength(0)
    expect(leagueBattleMoves(restored, 1, 'fly')).toHaveLength(0)
    const down = advanceLeagueBattle(restored, altitude(0))!
    expect(down.lastLanding).toBeUndefined()
    expect(down.encounter.tokens[0].levitating).toBeUndefined()
    expect(altitudePlan(down, 1)?.rules.remaining).toBe(5)
    expect(leagueBattleMoves(down, 1, 'walk').length).toBeGreaterThan(0)
  })

  it('falls once when the last round passes above a melee foe and never when landing voluntarily', () => {
    const raised = advanceLeagueBattle(courtyard(1), altitude(10))!
    expect(potionFallRisks(raised)).toEqual([{ id: 1, feet: 10, dice: 1, land: true }])
    const suspended = { ...raised, effects: { 1: [{ id: 1, name: 'levitate-focus:1:10', timing: 'round' as const, remaining: 1 }] } }
    expect(potionFallRisks(suspended)).toEqual([])
    expect(potionFallRisks(advanceLeagueBattle(raised, altitude(0))!)).toEqual([])
    const after = advanceLeagueBattle(raised, { kind: 'end-turn' })!
    expect(after.lastLanding).toHaveLength(1)
    expect(after.lastLanding?.[0].faces).toHaveLength(1)
    expect(after.heroes[0].potions).toBeUndefined()
    expect(after.potionHeights).toBeUndefined()
    expect(after.encounter.tokens[0].levitating).toBeUndefined()
    const restored = reload({ ...stock(), distanceFromTown: 8, heroes: after.heroes, battle: after })!
    expect(restored.heroes[0].choices.tracking?.hp).toBe(after.heroes[0].choices.tracking?.hp)
    expect(restored.battle?.lastLanding).toEqual(after.lastLanding)
    expect(after.phase).toBe('defeat')
    const revived = reload(returnFromDungeonDefeat(restored)!)!
    expect(leagueCombatHero(revived.heroes[0]).conditions).not.toContain('prone')
  })
})

describe('Potion of Anger', () => {
  it.each(['i', 'ii', 'iii'])('rank %s blocks fear, steps only on a 1 and ends on the d4', rank => {
    const id = 'potion-anger-' + rank
    const party = stock(id)
    party.heroes[0].choices.tracking!.conditions = [{ id: 'frightened', note: '' }]
    const saved = reload(drink(party, id)!)!
    let hero = saved.heroes[0]
    expect(availableLeagueRecovery(hero)).toHaveLength(0)
    expect(leagueCombatHero(hero).conditions).toContain('berserk')
    expect(leagueCombatHero(hero).conditions).not.toContain('frightened')
    const die = 2 + rank.length * 2
    expect(hero.anger).toEqual({ id, die })
    expect(reload({ ...saved, heroes: [{ ...hero, anger: { id, die: 10 } }] })).toBeUndefined()
    const same = tickAnger(hero, leagueDice(15260), 1)
    expect(same.anger!.roll).toBeGreaterThan(1)
    expect(same.anger!.die).toBe(die)
    for (let d = die; d >= 4; d -= 2) {
      hero = reload({ ...saved, heroes: [tickAnger(hero, leagueDice(1), 1)] })!.heroes[0]
      expect(hero.anger!.roll).toBe(1)
      expect(hero.anger!.die).toBe(d === 4 ? undefined : d - 2)
    }
    expect(leagueCombatHero(hero).conditions).not.toContain('berserk')
    expect(advanceExplorationScene(saved, 0).heroes[0].anger).toBeUndefined()
    expect(reload(advanceTownTime(saved, 1)!)!.heroes[0].anger).toBeUndefined()
  })

  it('ends Focus on drinking, prevents withdrawal after reload and cannot be cancelled like Barbarian Rage', () => {
    const party = stock('potion-anger-iii')
    const board = newEncounter(1)
    board.heroIds = [1]
    board.tokens = [
      { id: 1, heroId: 1, x: 1, y: 1, name: 'Lia', kind: 'hero', color: 'green', symbol: 'initials' },
      { id: 2, enemyId: 4, name: 'Wolf', x: 2, y: 1, kind: 'enemy', color: 'red', symbol: 'skull' },
    ]
    board.enemies = [{ id: 4, profileId: 'wolf', name: 'Wolf', hp: 12, maxHp: 12, armor: 1, morale: null, attacks: '', conditions: [] }]
    const battle = beginLeagueBattle(board, party.heroes, 15260)!
    battle.focus = { 1: [{ spell: 'ward', targets: [1], source: 0, paidThrough: 1 }] }
    const key = availableLeagueRecovery(party.heroes[0])[0].line.key
    const used = advanceLeagueBattle(battle, { kind: 'recovery', key, hero: 1 })!
    expect(used.focus?.[1]).toBeUndefined()
    expect(used.encounter.acted?.heroIds).toContain(1)
    const restored = reload({ ...party, distanceFromTown: 8, heroes: used.heroes, battle: used })!.battle!
    expect(leagueWithdrawal(restored)?.blocked).toBe('berserk')
    expect(advanceLeagueBattle(restored, { kind: 'prepare-breath', hero: 1 })).toBeUndefined()
    expect(advanceLeagueBattle(restored, { kind: 'end-turn' })!.heroes[0].anger?.die).toBe(8)
  })
})

describe('Potion of Polymorph', () => {
  const item = 'potion-polymorph'
  function battleFor(party: PartySave, seed = 15260) {
    const board = newEncounter(1)
    board.columns = board.rows = 20
    board.heroIds = [1]
    board.tokens = [
      { id: 1, heroId: 1, x: 8, y: 8, name: 'Lia', kind: 'hero', color: 'green', symbol: 'initials' },
      { id: 2, enemyId: 4, name: 'Wolf', x: 16, y: 8, kind: 'enemy', color: 'red', symbol: 'skull' },
    ]
    board.enemies = [{ id: 4, profileId: 'wolf', name: 'Wolf', hp: 12, maxHp: 12, armor: 1, morale: null, attacks: '', conditions: [] }]
    const battle = beginLeagueBattle(board, party.heroes, seed)!
    return { ...party, battle, distanceFromTown: 8 }
  }

  it.each(potionBeastForms)('selects $id, restores the shared form and expires without spending Focus', ({ id }) => {
    const party = battleFor(stock(item))
    const result = advanceLeagueBattle(party.battle, { kind: 'recovery', key: item, hero: 1, shape: { form: id } })!
    const saved = reload({ ...party, battle: result, heroes: result.heroes })!.battle!
    const hero = saved.heroes[0]
    const form = saved.encounter.druidForms![0]
    expect(form).toMatchObject({ profileId: id, heroId: 1 })
    expect(saved.encounter.acted?.heroIds).toContain(1)
    expect(deriveCharacter(hero.choices).gear.lines.find(l => l.key === item)?.carried).toBe(1)
    expect(saved.focus).toBeUndefined()
    expect(leagueBattleHeroes(saved)[0].hp).toBe(4)
    const actions = gmHeroActions(leagueCombatHero(hero), 'touch', form).filter(a => a.id.startsWith('beast-'))
    const strikes = formAttacks(saved.encounter, hero)
    const area = beastArea(saved.encounter, hero)
    expect([...strikes.map(a => a.id), ...(area ? [area.id] : [])].sort()).toEqual(actions.map(a => a.id).sort())
    expect(strikes.length).toBeGreaterThan(0)
    expect(agePotions(hero, 359).choices.tracking?.potionForm).toBe(id)
    expect(agePotions(hero, 360).choices.tracking?.potionForm).toBeUndefined()
  })

  it('resolves all 36 d66 results, preserving unassigned names until a single profile decision', () => {
    const seeds = new Map<number, number>()
    for (let i = 1; i < 10000 && seeds.size < 36; i++) {
      const seed = i * 65537
      const [a, b] = leagueDice(seed).roll([{ sides: 6, count: 2 }]).groups[0].dice.flat()
      seeds.set(a * 10 + b, seed)
    }
    expect(seeds.size).toBe(36)
    const missing: number[] = []
    for (const [face, seed] of seeds) {
      expect(randomPotionEntry(face)).toBeDefined()
      const party = battleFor(stock(item), seed)
      const used = advanceLeagueBattle(party.battle, { kind: 'recovery', key: item, hero: 1, shape: { roll: true } })!
      const saved = reload({ ...party, heroes: used.heroes, battle: used })!
      expect(shapeDose(saved.heroes[0])?.face).toBe(face)
      const profile = face === 44 ? 'snake-pit-viper' : [53, 54].includes(face) ? 'cat-great' : randomPotionForm(face)?.id
      expect(needsProfile(saved.heroes[0])).toBe(!profile)
      if (!profile) {
        missing.push(face)
        expect(advanceLeagueBattle(saved.battle!, { kind: 'end-turn' })).toBeUndefined()
      }
      const fallback = face === 32 ? 'horse-war' : face === 56 ? 'shark-great-white' : 'dog'
      if (fallback !== 'dog') expect(settlePotionProfile(saved, 'leech-giant')).toBeUndefined()
      const variant = !profile && fallback === 'dog' ? 1 : 0
      const settled = profile ? saved : reload(settlePotionProfile(saved, fallback, variant)!)!
      expect(settled.battle?.encounter.druidForms?.[0]).toMatchObject({ profileId: profile ?? fallback, variant })
      expect(settlePotionProfile(settled, 'wolf')).toBeUndefined()
      expect(settled.battle?.random).toBe(used.random)
      expect(settled.battle?.encounter.acted?.heroIds).toEqual([1])
      expect(deriveCharacter(settled.heroes[0].choices).gear.lines.find(l => l.key === item)?.carried).toBe(1)
    }
    expect(missing.sort()).toEqual([12, 14, 21, 24, 31, 32, 33, 41, 42, 51, 52, 56, 61, 64])
  })

  it('prices a cramped body as difficult terrain and restores its footprint after moving clear', () => {
    const party = battleFor(stock(item))
    party.battle.encounter.tokens[1].x = 9
    const used = advanceLeagueBattle(party.battle, { kind: 'recovery', key: item, hero: 1, shape: { form: 'elephant' } })!
    const point = { x: 8, y: 11 }
    expect(leagueBattleMoves(used, 1, 'walk').find(p => p.x === 8 && p.y === 11)?.cost).toBe(30)
    expect(used.encounter.tokens).toHaveLength(2)
    const moved = advanceLeagueBattle(used, { kind: 'move', hero: 1, point, mode: 'walk' })!
    const saved = reload({ ...party, battle: moved, heroes: moved.heroes })!.battle!
    expect(saved.encounter.tokens[0].width).toBeGreaterThan(1)
    expect(saved.encounter.tokens[0].movement?.spent).toBe(30)
  })

  it('flies in a hawk body and uses its defenses on a plate without changing room geometry', () => {
    const entered = enterExploration(savedFloorTrapExploration())!
    const changed = usePartyRecovery({ ...entered, heroes: stock(item).heroes }, 1, item, 1, { form: 'hawk' })!
    const move = { kind: 'explore-move', hero: 1, mode: 'fly', point: { x: 1, y: 3 } } as const
    const over = reload(advanceExploration(changed, move)!)!
    expect(over.exploration?.trap).toBeUndefined()
    expect(roadCheckData(over.heroes[0], 'reflex').armor).toBe(0)
    const land = reload(advanceExploration(over, { ...move, point: { x: 1, y: 2 } })!)!
    const check = explorationTrapProfile(land)!
    expect(check.form?.profileId).toBe('hawk')
    expect(trapProtection(check).armor).toBe(0)
    expect(land.exploration?.rooms[0].druidForms).toBeUndefined()
    expect(shapeDose(land.heroes[0])?.rounds).toBe(240)
  })

  it('rejects invalid bodies, keeps an imported dose through combat entry and restores its marker on expiry', () => {
    const party = stock(item)
    expect(usePartyRecovery(party, 1, item, 1)).toBeUndefined()
    expect(usePartyRecovery(party, 1, item, 1, { form: 'archer' })).toBeUndefined()
    const changed = usePartyRecovery(party, 1, item, 1, { form: 'wolf' })!
    expect(usePartyRecovery(changed, 1, item, 1, { form: 'bear' })).toBeUndefined()
    const hero = { ...changed.heroes[0], potions: undefined }
    const last = agePotions(hero, 359)
    const entered = battleFor({ ...changed, heroes: [last] })
    expect(entered.battle.encounter.druidForms?.[0].profileId).toBe('wolf')
    const lastRound = advanceLeagueBattle(entered.battle, { kind: 'end-turn' })!
    if (lastRound.pending?.kind !== 'defense') throw new Error('Expected the wolf to close and bite')
    expect(lastRound.encounter.druidForms?.[0].profileId).toBe('wolf')
    const key = lastRound.pending.exchange.queue[0].key
    const rolled = advanceLeagueBattle(lastRound, { key, kind: 'save-roll', choice: 'roll' })!
    const accepted = advanceLeagueBattle(rolled, { key, kind: 'save-accept' })!
    const after = accepted.pending ? advanceLeagueBattle(accepted, { key, kind: 'save-apply' })! : accepted
    expect(after.phase).toBe('heroes')
    expect(after.encounter.time.round).toBe(2)
    expect(after.encounter.druidForms).toBeUndefined()
    expect(after.heroes[0].choices.tracking?.potionForm).toBeUndefined()
    expect(reload({ ...entered, battle: after, heroes: after.heroes })).toBeDefined()
  })
})

describe('ESP and focused senses', () => {
  const potion = 'potion-esp'
  const focus = { kind: 'sight', source: potion, cost: 'focus', hero: 1 } as const
  const shot = { kind: 'weapon', hero: 1, request: { weapon: 'unarmed', skill: 'brawl', source: 'blunt', target: 4 } } as const
  function ready(party: PartySave) {
    const board = newEncounter(1)
    board.heroIds = [1]
    board.tokens = [
      { id: 1, heroId: 1, x: 1, y: 1, name: 'Lia', kind: 'hero', color: 'green', symbol: 'initials' },
      { id: 2, enemyId: 4, name: 'Wolf', x: 2, y: 1, kind: 'enemy', color: 'red', symbol: 'skull' },
    ]
    board.enemies = [{ id: 4, profileId: 'wolf', name: 'Wolf', hp: 12, maxHp: 12, armor: 1, morale: null, attacks: '', conditions: ['invisible'] }]
    return beginLeagueBattle(board, party.heroes, 15260)!
  }
  function edge(battle: ReturnType<typeof ready>) {
    const attack = advanceLeagueBattle(battle, shot)?.pending
    if (attack?.kind !== 'weapon') throw new Error('Expected attack')
    return leagueWeaponPreview(attack.attack)?.edge
  }
  function defense(battle: ReturnType<typeof ready>) {
    const turn = advanceLeagueBattle(battle, { kind: 'end-turn' })!
    const pending = reload({ ...stock(), heroes: turn.heroes, distanceFromTown: 8, battle: turn })!.battle!.pending
    if (pending?.kind !== 'defense') throw new Error('Expected defense')
    const { exchange } = pending
    return leagueEnemySave(exchange, exchange.queue[0].key)?.edge
  }

  const eyes = 'potion-clairvoyance'
  const ears = 'potion-clairaudience'
  const link = { kind: 'link-sense', hero: 1, potion: eyes, token: 3 } as const
  function remote(potion: string) {
    const state = ready(drink(stock(potion), potion)!)
    const board = state.encounter
    board.enemies[0].conditions = []
    board.enemies.push({ ...board.enemies[0], id: 5, name: 'Observer', conditions: [] })
    board.tokens.push({ ...board.tokens[1], id: 3, enemyId: 5, name: 'Observer', x: 1, y: 4 })
    board.spellZones = [{ id: 1, caster: 1, kind: 'fog', duration: 'round', cells: [{ x: 1, y: 1 }] }]
    return state
  }
  function resume(state: ReturnType<typeof ready>) {
    return reload({ ...stock(), heroes: state.heroes, distanceFromTown: 8, battle: state })?.battle
  }
  it('chooses one observer, retaining focus and spending neither resource for the link', () => {
    const state = remote(eyes)
    expect(edge(state)).toBe(-1)
    const active = advanceLeagueBattle(state, link)!
    expect(edge(active)).toBe(0)
    expect(active.encounter.acted).toEqual(state.encounter.acted)
    expect(active.skippedMoves).toEqual(state.skippedMoves)
    expect(active.focus).toEqual(state.focus)
    const aiming = advanceLeagueBattle(active, shot)!
    expect(resume(aiming)?.pending?.kind).toBe('weapon')
    expect(advanceLeagueBattle(aiming, link)).toBeUndefined()
    expect(resume({ ...aiming, links: undefined })).toBeUndefined()
    const changed = advanceLeagueBattle(active, { ...link, token: 2 })!
    expect(changed.links).toHaveLength(1)
    expect(edge(changed)).toBe(-1)
    const dropped = advanceLeagueBattle(active, link)!
    expect(dropped.links).toBeUndefined()
    expect(edge(dropped)).toBe(-1)
  })
  it('loses the borrowed view to blindness, fog or a wall and never borrows a hidden being', () => {
    const state = advanceLeagueBattle(remote(eyes), link)!
    const board = state.encounter
    const donor = board.enemies[1]
    donor.conditions = ['blinded']
    expect(edge(state)).toBe(-1)
    donor.conditions = []
    board.spellZones![0].cells.push({ x: 1, y: 4 })
    expect(edge(state)).toBe(-1)
    board.spellZones![0].cells.pop()
    board.tokens[2].publication = { visible: false }
    expect(senseOptions(state, 1, eyes)).toHaveLength(1)
    expect(resume(state)).toBeUndefined()
    board.tokens[2].publication = undefined
    board.tokens.push({ id: 4, name: 'Wall', x: 1, y: 3, kind: 'object', color: 'ink', symbol: 'wall', terrain: 'wall' })
    expect(perceptionFor(state, 1)).toBeUndefined()
    expect(edge(state)).toBe(-1)
    expect(advanceLeagueBattle({ ...state, links: undefined }, link)).toBeUndefined()
    board.tokens.pop()
    expect(edge(state)).toBe(0)
    board.tokens[1].x = 5
    board.tokens.push({ id: 4, name: 'Wall', x: 3, y: 1, kind: 'object', color: 'ink', symbol: 'wall', terrain: 'wall' })
    expect(advanceLeagueBattle(state, shot)).toBeUndefined()
  })
  it('uses all selected listeners after a Thunderstone, until disconnected, deafened or expired', () => {
    const state = remote(ears)
    const effect = { id: 1, name: 'thunderstone', timing: 'round' as const, remaining: 1 }
    state.effects[1] = [effect]
    expect(canHear(state, 1)).toBe(false)
    const listen = { ...link, potion: ears } as const
    const first = advanceLeagueBattle(state, listen)!
    const both = advanceLeagueBattle(first, { ...listen, token: 2 })!
    expect(resume(both)?.links).toHaveLength(2)
    both.encounter.enemies[1].effects = [effect]
    expect(canHear(both, 1)).toBe(true)
    const one = advanceLeagueBattle(both, { ...listen, token: 2 })!
    expect(canHear(one, 1)).toBe(false)
    expect(advanceLeagueBattle(one, { ...listen, token: 0 })!.links).toBeUndefined()
    one.heroes[0].potions![0].rounds = 1
    one.encounter.enemies.forEach(e => e.conditions.push('paralyzed'))
    const next = advanceLeagueBattle(one, { kind: 'end-turn' })!
    expect(next.heroes[0].potions).toBeUndefined()
    expect(next.links).toBeUndefined()
    expect(resume(next)).toBeDefined()
  })

  it('distinguishes drinking, focusing and releasing while preserving costs and defense across reload', () => {
    const start = ready(stock(potion))
    expect(advanceLeagueBattle(start, focus)).toBeUndefined()
    const drank = advanceLeagueBattle(start, { kind: 'recovery', key: potion, hero: 1 })!
    expect(drank.encounter.acted?.heroIds).toEqual([1])
    expect(defense(drank)).toBe('hinder')
    const active = advanceLeagueBattle(drank, focus)!
    expect(focusedSight(active.focus, 1)).toBe(potion)
    expect(advanceLeagueBattle(active, focus)).toBeUndefined()
    expect(defense(active)).toBeUndefined()
    expect(active.skippedMoves).toEqual([])
    expect(active.heroes[0].potions?.[0].rounds).toBe(360)
    const released = advanceLeagueBattle(active, { kind: 'drop-focus', spell: potion, hero: 1 })!
    expect(defense(released)).toBe('hinder')
    expect(advanceLeagueBattle(released, focus)?.heroes[0].potions).toEqual(active.heroes[0].potions)
  })

  it('respects visibility, solid barriers, mindless opponents and ordinary sighting on release', () => {
    const state = ready(drink(stock(potion), potion)!)
    expect(edge(state)).toBe(-1)
    const active = advanceLeagueBattle(state, focus)!
    expect(edge(active)).toBe(0)
    const board = active.encounter
    const token = board.tokens[1]
    expect(sensesBeing(board, 1, { ...token, publication: { visible: false } }, potion)).toBe(false)
    for (const profileId of ['dungeonheart', 'flying-sword', 'grey-ooze', 'ochre-jelly', 'gelatinous-cube']) {
      const room = { ...board, enemies: [{ ...board.enemies[0], profileId }] }
      expect(sensesBeing(room, 1, token, potion)).toBe(false)
      expect(sensesBeing(room, 1, token, 'ability-witchsight')).toBe(true)
    }
    const blocked = { ...board, tokens: [...board.tokens, { id: 3, name: 'Wall', x: 3, y: 1,
      kind: 'object' as const, color: 'ink' as const, symbol: 'wall' as const, terrain: 'wall' as const }] }
    expect(sensesBeing(blocked, 1, { ...token, x: 4 }, potion)).toBe(false)
    expect(sensesBeing(blocked, 1, { ...token, x: 4 }, 'ability-telepath')).toBe(true)
  })

  it('loses the potion and Focus on the last round, even if a different check is pending later', () => {
    const state = ready(drink(stock(potion), potion)!)
    state.heroes[0].potions![0].rounds = 1
    state.encounter.tokens[1].x = 10
    state.encounter.enemies[0].conditions.push('paralyzed')
    const active = advanceLeagueBattle(state, focus)!
    const next = advanceLeagueBattle(active, { kind: 'end-turn' })!
    expect(next.encounter.time.round).toBe(2)
    expect(next.focus).toBeUndefined()
    expect(next.heroes[0].potions).toBeUndefined()
    expect(advanceLeagueBattle(next, focus)).toBeUndefined()
  })

  it.each(['telepath', 'witchsight'] as const)('pays either Move or Action to focus on %s and distinguishes fog', id => {
    const party = stock()
    const c = party.heroes[0].choices
    c.perks = { initial: { id } }
    if (id === 'telepath') {
      c.array = 6
      c.base = { ...c.base, awareness: 3, reason: 7, luck: 2 }
      c.trainings = { ...c.trainings, 2: 'arcana', 3: 'craft' }
      c.tracking!.luck = 2
    } else c.trainings = { ...c.trainings, 0: 'arcana' }
    expect(deriveCharacter(c).countPerk(id)).toBe(1)
    const start = ready(party)
    const command = { ...focus, source: ('ability-' + id) as 'ability-telepath' | 'ability-witchsight' }
    expect(advanceLeagueBattle(start, command)).toBeUndefined()
    const acted = advanceLeagueBattle(start, { ...command, cost: 'action' })!
    expect(acted.encounter.acted?.heroIds).toEqual([1])
    expect(acted.skippedMoves).toEqual([])
    const moved = advanceLeagueBattle(start, { ...command, cost: 'move' })!
    expect(moved.skippedMoves).toEqual([1])
    expect(moved.encounter.acted?.heroIds).toEqual([])
    expect(edge(moved)).toBe(0)
    expect(defense(moved)).toBeUndefined()
    expect(defense(acted)).toBeUndefined()
    moved.encounter.spellZones = [{ id: 1, caster: 1, kind: 'fog', duration: 'round', cells: [{ x: 2, y: 1 }] }]
    expect(edge(moved)).toBe(id === 'telepath' ? 0 : -1)
  })
})

describe('Control potions', () => {
  const beast = 'potion-control-beast'
  const attempt = { kind: 'control-roll', choice: 'roll', hero: 1, enemy: 4, potion: beast, cost: 'move' } as const
  const accept = { kind: 'control-accept' } as const
  const command = { kind: 'command-control', hero: 1, cost: 'action' } as const
  const pass = { kind: 'control-passage', hero: 1 } as const

  function start(seed = 15260) {
    const party = drink(stock(beast), beast)!
    const board = newEncounter(1)
    board.heroIds = [1]
    board.tokens = [
      { id: 1, heroId: 1, x: 1, y: 1, name: 'Lia', kind: 'hero', color: 'green', symbol: 'initials' },
      { id: 2, enemyId: 4, name: 'Wolf', x: 2, y: 1, kind: 'enemy', color: 'red', symbol: 'skull' },
    ]
    board.enemies = [{ id: 4, profileId: 'wolf', name: 'Wolf', hp: 12, maxHp: 12, armor: 1, morale: null, attacks: '', conditions: [] }]
    return beginLeagueBattle(board, party.heroes, seed)!
  }
  function resume(state: ReturnType<typeof start>) {
    return reload({ ...stock(), heroes: state.heroes, distanceFromTown: 8, battle: state })?.battle
  }

  it.each([
    ['beast', ['spider-giant', 'wolf', 'owl-bear', 'warp-beast']],
    ['person', ['goblin', 'bugbear', 'archer']],
    ['monster', ['skeleton', 'basilisk']],
    ['none', ['ogre', 'dungeonheart', 'gelatinous-cube']],
  ] as const)('uses the printed type for %s', (type, profiles) => {
    for (const id of profiles) for (const suffix of ['beast', 'person', 'monster'] as const) {
      expect(controlType(id, `potion-control-${suffix}`), id).toBe(suffix === type)
    }
  })

  it('locks the target, roll and price until accepted, then allows a peaceful order only once', () => {
    const initial = start()
    const rolled = resume(advanceLeagueBattle(initial, attempt)!)!
    expect(rolled.pending?.kind).toBe('control')
    expect(rolled.skippedMoves).toEqual([])
    expect(advanceLeagueBattle(rolled, attempt)).toBeUndefined()
    expect(advanceLeagueBattle(rolled, { ...attempt, cost: 'action' })).toBeUndefined()
    expect(advanceLeagueBattle(rolled, { kind: 'end-turn' })).toBeUndefined()
    expect(advanceLeagueBattle(rolled, { ...accept, useAction: true })).toBeUndefined()
    const active = resume(advanceLeagueBattle(rolled, accept)!)!
    expect(active.skippedMoves).toEqual([1])
    expect(active.encounter.enemies[0].conditions).toContain('charmed')
    expect(active.encounter.tokens[1].side).toBe('neutral')
    expect(advanceLeagueBattle(active, pass)).toBeUndefined()
    expect(advanceLeagueBattle(active, { ...command, cost: 'move' })).toBeUndefined()
    expect(resume({ ...active, control: undefined })).toBeUndefined()
    expect(resume({ ...active, focus: undefined })).toBeUndefined()
    const ready = resume(advanceLeagueBattle(active, command)!)!
    expect(ready.encounter.acted?.heroIds).toEqual([1])
    expect(advanceLeagueBattle(ready, command)).toBeUndefined()
    const settled = resume(advanceLeagueBattle(ready, pass)!)!
    expect(settled.phase).toBe('victory')
    expect(settled.controlPass).toBe(true)
    expect(settled.encounter.enemies[0].hp).toBe(12)
    expect(settled.encounter.enemies[0].conditions).not.toContain('charmed')
    expect(settled.encounter.tokens[1].side).toBe('neutral')
    expect(advanceLeagueBattle(settled, pass)).toBeUndefined()
  })

  it('keeps unpublished targets out of the list and refuses a different creature type', () => {
    const state = start()
    const board = state.encounter
    board.enemies[0].profileId = 'goblin'
    expect(controlTargets(state, 1, beast)[0].reason).toBe('type')
    expect(advanceLeagueBattle(state, attempt)).toBeUndefined()
    board.tokens[1].publication = { visible: false }
    expect(controlTargets(state, 1, beast)).toEqual([])
  })

  it('keeps critical Will rewards exclusive across reload', () => {
    const rolled = resume(advanceLeagueBattle(start(15600), attempt)!)!
    expect(advanceLeagueBattle(rolled, { ...accept, takeLuck: true, useAction: true })).toBeUndefined()
    const action = resume(advanceLeagueBattle(rolled, { ...accept, useAction: true })!)!
    expect(action.control?.[0].commanded).toBe(1)
    expect(advanceLeagueBattle(action, command)).toBeUndefined()
    expect(advanceLeagueBattle(action, pass)?.phase).toBe('victory')
    const luck = resume(advanceLeagueBattle(rolled, { ...accept, takeLuck: true })!)!
    expect(luck.control?.[0].commanded).toBeUndefined()
    expect(leagueBattleHeroes(luck)[0].combat!.luck).toBe(leagueBattleHeroes(action)[0].combat!.luck! + 1)
  })

  it('charges failed control without creating a bond', () => {
    const state = start(1)
    const failed = resume(advanceLeagueBattle(advanceLeagueBattle(state, attempt)!, accept)!)!
    expect(failed.skippedMoves).toEqual([1])
    expect(failed.control).toBeUndefined()
    expect(failed.focus).toBeUndefined()
    expect(failed.encounter.enemies[0].conditions).toEqual([])
  })

  it('adds Lethal Precision to a successful order and retains the actual damage across reload', () => {
    const state = start()
    const board = state.encounter
    board.enemies.push({ ...board.enemies[0], id: 5, hp: 60, maxHp: 60, armor: 0 })
    board.tokens.push({ ...board.tokens[1], id: 3, enemyId: 5, x: 3 })
    board.heroIds.push(2)
    board.tokens.push({ ...board.tokens[0], heroId: 2, id: 6, x: 0, name: 'Nilo' })
    const joined = beginLeagueBattle(board, [...state.heroes, { id: 2, choices: leagueReferenceParty(4)[2] }], state.random)!
    const active = advanceLeagueBattle(advanceLeagueBattle(joined, attempt)!, accept)!
    const ready = advanceLeagueBattle(active, command)!
    const strike = beingOptions(ready, leagueBattleHeroes(ready), ready.encounter.enemies[0])!.strikes[0]
    const attack = { kind: 'strike-being', target: 5, hero: 1, being: 4, action: strike.action.id } as const
    const marked = advanceLeagueBattle(ready, { kind: 'hunters-mark', hero: 2, target: 5 })!
    const ordinary = advanceLeagueBattle({ ...ready, random: 15500 }, attack)!
    const boosted = resume(advanceLeagueBattle({ ...marked, random: 15500 }, attack)!)!
    expect(boosted.lastOrder?.precision).toBe(1)
    expect(boosted.lastOrder?.damage).toBe(ordinary.lastOrder!.damage + 1)
    expect(boosted.encounter.enemies[1].hp).toBe(ordinary.encounter.enemies[1].hp - 1)
    expect(boosted.random).toBe(ordinary.random)
  })

  it('orders a strike against a hostile target and remembers the spent turn even after release', () => {
    const state = start()
    const board = state.encounter
    board.enemies.push({ ...board.enemies[0], id: 5, hp: 60, maxHp: 60 })
    board.tokens.push({ ...board.tokens[1], id: 3, enemyId: 5, x: 3 })
    const active = advanceLeagueBattle(advanceLeagueBattle(state, attempt)!, accept)!
    const ready = advanceLeagueBattle(active, command)!
    expect(advanceLeagueBattle(ready, pass)).toBeUndefined()
    const strike = beingOptions(ready, leagueBattleHeroes(ready), ready.encounter.enemies[0])!.strikes[0]
    const attack = { kind: 'strike-being', target: 5, hero: 1, being: 4, action: strike.action.id } as const
    expect(advanceLeagueBattle(ready, { ...attack, target: 4 })).toBeUndefined()
    const acted = resume(advanceLeagueBattle(ready, attack)!)!
    expect(acted.lastOrder).toMatchObject({ being: 4, target: 5, leadership: true, mana: 0 })
    expect(advanceLeagueBattle(acted, attack)).toBeUndefined()
    const released = resume(advanceLeagueBattle(acted, { kind: 'drop-focus', hero: 1, spell: beast })!)!
    expect(released.control).toBeUndefined()
    expect(released.encounter.tokens[1].side).toBe('opposition')
    expect(released.encounter.acted?.enemyIds).toContain(4)
    // The action receipt clears on the next input. The spent attack must persist.
    expect(released.lastOrder).toBeUndefined()
    const turn = advanceLeagueBattle(released, { kind: 'end-turn' })!
    if (turn.pending?.kind === 'defense') expect(turn.pending.exchange.enemyId).toBe(5)
    else expect(turn.encounter.time.round).toBe(2)
  })

  it('ends a bond at expiry and restores hostility without erasing the creature', () => {
    const state = start()
    state.heroes[0].potions![0].rounds = 1
    const active = advanceLeagueBattle(advanceLeagueBattle(state, attempt)!, accept)!
    const next = resume(advanceLeagueBattle(active, { kind: 'end-turn' })!)!
    expect(next.encounter.time.round).toBe(2)
    expect(next.control).toBeUndefined()
    expect(next.focus).toBeUndefined()
    expect(next.encounter.tokens[1].side).toBe('opposition')
    expect(next.encounter.enemies[0].conditions).not.toContain('charmed')
  })
})

describe('Gaseous Form', () => {
  const potion = 'potion-gaseous-form'
  function equipped() {
    const party = stock(potion, 'dagger', 'shield')
    party.heroes[0].choices.weapons = [{ item: 'dagger', copy: 1, grip: '1h' }, { item: 'shield', copy: 1, grip: '1h' }]
    return party
  }

  it('leaves one copy of each worn or equipped item on the floor, no treasure credit on recovery', () => {
    const room = enterExploration(savedFloorTrapExploration())!
    const before = { ...room, heroes: equipped().heroes }
    const next = reload(drink(before, potion)!)!
    const pile = next.exploration!.containers!.find(c => c.shed)!
    expect(pile.items.map(item => [item.id, item.quantity])).toEqual([['dagger', 1], ['shield', 1], ['casual-clothes', 1]])
    expect(pile.recovery).toBe(true)
    const sheet = deriveCharacter(next.heroes[0].choices)
    expect(sheet.gear.equipped).toHaveLength(0)
    expect(sheet.gear.wornClothing).toBeUndefined()
    expect(sheet.gear.lines.find(l => l.key === 'dagger')?.carried).toBe(1)
    expect(changeLeagueArmor(next.heroes[0], 'leather')).toBeUndefined()
    const take = { kind: 'container-item', token: pile.token, hero: 1, item: 'dagger', quantity: 1 } as const
    const saved = reload(advanceExploration(next, take)!)!
    expect(advanceExploration(saved, take)).toBeUndefined()
    expect(saved.expedition).toEqual(before.expedition)
    expect(saved.exploration!.scenes).toBe(before.exploration!.scenes)
    expect(deriveCharacter(saved.heroes[0].choices).gear.lines.find(l => l.key === 'dagger')?.carried).toBe(2)
    expect(before.heroes[0].choices.weapons).toHaveLength(2)
  })

  function ready() {
    const party = equipped()
    const board = newEncounter(1)
    board.heroIds = [1]
    board.tokens = [
      { id: 1, heroId: 1, x: 1, y: 1, name: 'Lia', kind: 'hero', color: 'green', symbol: 'initials' },
      { id: 2, enemyId: 4, name: 'Wolf', x: 2, y: 1, kind: 'enemy', color: 'red', symbol: 'skull' },
      { id: 3, name: 'Cracks', kind: 'object', color: 'ink', symbol: 'wall', terrain: 'wall', x: 3, y: 0, width: 1, height: 6 },
    ]
    board.enemies = [{ id: 4, profileId: 'wolf', name: 'Wolf', hp: 12, maxHp: 12, armor: 1, morale: null, attacks: '', conditions: [] }]
    const start = beginLeagueBattle(board, party.heroes, 1)!
    return advanceLeagueBattle(start, { kind: 'recovery', key: potion, hero: 1 })!
  }

  it('keeps coated daggers distinct on a reload and does not apply the oil twice', () => {
    const room = enterExploration(savedFloorTrapExploration())!
    const party = { ...room, heroes: equipped().heroes }
    const c = party.heroes[0].choices
    c.weapons[1] = { item: 'dagger', copy: 2, grip: '1h' }
    c.tracking!.weaponOils = [{ item: 'dagger', copy: 2, oil: 'oil-bladefire' }]
    const dropped = reload(drink(party, potion)!)!
    const pile = dropped.exploration!.containers!.find(c => c.shed)!
    expect(pile.items.find(entry => entry.id === 'dagger')?.quantity).toBe(2)
    expect(pile.preserved).toEqual([{ item: 'dagger', oil: 'oil-bladefire' }])
    const take = { kind: 'container-item', token: pile.token, hero: 1, item: 'dagger', quantity: 1 } as const
    const plain = reload(advanceExploration(dropped, { ...take, index: -1 })!)!
    expect(plain.heroes[0].choices.tracking?.weaponOils?.length ?? 0).toBe(0)
    expect(advanceExploration(plain, { ...take, index: -1 })).toBeUndefined()
    expect(advanceExploration(plain, { ...take, index: 1 })).toBeUndefined()
    const coated = reload(advanceExploration(plain, { ...take, index: 0 })!)!
    expect(coated.heroes[0].choices.tracking?.weaponOils).toEqual([{ item: 'dagger', copy: 2, oil: 'oil-bladefire' }])
    const first = reload(advanceExploration(dropped, take)!)!
    const both = reload(advanceExploration(first, take)!)!
    for (const saved of [first, both]) {
      expect(saved.heroes[0].choices.tracking?.weaponOils).toEqual([{ item: 'dagger', copy: 1, oil: 'oil-bladefire' }])
      expect(saved.exploration!.containers!.find(c => c.shed)?.preserved).toBeUndefined()
    }
    pile.preserved![0].oil = 'invalid'
    expect(reload(dropped)).toBeUndefined()
  })

  it('keeps the wear of the correct metal armor through a drop and recovery', () => {
    const room = enterExploration(savedFloorTrapExploration())!
    const party = { ...room, heroes: equipped().heroes }
    const c = party.heroes[0].choices
    c.tracking!.inventory!.push({ id: 'medium-armor', metal: 'gold', quantity: 1 })
    c.armor = 'medium-armor@gold'
    c.rulings = { ...c.rulings, ['metal-' + c.armor]: 'confirmed' }
    c.tracking!.equipmentState = [{ item: c.armor, copy: 1, armorWear: 2, worn: true }]
    const dropped = reload(drink(party, potion)!)!
    const pile = dropped.exploration!.containers!.find(c => c.shed)!
    expect(pile.preserved).toEqual([{ item: c.armor, state: { item: c.armor, copy: 1, armorWear: 2 } }])
    const saved = reload(advanceExploration(dropped, { kind: 'container-item', token: pile.token, hero: 1, item: c.armor, quantity: 1 })!)!
    expect(saved.heroes[0].choices.tracking?.equipmentState).toEqual([{ item: c.armor, copy: 1, armorWear: 2 }])
    expect(deriveCharacter(saved.heroes[0].choices).gear.wornArmor).toBeUndefined()
  })

  it('passes through cracks but cannot land on a wall or actor and keeps the original drop after movement', () => {
    const state = ready()
    expect(state.thrownWeapons).toHaveLength(3)
    const phase = advanceLeagueBattle(state, { kind: 'movement-mode', mode: 'phase', hero: 1 })!
    const options = leagueBattleMoves(phase, 1, 'phase')
    expect(options.some(p => p.x === 3 && p.y < 6 || p.x === 2 && p.y === 1)).toBe(false)
    expect(options.find(p => p.x === 4 && p.y === 1)?.cost).toBe(15)
    const moved = advanceLeagueBattle(phase, { kind: 'move', hero: 1, mode: 'phase', point: { x: 4, y: 1 } })!
    const saved = reload({ ...stock(), distanceFromTown: 8, heroes: moved.heroes, battle: moved })!.battle!
    expect(saved.thrownWeapons?.every(p => p.shed && p.x === 1 && p.y === 1)).toBe(true)
    expect(saved.encounter.tokens[0].x).toBe(4)
    expect(saved.encounter.tokens[2].terrain).toBe('wall')
    expect(saved.encounter.acted?.heroIds).toEqual([1])
  })

  it('blocks ordinary attack damage even on a failed Save, including a reload on the last round', () => {
    const state = ready()
    state.heroes[0].potions![0].rounds = 1
    const phase = advanceLeagueBattle(state, { kind: 'movement-mode', mode: 'phase', hero: 1 })!
    const turn = advanceLeagueBattle(phase, { kind: 'end-turn' })!
    if (turn.pending?.kind !== 'defense') throw new Error('Expected bite')
    const key = turn.pending.exchange.queue[0].key
    expect(leagueSaveRisk(turn.pending.exchange, key)?.protected).toBe(true)
    const rolled = advanceLeagueBattle(turn, { kind: 'save-roll', key, choice: 'roll' })!
    const saved = reload({ ...stock(), distanceFromTown: 8, heroes: rolled.heroes, battle: rolled })!.battle!
    const result = advanceLeagueBattle(saved, { kind: 'save-accept', key })!
    const next = result.pending ? advanceLeagueBattle(result, { kind: 'save-apply', key })! : result
    expect(next.lastDefense?.receipt).toMatchObject({ confirmedDamage: 0, confirmedOutcome: 'fail' })
    expect(leagueBattleHeroes(next)[0].gaseous).toBeUndefined()
    expect(next.encounter.tokens[0].movementMode).toBeUndefined()
    expect(next.encounter.time.round).toBe(2)
  })

  it('does not prevent damage from Relics or non-attack effects', () => {
    const state = ready()
    const target = { type: 'hero' as const, id: 1, name: 'Lia', participant: leagueBattleHeroes(state)[0] }
    const enemy = state.encounter.enemies[0]
    const attack = { id: 'hit', names: ['Hit', 'Hit'] as [string, string], header: 'Hit', kind: 'melee' as const,
      procedure: '10 (3d6) Fire', save: 'reflex' as const, range: { feet: 5 } }
    const draft = { ...newGmResolution(attack, 'hit'), outcome: 'fail' as const, rawDamage: 10 }
    expect(gmResolutionPreview(draft, attack, enemy, target).damage).toBe(0)
    expect(gmResolutionPreview({ ...draft, relicDamage: true }, attack, enemy, target).damage).toBeGreaterThan(0)
    expect(gmResolutionPreview(draft, { ...attack, kind: 'cast' }, enemy, target).damage).toBeGreaterThan(0)
  })

  it('stows gear off the board and restores attack and spell permissions at expiry', () => {
    const party = reload(drink(equipped(), potion)!)!
    const hero = party.heroes[0]
    expect(deriveCharacter(hero.choices).gear.equipped).toHaveLength(0)
    expect(deriveCharacter(hero.choices).gear.lines.find(l => l.key === 'shield')?.carried).toBe(2)
    const board = ready().encounter
    const hit = { target: 4, source: 'blunt', skill: 'brawl', weapon: 'unarmed' } as const
    expect(beginLeagueWeaponAttack(board, hero, hit, 2, true)).toBeUndefined()
    expect(beginLeagueWeaponAttack(board, agePotions(hero, 360), hit, 2, true)).toBeDefined()
    const wizard = { ...hero, choices: advancedPlayClass('wizard', 1) }
    wizard.choices.spells = { ...wizard.choices.spells, 'class-1': 'freeze' }
    const cast = { spell: 'freeze', source: 0, delivery: 'remote', targets: [4], damageSteps: 1, tap: 0 } as const
    expect(leagueSpellProfile(board, wizard, { ...cast, targets: [4] }, true)).toBeUndefined()
    expect(leagueSpellProfile(board, agePotions(wizard, 360), { ...cast, targets: [4] }, true)).toBeDefined()
    expect(changeLeagueHand(hero, 'left', 'dagger-1')).toBeUndefined()
  })
})
