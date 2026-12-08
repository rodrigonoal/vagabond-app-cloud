import { describe, expect, it } from 'vitest'
import { advance, available, canPickpocket, currentPickpocketAttempt, preview } from '../apps/web/src/solo/engine'
import type { Command, SoloState } from '../apps/web/src/solo/engine'
import { applyBleedingDue, applyPickpocketAttempt, detentionRelease, useWoundSupply } from '../apps/web/src/solo/icemark-urban'
import { replay } from '../apps/web/src/solo/library'
import { createRecruit } from '../apps/web/src/solo/recruits'
import type { CheckRoll } from '../apps/web/src/solo/checks'

const city = 'hex-35-33'
const resident = 'hazel'
const origin: Command[] = [{ type: 'startIcemark', site: city, urbanSettlements: true },
  { type: 'rollPool', faces: [1, 2, 4, 7, 8, 10] }, { type: 'confirm' }, { type: 'link', hero: resident }]
const check = (d20: number): CheckRoll => ({ kind: 'pickpocket', actor: resident, difficulty: 8, adjustment: 0, d20 })
const base = () => ({ ...replay(origin), reputation: 10 })
function apply(state: SoloState, ...commands: Command[]) {
  return commands.reduce((next, command) => {
    const following = advance(next, command)
    expect(following, JSON.stringify(command)).toBeDefined()
    return following!
  }, state)
}
const begin = { type: 'begin', id: 'pickpocket', target: resident } as const
const attempt = (state: SoloState, face: number, bribe?: true) => apply(state,
  { type: 'checkRoll', roll: check(4) }, { type: 'roll', face },
  { type: 'pickpocketReview', review: { key: 'trial-' + face, bribe } }, { type: 'pickpocketApply', key: 'trial-' + face })

describe('Icemark Plaza consequences', () => {
  it('rerolls the adjustment before drawing the consequence and preserves its sign', () => {
    const running = apply(base(), begin, { type: 'checkRoll', roll: { ...check(5), adjustment: 1 } })
    const saved = apply(running, { type: 'luckRoll', key: 'finesse-favor', die: 1, face: 4 })
    expect(advance(saved, { type: 'pickpocketDraw', face: 1 })).toBeUndefined()
    const finished = apply(saved, { type: 'luckApply', key: 'finesse-favor' })
    expect(finished.pending?.check).toMatchObject({ d20: 5, adjustment: 4 })
    expect(finished.journal.at(-1)?.luckReroll).toEqual({ sides: 6, before: 1, after: 4 })
    const hindered = apply(base(), begin, { type: 'checkRoll', roll: { ...check(10), adjustment: -4 } },
      { type: 'luckRoll', key: 'finesse-hinder', die: 1, face: 1 }, { type: 'luckApply', key: 'finesse-hinder' })
    expect(hindered.pending?.check).toMatchObject({ d20: 10, adjustment: -1 })
  })
  it('charges exactly one Shift and keeps the exposure ban, actor, and reputation in replay', () => {
    const begun = apply(base(), begin)
    expect(preview(begun)).toBeUndefined()
    const exposed = attempt(begun, 5)
    expect(advance(exposed, { type: 'checkRoll', roll: check(4) })).toBeUndefined()
    expect(advance(exposed, { type: 'pickpocketApply', key: 'trial-5' })).toBeUndefined()
    const after = apply(exposed, { type: 'confirm' })
    expect(after.minute).toBe(begun.minute + 360)
    expect(after.reputation).toBe(7)
    expect(after.urbanHistory?.[resident]?.banned).toEqual([city])
    expect(canPickpocket({ ...after, minute: after.minute + 1440 * 8 }, resident)).toBe(false)
    expect(canPickpocket({ ...after, party: [...after.party, 'alloy'] }, 'alloy')).toBe(true)
    expect(after.journal.find(entry => entry.actor === resident)).toMatchObject({ face: 5, check: check(4) })
  })

  it('keeps a detainee out of the roster until the morning of D+3 and releases a sole member after a wait', () => {
    const jailed = apply(attempt(apply(base(), begin), 6), { type: 'confirm' })
    const releaseAt = detentionRelease(jailed.minute)
    expect(jailed.detentions?.[resident]).toMatchObject({ site: city, releaseAt: 3 * 1440 + 360 })
    expect(jailed.reputation).toBe(5)
    expect(jailed.party).toEqual([])
    expect(available(jailed)).toContain('waitDetention')
    expect(advance(jailed, { type: 'link', hero: resident })).toBeUndefined()
    const waiting = apply(jailed, { type: 'begin', id: 'waitDetention' })
    expect(waiting.minute).toBe(jailed.minute)
    const released = apply(waiting, { type: 'confirm' })
    expect(released.minute).toBe(releaseAt)
    expect(released.party).toEqual([resident])
    expect(released.detentions?.[resident]).toBeUndefined()
    const counted = apply(released, { type: 'note', text: 'Voltamos ao mercado.' })
    expect(counted.journal.filter(entry => entry.title[0] === 'Detenção encerrada')).toHaveLength(1)
    const paid = apply(attempt(apply(base(), begin), 6, true), { type: 'confirm' })
    expect(paid.reputation).toBe(5)
    expect(paid.detentions).toBeUndefined()
    expect(paid.party).toEqual([resident])
  })

  it('keeps a member released elsewhere at the settlement until the company returns', () => {
    const jailed = apply(attempt(apply(base(), begin), 6), { type: 'confirm' })
    const releaseAt = detentionRelease(jailed.minute)
    const elsewhere = { ...jailed, current: 'hex-35-32', minute: releaseAt - 10, party: ['alloy'] }
    const ended = apply(elsewhere, { type: 'begin', id: 'free' }, { type: 'review', resolution: { note: 'Continuamos a pé.', scenes: 1 } }, { type: 'confirm' })
    expect(ended.detentions?.[resident]).toMatchObject({ released: true })
    expect(ended.party).toEqual(['alloy'])
    const back = apply(ended, { type: 'begin', id: 'travel', target: city, route: [ended.current!, city], navigator: 'alloy', pace: 'normal', speed: 20 },
      { type: 'confirm' }, { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces: [3, 2] }, { type: 'confirm' })
    expect(back.party).toEqual(['alloy', resident])
    expect(back.detentions?.[resident]).toBeUndefined()
    expect(back.journal.filter(entry => entry.title[0] === 'Detenção encerrada')).toHaveLength(1)
  })

  it('adapts a newly recorded beating to one native Fatigue and preserves Concentration', () => {
    const started = apply(base(), { ...begin, sourceWorld: true }, { type: 'checkRoll', roll: check(4) }, { type: 'roll', face: 4 },
      { type: 'pickpocketQuantity', face: 2 })
    const choices = { ...createRecruit({ id: resident, ancestry: 'human', names: [49, 74, 67], profile: 1, quirk: 40 })!.choices,
      tracking: { hp: 3, fatigue: 0, concentration: ['guide'] } }
    const attempt = currentPickpocketAttempt(started)!
    const updated = applyPickpocketAttempt(choices, attempt, 'native-beating', true)!
    expect(updated.tracking).toMatchObject({ fatigue: 1, soloFatigue: true, concentration: ['guide'] })
    const reviewed = apply(started, { type: 'pickpocketReview', review: { key: 'native-beating', fatigue: true } },
      { type: 'pickpocketApply', key: 'native-beating', fatigue: true }, { type: 'confirm' })
    expect(reviewed.urbanHistory?.[resident]?.wounds).toBeUndefined()
    expect(reviewed.journal.some(entry => entry.detail?.[0].includes('+1 Fadiga'))).toBe(true)
  })

  it('schedules daily bleeding away from the city and applies a multi-day wait exactly once', () => {
    const wounded = apply(base(), begin, { type: 'checkRoll', roll: check(4) }, { type: 'roll', face: 4 },
      { type: 'pickpocketQuantity', face: 2 }, { type: 'pickpocketReview', review: { key: 'bleeding-test' } },
      { type: 'pickpocketApply', key: 'bleeding-test' })
    const jailed = apply(attempt(wounded, 6), { type: 'confirm' })
    const waiting = apply(jailed, { type: 'begin', id: 'waitDetention' })
    const waited = apply(waiting, { type: 'confirm' })
    expect(waited.bleedingDue).toMatchObject([{ hero: resident, damage: 6, at: waited.minute }])
    const due = waited.bleedingDue![0]!
    expect(available(waited)).toEqual([])
    const choices = { ...createRecruit({ id: resident, ancestry: 'human', names: [49, 74, 67], profile: 1, quirk: 40 })!.choices,
      tracking: { hp: 3 } }
    const updated = applyBleedingDue(choices, due)!
    expect(updated).toMatchObject({ lost: 3, after: 0 })
    expect(applyBleedingDue(updated.choices, due)).toEqual(updated)
    const paid = { type: 'bleedingApply', key: due.key, hpLost: updated.lost, fallen: true } as const
    const resolved = apply(waited, paid)
    expect(resolved.urbanHistory?.[resident]?.wounds).toBeUndefined()
    expect(resolved.bleedingDue).toEqual([])
    expect(advance(resolved, paid)).toBeUndefined()
    expect(resolved.journal.find(entry => entry.effectKey === due.key)).toMatchObject({ actor: resident, at: waited.minute })

    const traveling = apply(wounded, { type: 'confirm' })
    const later = { ...traveling, current: 'hex-35-32', minute: 1440 + 350 }
    const hiked = apply(later, { type: 'begin', id: 'free' }, { type: 'review', resolution: { note: 'Seguimos a pé.', scenes: 1 } }, { type: 'confirm' })
    expect(hiked.bleedingDue).toMatchObject([{ hero: resident, damage: 2 }])
  })

  it('ends a wound after successful care and prevents a second supply debit', () => {
    const wounded = apply(base(), begin, { type: 'checkRoll', roll: check(4) }, { type: 'roll', face: 4 },
      { type: 'pickpocketQuantity', face: 2 }, { type: 'pickpocketReview', review: { key: 'injury-to-treat' } },
      { type: 'pickpocketApply', key: 'injury-to-treat' }, { type: 'confirm' })
    const treatment = { key: 'treatment-one', healer: resident, patient: resident, supply: 'bandage' } as const
    const opened = apply(wounded, { type: 'beginTreatment', treatment })
    expect(advance(opened, { type: 'confirm' })).toBeUndefined()
    const medicine = { ...check(17), kind: 'urbanMedicine' } as const
    const healed = apply(opened, { type: 'checkRoll', roll: medicine }, { type: 'confirm' })
    expect(healed.urbanHistory?.[resident]?.wounds).toBeUndefined()
    expect(healed.minute - wounded.minute).toBe(10)
    expect(advance(healed, { type: 'beginTreatment', treatment })).toBeUndefined()
    const choices = { ...createRecruit({ id: resident, ancestry: 'human', names: [49, 74, 67], profile: 1, quirk: 40 })!.choices,
      tracking: { customInventory: [{ id: 1, name: 'Bandagem', quantity: 1, carried: 1, slots: 1, note: '' }] } }
    const consumed = useWoundSupply(choices, treatment)!
    expect(consumed.tracking?.customInventory).toEqual([])
    expect(useWoundSupply(consumed, treatment)).toBe(consumed)
    const critical = useWoundSupply({ ...choices, tracking: { ...choices.tracking, luck: 2 } }, treatment, true)!
    expect(critical.tracking).toMatchObject({ luck: 3, customInventory: [], soloCombatReceipts: [treatment.key] })
    expect(useWoundSupply(critical, treatment, true)).toBe(critical)
  })

  it('preserves the two dice independently and applies silver, injury, or bribes at most once to a sheet', () => {
    const opened = apply(base(), begin, { type: 'checkRoll', roll: check(19) })
    expect(advance(opened, { type: 'pickpocketDraw', face: 1, quantity: 10 })).toBeUndefined()
    const coins = apply(opened, { type: 'pickpocketDraw', face: 6, quantity: 10 })
    expect(currentPickpocketAttempt(coins)).toMatchObject({ face: 6, quantity: 10 })
    const choices = { ...createRecruit({ id: resident, ancestry: 'human', names: [49, 74, 67], profile: 1, quirk: 40 })!.choices,
      tracking: { hp: 3, currency: 3000 } }
    const recovered = applyPickpocketAttempt(choices, currentPickpocketAttempt(coins)!, 'coins')!
    expect(recovered.tracking?.currency).toBe(4000)
    expect(applyPickpocketAttempt(recovered, currentPickpocketAttempt(coins)!, 'coins')).toBe(recovered)
    const bribed = applyPickpocketAttempt(choices, { check: check(4), face: 6, bribe: true }, 'bribe')!
    expect(bribed.tracking?.currency).toBe(1000)
    expect(applyPickpocketAttempt(bribed, { check: check(4), face: 6, bribe: true }, 'bribe')).toBe(bribed)
    expect(applyPickpocketAttempt(bribed, { check: check(4), face: 6, bribe: true }, 'other')).toBeUndefined()
    const beaten = applyPickpocketAttempt(choices, { check: check(4), face: 4, quantity: 6 }, 'beaten')!
    expect(beaten.tracking?.hp).toBe(0)
  })
})
