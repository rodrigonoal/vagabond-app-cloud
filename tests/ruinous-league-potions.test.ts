import { describe, expect, it, vi } from 'vitest'
import { deriveCharacter } from '@vagabond/domain/character'
import { advancedPlayClass } from './fixtures/class-play'
import { agePotions } from '../apps/web/src/ruinous-league/potion-time'
import { readPartySave, type PartyHero, type PartySave } from '../apps/web/src/ruinous-league/party-save'
import { advanceExplorationScene } from '../apps/web/src/ruinous-league/exploration-clock'
import { advanceTownTime } from '../apps/web/src/ruinous-league/town-time'
import { leagueCombatHero } from '../apps/web/src/ruinous-league/combat-hero'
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
