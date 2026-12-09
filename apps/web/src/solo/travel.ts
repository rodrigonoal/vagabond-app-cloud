import { gmRuleTables } from '@vagabond/rulebook/gm-rule-tables'
import type { Text } from './catalog'

export const paces = {
  slow: { label: ['Lento', 'Slow'], multiplier: .5, count: 3, keep: ['dois maiores', 'two highest'] },
  normal: { label: ['Normal', 'Normal'], multiplier: 1, count: 2, keep: ['ambos', 'both dice'] },
  fast: { label: ['Rápido', 'Fast'], multiplier: 2, count: 3, keep: ['dois menores', 'two lowest'] },
} as const satisfies Record<string, { label: Text; multiplier: number; count: number; keep: Text }>
export type Pace = keyof typeof paces
export const isPace = (value: unknown): value is Pace => typeof value === 'string' && Object.hasOwn(paces, value)

export type WeatherCode = 13 | 14 | 15 | 16
export const isWeatherCode = (code: number): code is WeatherCode => code === 13 || code === 14 || code === 15 || code === 16
export const weatherNames: Record<WeatherCode, Text> = {
  13: ['Visão prejudicada', 'Obscurement'],
  14: ['Tempestade', 'Storm'],
  15: ['Tempestade', 'Storm'],
  16: ['Temperatura extrema', 'Extreme temperature'],
}
export const icemarkMistName: Text = ['Névoa de Icemark', 'Icemark Mist']
export const weatherName = (weather: { code: WeatherCode; mist?: true }) => weather.mist ? icemarkMistName : weatherNames[weather.code]
export const isStorm = (code: WeatherCode) => code === 14 || code === 15
export const complications = gmRuleTables.find(table => table.id === 'complicacoes')!
export const npcReaction = gmRuleTables.find(table => table.id === 'reacao')!
export function complicationResult(faces: readonly number[], pace: Pace) {
  const dropped = pace === 'normal' ? -1 : faces.indexOf((pace === 'slow' ? Math.min : Math.max)(...faces))
  const kept = faces.filter((_, index) => index !== dropped)
  return kept[0]! * 10 + kept[1]!
}
export function complicationText(code: number) {
  return complications.rows.find(row => code >= row.first && code <= row.last)!.result
}

