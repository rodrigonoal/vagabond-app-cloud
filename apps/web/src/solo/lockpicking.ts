import { deriveCharacter } from '@vagabond/domain/character'
import type { Character } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { planInventoryChange } from '@vagabond/domain/sheet-inventory'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { checkPassed } from './checks'
import type { CheckRoll } from './checks'

const lockpickLine = (sheet: Character) => sheet.gear.lines.find(({ item }) => item.id === 'lockpick')

export const carriedLockpicks = (sheet: Character) => lockpickLine(sheet)?.carried ?? 0

export function applyLockpickEffect(choices: Decisions, roll: CheckRoll, key: string, spare?: true) {
  const tracking = choices.tracking
  if (tracking?.soloCombatReceipts?.includes(key)) return choices
  const sheet = deriveCharacter(choices)
  const lockpick = lockpickLine(sheet)
  if (!lockpick?.carried) return
  if (checkPassed(roll)) {
    const luck = currentResources(sheet, tracking).luck
    if (roll.d20 !== 20 || luck == null) return choices
    return { ...choices, tracking: { ...tracking, luck: luck + 1,
      soloCombatReceipts: [...(tracking?.soloCombatReceipts ?? []), key].slice(-4096) } }
  }
  if (spare) return choices
  const result = planInventoryChange(choices, sheet, { id: 'lockpick', quantity: lockpick.quantity - 1, carried: lockpick.carried - 1 })
  if (result.error) return
  return { ...choices, ...result.patch, tracking: { ...result.patch.tracking,
    soloCombatReceipts: [...(tracking?.soloCombatReceipts ?? []), key].slice(-4096) } }
}
