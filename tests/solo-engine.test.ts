import { describe, expect, it } from 'vitest'
import { creatureProfiles } from '@vagabond/rulebook/creature-profiles'
import { encounterProfiles } from '../apps/web/src/solo/catalog'
import type { ProcedureId } from '../apps/web/src/solo/catalog'
import { activeMission, advance, available, calendar, initialState, locationFor, needsRoll, preview, prompt, sceneMinutes, shiftMinutes, standardMissionReward, travelDistance } from '../apps/web/src/solo/engine'
import type { Command, Outcome } from '../apps/web/src/solo/engine'
import { complicationResult } from '../apps/web/src/solo/travel'
import { draftLink } from '../apps/web/src/solo/library'

function campaign(icemarkReputation?: true) {
  let state = initialState(icemarkReputation)
  function apply(command: Command) {
    const next = advance(state, command)
    expect(next, JSON.stringify(command)).toBeDefined()
    state = next!
  }
  function begin(id: ProcedureId, target?: string, speed?: number) { apply({ type: 'begin', id, target, speed }) }
  function roll(face: number) { apply({ type: 'roll', face }) }
  function review(outcome: Outcome, note = '') { apply({ type: 'review', resolution: { outcome, result: 14, note } }) }
  function confirm() { apply({ type: 'confirm' }) }
  function procedure(id: ProcedureId, face?: number, outcome?: Outcome) {
    begin(id)
    if (face !== undefined) roll(face)
    if (outcome) review(outcome)
    confirm()
  }
  function travel(target: string, speed = 30) { begin('travel', target, speed); confirm() }
  function setup(face: number) {
    apply({ type: 'link', hero: draftLink })
    procedure('settle', 1)
    procedure('mission', face)
    begin('prepare', draftLink)
    confirm()
  }
  return { get state() { return state }, apply, begin, roll, review, confirm, procedure, travel, setup }
}

describe('solo campaign procedure', () => {
  it('catches up multiple remote weather countdowns with saved rolls and without advancing the clock', () => {
    const state = { ...initialState(), minute: 5 * shiftMinutes, current: 'home', weather: [
      { code: 14 as const, origin: 'hex-35-33', affected: ['hex-35-33'], sides: 6 as const, next: shiftMinutes },
      { code: 13 as const, origin: 'hex-33-36', affected: ['hex-33-36'], sides: 6 as const, next: 2 * shiftMinutes },
    ] }
    expect(advance(state, { type: 'weatherRolls', faces: [1, 6] })).toBeUndefined()
    const result = advance(state, { type: 'weatherRolls', faces: [1, 1, 1, 1] })!
    expect(result.weather).toEqual([])
    expect(result.minute).toBe(state.minute)
    expect(result.journal.map(entry => [entry.countdown, entry.face])).toEqual([[6, 1], [4, 1], [6, 1], [4, 1]])
    expect(advance(result, { type: 'weatherRolls', faces: [1] })).toBeUndefined()
  })
  it('requires explicit input and confirmation before altering world state or time', () => {
    const scenario = campaign()
    expect(calendar(scenario.state.minute, false)).toBe('Dia 1 · 06:00 · Manhã')
    expect(advance(scenario.state, { type: 'roll', face: 3 })).toBeUndefined()
    expect(advance(scenario.state, { type: 'begin', id: 'travel', target: 'crossing', speed: 30 })).toBeUndefined()
    scenario.begin('settle')
    expect(advance(scenario.state, { type: 'confirm' })).toBeUndefined()
    scenario.roll(4)
    expect(advance(scenario.state, { type: 'roll', face: 2 })).toBeUndefined()
    expect(advance(scenario.state, { type: 'cancel' })).toBeUndefined()
    expect(scenario.state.locations).toEqual([])
    scenario.confirm()
    expect(scenario.state.current).toBe('home')
    expect(scenario.state.minute).toBe(shiftMinutes)
    scenario.begin('free')
    scenario.apply({ type: 'review', resolution: { note: 'Breather and water', scenes: 1, result: 19 } })
    expect(scenario.state.minute).toBe(shiftMinutes)
    expect(preview(scenario.state)?.minutes).toBe(sceneMinutes)
    scenario.confirm()
    expect(scenario.state.minute).toBe(shiftMinutes + sceneMinutes)
    expect(scenario.state.journal.at(-1)).toMatchObject({ result: 19, note: 'Breather and water' })
  })

  it('plays through travel, social contact, getting lost, combat, retreat, recovery, return and another mission', () => {
    const scenario = campaign()
    scenario.setup(1)
    scenario.procedure('contact', 2, 'success')
    scenario.travel('crossing')
    expect(scenario.state.eventDue).toBe(true)
    scenario.procedure('event', 1, 'failure')
    expect(scenario.state.current).toBe('home')
    scenario.travel('crossing')
    scenario.procedure('event', 2, 'bypass')
    scenario.begin('travel', 'site-1', 30)
    expect(preview(scenario.state)?.reminder?.[1]).toContain('1 Fatigue')
    scenario.confirm()
    expect(scenario.state.current).toBe('site-1')
    scenario.procedure('rest')
    expect(scenario.state.travelShifts).toBe(0)
    scenario.procedure('enter', 1)
    scenario.begin('explore')
    scenario.roll(2)
    expect(prompt(scenario.state)?.encounter).toEqual({ profile: 'spider-giant', count: 1 })
    scenario.review('withdraw')
    scenario.confirm()
    expect(scenario.state.inside).toBe(false)
    expect(locationFor(scenario.state, 'site-1')?.dungeon?.rooms[0]).toMatchObject({ face: 2, cleared: false })
    scenario.procedure('enter')
    scenario.begin('explore')
    expect(needsRoll(scenario.state, scenario.state.pending!)).toBe(false)
    expect(prompt(scenario.state)?.encounter?.profile).toBe('spider-giant')
    scenario.review('success', 'Resolved with the sheet and dice')
    scenario.confirm()
    scenario.procedure('explore', 1, 'bypass')
    scenario.procedure('explore', 3, 'success')
    expect(activeMission(scenario.state)?.objectiveDone).toBe(true)
    expect(available(scenario.state)).not.toContain('success')
    scenario.procedure('leave')
    scenario.travel('crossing')
    scenario.procedure('event', 3, 'bypass')
    scenario.travel('home')
    scenario.begin('success')
    expect(preview(scenario.state)?.detail?.[1]).toContain('10 silver')
    expect(scenario.state.reputation).toBe(0)
    scenario.confirm()
    expect(scenario.state.reputation).toBe(1)
    scenario.procedure('mission', 2)
    scenario.procedure('failure')
    expect(scenario.state.missions.map(entry => entry.status)).toEqual(['succeeded', 'failed'])
    expect(scenario.state.reputation).toBe(0)
    expect(locationFor(scenario.state, 'site-1')?.dungeon?.rooms).toHaveLength(3)
    expect(available(scenario.state)).toContain('mission')
  })

  it('applies native normal pace and preserves a hazardous route across Shifts and rest', () => {
    const scenario = campaign()
    scenario.setup(2)
    expect(travelDistance(20, false)).toBe(4)
    expect(travelDistance(20, true)).toBe(2)
    scenario.travel('crossing', 20)
    expect(scenario.state.travel).toEqual({ target: 'crossing', distance: 4 })
    expect(available(scenario.state)).not.toContain('contact')
    scenario.travel('crossing', 20)
    scenario.procedure('event', 3, 'bypass')
    scenario.travel('site-1', 20)
    expect(scenario.state.travel).toEqual({ target: 'site-1', distance: 2 })
    expect(advance(scenario.state, { type: 'begin', id: 'travel', target: 'home', speed: 20 })).toBeUndefined()
    scenario.procedure('rest')
    expect(scenario.state.travel?.distance).toBe(2)
    scenario.travel('site-1', 20)
    scenario.travel('site-1', 20)
    expect(scenario.state.current).toBe('site-1')
    expect(scenario.state.travel).toBeUndefined()
  })

  it('completes two blind runs with seeded procedural faces and the same decision policy', () => {
    const run = (seed: number) => {
      const session = campaign()
      let random = seed
      const roll = () => {
        random = (Math.imul(random, 1664525) + 1013904223) >>> 0
        return random % 6 + 1
      }
      const resolve = (id: ProcedureId, outcome?: Outcome) => {
        session.begin(id)
        if (needsRoll(session.state, session.state.pending!)) session.roll(roll())
        expect(prompt(session.state)?.title).toBeDefined()
        if (outcome) session.review(outcome)
        session.confirm()
      }
      function go(target: string) {
        let shifts = 0
        do {
          if (session.state.travelShifts === 2) resolve('rest')
          session.travel(target)
          shifts++
        } while (session.state.current !== target && shifts < 4)
        expect(session.state.current).toBe(target)
        if (session.state.eventDue) resolve('event', 'bypass')
      }
      session.apply({ type: 'link', hero: draftLink })
      resolve('settle')
      resolve('contact', 'success')
      resolve('mission')
      session.begin('prepare', draftLink)
      session.confirm()
      const target = activeMission(session.state)!.id
      go('crossing')
      go(target)
      resolve('enter')
      while (available(session.state).includes('explore')) resolve('explore', 'success')
      resolve('leave')
      go('crossing')
      go('home')
      resolve('success')
      resolve('mission')
      return session.state
    }
    const first = run(17)
    const second = run(68)
    expect(first.journal).not.toEqual(second.journal)
    for (const result of [first, second]) {
      expect(result.missions.map(entry => entry.status)).toEqual(['succeeded', 'active'])
      expect(result.reputation).toBe(1)
      expect(result.pending).toBeUndefined()
    }
  })

  it('checks one complication per travel Shift, preserves the kept dice order and returns after a failed navigation check', () => {
    const scenario = campaign()
    scenario.setup(1)
    expect(available(scenario.state)).not.toContain('event')
    expect(complicationResult([6, 1, 2], 'fast')).toBe(12)
    expect(complicationResult([3, 1, 5], 'slow')).toBe(35)
    expect(complicationResult([2, 1], 'normal')).toBe(21)
    scenario.apply({ type: 'begin', id: 'travel', target: 'crossing', speed: 20, pace: 'fast', navigator: draftLink, guided: true })
    scenario.confirm()
    expect(scenario.state.current).toBe('crossing')
    expect(available(scenario.state)).toContain('checkTravel')
    expect(available(scenario.state)).not.toContain('event')
    scenario.begin('checkTravel')
    expect(advance(scenario.state, { type: 'rollPool', faces: [1, 2] })).toBeUndefined()
    scenario.apply({ type: 'rollPool', faces: [6, 1, 2] })
    expect(advance(scenario.state, { type: 'rollPool', faces: [6, 6, 6] })).toBeUndefined()
    scenario.confirm()
    expect(available(scenario.state)).toContain('event')
    expect(scenario.state.journal.at(-1)).toMatchObject({ code: 12, faces: [6, 1, 2] })
    scenario.begin('event')
    scenario.review('failure')
    scenario.confirm()
    expect(scenario.state.current).toBe('home')
    expect(scenario.state.travelCheck).toBeUndefined()
    expect(scenario.state.journal.at(-1)).toMatchObject({ place: ['Encruzilhada Baixa', 'Low Crossing'], outcome: 'failure' })
    scenario.apply({ type: 'begin', id: 'travel', target: 'crossing', speed: 20, pace: 'fast', navigator: draftLink, difficult: true, guided: true })
    scenario.confirm()
    expect(scenario.state.current).toBe('home')
    expect(scenario.state.travel).toEqual({ target: 'crossing', distance: 4 })
  })

  it('uses the Icemark reward tiers and keeps legacy reputation rules for an existing campaign', () => {
    expect([0, 5, 6, 15, 16, 29, 30, 49, 50].map(standardMissionReward)).toEqual([
      { silver: 20, reputation: 1 }, { silver: 20, reputation: 1 },
      { silver: 25, reputation: 2 }, { silver: 25, reputation: 2 },
      ...Array.from({ length: 5 }, () => ({ silver: 30, reputation: 3 })),
    ])
    const classic = campaign()
    const icemark = campaign(true)
    for (const scenario of [classic, icemark]) {
      scenario.procedure('settle', 1)
      scenario.procedure('mission', 1)
    }
    expect(activeMission(icemark.state)?.reward).toEqual({ silver: 20, reputation: 1 })
    expect(activeMission(classic.state)?.reward).toBeUndefined()
    classic.procedure('abandon')
    icemark.procedure('abandon')
    expect(classic.state.reputation).toBe(-1)
    expect(icemark.state.reputation).toBe(0)
    expect(icemark.state.missions[0]).toMatchObject({ status: 'abandoned', reputation: 0 })
  })

  it('only proposes creatures present in the existing Vagabond catalog', () => {
    for (const id of encounterProfiles) expect(creatureProfiles.some(profile => profile.id === id), id).toBe(true)
  })
})

