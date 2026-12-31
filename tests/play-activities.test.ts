import { describe, it, expect } from 'vitest'
import { classes, ancestries } from '@vagabond/rulebook/people'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { gmHeroCombat } from '@vagabond/domain/gm-hero-combat'
import {
  classChoiceOptions,
  classChoiceSources,
  replaceClassChoice,
  rewindClassChoices,
} from '@vagabond/domain/class-choices'
import { planSheetRecovery, readSheetTracking } from '@vagabond/domain/sheet-tracking'
import { planStudy, studyEvents } from '@vagabond/domain/sheet-study'
import { turnReference } from '@vagabond/domain/turn-reference'
import { advancedPlayClass } from './fixtures/class-play'
import { buyer } from './fixtures/purchases'

function reference(state: Decisions, speed = 30) {
  const sheet = deriveCharacter(state)
  return turnReference(
    {
      combat: gmHeroCombat(sheet, state.tracking),
      conditions: state.tracking?.conditions?.map((c) => c.id) ?? [],
      level: sheet.level,
      speed,
    },
    true,
  )
}
describe('manual Play activities', () => {
  it('limits Fiend Recall to Abyssal Magics and never treats it as a class grant', () => {
    const state: Decisions = {
      ...buyer,
      ancestry: 'fiend',
      resistance: '',
      ancestryCastSkill: 'arcana',
      trainings: { 0: 'arcana', 1: 'survival' },
      spells: { ancestry: 'burn' },
      perks: { initial: { id: 'esoteric-recall' } },
    }
    const sheet = deriveCharacter(state)
    expect(classChoiceSources(state, sheet, 'study')).toHaveLength(0)
    const source = classChoiceSources(state, sheet, 'recall')[0]
    expect(
      classChoiceOptions(state, sheet, 'recall', source)
        .map((o) => o.entry.id)
        .sort(),
    ).toEqual(['frostburn', 'gas'])
  })
  it('applies each copy of Bookworm and distinguishes full HP, Vigilance and Luck grants', () => {
    const state: Decisions = {
      ...advancedPlayClass('wizard', 1),
      base: { ...buyer.base, reason: 4 },
      perks: { initial: { id: 'bookworm' } },
    }
    expect(planStudy(state, deriveCharacter(state), { method: 'study' })?.tracking?.counters?.study).toBe(3)
    const vigilant = deriveCharacter({ ...buyer, perks: { initial: { id: 'vigilance' } } })
    expect(planSheetRecovery(vigilant, { hp: vigilant.hp!, fatigue: 2 }, 'rest', { awake: true })?.fatigue).toBe(2)
    expect(planSheetRecovery(vigilant, { hp: vigilant.hp!, fatigue: 2 }, 'rest', {})?.fatigue).toBe(1)
    const rogue = deriveCharacter({ ...advancedPlayClass('rogue', 8), ancestry: 'halfling', resistance: '' })
    expect(planSheetRecovery(rogue, { luck: 0, hp: 3 }, 'breather', {})?.luck).toBe(1)
    expect(planSheetRecovery(rogue, { luck: 0, hp: 3 }, 'rest', {})?.luck).toBe(rogue.luck! + 3)
    const jester = deriveCharacter({ ...advancedPlayClass('rogue', 4), heroClass: 'jester', jesterPath: 'virtuoso' })
    expect(planSheetRecovery(jester, { luck: 0, hp: 3 }, 'breather', {})?.luck).toBe(1)
    expect(planSheetRecovery(jester, { luck: 1, hp: 3 }, 'breather', {})?.luck).toBe(1)
  })

  it('builds a read-only reference, Study and recovery preview across the class and ancestry catalogs', () => {
    for (const heroClass of classes)
      for (const ancestry of ancestries) {
        const state = {
          ...buyer,
          ancestry: ancestry.id,
          heroClass: heroClass.id,
          tracking: { hp: 1, counters: { study: 2 } },
        }
        const snapshot = JSON.stringify(state)
        const sheet = deriveCharacter(state)
        const ref = reference(state)
        expect(ref.action.some((r) => r.name === 'Attack')).toBe(true)
        expect(ref.action.some((r) => r.id === 'prepare')).toBe(!!sheet.natural)
        expect(ref.move.some((r) => r.id === 'breath')).toBe(false)
        expect(planStudy(state, sheet, { method: 'study' })?.tracking?.counters?.study).toBe(
          3 + sheet.countPerk('bookworm'),
        )
        expect(planSheetRecovery(sheet, state.tracking, 'rest', {})?.counters?.study).toBe(2)
        expect(JSON.stringify(state)).toBe(snapshot)
      }
  }, 20000)
  it('lets a Ritualist spend a Studied die to perform a ritual as an Action', () => {
    const state: Decisions = { ...buyer, trainings: { 0: 'mysticism', 1: 'survival' },
      perks: { initial: { id: 'ritualist' } }, tracking: { counters: { study: 1 } } }
    const sheet = deriveCharacter(state)
    expect(planStudy(state, sheet, { method: 'dice', id: 'ritualist' })?.tracking?.counters?.study).toBe(0)
  })

  it('spends a Studied die per Cryptozoologist bonus without a lingering weakness', () => {
    const state: Decisions = { ...buyer, trainings: { 0: 'mysticism', 1: 'survival' },
      perks: { initial: { id: 'cryptozoologist', variant: 'beast' } }, tracking: { counters: { study: 2 } } }
    const sheet = deriveCharacter(state)
    const request = { method: 'dice', id: 'crypto-beast' } as const
    const first = planStudy(state, sheet, request)!
    expect(first.tracking?.details?.cryptozoologist).toBeUndefined()
    const second = planStudy({ ...state, ...first }, sheet, request)!
    expect(second.tracking?.counters?.study).toBe(0)
    expect(planStudy({ ...state, ...second }, sheet, request)).toBeUndefined()
  })

  it('uses the specific costs and ranks on each sheet', () => {
    for (const [level, tier] of [
      [2, 0],
      [6, 1],
      [10, 2],
    ]) {
      const skip = (id: Parameters<typeof advancedPlayClass>[0]) => reference(advancedPlayClass(id, level)).move
      expect(skip('revelator')).toContainEqual(
        expect.objectContaining({ name: 'Lay on Hands', value: '1 Mana · d' + (4 + tier * 2) + ' + ' + level }),
      )
      expect(skip('sorcerer')).toContainEqual(
        expect.objectContaining({ name: 'Quickening', value: 'Cast Max ' + tier }),
      )
    }
    const combat = { ...gmHeroCombat(deriveCharacter(buyer)), baseSpeed: 30, perks: ['innervate', 'vituperation', 'provoker'] }
    const turn = turnReference({ combat, conditions: [], level: 1, speed: 40 }, true)
    expect(turn.move).toContainEqual({ id: 'hold-move', name: 'Hold Move' })
    expect(turnReference({ combat, conditions: [], level: 1, speed: 40, spent: 5 }, true).move.map(row => row.id)).not.toContain('hold-move')
    expect(turn.action.find(({ id }) => id === 'rush')?.value).toBe('30 ft')
    for (const options of [turn.action, turn.move]) {
      expect(options.map(({ name }) => name)).toEqual(expect.arrayContaining(['Innervate', 'Vicious Mockery', 'Provoker']))
    }
    expect(Object.keys(reference(buyer))).toEqual(['move', 'action'])
    expect(reference(buyer).action.some((o) => o.id === 'prepare')).toBe(true)
    expect(reference(buyer).move.some((o) => o.id === 'prepare')).toBe(false)
    expect(reference(buyer).action.some((o) => o.id === 'breath')).toBe(false)
    const ready = reference({ ...buyer, tracking: { counters: { 'dragon-breath': 1 } } })
    expect(ready.move.some((o) => o.id === 'breath')).toBe(true)
    expect(ready.action.some((o) => o.id === 'breath')).toBe(true)
    expect(ready.action.some((o) => o.id === 'prepare')).toBe(false)
    expect(reference(buyer).action.find((r) => r.name === 'Jump')?.value).toBe('15 ft')
    expect(reference({ ...buyer, tracking: { conditions: [{ id: 'restrained', note: '' }] } }).move).toEqual([])
    expect(reference({ ...buyer, tracking: { conditions: [{ id: 'unconscious', note: '' }] } }).action).toEqual([])
    expect(reference({ ...buyer, tracking: { fatigue: 3 } }).action.some((o) => o.id === 'rush')).toBe(false)
    expect(
      reference({ ...buyer, tracking: { conditions: [{ id: 'berserk', note: '' }] } }).action.map((a) => a.name),
    ).toEqual(['Attack', 'Rush', 'Jump'])
  })
  it('applies one Jester choice, keeps level six grants, and rewinds revisions', () => {
    const state: Decisions = { ...advancedPlayClass('rogue', 4), heroClass: 'jester', jesterPath: 'virtuoso' }
    const sheet = deriveCharacter(state)
    const source = classChoiceSources(state, sheet, 'study')[0]
    const replacement = {
      method: 'study',
      location: source.location,
      before: source.current,
      after: 'sneak-attack',
    } as const
    const next = replaceClassChoice(state, replacement)
    expect(next.jesterPath).toBe('sneak-attack')
    expect(rewindClassChoices(next, 3).jesterPath).toBe('virtuoso')
    const high: Decisions = { ...advancedPlayClass('rogue', 10), heroClass: 'jester', jesterPath: 'virtuoso' }
    high.progress!.advances![8].choices.jesterFinale = 'climax'
    const choices = classChoiceSources(high, deriveCharacter(high), 'study')
    expect(choices.map((c) => c.location.kind)).toEqual(['jester-finale'])
    expect(
      replaceClassChoice(high, {
        ...replacement,
        location: choices[0].location,
        before: 'climax',
        after: 'lethal-weapon',
      }).progress?.advances?.[8].choices.jesterFinale,
    ).toBe('lethal-weapon')
  })
  it('keeps Esoteric Recall independent, blocks active Focus, resets on declared Rest only', () => {
    const state = {
      ...advancedPlayClass('wizard', 1),
      perks: { initial: { id: 'esoteric-recall' } },
      tracking: { hp: 2, fatigue: 1, counters: { study: 2 } },
    }
    const request = {
      method: 'recall',
      acceptFatigue: false,
      replacement: { method: 'recall', location: { kind: 'spell', slot: 'class-2' }, before: 'ward', after: 'freeze' },
    } as const
    const first = planStudy(state, deriveCharacter(state), request)
    expect(first?.tracking).toMatchObject({ fatigue: 1, counters: { study: 2, 'esoteric-recall': 1 } })
    const next = { ...state, ...first }
    const again = { ...request, replacement: { ...request.replacement, before: 'freeze', after: 'ward' } }
    expect(planStudy(next, deriveCharacter(next), again)).toBeUndefined()
    expect(planStudy(next, deriveCharacter(next), { ...again, acceptFatigue: true })?.tracking?.fatigue).toBe(2)
    expect(
      planStudy(
        { ...state, tracking: { ...state.tracking, concentration: ['ward'] } },
        deriveCharacter(state),
        request,
      ),
    ).toBeUndefined()
    expect(planSheetRecovery(deriveCharacter(next), next.tracking, 'breather', {})?.counters?.['esoteric-recall']).toBe(
      1,
    )
    expect(
      planSheetRecovery(deriveCharacter(next), next.tracking, 'rest', {})?.counters?.['esoteric-recall'],
    ).toBeUndefined()
  })
  it('retains durations, recovers Tap and only unlocks a potion when mana is regained', () => {
    const sheet = deriveCharacter(advancedPlayClass('sorcerer', 6))
    const tracking = readSheetTracking({
      hp: 2,
      fatigue: 2,
      mana: 0,
      manaPotionLocked: true,
      castingHpSpent: 2,
      temporarySpells: ['guide'],
      counters: { study: 4, 'dragon-breath': 1, 'second-wind': 1 },
    })
    const next = planSheetRecovery(sheet, tracking, 'rest', {})
    expect(next).toMatchObject({
      hp: sheet.hp,
      mana: sheet.mana,
      fatigue: 2,
      temporarySpells: ['guide'],
      counters: tracking?.counters,
    })
    expect(next?.manaPotionLocked).toBeUndefined()
    const reduced = { ...tracking, hp: sheet.hp! - 2, castingHpSpent: 2, fatigue: 2 }
    expect(planSheetRecovery(sheet, reduced, 'rest', {})).toMatchObject({ hp: sheet.hp, fatigue: 2 })
    expect(planSheetRecovery(sheet, { ...next, manaPotionLocked: true }, 'rest', {})).toMatchObject({
      fatigue: 1,
      manaPotionLocked: true,
    })
    for (const hp of [0, 1]) expect(planSheetRecovery(sheet, { hp, fatigue: hp ? 5 : 0 }, 'rest', {})).toBeUndefined()
  })
  it('supports optional Breather benefits and declared dice events without consuming stock', () => {
    const state = { ...advancedPlayClass('alchemist', 10), perks: { initial: { id: 'endless-stamina' } } }
    const sheet = deriveCharacter(state)
    const after = planSheetRecovery(
      sheet,
      { hp: 1, fatigue: 3, conditions: [{ id: 'sickened', note: '' }] },
      'breather',
      { stamina: true, meal: 5, candle: true },
    )
    expect(after).toMatchObject({ hp: 1 + sheet.attributes.might! + 3, fatigue: 2, counters: { 'candle-restful': 1 } })
    expect(studyEvents(sheet).map((event) => event.id)).toEqual(['favor', 'eureka', 'mix', 'prima-materia'])
    expect(planStudy(state, sheet, { method: 'dice', id: 'mix' })).toBeUndefined()
    const gain = planStudy(state, sheet, { method: 'dice', id: 'eureka' })
    expect(planStudy({ ...state, ...gain }, sheet, { method: 'dice', id: 'mix' })?.tracking?.counters?.study).toBe(0)
  })
})
