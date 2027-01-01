import { coin } from '@vagabond/domain/choices'
import type { PartySave } from './party-save'
import { withLeagueProgress } from './advancement'
import { douseLeagueBurns, leagueBurns, leagueSickness } from './combat-conditions'
import { leagueCombatHero, recordLeagueCombatHero } from './combat-hero'
import { reuniteDungeonCasualties } from './dungeon-resurrection'
import { endLeagueRage } from './hero-features'

export const xpAccomplishments = ['quest', 'failed', 'boss', 'hindered', 'discovery', 'treasure'] as const
type Accomplishment = typeof xpAccomplishments[number]
export type CombatAccomplishment = Extract<Accomplishment, 'failed' | 'hindered'>
export const treasureGoal = 50 * coin.gold
export type Expedition = { startedAt: number; marks: Accomplishment[]; treasureValue?: number
  // The questionnaire stops at 50 gold. Only newer saves know the full haul.
  collectedValue?: number }
export type ExpeditionSummary = Expedition & { returnedAt: number
  awards?: { name: string; before: number; after: number }[] }

export function isExpedition(value: unknown, elapsedShifts: number): value is Expedition {
  return !!value && typeof value === 'object' && 'startedAt' in value && typeof value.startedAt === 'number'
    && Number.isSafeInteger(value.startedAt) && value.startedAt >= 0 && value.startedAt <= elapsedShifts
    && 'marks' in value && Array.isArray(value.marks) && new Set(value.marks).size === value.marks.length
    && value.marks.every((mark) => xpAccomplishments.includes(mark)) && (!('treasureValue' in value) || typeof value.treasureValue === 'number'
      && Number.isSafeInteger(value.treasureValue) && value.treasureValue >= 0 && value.treasureValue <= treasureGoal)
    && (!('collectedValue' in value) || typeof value.collectedValue === 'number' && Number.isSafeInteger(value.collectedValue)
      && value.collectedValue >= 0 && Math.min(treasureGoal, value.collectedValue) === ('treasureValue' in value ? value.treasureValue : 0))
}

export function isExpeditionSummary(value: unknown, elapsedShifts: number): value is ExpeditionSummary {
  return isExpedition(value, elapsedShifts) && 'returnedAt' in value && typeof value.returnedAt === 'number'
    && Number.isSafeInteger(value.returnedAt) && value.returnedAt > value.startedAt && value.returnedAt <= elapsedShifts
    && (!('awards' in value) || Array.isArray(value.awards) && value.awards.every(award =>
      award && typeof award.name === 'string' && Number.isSafeInteger(award.before) && award.before >= 0
      && award.after === Math.min(Number.MAX_SAFE_INTEGER, award.before + value.marks.length)))
}

export function beginExpedition(party: PartySave, startedAt: number): PartySave {
  return party.expedition ? party : { ...party, expedition: { startedAt, marks: [] } }
}

export function markExpedition(party: PartySave, mark: Accomplishment): PartySave {
  const { expedition } = party
  if (!expedition || expedition.marks.includes(mark)) return party
  return { ...party, expedition: { ...expedition, marks: [...expedition.marks, mark] } }
}

export function recordExpeditionTreasure(party: PartySave, value: number): PartySave {
  const { expedition } = party
  if (!expedition || value <= 0) return party
  const known = expedition.collectedValue ?? expedition.treasureValue ?? 0
  if (expedition.collectedValue === undefined && known === treasureGoal) return party
  const collectedValue = Math.min(Number.MAX_SAFE_INTEGER, known + value)
  const treasureValue = Math.min(treasureGoal, collectedValue)
  const updated = { ...party, expedition: { ...expedition, treasureValue, collectedValue } }
  return treasureValue === treasureGoal ? markExpedition(updated, 'treasure') : updated
}

export function leaveEncounter(party: PartySave): PartySave | undefined {
  const { battle } = party
  if (!battle || battle.phase !== 'victory' && battle.phase !== 'withdrawn' || battle.pending || party.road?.pending) return
  const heroes = battle.heroes.map((hero) => {
    const effects = battle.effects[hero.id]
    const doused = endLeagueRage(leagueBurns(effects).length ? recordLeagueCombatHero(hero, douseLeagueBurns(leagueCombatHero(hero, effects)), effects) : hero)
    const sickness = leagueSickness(effects)
    const curse = effects?.find(effect => effect.name === 'petrification' && effect.timing === 'manual')
    return { ...doused, ...(sickness.length && { sickness }), ...(curse && { stoneCurse: { endsCondition: !!curse.endsCondition } }) }
  })
  return (battle.checkMarks ?? []).reduce<PartySave>(markExpedition, {
    ...party, battle: undefined, heroes, lastEncounter: battle.encounter,
    sicknessRandom: heroes.some(({ sickness, choices }) => sickness || choices.tracking?.regenerationPotion) ? battle.random : undefined,
    lastRecovery: battle.lastRecovery ?? party.lastRecovery,
  })
}

export function arriveFromExpedition(party: PartySave, destination: number): PartySave {
  const { expedition, elapsedShifts } = party
  const arrived = reuniteDungeonCasualties({ ...party, distanceFromTown: destination })
  if (!expedition || party.distanceFromTown <= 0 || destination !== 0) return arrived
  const heroes = arrived.heroes.map((hero) => {
    const choices = withLeagueProgress(hero.choices)
    const progress = choices.progress!
    return { ...hero, choices: { ...choices, progress: { ...progress, xp: Math.min(Number.MAX_SAFE_INTEGER, progress.xp + expedition.marks.length) } } }
  })
  const awards = heroes.map(({ choices }, index) => ({
    name: choices.name.trim(), before: withLeagueProgress(arrived.heroes[index].choices).progress!.xp, after: choices.progress.xp,
  }))
  return { ...arrived, heroes, expedition: undefined, lastExpedition: { ...expedition, returnedAt: elapsedShifts, awards } }
}
