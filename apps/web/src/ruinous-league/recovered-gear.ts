import type { Character } from '@vagabond/domain/character'
import type { Decisions, Purchase } from '@vagabond/domain/choices'
import { itemById, weaponCoatingIds } from '@vagabond/domain/gear'
import { planInventoryReceipt } from '@vagabond/domain/sheet-inventory'
import { readSheetTracking, type EquipmentState } from '@vagabond/domain/sheet-tracking'
import { stockItemKey } from './expedition-stock'

// Preserve properties of individual objects separately from the quantity
// in the pile. Legacy commands without an index take tracked copies first.
export type RecoveredCopy = { item: string; state?: EquipmentState; oil?: string }

export function validRecoveredCopies(rows: unknown, items: Purchase[]) {
  if (!Array.isArray(rows) || !rows.length || !Array.isArray(items)) return false
  const counts = new Map(items.map(item => [stockItemKey(item), item.quantity]))
  return rows.every(row => {
    if (!row || typeof row.item !== 'string' || !row.state && !row.oil) return false
    const count = counts.get(row.item)
    if (!count) return false
    counts.set(row.item, count - 1)
    if (row.oil !== undefined && (!weaponCoatingIds.has(row.oil) ||
      !itemById.get(items.find(i => stockItemKey(i) === row.item)!.id)?.weapon)) return false
    if (row.state === undefined) return true
    const state = readSheetTracking({ equipmentState: [row.state] })?.equipmentState?.[0]
    return !!state && state.item === row.item && state.copy === 1 && !state.worn && !state.forged && !state.flight &&
      Object.keys(row.state).every(k => JSON.stringify(state[k as keyof EquipmentState]) === JSON.stringify(row.state[k]))
  })
}

export function recoverCopies(choices: Decisions, sheet: Character, purchase: Purchase, rows?: RecoveredCopy[], index?: number) {
  const receipt = planInventoryReceipt(choices, sheet, purchase)
  if (receipt.error || !rows) return receipt
  const item = stockItemKey(purchase)
  const matches = rows.filter(r => r.item === item)
  const selected = index === undefined ? matches.slice(0, purchase.quantity)
    : index < 0 ? [] : [matches[index]]
  const first = (sheet.gear.lines.find(l => l.key === item)?.carried ?? 0) + 1
  const tracking = { ...receipt.patch.tracking }
  selected.forEach(({ state, oil }, i) => {
    const copy = first + i
    if (state) tracking.equipmentState = [...tracking.equipmentState ?? [], { ...state, item, copy }]
    if (oil) tracking.weaponOils = [...tracking.weaponOils ?? [], { oil, item, copy }]
  })
  const left = rows.filter(r => !selected.includes(r))
  return { ...receipt, patch: { ...receipt.patch, tracking }, remaining: left.length ? left : undefined }
}
