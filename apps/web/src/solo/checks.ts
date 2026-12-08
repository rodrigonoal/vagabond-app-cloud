import { isSewerKin } from './icemark-sewers'
import type { SewerKin } from './icemark-sewers'

export const checkKinds = ['general', 'sneak', 'survival', 'hunting', 'fugitiveDetect', 'foraging', 'woodcutting', 'woodTrouble', 'pickpocket', 'urbanMedicine', 'hazard', 'door', 'roomSearch', 'dungeonRest', 'tunnelCamp', 'herdCare', 'lockpick', 'disarm', 'childMedicine', 'sewerInfluence', 'mediation', 'ulrokTracks'] as const
export type CheckKind = typeof checkKinds[number]
export type CheckRoll = { kind: CheckKind; d20: number; adjustment: number; d20s?: [number, number]; actor?: string; difficulty?: number; kin?: SewerKin }

const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max

export function isCheckRoll(value: unknown): value is CheckRoll {
  if (!value || typeof value !== 'object') return false
  const roll = value as Partial<CheckRoll>
  if (!checkKinds.includes(roll.kind as CheckKind) || !integer(roll.d20, 1, 20) || !integer(roll.adjustment, -6, 6)) return false
  if (roll.d20s !== undefined && (roll.kind !== 'hazard' || !Array.isArray(roll.d20s) || roll.d20s.length !== 2
    || !roll.d20s.every(face => integer(face, 1, 20)) || Math.max(...roll.d20s) !== roll.d20)) return false
  if (roll.kind === 'sewerInfluence' ? !isSewerKin(roll.kin) : roll.kin !== undefined) return false
  if (roll.kind === 'general') return roll.actor === undefined && roll.difficulty === undefined
  return typeof roll.actor === 'string' && /^[a-z0-9-]{1,60}$/i.test(roll.actor) && integer(roll.difficulty, -100, 1000)
}

export const checkTotal = ({ d20, adjustment }: CheckRoll) => d20 + adjustment

export function checkPassed(roll: CheckRoll) {
  return roll.difficulty === undefined ? undefined : (roll.kind === 'hunting' || roll.kind === 'fugitiveDetect' || roll.kind === 'foraging' || roll.kind === 'woodcutting' || roll.kind === 'woodTrouble' || roll.kind === 'hazard' || roll.kind === 'door' || roll.kind === 'roomSearch' || roll.kind === 'dungeonRest' || roll.kind === 'tunnelCamp' || roll.kind === 'herdCare' || roll.kind === 'lockpick' || roll.kind === 'disarm' || roll.kind === 'childMedicine' || roll.kind === 'sewerInfluence' || roll.kind === 'mediation' || roll.kind === 'ulrokTracks') && roll.d20 === 20 || checkTotal(roll) >= roll.difficulty
}
