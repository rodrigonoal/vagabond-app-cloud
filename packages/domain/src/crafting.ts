import type { GearItem } from '@vagabond/rulebook/gear'
import type { Character } from './character'
import { deriveCharacter } from './character'
import { coin } from './choices'
import type { Decisions, Purchase } from './choices'
import { itemById, itemCatalog, isValuedSupply, outsideInventory, purchasePrice } from './gear'
import { craftManaValue, hasAlchemyTools, planInventoryReceipt, spendCraftMaterials } from './sheet-inventory'
import { currentResources } from './sheet-tracking'

const craftToolIds = new Set([
  'blacksmithing-tools', 'brewing-tools', 'cooking-tools', 'herbalism-tools', 'jeweler-tools',
  'leatherworking-tools', 'pottery-tools', 'scribing-tools', 'sewing-needle', 'tinker-tools', 'woodworking-tools',
])

function carriedCraftTools(sheet: Character) {
  return {
    general: sheet.gear.lines.some(({ item, carried }) => carried > 0 && craftToolIds.has(item.id)),
    alchemy: hasAlchemyTools(sheet),
  }
}

function hasToolsForItem(tools: ReturnType<typeof carriedCraftTools>, item: GearItem) {
  return item.category === 'alchemy' ? tools.alchemy : tools.general
}

export function carriedCraftMaterials(sheet: Character) {
  return sheet.gear.lines.reduce((total, { carriedMaterials }) => total + (carriedMaterials ?? 0), 0)
}

export function craftRequirements(state: Decisions, sheet: Character, choice: Purchase) {
  const { id, quantity } = choice
  const item = itemById.get(id)
  const price = item && purchasePrice({ ...choice, quantity: 1 }, state.rulings)
  if (!item || item.service || item.stationary || isValuedSupply(id) || outsideInventory(item)
    || price == null || price <= 0 || !Number.isSafeInteger(quantity) || quantity <= 0) return
  const total = price * quantity
  if (!Number.isSafeInteger(total)) return
  const materials = Math.ceil(total / 2)
  const maxContribution = sheet.countPerk('arcane-artisan')
    ? Math.min(currentResources(sheet, state.tracking).mana ?? 0, Math.floor(materials / craftManaValue)) : 0
  const shiftValue = sheet.craftLimit ?? (sheet.attributes.reason === undefined ? undefined : coin.silver)
  return { materials, maxContribution, shifts: shiftValue && Math.ceil(total / shiftValue), relic: !!item.relic }
}

export function availableCatalogCrafts(state: Decisions, sheet: Character) {
  const tools = carriedCraftTools(sheet)
  if (!tools.general && !tools.alchemy) return []
  const carried = carriedCraftMaterials(sheet)
  if (!carried && (!sheet.countPerk('arcane-artisan') || !currentResources(sheet, state.tracking).mana)) return []
  return itemCatalog.filter((item) => {
    if (!hasToolsForItem(tools, item)) return false
    const cost = craftRequirements(state, sheet, { id: item.id, quantity: 1 })
    return !!cost && cost.materials - cost.maxContribution * craftManaValue <= carried
  })
}

export function planCraft(state: Decisions, sheet: Character, config: {
  choice: Purchase; facilities: boolean; prerequisites: boolean; mana: number
}) {
  const item = itemById.get(config.choice.id)
  if (!item || !hasToolsForItem(carriedCraftTools(sheet), item)) return { error: 'tools' } as const
  const requirements = craftRequirements(state, sheet, config.choice)
  if (!requirements || !config.facilities || requirements.relic && !config.prerequisites || !Number.isSafeInteger(config.mana)
    || config.mana < 0 || config.mana > requirements.maxContribution) return { error: 'invalid' } as const
  const materials = spendCraftMaterials(state, sheet, requirements.materials - config.mana * craftManaValue)
  if (materials.error) return materials
  const updated = { ...state, ...materials.patch }
  const receipt = planInventoryReceipt(updated, deriveCharacter(updated), config.choice)
  if (receipt.error) return receipt
  const mana = currentResources(sheet, state.tracking).mana
  return { patch: { ...materials.patch, ...receipt.patch,
    ...(config.mana && mana !== null && { tracking: { ...receipt.patch.tracking, mana: mana - config.mana } }),
  }, error: undefined } as const
}
