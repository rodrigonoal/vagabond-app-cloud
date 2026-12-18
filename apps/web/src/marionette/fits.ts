import type { Appearance, Origin } from '@vagabond/domain/appearance'
import type { Loadout, Point } from './motion'

type Wrist = [horizontal: number, vertical: number, top: number, bottom: number]
export type Fit = { neck: Point; shoulder: number; near: Wrist; far: Wrist }

export const headOffset: Partial<Record<Origin, Point>> = { grimalkin: [1, 5], lepus: [-1, -3] }

export function gripTurn({ actor, gender, appearance: { outfit } }: { actor: Origin; gender: string; appearance: Appearance },
  gear: Loadout, other: boolean) {
  if (other && gear !== 'dual') return 0
  const sideways = actor === 'golem' || actor === 'water-kindled'
  const raised = (actor === 'acid-kindled' && !['laurewind', 'light-armor', 'medium-armor'].includes(outfit)) ||
    (actor === 'lepus' && (outfit === 'trailCowl' || outfit === 'burrowGi')) ||
    (actor === 'goblin' && gender === 'feminine' && (outfit === 'scarf' || outfit === 'mantle'))
  if (gear === 'axe' || gear === 'crossbow' || gear === 'gun') return sideways || raised ? 180 : 0
  if (!sideways) return 0
  return other ? 90 : -90
}

export const fits = {
  fiend: { neck: [45, 52], shoulder: 58, near: [25, 72, 68, 75], far: [65, 72, 68, 75] },
  draken: { neck: [44, 51], shoulder: 59, near: [23, 71, 68, 73], far: [66, 71, 68, 73] },
  kobold: { neck: [45, 55], shoulder: 61, near: [27, 72, 68, 75], far: [68, 72, 69, 75] },
  grimalkin: { neck: [46, 49], shoulder: 57, near: [25, 74, 70, 77], far: [74, 75, 72, 78] },
  lepus: { neck: [46, 59], shoulder: 65, near: [25, 73, 70, 75], far: [65, 72, 69, 74] },
  centaur: { neck: [32, 42], shoulder: 48, near: [15, 59, 56, 62], far: [44, 59, 55, 62] },
  harpy: { neck: [45, 48], shoulder: 55, near: [32, 69, 67, 70], far: [59, 68, 66, 69] },
  changeling: { neck: [46, 46], shoulder: 56, near: [25, 74, 71, 76], far: [66, 74, 71, 77] },
  golem: { neck: [47, 47], shoulder: 56, near: [18, 68, 61, 74], far: [73, 67, 61, 74] },
  ratman: { neck: [46, 55], shoulder: 61, near: [32, 74, 71, 77], far: [63, 75, 72, 78] },
  'flame-kindled': { neck: [46, 53], shoulder: 63, near: [22, 78, 76, 80], far: [66, 78, 76, 80] },
  'water-kindled': { neck: [48, 53], shoulder: 60, near: [25, 70, 66, 73], far: [69, 70, 66, 74] },
  'acid-kindled': { neck: [48, 48], shoulder: 58, near: [27, 71, 67, 73], far: [69, 70, 67, 73] },
  'air-kindled': { neck: [46, 50], shoulder: 59, near: [28, 72, 70, 75], far: [63, 72, 70, 75] },
  'frost-kindled': { neck: [46, 51], shoulder: 60, near: [23, 75, 72, 77], far: [71, 76, 73, 78] },
  'spark-kindled': { neck: [47, 49], shoulder: 57, near: [29, 68, 65, 70], far: [67, 68, 65, 71] },
} satisfies Partial<Record<Origin, Fit>>

export function mapFits<Value>(select: (fit: Fit, actor: keyof typeof fits) => Value) {
  const entries = (Object.keys(fits) as (keyof typeof fits)[]).map(actor => [actor, select(fits[actor], actor)])
  return Object.fromEntries(entries) as Record<keyof typeof fits, Value>
}