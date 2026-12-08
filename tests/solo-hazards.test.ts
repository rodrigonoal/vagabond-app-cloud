import { describe, expect, it } from 'vitest'
import { advance, preview } from '../apps/web/src/solo/engine'
import type { Command, SoloState } from '../apps/web/src/solo/engine'
import { hazardEffects, isHazardSetup, nextHazardActor } from '../apps/web/src/solo/hazards'
import type { HazardSetup } from '../apps/web/src/solo/hazards'
import { replay } from '../apps/web/src/solo/library'

const mountain = 'hex-36-30'
const roster = [
  { hero: 'hazel', hp: 8, maxHp: 8, luck: 3, armor: 0, reflex: 10 },
  { hero: 'glan', hp: 4, maxHp: 7, luck: 0, armor: 1, reflex: 12, keepHighest: true as const },
  { hero: 'thirarg', hp: 3, maxHp: 7, luck: 3, armor: 2, reflex: 10, autoFail: true as const },
]
const avalanche: HazardSetup = { name: 'Avalanche', count: 1, sides: 6, avalanche: true, actors: roster }
const begin = { type: 'beginHazard', hazard: avalanche } as const
const base = (): SoloState => ({ ...replay([{ type: 'startIcemark', site: 'hex-35-33' }]), current: mountain,
  eventDue: true, travelCheck: { from: 'hex-35-33', pace: 'normal', code: 11 }, party: [...roster.map(actor => actor.hero), 'fallen'] })
const roll = (actor: string, difficulty: number, d20: number): Command => ({ type: 'checkRoll', roll: { kind: 'hazard', actor, difficulty, d20, adjustment: 0 } })

function apply(state: SoloState, ...commands: Command[]) {
  return commands.reduce((next, command) => {
    const following = advance(next, command)
    expect(following, JSON.stringify(command)).toBeDefined()
    return following!
  }, state)
}

describe('travel hazard saves', () => {
  it('records each save and uses one damage roll for failures with different armor and Plot Armor', () => {
    const start = base()
    const opened = apply(start, begin)
    expect(advance(opened, { type: 'hazardHarm', faces: [6] })).toBeUndefined()
    expect(advance(opened, roll('glan', 12, 4))).toBeUndefined()
    expect(advance(opened, roll('hazel', 11, 20))).toBeUndefined()
    const partlySaved = apply(opened, roll('hazel', 10, 20))
    expect(advance(partlySaved, { type: 'cancel' })).toBeUndefined()
    expect(nextHazardActor(partlySaved.pending!.hazard!)?.hero).toBe('glan')
    expect(advance(partlySaved, roll('glan', 12, 4))).toBeUndefined()
    const glangray: Command = { type: 'checkRoll', roll: { kind: 'hazard', actor: 'glan', d20: 4, d20s: [2, 4], adjustment: 0, difficulty: 12 } }
    const failed = apply(partlySaved, glangray)
    const queued = apply(failed, { type: 'luckRoll', key: 'glan-fluke', actor: 'glan', die: 1, face: 20 })
    expect(advance(queued, { type: 'hazardHarm', faces: [6] })).toBeUndefined()
    const rerolled = apply(queued, { type: 'luckApply', key: 'glan-fluke' })
    expect(rerolled.pending?.hazard?.saves.at(-1)).toMatchObject({ d20: 20, d20s: [2, 20] })
    expect(rerolled.journal.at(-1)?.luckReroll).toEqual({ sides: 20, before: 4, after: 20 })
    const saved = apply(failed, { type: 'hazardHarm', faces: [6] })
    expect(advance(saved, { type: 'luckRoll', key: 'too-late', actor: 'glan', die: 1, face: 20 })).toBeUndefined()
    expect(advance(saved, { type: 'hazardHarm', faces: [1] })).toBeUndefined()
    expect(advance(saved, { type: 'hazardReview', key: 'trial', survive: ['glan'] })).toBeUndefined()
    expect(preview(saved)).toBeUndefined()
    const reviewed = apply(saved, { type: 'hazardReview', key: 'trial', survive: ['thirarg'] })
    expect(hazardEffects(reviewed.pending!.hazard!)).toEqual([
      { key: 'trial-1', hero: 'glan', hp: 4, luck: 0, nextHp: 0, nextLuck: 0, loseFocus: true },
      { key: 'trial-2', hero: 'thirarg', hp: 3, luck: 3, nextHp: 2, nextLuck: 2, loseFocus: true },
    ])
    const adjustment = { type: 'hazardReview', key: 'trial', survive: ['thirarg'], luck: [{ hero: 'thirarg', value: 2 }] } satisfies Command
    expect(advance(reviewed, { ...adjustment, key: 'another-effect' })).toBeUndefined()
    expect(advance(reviewed, { ...adjustment, luck: [{ hero: 'hazel', value: 2 }] })).toBeUndefined()
    expect(advance(reviewed, { ...adjustment, luck: [{ hero: 'thirarg', value: 1 }] })).toBeUndefined()
    const synced = apply(reviewed, adjustment)
    expect(synced.pending?.hazard).toMatchObject({ saves: reviewed.pending?.hazard?.saves, faces: [6] })
    expect(hazardEffects(synced.pending!.hazard!).at(-1)).toMatchObject({ key: 'trial-2', hp: 3, luck: 2, nextHp: 1, nextLuck: 1 })
    const closed = apply(reviewed, { type: 'confirm' })
    expect(advance(closed, adjustment)).toBeUndefined()
    expect(closed).toMatchObject({ current: mountain, minute: start.minute, eventDue: false, travelCheck: undefined })
    expect(closed.journal.at(-1)?.hazard).toMatchObject({ faces: [6], members: [
      { hero: 'hazel', passed: true, harm: 0 }, { hero: 'glan', passed: false, d20s: [2, 4], harm: 5, nextHp: 0 },
      { hero: 'thirarg', rolled: undefined, harm: 4, nextHp: 2, plotArmor: true },
    ] })
  })

  it('rejects the avalanche profile in unmapped terrain and skips damage when everyone succeeds', () => {
    const unmapped = { ...base(), current: 'hex-35-32' }
    expect(advance(unmapped, begin)).toBeUndefined()
    const hazard: HazardSetup = { name: 'Perigo declarado', count: 2, sides: 8, actors: [roster[0]!, { ...roster[1]!, keepHighest: undefined }] }
    expect(isHazardSetup({ ...hazard, actors: [roster[0], roster[0]] })).toBe(false)
    const passed = apply(unmapped, { type: 'beginHazard', hazard }, roll('hazel', 10, 10), roll('glan', 12, 15))
    expect(advance(passed, { type: 'hazardHarm', faces: [2, 4] })).toBeUndefined()
    const reviewed = apply(passed, { type: 'hazardReview', key: 'no-damage', survive: [] }, { type: 'confirm' })
    expect(reviewed.journal.at(-1)?.hazard?.members.every(member => member.passed && !member.harm)).toBe(true)
  })
})
