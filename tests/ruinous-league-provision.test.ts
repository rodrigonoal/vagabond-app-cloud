import { describe, expect, it, vi } from 'vitest'
import { deriveCharacter } from '@vagabond/domain/character'
import { advanceTownTime, gainStudiedDie } from '../apps/web/src/ruinous-league/town-time'
import { currentResources, planSheetRecovery } from '@vagabond/domain/sheet-tracking'
import { coin } from '@vagabond/domain/choices'
import { beginLeagueBattle, advanceLeagueBattle } from '../apps/web/src/ruinous-league/combat-round'
import { readPartySave, type PartyHero, type PartySave } from '../apps/web/src/ruinous-league/party-save'
import { provisionParty, provisionPlan, recallLimit, supplyOptions, type Provision } from '../apps/web/src/ruinous-league/provision'
import { leagueReferenceParty } from './fixtures/league-reference-party'
import { savedTrappedContainerExploration } from './fixtures/league-exploration'
import { enterExploration, advanceExploration } from '../apps/web/src/ruinous-league/exploration'
import { advancedPlayClass } from './fixtures/class-play'
import { newEncounter } from '@vagabond/domain/gm-table'

const recall = { hero: 1, kind: 'resourceful', item: 'light-armor' } as const
const exchange: Provision = { hero: 1, kind: 'gold-sink', item: 'shortbow', deposits: [{ key: 'longsword', quantity: 1 }] }
const rogue = (): PartyHero => ({ id: 1, choices: leagueReferenceParty()[1] })
function merchant(level = 1): PartyHero {
  const choices = advancedPlayClass('vanguard', level)
  return { id: 1, choices: { ...choices, heroClass: 'merchant', name: 'Zeca', trainings: { 0: 'detect', 1: 'brawl' },
    tracking: { ...choices.tracking, inventory: [{ id: 'longsword', quantity: 1 }, { id: 'rations', quantity: 4 },
      { id: 'light-armor', quantity: 1 }, { id: 'potion-healing-i', quantity: 1 }] } } }
}
const town = (hero: PartyHero): PartySave => ({ heroes: [hero], version: 1, elapsedShifts: 2, distanceFromTown: 0 })
const count = (hero: PartyHero, id: string) => deriveCharacter(hero.choices).gear.inventoryLines.find(l => l.item.id === id)?.carried ?? 0
function fight(hero: PartyHero) {
  const board = newEncounter(1)
  board.heroIds = [1]
  board.enemies = [{ id: 4, profileId: 'wolf', name: 'Wolf', hp: 12, maxHp: 12, armor: 1, morale: null, attacks: '', conditions: [] }]
  board.tokens = [{ id: 1, heroId: 1, kind: 'hero', name: hero.choices.name, x: 1, y: 1, color: 'blue', symbol: 'initials' },
    { id: 2, enemyId: 4, kind: 'enemy', name: 'Wolf', x: 2, y: 1, color: 'red', symbol: 'skull' }]
  return beginLeagueBattle(board, [hero], 15260)!
}

describe('Resourceful and Gold Sink', () => {
  it('respects the fifty silver boundary, price, Luck and real capacity without minting treasure', () => {
    const member = rogue()
    const before = town(member)
    const snapshot = structuredClone(before)
    const after = provisionParty(before, recall)!
    const hero = after.heroes[0]
    expect(count(hero, 'light-armor')).toBe(2)
    expect(hero.choices.tracking?.luck).toBe(3)
    expect(hero.choices.progress).toEqual(member.choices.progress)
    expect(after.elapsedShifts).toBe(2)
    expect(before).toEqual(snapshot)
    expect(supplyOptions(member, recallLimit).every(o => o.price <= coin.silver * 50)).toBe(true)
    for (const item of ['potion-healing-i', 'not-an-item', 'league-diamond', 'materials']) {
      expect(provisionPlan(member, { ...recall, item })).toHaveProperty('error')
    }
    expect(provisionParty(town(merchant()), recall)).toBeUndefined()
    member.choices.tracking = { ...member.choices.tracking, luck: 0 }
    expect(provisionPlan(member, recall)).toEqual({ error: 'luck' })
    member.choices.tracking = { ...member.choices.tracking, luck: 2, inventory: [{ id: 'hammer', quantity: 8 }] }
    expect(provisionPlan(member, recall)).toEqual({ error: 'capacity' })
  })

  it('replaces multiple carried goods once, costs Luck on the result only, and rejects illegal deposits', () => {
    const member = merchant()
    const balance = currentResources(deriveCharacter(member.choices), member.choices.tracking).currency
    const party = town(member)
    const after = provisionParty(party, { ...exchange, deposits: [...exchange.deposits, { key: 'rations', quantity: 2 }] })!
    const hero = after.heroes[0]
    expect(count(hero, 'longsword')).toBe(0)
    expect(count(hero, 'shortbow')).toBe(1)
    expect(count(hero, 'rations')).toBe(2)
    expect(hero.choices.tracking?.luck).toBe(4)
    expect(currentResources(deriveCharacter(hero.choices), hero.choices.tracking).currency).toBe(balance)
    expect(provisionParty(after, exchange)).toBeUndefined()
    const costly = { ...exchange, deposits: [{ key: 'potion-healing-i', quantity: 1 }], item: 'potion-healing-i' }
    expect(provisionParty(party, costly)?.heroes[0].choices.tracking?.luck).toBe(3)
    expect(provisionParty(party, { ...costly, item: 'dagger' })?.heroes[0].choices.tracking?.luck).toBe(4)
    expect(provisionParty(party, { ...exchange, item: 'light-armor' })).toBeUndefined()
    expect(provisionParty(party, { ...exchange, deposits: [...exchange.deposits, ...exchange.deposits] })).toBeUndefined()
    member.choices.weapons = [{ item: 'longsword', copy: 1, grip: '1h' }]
    expect(provisionParty(party, exchange)).toBeUndefined()
  })

  it('leaves the scene, clocks and dice alone and blocks access during a pending disarm', () => {
    const save = savedTrappedContainerExploration(true)
    const member = rogue()
    save.heroes = [member]
    save.exploration!.containers![0].searched = true
    const party = enterExploration(save)!
    const stocked = provisionParty(party, { ...recall, item: 'lockpick' })!
    expect(count(stocked.heroes[0], 'lockpick')).toBe(2)
    expect(stocked.exploration).toEqual(party.exploration)
    const pending = advanceExploration(stocked, { kind: 'container-pick', token: 11, hero: 1, disarm: true })!
    expect(pending.exploration?.check).toBeDefined()
    expect(provisionParty(pending, recall)).toBeUndefined()
  })

  it.each([recall, exchange])('protects the payment window across reload for $kind', request => {
    const member = request.kind === 'resourceful' ? rogue() : merchant()
    const battle = fight(member)
    const command = { ...request, cost: 'move' as const }
    expect(advanceLeagueBattle({ ...battle, missedFirstTurn: [1] }, command)).toBeUndefined()
    const used = advanceLeagueBattle(battle, command)!
    expect(used.random).toBe(battle.random)
    expect(used.skippedMoves).toEqual([1])
    expect(used.encounter.acted?.heroIds ?? []).toEqual([])
    const saved = { ...town(used.heroes[0]), battle: used, distanceFromTown: 8 }
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(saved) })
    let restored: PartySave
    try { restored = readPartySave().party! } finally { vi.unstubAllGlobals() }
    expect(restored.battle?.heroes[0].choices.tracking?.luck).toBe(request.kind === 'resourceful' ? 3 : 4)
    expect(advanceLeagueBattle(restored.battle!, command)).toBeUndefined()
    expect(provisionParty(restored, request)).toBeUndefined()
    const acted = advanceLeagueBattle(battle, { ...request, cost: 'action' })!
    expect(acted.encounter.acted?.heroIds).toEqual([1])
    expect(acted.skippedMoves).toEqual([])
  })
})

describe('Line Goes Up', () => {
  const stakes = (party: PartySave) => party.heroes.map(({ choices }) => choices.tracking?.luck)
  it('counts completed Shifts for the working Merchant only, and Travel for the whole active party', () => {
    const party = town(merchant(2))
    party.heroes.push({ ...merchant(4), id: 2 }, { ...merchant(), id: 3 },
      { ...merchant(2), id: 4, stoneCurse: { endsCondition: true } }, { ...merchant(2), id: 5, fallen: true })
    const before = stakes(party)
    const crafted = advanceTownTime(party, 10, { craft: 1 })!
    expect(stakes(crafted)).toEqual([14, ...before.slice(1)])
    const traveled = advanceTownTime(crafted, 1, true)!
    expect(stakes(traveled)).toEqual([15, 5, ...before.slice(2)])
    expect(stakes(advanceTownTime(traveled, 1)!)).toEqual(stakes(traveled))
    expect(stakes(gainStudiedDie(traveled, 1)!)).toEqual(stakes(traveled))
    expect(stakes(party)).toEqual(before)
    const { choices } = traveled.heroes[0]
    expect(planSheetRecovery(deriveCharacter(choices), choices.tracking, 'rest')?.luck).toBe(5)
    expect(planSheetRecovery(deriveCharacter(choices), choices.tracking, 'breather')?.luck).toBe(16)
  })

  it('does not credit a Merchant who falls during an interrupted Shift', () => {
    const hero = merchant(2)
    hero.choices.tracking = { ...hero.choices.tracking, hp: 1, conditions: [{ id: 'sickened', note: '' }] }
    hero.sickness = [{ id: 1, name: '', condition: 'sickened', timing: 'round', endsCondition: true, die: 4,
      sicknessDamage: { interval: 6, untilRoll: 6 } }]
    const party = { ...town(hero), sicknessRandom: 1 }
    const after = advanceTownTime(party, 1, { craft: 1 })!
    expect(after.heroes[0].fallen).toBe(true)
    expect(stakes(after)).toEqual(stakes(party))
  })
})
