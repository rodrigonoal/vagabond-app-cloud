import { deriveCharacter } from './character'
import type { Character } from './character'
import { coin } from './choices'
import type { Decisions, Purchase } from './choices'
import { defaultPurchaseMaterialValue, isValuedSupply, itemById, itemKey, metalById, outsideInventory, purchasePrice, stackSlots } from './gear'
import { currentResources, isCustomInventoryItem } from './sheet-tracking'
import type { CustomInventoryItem } from './sheet-tracking'
import { customGearId } from './custom-gear'

export type InventoryChange = Omit<Purchase, 'quantity'> & { quantity: number; carried: number; remainingValue?: number }
export type CustomInventoryChange = Omit<CustomInventoryItem, 'id'> & { id?: number }

export const formulaMaterialCost = 5 * coin.silver

export function planTransfiguration(state: Decisions, sheet: Character, formulaId: string) {
  if (sheet.heroClass?.id !== 'alchemist' || !sheet.formulas.some(({ id }) => id === formulaId)) return { error: 'invalid' } as const

  let cost = formulaMaterialCost
  let materialsPatch: Partial<Decisions> = {}
  for (const line of sheet.gear.lines) {
    if (cost === 0) break
    const spent = Math.min(cost, line.carriedMaterials ?? 0)
    if (!spent || line.materialsRemaining === undefined) continue
    const remainingValue = line.materialsRemaining - spent
    const quantity = Math.ceil(remainingValue / (line.materialValue ?? coin.gold))
    const result = planInventoryChange({ ...state, ...materialsPatch }, sheet, {
      id: line.item.id, materialValue: line.materialValue, quantity, remainingValue,
      carried: quantity - (line.quantity - line.carried),
    })
    if (result.error) return result
    materialsPatch = { ...materialsPatch, ...result.patch }
    cost -= spent
  }
  if (cost > 0) return { error: 'materials' } as const

  const updated = { ...state, ...materialsPatch }
  const afterMaterials = deriveCharacter(updated)
  const stock = afterMaterials.gear.lines.find(({ key }) => key === formulaId)
  const result = planInventoryChange(updated, afterMaterials, {
    id: formulaId, quantity: (stock?.quantity ?? 0) + 1, carried: (stock?.carried ?? 0) + 1,
  })
  return result.error ? result : { patch: { ...materialsPatch, ...result.patch } } as const
}

export function planInventoryPurchase(state: Decisions, sheet: Character, choice: Purchase) {
  const unit = defaultPurchaseMaterialValue(choice.id)
  if (unit !== undefined && choice.materialValue !== undefined && choice.materialValue !== unit) return { error: 'invalid' } as const
  const purchase = { ...choice, materialValue: unit ?? choice.materialValue }
  const { quantity } = purchase
  if (!Number.isSafeInteger(quantity) || quantity < 1) return { error: 'invalid' } as const
  const price = purchasePrice(purchase, state.rulings)
  if (price === null) return { error: 'price' } as const
  const cost = quantity * price
  if (!Number.isSafeInteger(cost)) return { error: 'invalid' } as const
  const { currency } = currentResources(sheet, state.tracking)
  if (cost > currency) return { error: 'funds' } as const
  const result = planInventoryReceipt(state, sheet, purchase)
  if (result.error) return result
  return { patch: {
    ...result.patch, tracking: { ...result.patch.tracking, currency: currency - cost },
  } } as const
}

export function planInventoryReceipt(state: Decisions, sheet: Character, choice: Purchase) {
  const unit = defaultPurchaseMaterialValue(choice.id)
  if (!Number.isSafeInteger(choice.quantity) || choice.quantity < 1
    || unit !== undefined && choice.materialValue !== undefined && choice.materialValue !== unit) return { error: 'invalid' } as const
  const received = { ...choice, materialValue: unit ?? choice.materialValue }
  const key = itemKey(received)
  if (received.metal && itemById.get(received.id)?.metal === 'table' && state.rulings[`metal-${key}`] !== 'confirmed') {
    return { error: 'invalid' } as const
  }
  const line = sheet.gear.lines.find((entry) => entry.key === key)
  return planInventoryChange(state, sheet, {
    ...received, quantity: (line?.quantity ?? 0) + received.quantity, carried: (line?.carried ?? 0) + received.quantity,
  })
}

type Deposit = { key: string; quantity: number }
type InventoryLine = Character['gear']['lines'][number]

export function transmutationValue(line: InventoryLine, quantity: number, rulings: Decisions['rulings']) {
  if (line.item.service || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > line.carried) return null
  if (line.carriedMaterials !== undefined) return Math.min(line.carriedMaterials, quantity * (line.materialValue ?? coin.gold))
  const price = itemById.has(line.item.id) ? purchasePrice({ id: line.item.id, metal: line.metal?.id, quantity }, rulings) : line.item.price
  const value = price === null ? null : price * quantity
  return value !== null && Number.isSafeInteger(value) ? value : null
}

export function planMerchantTransmutation(state: Decisions, sheet: Character, deposits: readonly Deposit[], outputId: string) {
  if (!sheet.features.some(({ id }) => id === 'gold-sink') || !deposits.length) return { error: 'invalid' } as const
  const price = purchasePrice({ id: outputId, quantity: 1 }, state.rulings)
  if (price === null || itemById.get(outputId)?.service) return { error: 'price' } as const
  const seen = new Set<string>()
  let total = 0
  let depositPatch: Partial<Decisions> = {}
  for (const { key, quantity } of deposits) {
    const line = sheet.gear.lines.find((entry) => entry.key === key)
    if (!line || seen.has(key)) return { error: 'invalid' } as const
    seen.add(key)
    const value = transmutationValue(line, quantity, state.rulings)
    if (value === null) return { error: 'invalid' } as const
    total += value
    const result = planInventoryChange({ ...state, ...depositPatch }, sheet, {
      id: line.item.id, metal: line.metal?.id, materialValue: line.materialValue,
      quantity: line.quantity - quantity, carried: line.carried - quantity,
      remainingValue: line.materialsRemaining === undefined ? undefined : line.materialsRemaining - value,
    })
    if (result.error) return result
    depositPatch = { ...depositPatch, ...result.patch }
  }
  if (!Number.isSafeInteger(total)) return { error: 'invalid' } as const
  if (price > total) return { error: 'value' } as const
  const luckCost = Number(price > coin.gold)
  const { luck } = currentResources(sheet, state.tracking)
  if (luckCost && (luck ?? 0) < luckCost) return { error: 'luck' } as const

  const updated = { ...state, ...depositPatch }
  const afterDeposit = deriveCharacter(updated)
  const output = { id: outputId, quantity: 1, materialValue: defaultPurchaseMaterialValue(outputId) }
  const stock = afterDeposit.gear.lines.find(({ key }) => key === itemKey(output))
  const result = planInventoryChange(updated, afterDeposit, {
    ...output, quantity: (stock?.quantity ?? 0) + 1, carried: (stock?.carried ?? 0) + 1,
  })
  if (result.error) return result
  return { patch: { ...depositPatch, ...result.patch,
    ...(luckCost && luck !== null && { tracking: { ...result.patch.tracking, luck: luck - luckCost } }),
  } } as const
}

export function planInventoryChange(state: Decisions, sheet: Character, change: InventoryChange) {
  const { id, metal, materialValue, quantity, carried, remainingValue } = change
  const item = itemById.get(id)
  if (!item && materialValue === undefined && remainingValue === undefined) {
    const custom = state.tracking?.customInventory?.find((entry) => entry.profile && customGearId(entry.id) === id)
    if (custom?.profile && custom.profile.material === metal) return planCustomInventoryChange(state, sheet, { ...custom, quantity, carried })
  }
  const bundle = materialValue ?? coin.gold
  const totalMaterialValue = quantity * bundle
  const valued = isValuedSupply(id)
  if (!item || item.service || !Number.isSafeInteger(quantity) || quantity < 0 ||
    !Number.isSafeInteger(carried) || carried < 0 || carried > quantity
    || metal && (!item.metal || !metalById.has(metal))
    || (materialValue !== undefined && (!valued || !Number.isSafeInteger(materialValue) || materialValue < 1))
    || (valued && !Number.isSafeInteger(totalMaterialValue))
    || (remainingValue !== undefined && (!valued || !Number.isSafeInteger(remainingValue) || remainingValue < 0
      || quantity !== Math.ceil(remainingValue / bundle)))) return { error: 'invalid' } as const

  const key = itemKey(change)
  const line = sheet.gear.lines.find((entry) => entry.key === key)
  const adjustments = state.tracking?.inventory ?? []
  const previous = adjustments.find((entry) => itemKey(entry) === key)
  const materialSpent = valued && quantity > 0
    ? (remainingValue === undefined ? (previous?.materialSpent ?? 0) % bundle : totalMaterialValue - remainingValue) || undefined
    : undefined
  const startingQuantity = line?.startingQuantity ?? 0
  const adjustment = quantity - startingQuantity
  const stock = { id, metal, materialValue, quantity: adjustment, materialSpent }
  const inventory = [
    ...adjustments.filter((entry) => itemKey(entry) !== key),
    ...(adjustment !== 0 || materialSpent ? [stock] : []),
  ]
  const stored = { ...state.stored }
  const inPersonalInventory = outsideInventory(item) ? quantity : carried
  if (quantity > inPersonalInventory) stored[key] = quantity - inPersonalInventory
  else delete stored[key]
  const whenEmpty = (value: string | undefined) => !inPersonalInventory && value === key
  const weapons = state.weapons.filter((weapon) => weapon.item !== key || weapon.copy <= inPersonalInventory)
  const dagger = state.ritualDagger
  const removeDagger = dagger?.item === key && dagger.copy > inPersonalInventory
  const patch: Partial<Decisions> = {
    tracking: { ...state.tracking, inventory }, stored, weapons,
    ...(whenEmpty(state.armor) && { armor: '' }), ...(whenEmpty(state.clothing) && { clothing: '' }),
    ...(whenEmpty(state.backpack) && { backpack: '' }),
    ...(whenEmpty(state.heldFocus) && { heldFocus: undefined, focusHand: undefined }),
    ...(removeDagger && { ritualDagger: undefined }),
    ...(metal && item.metal === 'table' && { rulings: { ...state.rulings, [`metal-${key}`]: 'confirmed' } }),
  }
  if (inPersonalInventory > (line?.carried ?? 0) && !outsideInventory(item)) {
    const updated = deriveCharacter({ ...state, ...patch }).gear
    if (updated.occupied === null) return { error: 'unknown-load' } as const
    if (updated.capacity !== null && updated.occupied > updated.capacity) return { error: 'capacity' } as const
  }
  return { patch } as const
}

export function planCustomInventoryChange(state: Decisions, sheet: Character, change: CustomInventoryChange) {
  const items = state.tracking?.customInventory ?? []
  const current = items.find(({ id }) => id === change.id)
  if (change.id !== undefined && !current) return { error: 'invalid' } as const
  const nextId = items.reduce((largest, { id }) => Math.max(largest, id + 1), state.tracking?.nextCustomItemId ?? 1)
  const entry = {
    id: change.id ?? nextId, name: change.name.trim(), quantity: change.quantity,
    carried: change.profile?.kind === 'transport' ? change.quantity : change.carried, slots: change.slots, note: change.note,
    ...(change.profile && { profile: change.profile }),
  }
  const remove = Boolean(current && entry.quantity === 0 && entry.carried === 0)
  if (!remove && !isCustomInventoryItem(entry)) return { error: 'invalid' } as const
  if (!current && nextId >= Number.MAX_SAFE_INTEGER) return { error: 'invalid' } as const
  const customInventory = current
    ? items.flatMap((item) => item.id !== current.id ? [item] : remove ? [] : [entry])
    : [...items, entry]
  const patch: Partial<Decisions> = {
    tracking: { ...state.tracking, customInventory, ...(!current && { nextCustomItemId: nextId + 1 }) },
  }
  if (current?.profile) {
    const key = itemKey({ id: customGearId(current.id), metal: current.profile.material, quantity: current.quantity })
    const empty = (ref?: string) => entry.carried === 0 && ref === key
    const weapons = state.weapons.filter((weapon) => weapon.item !== key || weapon.copy <= entry.carried)
    if (weapons.length !== state.weapons.length) patch.weapons = weapons
    if (empty(state.armor)) patch.armor = ''
    if (empty(state.clothing)) patch.clothing = ''
    if (empty(state.backpack)) patch.backpack = ''
    if (empty(state.heldFocus)) { patch.heldFocus = undefined; patch.focusHand = undefined }
  }
  const { occupied, capacity } = sheet.gear
  if (entry.profile || current?.profile) {
    const updated = deriveCharacter({ ...state, ...patch }).gear
    if (entry.carried > (current?.carried ?? 0) && entry.profile?.kind !== 'transport' && updated.occupied === null) return { error: 'unknown-load' } as const
    if (updated.occupied !== null && (occupied === null || updated.occupied > occupied)
      && updated.capacity !== null && updated.occupied > updated.capacity) return { error: 'capacity' } as const
  } else {
    const addedSlots = stackSlots(entry.slots, entry.carried) - (current ? stackSlots(current.slots, current.carried) : 0)
    if (addedSlots > 0) {
      if (occupied === null) return { error: 'unknown-load' } as const
      if (capacity !== null && occupied + addedSlots > capacity) return { error: 'capacity' } as const
    }
  }
  return { patch } as const
}
