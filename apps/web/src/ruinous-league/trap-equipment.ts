import { deriveCharacter } from '@vagabond/domain/character'
import { isValuedSupply, outsideInventory } from '@vagabond/domain/gear'
import { planInventoryChange } from '@vagabond/domain/sheet-inventory'
import type { PartyHero } from './party-save'

export function trapEquipmentOptions(hero: PartyHero) {
  const { choices } = hero
  const sheet = deriveCharacter(choices)
  return sheet.gear.lines.flatMap((line) => {
    if (line.carried < 1 || line.item.relic || outsideInventory(line.item) || isValuedSupply(line.item.id)) return []
    const metal = line.metal?.id
    const plan = planInventoryChange(choices, sheet, { id: line.item.id, metal, quantity: line.quantity - 1,
      carried: line.carried - 1, removeCopy: line.carried })
    return plan.patch ? [{ line, patch: plan.patch }] : []
  })
}
