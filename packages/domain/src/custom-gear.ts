import { validRelicPowerValue } from '@vagabond/rulebook/relic-powers'
import type { RelicPowerValue } from '@vagabond/rulebook/relic-powers'
import { metals, weaponProperties } from '@vagabond/rulebook/gear'
import type { AmmoKind, GearItem, WeaponProfile } from '@vagabond/rulebook/gear'
import type { CustomInventoryItem } from './sheet-tracking'

export const customGearKinds = ['gear', 'weapon', 'armor', 'clothing', 'backpack', 'focus', 'instrument', 'deck', 'ammunition', 'alchemy', 'transport'] as const
export const customWeaponSkills = ['brawl', 'melee', 'finesse', 'ranged'] as const
export const customAmmoKinds = ['arrows', 'bolts', 'bullets', 'shells', 'sling-stones'] as const
export const customArmorKinds = ['light', 'medium', 'heavy'] as const
export const customWeaponDice = [3, 4, 6, 8, 10, 12] as const
export type CustomGearKind = typeof customGearKinds[number]
export type CustomGear = { price: number | null; material?: string; materialName?: string; consumable?: true; relicProperties?: RelicPowerValue[] } & (
  { kind: 'weapon'; weapon: WeaponProfile } |
  { kind: 'armor'; armor: NonNullable<GearItem['armor']>; weight: typeof customArmorKinds[number] } |
  { kind: 'ammunition'; ammunition: { kind: AmmoKind; container: boolean } } |
  { kind: 'transport'; transport: number; travelSpeed?: number } |
  { kind: Exclude<CustomGearKind, 'weapon' | 'armor' | 'ammunition' | 'transport'> }
)

const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const natural = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
const oneOf = <T>(options: readonly T[], value: unknown): value is T => options.some((option) => option === value)
const list = <T>(options: readonly T[], value: unknown): value is T[] =>
  Array.isArray(value) && new Set(value).size === value.length && value.every((entry) => oneOf(options, entry))

export function isCustomGear(value: unknown): value is CustomGear {
  if (!record(value) || !oneOf(customGearKinds, value.kind) || !(value.price === null || natural(value.price))) return false
  if (value.consumable !== undefined && (value.consumable !== true || value.kind !== 'gear' && value.kind !== 'alchemy')) return false
  if (value.relicProperties !== undefined) {
    if (!Array.isArray(value.relicProperties) || value.relicProperties.length > 20) return false
    const ids = new Set<string>()
    for (const property of value.relicProperties) {
      if (!record(property) || typeof property.id !== 'string' || !natural(property.value)
        || !validRelicPowerValue({ id: property.id, value: property.value }) || ids.has(property.id)) return false
      ids.add(property.id)
    }
  }
  if (value.material !== undefined || value.materialName !== undefined) {
    if (value.kind !== 'weapon' && value.kind !== 'armor') return false
    if (value.materialName !== undefined) {
      if (value.material !== undefined || typeof value.materialName !== 'string' || !value.materialName.trim() || value.materialName.length > 80) return false
    } else if (!metals.some(({ id }) => id === value.material)) return false
  }
  switch (value.kind) {
    case 'weapon': {
      const weapon = value.weapon
      return record(weapon) && list(customWeaponSkills, weapon.skills) && weapon.skills.length > 0
        && list(Object.keys(weaponProperties), weapon.properties) && oneOf(['1h', '2h', 'versatile'], weapon.grip)
        && oneOf(['close', 'near', 'far'], weapon.range) && typeof weapon.die === 'boolean'
        && (weapon.die ? oneOf(customWeaponDice, weapon.damage) : natural(weapon.damage))
        && (weapon.ammo === undefined || oneOf(customAmmoKinds, weapon.ammo))
    }
    case 'armor':
      return record(value.armor) && natural(value.armor.rating) && natural(value.armor.might) && oneOf(customArmorKinds, value.weight)
    case 'ammunition':
      return record(value.ammunition) && oneOf(customAmmoKinds, value.ammunition.kind) && typeof value.ammunition.container === 'boolean'
    case 'transport':
      return natural(value.transport) && (value.travelSpeed === undefined || typeof value.travelSpeed === 'number'
        && value.travelSpeed >= 0 && value.travelSpeed <= Number.MAX_SAFE_INTEGER / 2_000)
    default:
      return true
  }
}

export const customGearId = (id: number) => `custom-gear-${id}`
export const isCustomGearId = (id: string) => /^custom-gear-[1-9]\d*$/.test(id)

export function customGearItem(item: CustomInventoryItem & { profile: CustomGear }): GearItem {
  const { profile } = item
  const categories: Partial<Record<CustomGearKind, string>> = {
    weapon: 'Armas', armor: 'Armaduras', instrument: 'Música', alchemy: 'alchemy', transport: 'Animais, montarias e transporte',
  }
  return {
    id: customGearId(item.id), name: item.name, original: item.name, page: 0,
    category: categories[profile.kind] ?? 'Equipamentos',
    price: profile.price, slots: item.slots, description: item.note, materialName: profile.materialName, consumable: profile.consumable,
    ...(profile.relicProperties?.length && { relic: true as const, relicProperties: profile.relicProperties }),
    ...(profile.kind === 'weapon' && { weapon: profile.weapon }),
    ...(profile.kind === 'armor' && { armor: profile.armor, armorWeight: profile.weight }),
    ...(profile.kind === 'clothing' && { clothing: true }),
    ...(profile.kind === 'backpack' && { backpack: true }),
    ...(profile.kind === 'focus' && { focus: true }),
    ...(profile.kind === 'deck' && { deck: true }),
    ...(profile.kind === 'ammunition' && { ammunition: profile.ammunition }),
    ...(profile.kind === 'transport' && { transport: profile.transport, travelSpeed: profile.travelSpeed }),
    ...(profile.material && { metal: true }),
  }
}
