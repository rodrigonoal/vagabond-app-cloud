import { check } from '@vagabond/domain/choices'
import type { CheckRoll } from './checks'
import type { HazardSpec } from './icemark-wilderness-supplies'

export type HungryMire = { victim: string; face: number; sides: 6 | 12; helpers?: string[]; failure?: CheckRoll }

export type HungryMireCommand =
  | { type: 'mireVictim'; members: string[]; face: number }
  | { type: 'mireAttempt'; helpers: string[]; roll: CheckRoll }
  | { type: 'recordMireCheck' }

export const hungryMireSides = (members: readonly unknown[]) => members.length > 6 ? 12 : 6
export const canHelpMireEscape = (mightTest?: number | null) => mightTest != null && mightTest <= check(6, false)!
export const mireEscapeDifficulty = (difficulty: number, helpers: number) => Math.min(difficulty, Math.max(1, difficulty - helpers))

export const hungryMireThorns = {
  title: ['Espinhos do lamaçal', 'Thorns in the mire'],
  description: ['Os espinhos atingem quem está preso e causam d3 de dano.', 'Thorns strike whoever is trapped, dealing d3 damage.'],
  sides: 3,
  directHit: true,
} as const satisfies HazardSpec & { sides: 3 }
