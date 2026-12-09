import type { Character } from './character'
import type { DeliveryId } from './spell-calculator'

export type HexEffect = { spellId: string; delivery?: DeliveryId }
export type ActiveHex = { target: string; effects: HexEffect[] }

export const hexTargetMaxLength = 120
export const hexLimit = (level: number) => 1 + Math.floor(level / 4)

export function planHex(sheet: Character, current: ActiveHex | undefined, targetName: string, effect: HexEffect) {
  const target = targetName.trim()
  if (sheet.heroClass?.id !== 'witch' || !target || target.length > hexTargetMaxLength
    || !sheet.spells.some(({ entry }) => entry.id === effect.spellId)) return { error: 'invalid' } as const
  const changesTarget = !!current && current.target.localeCompare(target, undefined, { sensitivity: 'accent' }) !== 0
  const prior = changesTarget && sheet.level < 4 ? [] : current?.effects ?? []
  const effects = [...prior.filter(({ spellId }) => spellId !== effect.spellId), effect]
  if (effects.length > hexLimit(sheet.level)) return { error: 'full' } as const
  return { hex: { target, effects }, changesTarget } as const
}
