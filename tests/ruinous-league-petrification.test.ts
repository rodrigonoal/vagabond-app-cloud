import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '@vagabond/domain/character'
import { settleStrandedParty, strandedOutcome } from '../apps/web/src/ruinous-league/stranded'
import { stoneParty } from './fixtures/league-stone'
import { advanceLeagueBattle, leagueBattleHeroes } from '../apps/web/src/ruinous-league/combat-round'
import { advanceExploration, returnFromDungeonDefeat } from '../apps/web/src/ruinous-league/exploration'
import { advanceExplorationClock, returnFromCollapse } from '../apps/web/src/ruinous-league/exploration-clock'
import { planStoneRemedy } from '../apps/web/src/ruinous-league/petrification'
import { canForage, resolveRoadCheck, rollRoadCheck } from '../apps/web/src/ruinous-league/road-rules'

const touch = { kind: 'end-stone', hero: 1, target: 2, method: 'touch' } as const
const needle = { ...touch, method: 'needle' } as const
const combat = { kind: 'golden-needle', hero: 1, target: 2 } as const

describe('continual petrification', () => {
  it.each([true, false])('only clears a condition caused by the curse (%s)', endsCondition => {
    const party = stoneParty('room')
    party.heroes[1].stoneCurse = { endsCondition }
    const cured = advanceExploration(party, touch)!
    expect(cured.heroes[1].stoneCurse).toBeUndefined()
    expect(cured.heroes[1].choices.tracking?.conditions?.some(entry => entry.id === 'incapacitated')).toBe(!endsCondition)
    expect(cured.exploration).toMatchObject({ scenes: 1, progress: 1, random: party.exploration!.random })
    expect(advanceExploration(cured, touch)).toBeUndefined()
    expect(advanceExploration(cured, needle)).toBeUndefined()
  })

  it('requires proximity for Touch and the needle but Remote reaches one visible target even at zero Mana', () => {
    const party = stoneParty('room')
    party.exploration!.rooms[0].tokens.find(token => token.heroId === 2)!.y = 5
    expect(advanceExploration(party, touch)).toBeUndefined()
    expect(advanceExploration(party, needle)).toBeUndefined()
    const remote = { ...touch, method: 'remote' } as const
    const cured = advanceExploration(party, remote)!
    expect(cured.heroes[0].choices.tracking?.mana).toBe(4)
    expect(cured.heroes[1].stoneCurse).toBeUndefined()
    party.heroes[0].choices.tracking!.mana = 0
    expect(advanceExploration(party, remote)?.heroes[0].choices.tracking?.mana).toBe(0)
    party.heroes[0].choices.tracking!.conditions = [{ id: 'berserk', note: '' }]
    expect(advanceExploration(party, remote)).toBeUndefined()
    expect(party.heroes[1].stoneCurse).toBeDefined()
  })

  it('charges only the consumable at 35/36, while a spell triggers collapse', () => {
    const party = stoneParty('room')
    party.exploration!.progress = 35
    const cured = advanceExploration(party, needle)!
    expect(cured.exploration).toMatchObject({ progress: 35, scenes: 0 })
    expect(deriveCharacter(cured.heroes[0].choices).gear.lines.some(line => line.item.id === 'golden-needle')).toBe(false)
    expect(advanceExploration(party, touch)?.exploration?.collapse).toMatchObject({ cause: 'enflesh', from: 35 })
    expect(advanceExploration(party, { kind: 'travel-room', hero: 2, door: 3 })).toBeUndefined()
  })

  it('charges one Action and one carried needle, never during a pending decision or from a missed turn', () => {
    const party = stoneParty('combat')
    const battle = party.battle!
    expect(planStoneRemedy(party, needle)).toBeUndefined()
    expect(advanceLeagueBattle({ ...battle, missedFirstTurn: [1] }, combat)).toBeUndefined()
    expect(advanceLeagueBattle({ ...battle, pending: { kind: 'context', enemy: 1, action: 'creature-0' } }, combat)).toBeUndefined()
    const next = advanceLeagueBattle(battle, combat)!
    expect(next.encounter.acted?.heroIds).toEqual([1])
    expect(next.effects[2]).toEqual([])
    expect(leagueBattleHeroes(next)[1].conditions).not.toContain('incapacitated')
    expect(next.heroes[0].choices.tracking?.inventory?.some(line => line.id === 'golden-needle')).toBeFalsy()
    expect(advanceLeagueBattle(next, combat)).toBeUndefined()
    expect(battle.effects[2]).toHaveLength(1)
  })

  it('retains the continual curse through collapse or defeat and resurrection at dawn', () => {
    const party = stoneParty('combat')
    const collapse = returnFromCollapse(advanceExplorationClock(party, 36))!
    const heroes = party.heroes.map(member => ({ ...member, fallen: true as const, dungeonDeathDawn: 4,
      choices: { ...member.choices, tracking: { ...member.choices.tracking, hp: 0 } } }))
    const defeat = returnFromDungeonDefeat({ ...party, heroes, battle: { ...party.battle!, heroes, phase: 'defeat' } })!
    for (const restored of [collapse, defeat]) {
      expect(restored.distanceFromTown).toBe(0)
      expect(restored.heroes[1].stoneCurse?.endsCondition).toBe(true)
      expect(restored.heroes[1].fallen).toBeUndefined()
      expect(planStoneRemedy(restored, touch)?.heroes[1].choices.tracking?.conditions).toEqual([])
    }
  })

  it('fails Reflex without rolling, spending Luck or marking XP while being carried', () => {
    const party = stoneParty('road')
    party.road = { random: 88, weather: {}, last: { faces: [1, 1], harm: 2 },
      pending: { destination: 0, checks: [{ kind: 'reflex', hero: 2, edge: 0 }] } }
    expect(canForage(party.heroes[1], 'slow')).toBe(false)
    expect(planStoneRemedy(party, touch)).toBeUndefined()
    expect(rollRoadCheck(party, 'none')).toBeUndefined()
    expect(rollRoadCheck(party, 'favor')).toBeUndefined()
    const arrived = resolveRoadCheck(party)!
    expect(arrived.road?.random).toBe(88)
    expect(arrived.lastExpedition).toBeUndefined()
    expect(deriveCharacter(party.heroes[1].choices).gear.armorRating).toBe(1)
    expect(arrived.road?.receipts).toEqual([{ name: 'Lia', kind: 'hp', amount: 1 }])
    expect(arrived.heroes[1].choices.tracking?.hp).toBe(2)
    expect(planStoneRemedy(arrived, touch)?.heroes[1].stoneCurse).toBeUndefined()
  })
})

describe('an expedition with no one left to travel', () => {
  it('only waits out an active clock when every survivor is stone and no decision is pending', () => {
    const party = stoneParty('room')
    expect(strandedOutcome(party)).toBeUndefined()
    const nara = party.heroes[0]
    nara.fallen = true
    nara.dungeonDeathDawn = 4
    nara.choices.tracking!.hp = 0
    party.exploration!.progress = 27
    expect(strandedOutcome(party)).toBe('collapse')
    const result = settleStrandedParty(party)!
    expect(result.exploration).toMatchObject({ progress: 36, scenes: 9, collapse: { cause: 'petrification', from: 27 } })
    expect(settleStrandedParty(result)).toBeUndefined()
    const restored = returnFromCollapse(result)!
    expect(restored.heroes.map(hero => hero.choices.tracking?.hp)).toEqual([4, 4])
    expect(restored.heroes[1].stoneCurse).toBeDefined()
    expect(settleStrandedParty(restored)).toBeUndefined()
    party.battle = stoneParty('combat').battle
    expect(settleStrandedParty(party)).toBeUndefined()
  })

  it('preserves frozen ruins and pending resurrections without advancing time or rewarding a replacement', () => {
    const party = stoneParty('room')
    party.exploration!.conclusion = { completedAt: 2, heroes: [{ name: 'Lia', fallen: false }] }
    party.expedition = { startedAt: 1, marks: ['boss', 'quest'] }
    party.heroes[0].fallen = true
    party.heroes[0].dungeonDeathDawn = 4
    party.heroes[0].choices.tracking!.hp = 0
    expect(strandedOutcome(party)).toBe('retire')
    const result = settleStrandedParty(party)!
    expect(result.exploration?.conclusion).toEqual(party.exploration!.conclusion)
    expect(result.exploration?.collapse).toBeUndefined()
    expect(result).toMatchObject({ distanceFromTown: 0, elapsedShifts: 2, heroes: [{ id: 1, dungeonDeathDawn: 4 }] })
    expect(result.expedition).toBeUndefined()
    expect(result.lastExpedition).toBeUndefined()
  })

  it('does not abandon a pending trip or erase the world after the last road death', () => {
    const party = stoneParty('road')
    party.heroes = []
    party.road = { random: 1, weather: { storm: 6 }, pending: { checks: [], destination: 0 } }
    expect(settleStrandedParty(party)).toBeUndefined()
    party.road.pending = undefined
    const result = settleStrandedParty(party)!
    expect(result).toMatchObject({ distanceFromTown: 0, heroes: [], road: { random: 1, weather: { storm: 6 } } })
    expect(result.exploration?.rooms).toEqual(party.exploration!.rooms)
  })
})
