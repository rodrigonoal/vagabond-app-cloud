import type { Character } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { isValuedSupply, outsideInventory } from '@vagabond/domain/gear'
import { planInventoryChange, transmutationValue } from '@vagabond/domain/sheet-inventory'
import { currentResources } from '@vagabond/domain/sheet-tracking'

export function expeditionSaleOffers(state: Decisions, sheet: Character) {
  const equipped = new Set([state.armor, state.clothing, state.backpack, state.heldFocus, state.heldInstrument, ...Object.values(state.heldLights ?? {}),
    ...sheet.gear.equipped.map(({ line }) => line.key), sheet.gear.ritualDagger?.line.key,
    ...state.tracking?.boundRelics?.map(({ item }) => item) ?? []])
  return sheet.gear.lines.flatMap((line) => {
    if (line.carried < 1 || equipped.has(line.key) || outsideInventory(line.item) || isValuedSupply(line.item.id)) return []
    const price = transmutationValue(line, 1, state.rulings)
    const offer = price === null ? 0 : Math.floor(price / 2)
    return offer > 0 ? [{ line, offer }] : []
  })
}

export function planExpeditionSale(state: Decisions, sheet: Character, { line, offer }: ReturnType<typeof expeditionSaleOffers>[number]) {
  const result = planInventoryChange(state, sheet, {
    id: line.item.id, metal: line.metal?.id, quantity: line.quantity - 1,
    carried: line.carried - 1, removeCopy: line.carried,
  })
  const balance = currentResources(sheet, state.tracking).currency + offer
  return result.patch && Number.isSafeInteger(balance)
    ? { ...result.patch, tracking: { ...result.patch.tracking, currency: balance } } : undefined
}
