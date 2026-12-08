import type { Text } from './catalog'
import { shiftMinutes } from './journey'

export const livestockTitle: Text = ['Transportar o rebanho', 'Transport the herd']
export const dayMinutes = 4 * shiftMinutes
export const firstHerdCheck = (minute: number) => (Math.floor(minute / dayMinutes) + 1) * dayMinutes

// Icemark p. 243 measures the loss against the herd present when the check fails.
export const herdRemaining = (losses: number) => Math.pow(0.9, losses)
export const herdPercentage = (losses: number, language: 'pt-BR' | 'en') =>
  new Intl.NumberFormat(language, { style: 'percent', maximumFractionDigits: 1 }).format(herdRemaining(losses))
