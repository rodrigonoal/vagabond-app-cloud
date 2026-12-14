import type { Purchase } from '@vagabond/domain/choices'
import { defaultPurchaseMaterialValue, itemById, itemKey, metalById, outsideInventory, purchasePrice } from '@vagabond/domain/gear'

export const stockItemKey = (item: Purchase) => itemKey({ ...item, materialValue: defaultPurchaseMaterialValue(item.id) ?? item.materialValue })

function validItem(value: unknown): value is Purchase {
  if (!value || typeof value !== 'object' || !('id' in value) || typeof value.id !== 'string'
    || !('quantity' in value) || typeof value.quantity !== 'number' || !Number.isSafeInteger(value.quantity) || value.quantity < 1) return false
  const item = itemById.get(value.id)
  const metal = 'metal' in value ? value.metal : undefined
  if (!item || outsideInventory(item) || metal !== undefined && (typeof metal !== 'string' || !item.metal || !metalById.has(metal))) return false
  const unit = defaultPurchaseMaterialValue(value.id)
  const materialValue = 'materialValue' in value ? value.materialValue : undefined
  return materialValue === undefined || typeof materialValue === 'number' && Number.isSafeInteger(materialValue)
    && materialValue > 0 && (unit === undefined || unit === materialValue)
    && purchasePrice({ id: value.id, quantity: 1, materialValue }) !== null
}

export function validExpeditionStock(value: unknown): value is Purchase[] {
  return Array.isArray(value) && value.every(validItem) && new Set(value.map(stockItemKey)).size === value.length
}

export function validUnresolvedTreasure(value: unknown): value is string[] {
  return Array.isArray(value) && value.length <= 8 && value.every((label) =>
    typeof label === 'string' && label.trim().length > 0 && label.length <= 240)
}
