import { expect, it } from 'vitest'
import sample from '../docs/example-hazel.json' with { type: 'json' }
import { readCharacterBackup } from '@vagabond/domain/backup'
import { deriveCharacter } from '@vagabond/domain/character'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { advance, available, initialState } from '../apps/web/src/solo/engine'
import type { Command, SoloState } from '../apps/web/src/solo/engine'
import { applyFountainEffect, siteEvent } from '../apps/web/src/solo/icemark-site-events'
import { icemarkLegUnits, icemarkRoute, icemarkSiteEventKind } from '../apps/web/src/solo/icemark-world'
import { decodeCommand } from '../apps/web/src/solo/library'
import locations from '../docs/solo/icemark-locations.json' with { type: 'json' }

const stones = 'hex-35-31'
const fountain = 'hex-34-40'
const party = ['hazel', 'rowan']

function play(state: SoloState, ...commands: Command[]) {
  return commands.reduce((next, command) => {
    const updated = advance(next, command)
    if (!updated) throw Error('Rejected command ' + JSON.stringify(command))
    return updated
  }, state)
}

it('registers the mapped entrances with no overlap between Stones and Fountains', () => {
  expect(new Set(locations.mappedFountains).size).toBe(54)
  expect(locations.mappedFountains.every(hex => icemarkSiteEventKind('hex-' + hex.replace(':', '-')) === 'fountain')).toBe(true)
  expect(locations.mappedWeatheredStones.every(hex => icemarkSiteEventKind('hex-' + hex.replace(':', '-')) === 'stones')).toBe(true)
})

it('changes time within the same day and spends the restored movement once', () => {
  const origin = 'hex-35-33'
  const target = 'hex-35-30'
  const state = play(initialState(), { type: 'startIcemark', site: origin }, { type: 'link', hero: 'hazel' })
  const route = [origin, 'hex-35-32', stones, target]
  const visited = { ...state, party, current: stones, minute: 2 * 1440 + 860, travelShifts: 2,
    travel: { target, route, distance: 2 * icemarkLegUnits } }
  const entering = play(visited, { type: 'begin', id: 'stonesVisit' })
  const dawn: Command = { type: 'siteArrival', key: 'dawn', face: 5 }
  expect(decodeCommand(dawn)).toEqual(dawn)
  expect(decodeCommand({ ...dawn, face: 0 })).toBeUndefined()
  expect(advance(entering, { type: 'confirm' })).toBeUndefined()
  const morning = play(entering, dawn)
  expect(morning).toMatchObject({ minute: 2 * 1440 + 360, refilledTravel: true, siteVisit: stones })
  expect(morning.journal.slice(0, -1)).toEqual(state.journal)
  expect(available(morning)).not.toContain('stonesVisit')
  const next = play(morning, { type: 'begin', id: 'travel', navigator: 'hazel', target, route, pace: 'normal', speed: 50, managedJourney: true }, { type: 'confirm' })
  expect(next).toMatchObject({ current: target, minute: morning.minute, travelShifts: 2 })
  expect(next.travelCheck || next.refilledTravel || next.siteVisit).toBeUndefined()
  const night = play(entering, { ...dawn, face: 6 })
  expect(night.minute).toBe(2 * 1440 + 1080)
  expect(night.refilledTravel).toBeUndefined()
})

it('preserves entry, shelter and withdrawal, and removes only the company’s ongoing Bleeding', () => {
  const start = play(initialState(), { type: 'startIcemark', site: 'hex-35-33' })
  const wounds = { key: 'wound', nextAt: start.minute + 600 }
  const state: SoloState = { ...start, current: fountain, party, urbanHistory: { hazel: { wounds }, away: { wounds } } }
  const entering = play(state, { type: 'begin', id: 'fountainVisit' })
  const shelter = play(entering, { type: 'siteArrival', key: 'water', face: 1 })
  expect(shelter).toMatchObject({ minute: state.minute, insideFountain: true, siteVisit: fountain })
  expect(shelter.urbanHistory?.hazel?.wounds).toBeUndefined()
  expect(shelter.urbanHistory?.away?.wounds).toEqual(wounds)
  expect(available(shelter)).toEqual(['rest', 'fountainLeave', 'free'])
  const outside = play(shelter, { type: 'begin', id: 'fountainLeave' }, { type: 'confirm' })
  expect(outside.insideFountain).toBeUndefined()
  expect(available(outside)).toContain('travel')
  expect(available(outside)).not.toContain('fountainVisit')
  expect(icemarkRoute(fountain, 'hex-35-33')).toBeDefined()
  expect(advance(shelter, { type: 'siteArrival', key: 'water', face: 1 })).toBeUndefined()
})

it('applies both fountain outcomes to the sheet once and leaves other resources intact', () => {
  const parsed = readCharacterBackup(JSON.stringify(sample))
  if (!('backup' in parsed)) throw Error('Invalid supplied sheet fixture')
  const state = { ...parsed.backup.state, tracking: { hp: 0, fatigue: 2, luck: 1, conditions: [{ id: 'burning' as const, note: '' }] } }
  const full = currentResources(deriveCharacter(state), state.tracking).maxHp
  const cured = applyFountainEffect(state, 'heal', 'water')
  expect(siteEvent('fountain', 5)?.result).toBe('heal')
  expect(cured.tracking).toMatchObject({ hp: full, fatigue: 2, luck: 1, conditions: [] })
  expect(applyFountainEffect(cured, 'heal', 'water')).toBe(cured)
  const tired = applyFountainEffect(state, 'fatigue', 'dead')
  expect(siteEvent('fountain', 6)?.result).toBe('fatigue')
  expect(tired.tracking).toMatchObject({ hp: 0, fatigue: 5, luck: 1, soloFatigue: true, conditions: state.tracking.conditions })
})
