import type { SoloState } from './engine'
import type { Pace } from './travel'

export const wandererPrice = 5

export type WandererWarning = { until: number; safe: boolean }
export type WarnedShift = { pace: Pace; difficult: boolean; total: number; spent: number }

export function activeWandererWarning(state: SoloState) {
  const warning = state.wandererWarning
  if (warning && state.minute < warning.until) return warning
}
