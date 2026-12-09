import { castingOptions } from '@vagabond/domain/spell-calculator'
import type { DeliveryId, SpellMode } from '@vagabond/domain/spell-calculator'
import type { Character } from '@vagabond/domain/character'
import { legacyControl, spells } from '@vagabond/rulebook/magic'

// Keep the effects used by Solo's existing tactical procedures and saved casts.
export const tacticalSpells = new Map([...spells, legacyControl].map(spell => [spell.id, spell.id === 'freeze'
  ? { ...spell, critical: 'A duração passa a ser contínua.' }
  : spell.id === 'hold' ? { ...spell, critical: 'A duração passa a ser de 1 minuto, sem exigir Concentração.' }
    : spell.id === 'sleep' ? { ...spell, duration: 'O efeito dura a Rodada e pode ser prolongado por Concentração.' } : spell]))

export function soloCastingOptions(sheet: Character, spell: string, delivery: DeliveryId, mode: SpellMode) {
  const options = castingOptions(sheet, spell, delivery, mode)
  return spell === 'gust' && options.effect === 'linear' ? { ...options, effect: 'push' as const } : options
}
