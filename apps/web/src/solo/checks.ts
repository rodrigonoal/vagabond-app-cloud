import { isSewerKin } from './icemark-sewers'
import type { SewerKin } from './icemark-sewers'
import { skillIds } from '@vagabond/rulebook/character-rules'
import type { Skill } from '@vagabond/rulebook/character-rules'

export const checkKinds = ['general', 'challenge', 'settlementSearch', 'settlementInfluence', 'sneak', 'survival', 'hunting', 'fugitiveDetect', 'foraging', 'woodcutting', 'woodTrouble', 'pickpocket', 'urbanMedicine', 'hazard', 'door', 'roomSearch', 'dungeonRest', 'tunnelCamp', 'herdCare', 'lockpick', 'disarm', 'childMedicine', 'sewerInfluence', 'mediation', 'ulrokTracks', 'surprise', 'npcInfluence', 'wildernessSkill', 'wildernessWill', 'mining', 'miningReflex', 'miningWill', 'wildernessReflex'] as const
export type CheckKind = typeof checkKinds[number]
export type ChallengeCast = { mana: number; form?: string }
export type CheckRoll = { kind: CheckKind; d20: number; adjustment: number; d20s?: [number, number]; automatic?: 'forest'; actor?: string; difficulty?: number; kin?: SewerKin; skill?: Skill; spell?: string; challengeCast?: ChallengeCast }

const survivalChecks: readonly CheckKind[] = ['survival', 'ulrokTracks', 'hunting', 'foraging', 'woodcutting', 'mining', 'herdCare', 'dungeonRest', 'tunnelCamp']
export const isSurvivalCheck = (kind: CheckKind) => survivalChecks.includes(kind)

const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max

export function isCheckRoll(value: unknown): value is CheckRoll {
  if (!value || typeof value !== 'object') return false
  const roll = value as Partial<CheckRoll>
  if (!checkKinds.includes(roll.kind as CheckKind)) return false
  if (roll.automatic === 'forest' ? roll.d20 !== 0 || roll.adjustment !== 0 || roll.d20s !== undefined
    || !isSurvivalCheck(roll.kind as CheckKind) && roll.kind !== 'wildernessSkill'
      && !(roll.kind === 'challenge' && roll.skill === 'survival' && !roll.spell)
    : roll.automatic !== undefined || !integer(roll.d20, 1, 20) || !integer(roll.adjustment, -6, 6)) return false
  if (roll.d20s !== undefined && (roll.kind !== 'hazard' || !Array.isArray(roll.d20s) || roll.d20s.length !== 2
    || !roll.d20s.every(face => integer(face, 1, 20)) || Math.max(...roll.d20s) !== roll.d20)) return false
  if (roll.kind === 'sewerInfluence' ? !isSewerKin(roll.kin) : roll.kin !== undefined) return false
  if (roll.kind === 'challenge' ? !skillIds.includes(roll.skill as Skill) : roll.skill !== undefined) return false
  if (roll.spell !== undefined && (roll.kind !== 'challenge' || typeof roll.spell !== 'string' || !/^[a-z]{2,30}$/.test(roll.spell))) return false
  if (roll.challengeCast !== undefined && (!roll.spell || !roll.challengeCast || typeof roll.challengeCast !== 'object'
    || !integer(roll.challengeCast.mana, 0, 3) || roll.challengeCast.form !== undefined
      && (roll.spell !== 'polymorph' || typeof roll.challengeCast.form !== 'string' || !/^[a-z0-9-]{1,60}$/i.test(roll.challengeCast.form)))) return false
  if (roll.kind === 'general') return roll.actor === undefined && roll.difficulty === undefined
  return typeof roll.actor === 'string' && /^[a-z0-9-]{1,60}$/i.test(roll.actor) && integer(roll.difficulty, -100, 1000)
}

export const checkTotal = ({ d20, adjustment, automatic, difficulty }: CheckRoll) => automatic ? difficulty! : d20 + adjustment
export const assistedDifficulty = (difficulty: number, helpers: number) => Math.min(difficulty, Math.max(1, difficulty - 3 * helpers))

export function checkPassed(roll: CheckRoll) {
  if (roll.automatic) return true
  if ((roll.kind === 'challenge' || roll.kind === 'surprise' || roll.kind === 'npcInfluence' || roll.kind === 'wildernessSkill' || roll.kind === 'wildernessWill' || roll.kind === 'mining' || roll.kind === 'miningWill' || roll.kind === 'miningReflex' || roll.kind === 'wildernessReflex') && roll.d20 === 20) return true
  if (roll.kind === 'settlementInfluence' && roll.d20 === 1) return false
  return roll.difficulty === undefined ? undefined : (roll.kind === 'settlementSearch' || roll.kind === 'settlementInfluence' || roll.kind === 'hunting' || roll.kind === 'fugitiveDetect' || roll.kind === 'foraging' || roll.kind === 'woodcutting' || roll.kind === 'woodTrouble' || roll.kind === 'hazard' || roll.kind === 'door' || roll.kind === 'roomSearch' || roll.kind === 'dungeonRest' || roll.kind === 'tunnelCamp' || roll.kind === 'herdCare' || roll.kind === 'lockpick' || roll.kind === 'disarm' || roll.kind === 'childMedicine' || roll.kind === 'sewerInfluence' || roll.kind === 'mediation' || roll.kind === 'ulrokTracks') && roll.d20 === 20 || checkTotal(roll) >= roll.difficulty
}
