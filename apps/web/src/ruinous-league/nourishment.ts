import type { Character } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { planInventoryChange } from '@vagabond/domain/sheet-inventory'

export function spendCarriedRation(choices: Decisions, sheet: Character) {
  const ration = sheet.gear.lines.find(({ item, carried }) => item.id === 'rations' && carried > 0)
  return ration && planInventoryChange(choices, sheet, { id: 'rations', quantity: ration.quantity - 1, carried: ration.carried - 1 }).patch
}
