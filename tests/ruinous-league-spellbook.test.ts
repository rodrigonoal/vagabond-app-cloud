import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '@vagabond/domain/character'
import { newEncounter } from '@vagabond/domain/gm-table'
import { planSheetRecovery } from '@vagabond/domain/sheet-tracking'
import { advanceLeagueBattle, beginLeagueBattle } from '../apps/web/src/ruinous-league/combat-round'
import { prepareSpellbook } from '../apps/web/src/ruinous-league/spellbook'
import { advanceTownTime } from '../apps/web/src/ruinous-league/town-time'
import { advancedPlayClass } from './fixtures/class-play'

function fixture() {
  const choices = advancedPlayClass('wizard', 1)
  choices.name = 'Lia'
  choices.perks = { initial: { id: 'esoteric-recall' } }
  choices.tracking = { ...choices.tracking, counters: { study: 2 } }
  const hero = { id: 1, choices, studied: [{ count: 1, expiresAt: 3 }, { count: 1, expiresAt: 4 }] }
  const encounter = newEncounter(1)
  encounter.heroIds = [1]
  encounter.enemies = [{ id: 4, profileId: 'archer', name: 'Archer', hp: 12, maxHp: 12, armor: 1, morale: null, attacks: '', conditions: [] }]
  encounter.tokens = [
    { id: 1, heroId: 1, name: 'Lia', x: 1, y: 1, kind: 'hero', color: 'green', symbol: 'initials' },
    { id: 2, enemyId: 4, name: 'Archer', x: 2, y: 1, kind: 'enemy', color: 'red', symbol: 'skull' },
  ]
  return beginLeagueBattle(encounter, [hero], 15260)!
}

const learn = { kind: 'page-master', hero: 1, spell: 'freeze' } as const
const swap = { kind: 'recall', hero: 1, cost: 'move', acceptFatigue: false,
  replacement: { method: 'recall', location: { kind: 'spell', slot: 'class-4' }, before: 'light', after: 'tempo' } } as const
const again = { ...swap, cost: 'action', replacement: { ...swap.replacement, before: 'tempo', after: 'bless' } } as const

describe('League spellbook', () => {
  it('uses the earliest die and expires just the temporary spell at the next Shift', () => {
    const party = { version: 1 as const, heroes: fixture().heroes, distanceFromTown: 0, elapsedShifts: 2 }
    const changed = prepareSpellbook(party, swap)!
    const learned = prepareSpellbook(changed, learn)!
    expect(learned.heroes[0].studied).toEqual([{ count: 1, expiresAt: 4 }])
    expect(prepareSpellbook(learned, learn)).toBeUndefined()
    expect(prepareSpellbook(learned, { ...learn, spell: 'burn' })).toBeUndefined()
    expect(prepareSpellbook(learned, { ...learn, spell: 'fake' })).toBeUndefined()
    const advanced = advanceTownTime(learned, 1)!
    const { choices } = advanced.heroes[0]
    expect(choices.spells['class-4']).toBe('tempo')
    expect(choices.tracking?.temporarySpells).toBeUndefined()
    expect(choices.tracking?.counters).toMatchObject({ study: 1, 'esoteric-recall': 1 })
    expect(prepareSpellbook(advanced, again)).toBeUndefined()
    const rested = planSheetRecovery(deriveCharacter(choices), choices.tracking, 'rest')
    expect(rested?.counters).toEqual({ study: 1 })
    expect(prepareSpellbook({ ...advanced, heroes: [{ ...advanced.heroes[0], choices: { ...choices, tracking: rested } }] },
      again)?.heroes[0].choices.spells['class-4']).toBe('bless')
  })

  it('skips movement without Deft Hands and needs an explicit fatigue payment on repeated use', () => {
    const state = fixture()
    expect(advanceLeagueBattle({ ...state, missedFirstTurn: [1] }, swap)).toBeUndefined()
    const first = advanceLeagueBattle(state, swap)!
    expect(first.skippedMoves).toEqual([1])
    expect(first.encounter.acted?.heroIds ?? []).toEqual([])
    expect(advanceLeagueBattle(first, again)).toBeUndefined()
    expect(advanceLeagueBattle(first, { ...again, cost: 'move', acceptFatigue: true })).toBeUndefined()
    const second = advanceLeagueBattle(first, { ...again, acceptFatigue: true })!
    expect(second.encounter.acted?.heroIds).toEqual([1])
    expect(second.heroes[0].choices.tracking).toMatchObject({ fatigue: 1, counters: { study: 2 } })
    expect(second.heroes[0].choices.progress?.revisions).toHaveLength(2)
    expect(second.random).toBe(state.random)
  })

  it('does not replace a sustained spell or bypass the final Fatigue consequence', () => {
    const state = fixture()
    const ward = { ...swap, replacement: { ...swap.replacement, location: { kind: 'spell', slot: 'class-2' }, before: 'ward' } } as const
    expect(advanceLeagueBattle({ ...state, focus: { 1: [{ spell: 'ward', targets: [1], source: 0, paidThrough: 1 }] } },
      ward)).toBeUndefined()
    const first = advanceLeagueBattle(state, swap)!
    first.heroes[0].choices.tracking!.fatigue = 4
    expect(advanceLeagueBattle(first, again)).toBeUndefined()
    expect(advanceLeagueBattle(first, { ...again, acceptFatigue: true })).toMatchObject({
      phase: 'defeat', heroes: [{ fallen: true, choices: { tracking: { hp: 0, fatigue: 5 } } }],
    })
  })

  it('grants no extra Action and never spends a die twice on the same spell', () => {
    const state = fixture()
    const next = advanceLeagueBattle(state, learn)!
    expect(advanceLeagueBattle(next, learn)).toBeUndefined()
    expect(next.heroes[0].choices.tracking).toMatchObject({ counters: { study: 1 }, temporarySpells: ['freeze'] })
    expect(next.encounter.acted).toEqual(state.encounter.acted)
    expect(next.skippedMoves).toEqual(state.skippedMoves)
    const last = advanceLeagueBattle(next, { ...learn, spell: 'bless' })!
    expect(advanceLeagueBattle(last, { ...learn, spell: 'guide' })).toBeUndefined()
    state.heroes[0].choices.heroClass = 'sorcerer'
    expect(advanceLeagueBattle(state, learn)).toBeUndefined()
  })
})
