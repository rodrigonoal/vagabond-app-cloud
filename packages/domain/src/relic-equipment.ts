import type { SpellEstimate } from './spell-calculator'
import type { Skill } from './choices'
import type { Character } from './character'
import type { EquipmentState, OwnedImbueTarget, SheetTracking } from './sheet-tracking'
import { equipment } from '@vagabond/rulebook/gear'
import { spells } from '@vagabond/rulebook/magic'
import { relics } from '@vagabond/rulebook/relics'
import type { GearItem } from '@vagabond/rulebook/gear'
import { relicPowerById, relicPowerGold, relicPowerIsBonus, relicPowers, validRelicPowerValue } from '@vagabond/rulebook/relic-powers'
import type { RelicPowerValue } from '@vagabond/rulebook/relic-powers'

const weaponPowers = new Set(['bane', 'blasting', 'precision', 'smite', 'soul-eater', 'visceral', 'vorpal',
  'burning', 'lifesteal', 'manasteal', 'piercing', 'weakness-curse'])
const needsParameter = new Set(['bane', 'type-protection', 'damage-resistance', 'detection', 'ambassador', 'infinite', 'wish-granting'])
const needsBond = new Set(['detection', 'tremors', 'telepathy', 'true-seeing', 'after-image', 'loyalty', 'manasteal', 'warning'])

function compatibleRelicPower(item: GearItem, id: string, canFocus = false) {
  if (id.startsWith('ace-')) return item.weapon?.properties.some((property) => id === 'ace-' + property) ?? false
  if (id === 'weapon-bonus' || weaponPowers.has(id)) return !!item.weapon
  if (id === 'armor-bonus' || id === 'vulnerability-curse') return !!item.armor
  if (id === 'trinket-bonus') return !!item.focus || canFocus
  return true
}

export function enchantOptions(item: GearItem, manaLimit: number, canFocus = false) {
  return relicPowers.flatMap((power) => {
    if (!power.gold || needsParameter.has(power.id) || !compatibleRelicPower(item, power.id, canFocus)) return []
    const ranks = power.goldPerRank ? Math.floor(manaLimit * 100 / power.goldPerRank) : power.gold.length
    return Array.from({ length: ranks }, (_, index) => ({ id: power.id, value: index + 1 }))
      .filter((entry) => (relicPowerGold(entry) ?? Infinity) <= manaLimit * 100)
  })
}

export function enchantManaRequired(powers: readonly RelicPowerValue[]) {
  return Math.ceil(powers.reduce((total, entry) => total + (relicPowerGold(entry) ?? Infinity), 0) / 100)
}

export function validEnchantPowers(item: GearItem, powers: readonly RelicPowerValue[], mana: number, canFocus = false) {
  const valid = Number.isSafeInteger(mana) && mana >= 0 && powers.every(({ id, value }) =>
    !needsParameter.has(id) && compatibleRelicPower(item, id, canFocus) && validRelicPowerValue({ id, value }))
  return valid && new Set(powers.map(({ id }) => id)).size === powers.length && enchantManaRequired(powers) <= mana
}

export function effectiveRelicPowers(original: readonly RelicPowerValue[], temporary: readonly RelicPowerValue[], boost: number) {
  const values = new Map<string, number>()
  for (const { id, value } of [...original, ...temporary]) values.set(id, Math.max(value, values.get(id) ?? 0))
  return [...values].map(([id, base]) => {
    const power = relicPowerById.get(id)
    const ranked = relicPowerIsBonus(id) || !!power?.goldPerRank || (power?.gold?.length ?? 0) > 1
    const effective = ranked ? base + boost : base
    return { id, base, effective, manual: ranked && !relicPowerIsBonus(id) && !validRelicPowerValue({ id, value: effective }) }
  })
}

export const relicPowerNeedsBond = (id: string) => needsBond.has(id) || id.endsWith('-curse')

export function updateEquipmentState(tracking: SheetTracking | undefined, target: OwnedImbueTarget,
  change: Partial<Omit<EquipmentState, keyof OwnedImbueTarget>>): SheetTracking {
  const prior = tracking?.equipmentState ?? []
  const current = prior.find((row) => row.item === target.item && row.copy === target.copy)
  const updated = { ...current, item: target.item, copy: target.copy, ...change }
  const equipmentState = prior.filter((row) => row !== current)
  if (updated.forged || updated.goldDie !== undefined || updated.armorWear || updated.resources || updated.spell || updated.curseRank || updated.castings?.length || updated.worn || updated.provisions?.length || updated.flight || updated.inscriptions?.length) equipmentState.push(updated)
  return { ...tracking, equipmentState: equipmentState.length ? equipmentState : undefined }
}

const baseItems = new Map(equipment.map((item) => [item.id, item]))
const namedProfiles: Record<string, { base?: string; material?: string; powers?: RelicPowerValue[]; slots?: number }> = {
  'alchemists-beaker': { base: 'flask' },
  'cube-of-force': { base: 'trinket' },
  'decanter-of-endless-water': { base: 'flask' },
  'bag-of-devouring': { base: 'sack' },
  'boots-of-levitation': { base: 'boots' },
  'boots-of-the-hare': { base: 'boots' },
  'boots-of-the-spider': { base: 'boots' },
  'winged-boots': { base: 'boots' },
  'orb-of-many-energies': { base: 'trinket' },
  'pearl-mox': { base: 'trinket' },
  'amulet-of-health': { base: 'trinket' },
  'bracers-of-archery': { base: 'gloves' },
  'robe-of-the-archmagi': { base: 'robe', powers: [{ id: 'trinket-bonus', value: 2 }] },
  'mantle-of-spell-resistance': { base: 'cloak' },
  'ring-of-spell-storing': { base: 'basic-ring' },
  'ring-of-fire-resistance': { base: 'basic-ring' },
  'portable-hole': { base: 'blanket' },
  'spell-scroll': { base: 'blank-scroll' },
  'protection-scroll': { base: 'blank-scroll' },
  'enchantment-scroll': { base: 'blank-scroll' },
  'wand-of-apprentices': { base: 'trinket' },
  'wand-of-fireballs': { base: 'trinket' },
  'wand-of-missiles': { base: 'trinket' },
  'wand-of-dowsing': { base: 'trinket' },
  'wonder-wand': { base: 'trinket' },
  'bag-of-holding': { slots: 1, powers: [{ id: 'holding', value: 5 }] },
  'black-wing': { base: 'light-crossbow', powers: [{ id: 'nightvision', value: 1 }, { id: 'darkness', value: 2 }] },
  'blink-dagger': { base: 'dagger', powers: [{ id: 'loyalty', value: 1 }] },
  'cloak-of-displacement': { base: 'light-armor', powers: [{ id: 'displacement', value: 1 }] },
  'cloak-of-invisibility': { base: 'light-armor', powers: [{ id: 'invisibility', value: 1 }] },
  'deck-of-many-things': { base: 'tarot-cards' },
  dyrnwyn: { base: 'longsword', material: 'silver', powers: [{ id: 'weapon-bonus', value: 2 }] },
  'elven-chain': { base: 'medium-armor', material: 'mythral', powers: [{ id: 'armor-bonus', value: 1 }] },
  'harpys-cloak': { base: 'light-armor', powers: [{ id: 'armor-bonus', value: 1 }] },
  'loyalty-shield': { base: 'shield', powers: [{ id: 'weapon-bonus', value: 1 }, { id: 'loyalty', value: 1 }] },
  'luck-blade': { base: 'longsword', powers: [{ id: 'weapon-bonus', value: 1 }] },
  magistaff: { base: 'staff' },
  'moonlit-blade': { base: 'greatsword', powers: [{ id: 'weapon-bonus', value: 3 }, { id: 'moonlit', value: 2 }] },
  peacemaker: { base: 'revolver', material: 'silver', powers: [{ id: 'weapon-bonus', value: 2 }] },
  'spellbook': { base: 'spellbook' },
  skyhowel: { base: 'chain-whip', powers: [{ id: 'weapon-bonus', value: 1 }] },
  'standard-of-the-herald': { base: 'spear', powers: [{ id: 'loyalty', value: 1 }] },
  sunder: { base: 'warhammer', powers: [{ id: 'weapon-bonus', value: 3 }, { id: 'loyalty', value: 1 }] },
  undertow: { base: 'trident', powers: [{ id: 'weapon-bonus', value: 3 }] },
  voidedge: { base: 'greatsword', powers: [{ id: 'weapon-bonus', value: 3 }] },
  'vorpal-blade': { base: 'dagger', powers: [{ id: 'weapon-bonus', value: 3 }] },
  'tally-ho': { base: 'longbow', powers: [{ id: 'weapon-bonus', value: 2 }] },
}

export const namedRelicById = new Map(relics.map((relic) => [relic.id, relic]))
export const namedRelicEquipment: GearItem[] = relics.map((relic) => {
  const profile = namedProfiles[relic.id]
  const base = profile?.base ? baseItems.get(profile.base) : undefined
  const printed = /(?:Worth|Value) ([\d,]+) gold\./i.exec(relic.text.en)
  const price = printed ? Number(printed[1].replace(/,/g, '')) * 10_000 : relic.id === 'spellbook' ? base?.price ?? null : null
  return {
    ...base, id: relic.id, name: relic.id === 'spellbook' ? base?.name ?? relic.name : relic.name, original: relic.original, page: relic.pages[0],
    category: base?.category ?? 'Relíquias', price, slots: profile?.slots ?? base?.slots ?? null, description: relic.text.pt,
    metal: profile?.material ? undefined : base?.metal, relic: true,
    ...(base?.id === 'trinket' || relic.id === 'spellbook' ? { focus: true as const } : {}),
    ...(profile?.powers && { relicProperties: profile.powers }),
    ...(relic.traits.includes('consumable') && { consumable: true }),
  }
})
export const namedRelicBase = (id: string) => namedProfiles[id]?.base
export const namedRelicMaterial = (id: string) => namedProfiles[id]?.material

export const equipmentResources: Record<string, { id: string; label: [string, string]; max: number; recovery?: [string, string]; initial?: number }[]> = {
  'alchemists-beaker': [1, 2, 3].map((slot) => ({ id: 'beaker-' + slot,
    label: ['Fórmula ' + slot, 'Formula ' + slot], max: 1, recovery: ['por dia', 'daily'] })),
  'orb-of-many-energies': [{ id: 'orbDie', label: ['Dado de cargas', 'Charge die'], max: 6, initial: 6, recovery: ['ao amanhecer', 'at dawn'] }],
  magistaff: [{ id: 'available', label: ['Conjuração disponível', 'Casting available'], max: 1, recovery: ['por dia', 'daily'] }],
  'cube-of-force': [{ id: 'charges', label: ['Cargas', 'Charges'], max: 36, recovery: ['por dia', 'daily'] }],
  'pearl-mox': [{ id: 'charges', label: ['Usos', 'Uses'], max: 1, recovery: ['por dia', 'per day'] }],
  'undertow': [{ id: 'charges', label: ['Cargas', 'Charges'], max: 3 },
    { id: 'barrier', label: ['PV da barreira', 'Barrier HP'], max: 36, recovery: ['por dia', 'daily'] }],
  'winged-boots': [{ id: 'charges', label: ['Cargas', 'Charges'], max: 4, recovery: ['ao amanhecer', 'at dawn'] }],
  'wonder-wand': [{ id: 'charges', label: ['Cargas', 'Charges'], max: 20, initial: 0 }],
  'wand-of-dowsing': [{ id: 'charges', label: ['Cargas', 'Charges'], max: 3 }],
  'wand-of-fireballs': [{ id: 'charges', label: ['Cargas', 'Charges'], max: 10, recovery: ['d4 + 1 por dia', 'd4 + 1 daily'] }],
  'wand-of-missiles': [{ id: 'charges', label: ['Cargas', 'Charges'], max: 5, recovery: ['d4 + 1 por dia', 'd4 + 1 daily'] }],
  'luck-blade': [{ id: 'charges', label: ['Desejos', 'Wishes'], max: 3 }],
  'tally-ho': [{ id: 'uses', label: ['Usos', 'Uses'], max: 1, recovery: ['por dia', 'daily'] }],
  'skyhowel': [{ id: 'uses', label: ['Usos', 'Uses'], max: 1, recovery: ['por dia', 'daily'] }],
  'sunder': [{ id: 'uses', label: ['Usos', 'Uses'], max: 1, recovery: ['por dia', 'daily'] }],
  'voidedge': [{ id: 'uses', label: ['Usos', 'Uses'], max: 1, recovery: ['por dia', 'daily'] }],
}

export function itemCastingSource(sheet: Character, tracking: SheetTracking | undefined, target: OwnedImbueTarget, castingIndex?: number) {
  const line = sheet.gear.lines.find(({ key, carried }) => key === target.item && target.copy >= 1 && target.copy <= carried)
  if (!line) return
  const instance = tracking?.equipmentState?.find(({ item, copy }) => item === target.item && copy === target.copy)
  const { item } = line
  const id = item.id
  const missile = id === 'wand-of-missiles'
  const fireballs = id === 'wand-of-fireballs'
  const fixed = castingIndex === undefined ? undefined : instance?.castings?.[castingIndex]
  const kind = storedCastingKind(item)
  const bonded = sheet.gear.boundRelics.some(({ item, copy }) => item === target.item && copy === target.copy)
  if (fixed && (kind === 'staff' || kind === 'ring') && !bonded) return
  if (fixed && kind === 'staff' && (instance?.resources?.available === 0 || !sheet.gear.equipped.some(({ line, copy }) =>
    line.key === target.item && copy === target.copy))) return
  const orb = id === 'orb-of-many-energies' && bonded && instance?.resources?.orbDie !== 0
  const spellId = fixed?.estimate.spellId ?? (missile ? 'missile' : fireballs ? 'burn'
    : id === 'spellbook' ? (instance?.inscriptions ?? (instance?.spell ? [instance.spell] : []))[castingIndex ?? 0]
      : id === 'wand-of-apprentices' || orb ? instance?.spell : undefined)
  if (!spellId || id === 'spellbook' && sheet.gear.castingEquipment?.focus?.key !== line.key) return
  const bound = sheet.gear.boundRelics.some(({ item, copy }) => item === target.item && copy === target.copy)
  const charges = missile || fireballs && bound ? instance?.resources?.charges ?? (missile ? 5 : 10) : undefined
  return { target, item, spellId, charges, fixed, kind, castingIndex, orb }
}

export type ItemCastingSource = NonNullable<ReturnType<typeof itemCastingSource>>

export type StoredCasting = { estimate: SpellEstimate; cost: number; skill?: Skill; difficulty?: number; damageSides?: number; damageBonus?: number }

export function storedCastingKind(item: GearItem) {
  return item.id === 'spell-scroll' ? 'scroll' : item.id === 'magistaff' ? 'staff'
    : item.id === 'ring-of-spell-storing' ? 'ring'
      : item.relicProperties?.some(({ id }) => id === 'store-spell') ? 'reserve' : undefined
}

const noPreparation = ['touch', 'remote', 'aura', 'cone', 'cube', 'line', 'sphere']
const amount = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= 100
export function readStoredCasting(value: unknown): StoredCasting | undefined {
  if (!value || typeof value !== 'object') return
  const data = value as Partial<StoredCasting>
  const config = data.estimate
  if (!config || !spells.some(({ id }) => id === config.spellId) || !noPreparation.includes(config.delivery)
    || !['effect', 'damage', 'both'].includes(config.mode) || !amount(data.cost)) return
  const estimate: SpellEstimate = { spellId: config.spellId, delivery: config.delivery, mode: config.mode }
  for (const key of ['deliverySteps', 'lineWidthSteps', 'lineHeightSteps', 'damageSteps', 'effectSteps', 'pushDistanceSteps', 'wardReaction'] as const) {
    if (config[key] !== undefined && !amount(config[key])) return
    estimate[key] = config[key]
  }
  return { estimate, cost: data.cost, skill: ['arcana', 'mysticism', 'survival', 'performance', 'craft'].includes(data.skill ?? '') ? data.skill : undefined,
    difficulty: amount(data.difficulty) ? data.difficulty : undefined,
    damageSides: [4, 6, 8, 10, 12].includes(data.damageSides ?? 0) ? data.damageSides : undefined,
    damageBonus: amount(data.damageBonus) ? data.damageBonus : undefined }
}

export const relicWearSlots: Readonly<Record<string, string>> = {
  'boots-of-levitation': 'feet', 'boots-of-the-hare': 'feet', 'boots-of-the-spider': 'feet', 'winged-boots': 'feet',
  'amulet-of-health': 'neck', 'necklace-of-adaptation': 'neck', 'bracers-of-archery': 'arms',
  'robe-of-the-archmagi': 'body', 'mantle-of-spell-resistance': 'body', 'helm-of-telepathy': 'head',
  'sylph-scope': 'eyes', 'ring-of-fire-resistance': 'ring-fire', 'ring-of-spell-storing': 'ring-storage',
}
