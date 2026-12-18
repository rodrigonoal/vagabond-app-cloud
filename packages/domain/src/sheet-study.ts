import type { Decisions } from './choices'
import type { Character } from './character'
import { deriveCharacter } from './character'
import { replaceClassChoice } from './class-choices'
import { currentResources, sheetConditionEffects, spendStudiedDie } from './sheet-tracking'
import { activeDruidForm } from './player-creatures'

type Revision = Parameters<typeof replaceClassChoice>[1]
export type StudyRequest =
  | { method: 'study'; replacement?: Revision }
  | { method: 'recall'; replacement: Revision; acceptFatigue: boolean }
  | { method: 'dice'; id: string }

export function studyEvents(sheet: Character) {
  const events = [{ id: 'favor', delta: -1 }]
  for (const { entry, decision } of sheet.perks) {
    const { id } = entry
    if (['diplomat', 'scout', 'extrovert'].includes(id)) events.push({ id, delta: 1 })
    if (['sage', 'heightened-cognition', 'heightened-intellect'].includes(id)) events.push({ id, delta: -1 })
    if (id === 'cryptozoologist' && decision?.variant) events.push({ id: 'crypto-' + decision.variant, delta: -1 })
  }
  if (sheet.heroClass?.id === 'alchemist') {
    if (sheet.level >= 2) events.push({ id: 'eureka', delta: 1 })
    if (sheet.level >= 6) events.push({ id: 'mix', delta: -1 })
    if (sheet.level >= 10) events.push({ id: 'prima-materia', delta: -1 })
  }
  return events
}

export function planStudy(state: Decisions, sheet: Character, request: StudyRequest): Partial<Decisions> | undefined {
  const { tracking } = state
  const counters = { ...tracking?.counters }
  const dice = counters.study ?? 0
  if (request.method === 'dice') {
    const event = studyEvents(sheet).find(({ id }) => id === request.id)
    if (!event) return
    if (event.delta < 0) {
      const payment = spendStudiedDie(tracking)
      if (!payment) return
      if (event.id.startsWith('crypto-')) {
        const type = event.id.slice(7)
        if (tracking?.details?.['cryptozoologist']) return
        payment.details = { ...tracking?.details, cryptozoologist: type }
      }
      return { tracking: payment }
    }
    if (!Number.isSafeInteger(dice + 1)) return
    return { tracking: { ...tracking, counters: { ...counters, study: dice + 1 } } }
  }
  const patch: Partial<Decisions> = {}
  if (request.replacement) {
    if (request.replacement.method !== request.method) return
    const next = replaceClassChoice(state, request.replacement, sheet)
    if (next === state) return
    const resolved = deriveCharacter(next)
    // An ongoing spell must be resolved separately, so a revision cannot silently break Focus or an imbue.
    const active = new Set([
      ...(tracking?.concentration ?? []),
      ...Object.keys(tracking?.localSpellEffects ?? {}),
      tracking?.details?.['imbued-spell'],
    ])
    if (
      sheet.spells.some(
        ({ entry }) => active.has(entry.id) && !resolved.spells.some((row) => row.entry.id === entry.id),
      )
    )
      return
    if (next.spells !== state.spells) patch.spells = next.spells
    if (next.formulas !== state.formulas) patch.formulas = next.formulas
    if (next.perks !== state.perks) patch.perks = next.perks
    if (next.jesterPath !== state.jesterPath) patch.jesterPath = next.jesterPath
    patch.progress = next.progress
  }
  if (request.method === 'recall') {
    if (
      !request.replacement ||
      sheetConditionEffects(sheet, tracking, activeDruidForm(sheet, tracking)).active.has('incapacitated')
    )
      return
    const cost = Number(!!counters['esoteric-recall'])
    const fatigue = currentResources(sheet, tracking).fatigue
    if (fatigue >= 5 || (cost && !request.acceptFatigue)) return
    counters['esoteric-recall'] = 1
    return {
      ...patch,
      tracking: { ...tracking, counters, ...(cost && { fatigue: fatigue + 1, ...(fatigue === 4 && { hp: 0 }) }) },
    }
  }
  counters.study = dice + 1 + sheet.countPerk('bookworm')
  if (!Number.isSafeInteger(counters.study)) return
  return { ...patch, tracking: { ...tracking, counters } }
}
