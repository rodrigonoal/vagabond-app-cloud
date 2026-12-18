import { namedRelicById, updateEquipmentState } from './relic-equipment'
import { deriveCharacter } from './character'
import type { Character } from './character'
import { initialProgress } from './progress'
import { coin } from './choices'
import type { Decisions, Purchase } from './choices'
import { defaultPurchaseMaterialValue, isValuedSupply, itemById, itemKey, metalById, outsideInventory, purchasePrice, weaponCoatingIds, stackSlots } from './gear'
import { equipInHand, handChoices, handLoadout } from './gear-actions'
import { clearWeaponOil, currentResources, isCustomInventoryItem, localSpellIds, relicBondLimit } from './sheet-tracking'
import type { CustomInventoryItem, OwnedImbueTarget, SheetTracking } from './sheet-tracking'
import { customGearId } from './custom-gear'

export type InventoryChange = Omit<Purchase, 'quantity'> & { quantity: number; carried: number; remainingValue?: number; dagger?: 'common' | 'ritual'; removeCopy?: number }
export type CustomInventoryChange = Omit<CustomInventoryItem, 'id'> & { id?: number }

export const formulaMaterialCost = 5 * coin.silver

export function planRitualDagger(sheet: Character, item: string, copy: number) {
  const line = sheet.gear.lines.find(({ key }) => key === item)
  if (!sheet.countPerk('athame') || line?.item.id !== 'dagger' || !Number.isSafeInteger(copy) || copy < 1 || copy > line.carried) {
    return { error: 'invalid' } as const
  }
  if (sheet.gear.relicBondCount - Number(sheet.gear.ritualDagger?.bound === true) >= relicBondLimit) return { error: 'limit' } as const
  return { patch: { ritualDagger: { item, copy, bound: true } } } as const
}

export function planRelicBond(state: Decisions, sheet: Character, key: string, copy: number, bound: boolean) {
  const { ritualDagger, inventoryLines, boundRelics, relicBondCount } = sheet.gear
  const line = inventoryLines.find((entry) => entry.key === key)
  if (!line?.item.relic || !Number.isSafeInteger(copy) || copy < 1 || copy > (bound ? line.carried : line.quantity)) {
    return { error: 'invalid' } as const
  }
  const ritual = ritualDagger?.key === key ? ritualDagger : undefined
  const wasBound = ritual ? ritual.bound : boundRelics.some((target) => target.item === key && target.copy === copy)
  if (!bound && wasBound && (namedRelicById.get(line.item.id)?.traits.includes('cursed')
    || line.item.relicProperties?.some(({ id }) => id.endsWith('-curse')))) return { error: 'invalid' } as const
  if (bound && !wasBound && relicBondCount >= relicBondLimit) return { error: 'limit' } as const
  if (ritual) return { patch: { ritualDagger: { item: ritual.line.key, copy: ritual.copy, bound: bound ? true : undefined } } } as const
  const next = boundRelics.filter((target) => target.item !== key || target.copy !== copy)
  if (bound) next.push({ item: key, copy })
  const tracking = !bound && wasBound && line.item.id === 'magistaff'
    ? updateEquipmentState(state.tracking, { item: key, copy }, { castings: undefined }) : state.tracking
  return { patch: { tracking: { ...tracking, boundRelics: next.length ? next : undefined } } } as const
}

export function arcaneScrapYield(state: Decisions, line: Character['gear']['inventoryLines'][number]) {
  const valuePerSlot = 5 * coin.silver
  const { item, carried, metal } = line
  if (!carried || outsideInventory(item) || item.slots === null || item.slots > 2 || isValuedSupply(item.id)
    || item.relic) return
  const price = itemById.has(item.id) ? purchasePrice({ id: item.id, metal: metal?.id, quantity: 1 }, state.rulings) : item.price
  if (price === null || price < valuePerSlot) return
  return item.slots * valuePerSlot
}

export function planArcaneScrapping(state: Decisions, sheet: Character, key: string) {
  const line = sheet.gear.inventoryLines.find((entry) => entry.key === key)
  const value = line && arcaneScrapYield(state, line)
  if (!sheet.countPerk('arcane-artisan') || !line || value === undefined) return { error: 'invalid' } as const
  const result = planInventoryChange(state, sheet, {
    id: line.item.id, metal: line.metal?.id, quantity: line.quantity - 1, carried: line.carried - 1, dagger: 'common',
  })
  if (result.error || !value) return result
  const updated = { ...state, ...result.patch }
  const materials = planInventoryReceipt(updated, deriveCharacter(updated), { id: 'materials', quantity: 1, materialValue: value })
  return materials.error ? materials : { patch: { ...result.patch, ...materials.patch } } as const
}

export function planStartingInventoryPurchase(state: Decisions, sheet: Character, purchase: Purchase) {
  const unit = purchasePrice(purchase, state.rulings)
  const key = itemKey(purchase)
  const existing = state.purchases.find((entry) => itemKey(entry) === key)
  const quantity = (existing?.quantity ?? 0) + purchase.quantity
  if (unit === null || !Number.isSafeInteger(purchase.quantity) || purchase.quantity < 1
    || !Number.isSafeInteger(quantity * unit) || !Number.isSafeInteger(quantity)) return { error: 'invalid' } as const
  if (purchase.quantity * unit > sheet.gear.balance) return { error: 'funds' } as const
  const purchases = existing
    ? state.purchases.map((entry) => entry === existing ? { ...entry, quantity } : entry)
    : [...state.purchases, purchase]
  return { error: undefined, patch: { purchases } } as const
}

export function startingFocusOffer(state: Decisions, sheet: Character) {
  const { gear } = sheet
  const casting = gear.castingEquipment
  const purchase = { id: 'trinket', quantity: 1 }
  if (!gear.pack || !casting || casting.voiceTrinket || casting.focus || casting.focusOptions.length
    || gear.lines.some(({ item, quantity }) => item.id === purchase.id && quantity > 0)) return
  const price = purchasePrice(purchase, state.rulings)
  if (price === null) return
  const result = planStartingInventoryPurchase(state, sheet, purchase)
  if (result.error) return
  const bought = deriveCharacter({ ...state, ...result.patch })
  const loadout = handLoadout(state, gear)
  const hand = loadout.left?.hands === 1 && !loadout.right ? 'right' : 'left'
  const [focus] = handChoices(bought.gear, loadout, hand, purchase.id)
  if (!focus) return
  return { price, patch: { ...result.patch, ...equipInHand(loadout, hand, focus) } }
}

export const craftManaValue = 5 * coin.silver

export function spendCraftMaterials(state: Decisions, sheet: Character, cost: number) {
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

  return { patch: materialsPatch, error: undefined } as const
}

export function hasAlchemyTools(sheet: Character) {
  return sheet.gear.lines.some(({ item, carried }) => item.id === 'alchemy-tools' && carried > 0)
}

export function planTransfiguration(state: Decisions, sheet: Character, formulaId: string, manaContribution = 0) {
  if (sheet.heroClass?.id !== 'alchemist' || !sheet.formulas.some(({ id }) => id === formulaId)) return { error: 'invalid' } as const

  if (!hasAlchemyTools(sheet)) return { error: 'tools' } as const
  const mana = currentResources(sheet, state.tracking).mana ?? 0
  if (!Number.isSafeInteger(manaContribution) || manaContribution < 0
    || manaContribution > Math.min(mana, formulaMaterialCost / craftManaValue)
    || manaContribution > 0 && !sheet.countPerk('arcane-artisan')) return { error: 'mana' } as const

  const materials = spendCraftMaterials(state, sheet, formulaMaterialCost - manaContribution * craftManaValue)
  if (materials.error) return materials
  const materialsPatch = materials.patch
  const updated = { ...state, ...materialsPatch }
  const afterMaterials = deriveCharacter(updated)
  const stock = afterMaterials.gear.lines.find(({ key }) => key === formulaId)
  const result = planInventoryChange(updated, afterMaterials, {
    id: formulaId, quantity: (stock?.quantity ?? 0) + 1, carried: (stock?.carried ?? 0) + 1,
  })
  if (result.error) return result
  const patch: Partial<Decisions> = { ...materialsPatch, ...result.patch }
  if (manaContribution) patch.tracking = { ...patch.tracking, mana: mana - manaContribution }
  return { patch, error: undefined } as const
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

// Only the Play sheet's free Add action records loot. Purchase, crafting,
// transfers and transmutation share planInventoryReceipt without this step.
export function planLootReceipt(state: Decisions, sheet: Character, choice: Purchase) {
  const result = planInventoryReceipt(state, sheet, choice)
  if (result.error) return result
  const unit = purchasePrice({ ...choice, materialValue: defaultPurchaseMaterialValue(choice.id) ?? choice.materialValue }, state.rulings)
  if (!unit) return result
  const progress = state.progress ?? initialProgress
  const session = progress.session ?? { answers: [], treasure: 0 }
  const treasure = session.treasure + unit * choice.quantity
  if (!Number.isSafeInteger(treasure)) return { error: 'invalid' } as const
  return { patch: { ...result.patch, progress: { ...progress, session: { ...session, treasure } } } } as const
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
    ...received, quantity: (line?.quantity ?? 0) + received.quantity, carried: (line?.carried ?? 0) + (itemById.get(received.id)?.relic && itemById.get(received.id)?.slots === null ? 0 : received.quantity),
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
      quantity: line.quantity - quantity, carried: line.carried - quantity, dagger: 'common',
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

function remapItemEffects(tracking: SheetTracking, key: string, quantity: number, remapCopy: (copy: number) => number) {
  function remap<T extends OwnedImbueTarget>(target: T): T | undefined {
    if (target.item !== key) return target
    const copy = remapCopy(target.copy)
    return copy > 0 && copy <= quantity ? { ...target, copy } : undefined
  }
  const effects = tracking.localSpellEffects
  const details={...tracking.details}
  const weapon=details['imbued-weapon']
  if(weapon?.startsWith(key+'-') && /^[1-9]\d*$/.test(weapon.slice(key.length+1))){
    const copy=remapCopy(+weapon.slice(key.length+1))
    if(copy>0&&copy<=quantity)details['imbued-weapon']=key+'-'+copy
    else for(const field of ['imbued-weapon','imbued-spell','league-imbue-steps'])delete details[field]
  }
  return {
    ...tracking,
    ...(tracking.details&&{details}),
    ...(tracking.concentrationImbueTargets&&{
      concentrationImbueTargets:Object.fromEntries(Object.entries(tracking.concentrationImbueTargets).flatMap(([spell,target])=>{
        const next=target&&'item' in target?remap(target):target
        return next?[[spell,next]]:[]
      })),
    }),
    equipmentState: tracking.equipmentState?.flatMap((record) => remap(record) ?? []),
    boundRelics: tracking.boundRelics?.flatMap((record) => remap(record) ?? []),
    weaponOils: tracking.weaponOils?.flatMap((oil) => remap(oil) ?? []),
    localSpellEffects: effects && Object.fromEntries(localSpellIds.flatMap((id) => {
      const effect = effects[id]
      if (!effect) return []
      const target = effect.target === 'self' ? 'self' : remap(effect.target)
      const additionalItems = effect.additionalItems?.flatMap((item) => remap(item) ?? [])
      const fallback = additionalItems?.[0]
      return target ? [[id, { ...effect, target, additionalItems }]]
        : fallback ? [[id, { ...effect, target: fallback, additionalItems: additionalItems?.slice(1), relicPowers: undefined }]] : []
    })),
  }
}

export function planWeaponOil(state: Decisions, sheet: Character, oilKey: string, target: OwnedImbueTarget) {
  const oil = sheet.gear.lines.find(({ key, item, carried }) => key === oilKey && weaponCoatingIds.has(item.id) && carried > 0)
  const weapon = sheet.gear.lines.find(({ key, item, carried }) => key === target.item && item.weapon && target.copy <= carried)
  if (!oil || !weapon || !Number.isSafeInteger(target.copy) || target.copy < 1) return { error: 'invalid' } as const
  const result = planInventoryChange(state, sheet, { id: oil.item.id, quantity: oil.quantity - 1, carried: oil.carried - 1 })
  if (result.error) return result
  const tracking = clearWeaponOil(result.patch.tracking, target.item, target.copy)
  const patch: Partial<Decisions> = { ...result.patch, tracking: { ...tracking,
    weaponOils: [...(tracking.weaponOils ?? []), { ...target, oil: oil.item.id }],
  } }
  return { patch, error: undefined } as const
}

export function planInventoryChange(state: Decisions, sheet: Character, change: InventoryChange) {
  const { id, metal, materialValue, remainingValue } = change
  let { quantity, carried } = change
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
  if (change.removeCopy !== undefined && (!line || !Number.isSafeInteger(change.removeCopy) || change.removeCopy < 1
    || change.removeCopy > line.carried || quantity !== line.quantity - 1 || carried !== line.carried - 1)) return { error: 'invalid' } as const
  const dagger = sheet.gear.ritualDagger?.line.key === key ? state.ritualDagger : undefined
  const daggerCarried = Boolean(dagger && line && dagger.copy <= line.carried)
  if (change.dagger === 'ritual' && (!dagger || !line || quantity !== 0 || carried !== 0)) return { error: 'invalid' } as const
  if (dagger && line && change.dagger === 'common') {
    quantity++
    carried += Number(daggerCarried)
  }
  if (dagger && line && change.dagger === 'ritual') {
    quantity = line.quantity - 1
    carried = line.carried - Number(daggerCarried)
  }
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
  const removeDagger = dagger && (change.dagger === 'ritual' || dagger.copy > quantity && change.dagger !== 'common')
  const daggerCopy = dagger && !removeDagger && change.dagger === 'common'
    ? Math.min(dagger.copy, daggerCarried ? carried : quantity) : undefined
  const removedCopy = change.removeCopy
  const remapCopy = (copy: number) => removedCopy !== undefined ? copy === removedCopy ? 0 : copy - Number(copy > removedCopy)
    : !dagger ? copy
    : change.dagger === 'ritual' ? copy === dagger.copy ? 0 : copy - Number(copy > dagger.copy)
      : daggerCopy !== undefined && daggerCopy !== dagger.copy && copy === dagger.copy ? daggerCopy
        : daggerCopy !== undefined && daggerCopy !== dagger.copy && copy === daggerCopy ? dagger.copy : copy
  const weapons = state.weapons.flatMap((weapon) => {
    if (weapon.item !== key) return [weapon]
    const copy = remapCopy(weapon.copy)
    return copy > 0 && copy <= inPersonalInventory ? [{ ...weapon, copy }] : []
  })
  const patch: Partial<Decisions> = {
    tracking: remapItemEffects({ ...state.tracking, inventory,
      ...(!quantity && state.tracking?.relicSlots?.[id] !== undefined && {
        relicSlots: Object.fromEntries(Object.entries(state.tracking.relicSlots).filter(([item]) => item !== id)),
      }),
    }, key, quantity, remapCopy), stored, weapons,
    ...(whenEmpty(state.armor) && { armor: '' }), ...(whenEmpty(state.clothing) && { clothing: '' }),
    ...(whenEmpty(state.backpack) && { backpack: '' }),
    ...(whenEmpty(state.heldFocus) && { heldFocus: undefined, focusHand: undefined }),
    ...(state.heldLights&&{heldLights:Object.fromEntries(Object.entries(state.heldLights).filter(([,v])=>v!==key||inPersonalInventory>0).filter(([,v],i)=>v!==key||i===0||state.heldLights?.left!==key||inPersonalInventory>1))}),
    ...(whenEmpty(state.heldInstrument) && { heldInstrument: undefined, instrumentHand: undefined }),
    ...(removeDagger && { ritualDagger: undefined }),
    ...(daggerCopy !== undefined && dagger && daggerCopy !== dagger.copy && { ritualDagger: { ...dagger, copy: daggerCopy } }),
    ...(metal && item.metal === 'table' && { rulings: { ...state.rulings, [`metal-${key}`]: 'confirmed' } }),
  }
  if (state.tracking?.oilRitual?.item === key) {
    const oilRitual = state.tracking.oilRitual
    const copy = remapCopy(oilRitual.copy)
    patch.tracking = { ...patch.tracking, oilRitual: copy > 0 && copy <= quantity ? { ...oilRitual, copy } : undefined }
  }
  if (item.relic && state.tracking?.boundRelics?.some((target) => target.item === key && target.copy > quantity)) {
    const boundRelics = state.tracking.boundRelics.filter((target) => target.item !== key || target.copy <= quantity)
    patch.tracking = { ...patch.tracking, boundRelics: boundRelics.length ? boundRelics : undefined }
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
  if (current && !current.profile && patch.tracking) {
    patch.tracking = remapItemEffects(patch.tracking, customGearId(current.id), entry.quantity, (copy) => copy)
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
    if (empty(state.heldInstrument)) { patch.heldInstrument = undefined; patch.instrumentHand = undefined }
    if (patch.tracking) patch.tracking = remapItemEffects(patch.tracking, key, entry.quantity, (copy) => copy)
    if (state.tracking?.oilRitual?.item === key && state.tracking.oilRitual.copy > entry.quantity) {
      patch.tracking = { ...patch.tracking, oilRitual: undefined }
    }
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
