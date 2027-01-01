import { valorReduction } from './class-modifiers'
import { perkTitles } from '@vagabond/rulebook/editorial-names'
import { customGearItem } from './custom-gear'
import { glossary } from '@vagabond/rulebook/glossary'
import {isPortableLight} from './light-items'
import { coinValues, commonPackItems, equipment, gearRulings, ingredientHandfulValue, inventoryRules, metals, startingPacks, startingWealth, unarmed, weaponProperties } from '@vagabond/rulebook/gear'
import { freeStartingItems } from '@vagabond/rulebook/gear'
import type { GearItem, Metal, WeaponProfile, WeaponProperty } from '@vagabond/rulebook/gear'
import { metalsEn } from '@vagabond/rulebook/gear-en'
import { alchemyItems, trinketSuggestions } from '@vagabond/rulebook/magic'
import { englishTrinketSuggestions } from '@vagabond/rulebook/magic-en'
import { alchemyDamage } from '@vagabond/rulebook/alchemy-effects'
import { check, skills } from './choices'
import type { Decisions, Grip, IssueReporter, Purchase, Skill } from './choices'
import type { deriveAbilities } from './abilities'
import { deckItem } from './card-draw'
import { potionAttackDamage } from './item-use'
import { effectiveRelicPowers, namedRelicById, namedRelicEquipment, namedRelicMaterial, relicPowerNeedsBond, relicWearSlots, validEnchantPowers } from './relic-equipment'
import type { OwnedImbueTarget } from './sheet-tracking'
import { damageDie, damageRollText, potencyBonus, rankByFour } from './attack-dice'
import type { DamageRoll } from './attack-dice'

const leagueLongsword = equipment.find(({ id }) => id === 'longsword')!
export const leagueScrollId = 'league-enchantment-scroll-plus-one'
export const leagueEnchantedId = (id: string) => 'league-enchanted-' + id
const leagueScroll = namedRelicEquipment.find(({ id }) => id === 'enchantment-scroll')!
const leaguePoleblade = equipment.find(({ id }) => id === 'poleblade')!
const leagueLightCrossbow = equipment.find(({ id }) => id === 'light-crossbow')!
const leagueTankard = equipment.find(({ id }) => id === 'tankard')!
const trinket = equipment.find(({ id }) => id === 'trinket')!
export const expeditionTrinketId = (column: number, face: number) => `league-trinket-${column}-${face}`
const leagueTreasure: GearItem[] = [
  { ...leaguePoleblade, id: 'league-halberd', name: 'Alabarda', original: 'Halberd', page: 186 },
  { ...leagueLightCrossbow, id: 'league-hand-crossbow', name: 'Besta de mão', original: 'Hand Crossbow', page: 186,
    weapon: { ...leagueLightCrossbow.weapon!, range: 'near' } },
  { ...leagueTankard, id: 'league-goblet', name: 'Taça', original: 'Goblet', page: 186 },
  { ...leagueLongsword, id: 'league-longsword-plus-one', name: 'Espada longa +1', original: '+1 Longsword', page: 188,
    price: 100 * coinValues.gold, slots: 1, metal: undefined, relic: true,
    relicProperties: [{ id: 'weapon-bonus', value: 1 }] },
  { ...leagueScroll, id: leagueScrollId, price: 100 * coinValues.gold, name: 'Pergaminho de encantamento +1',
    original: '+1 Enchantment Scroll', page: 188 },
  { id: 'league-jade-amulet', name: 'Amuleto de jade', original: 'Jade Amulet',
    page: 188, category: 'Gemas, joias e metalurgia', price: 50 * coinValues.gold, slots: 0 },
  { id: 'league-diamond', name: 'Diamante', original: 'Diamond',
    page: 188, category: 'Gemas, joias e metalurgia', price: 100 * coinValues.gold, slots: 0 },
  ...trinketSuggestions.flatMap((group, column) => group.options.map((name, index): GearItem => ({
    ...trinket, id: expeditionTrinketId(column, index + 1), name, original: englishTrinketSuggestions[column].options[index],
    page: 92, focus: true,
  }))),
]
// A thrown weapon leaves its owner's tracking and may be collected by a different hero.
// Give its permanent power a stable stock identity without selling it in the builder.
for (const item of [...equipment, ...leagueTreasure]) {
  if (item.weapon && !item.relic && !item.consumable) leagueTreasure.push({
    ...item, id: leagueEnchantedId(item.id), name: item.name + ' +1', original: '+1 ' + item.original,
    relic: true, relicProperties: [{ id: 'weapon-bonus', value: 1 }],
  })
}
export const itemById = new Map<string, GearItem>([...equipment, ...alchemyItems, ...namedRelicEquipment, ...leagueTreasure].map((item) => [item.id, item]))
export const itemCatalog = [...itemById.values()].filter((item) => !leagueTreasure.includes(item) && (item.slots !== null || !item.relic))
export const unmeasuredRelics = namedRelicEquipment.filter(({ slots }) => slots === null)
export const ritualOilIds = new Set(['oil-flask', ...alchemyItems.filter(({ kind }) => kind === 'Óleo').map(({ id }) => id)])
export const weaponCoatingIds = new Set([...ritualOilIds, 'poison-basic', 'poison-deadly-nightshade'])
export const metalById = new Map(metals.map((metal) => [metal.id, metal]))
const packById = new Map(startingPacks.map((pack) => [pack.id, pack]))
export const noWornClothing = 'none'
const ritualDaggerItemId = 'ritual-dagger'
export const rangeNames = glossary.ranges
export const rangeLimits = { close: 5, near: 30 } as const
export const gripNames = { '1h': 'Uma mão', '2h': 'Duas mãos', versatile: 'Versátil' }
export const organicMaulId = 'organic-maul'
const organicMaulProfile: WeaponProfile = {
  skills: ['brawl'], properties: ['defense'], range: 'close', grip: '2h', damage: 4, die: true,
}

export function weaponGrips(item: GearItem): Grip[] {
  const grip = item.weapon?.grip
  if (!grip) return []
  return grip === 'versatile' ? ['1h', '2h'] : [grip]
}

export const isMusicalInstrument = (item: GearItem) => item.category === 'Música' && item.id !== 'sheet-music-book'

export function lowestDifficulty<T extends { difficulty: number | null }>(options: readonly T[], priority = (_option: T) => 0) {
  return [...options].sort((a, b) => {
    const first = a.difficulty ?? Infinity
    const second = b.difficulty ?? Infinity
    return first === second ? priority(b) - priority(a) : first - second
  })[0]
}

export function preferredAttackSkill<T extends { id: string; trained: boolean; difficulty: number | null }>(skills: readonly T[]) {
  return lowestDifficulty(skills, ({ id, trained }) => id === 'melee' ? 2 : Number(trained))
}
export const attackCrit = {
  pt: 'Em um crítico, some o valor do atributo ao dano ou ganhe 1 Sorte. Escolha um único benefício de crítico.',
  en: 'On a Crit, add the Stat to damage or gain 1 Luck. Choose one Crit benefit.',
}

export function itemKey(item: Purchase) {
  return `${item.id}${item.metal ? `@${item.metal}` : ''}${item.materialValue ? `:${item.materialValue}` : ''}`
}

type Line = {
  key: string
  item: GearItem
  metal?: Metal
  materialValue?: number
  materialsRemaining?: number
  carriedMaterials?: number
  startingQuantity: number
  quantity: number
  carried: number
  spent: number
  paid: number
  buyEach?: number
  occupancy: number | null
  equippedSlots: number | null
  sources: { name: string; quantity: number }[]
}

type InventoryLine = Line & { stockKey?: string; relic?: { power: 'loyalty'; bound: boolean } }

type Abilities = ReturnType<typeof deriveAbilities>

export const isCardDeck = deckItem

export const isValuedSupply = (id: string) => id === 'materials' || id === 'ingredients'

/** Alchemical flasks and bombs whose hit deals damage are thrown with the Glass Bottle profile and the item's damage die. */
export function alchemicalWeapon(item: GearItem): WeaponProfile | undefined {
  const damage = alchemyDamage[item.id]
  const die = damage && !damage.trigger ? /^d(\d+)$/.exec(damage.dice) : null
  const impactOnly = ['dwarfblind-stone', 'thunderstone', 'tanglefoot-bag'].includes(item.id)
  const bottle = itemById.get('glass-bottle')?.weapon
  return bottle && (die || impactOnly) ? { ...bottle, damage: die ? Number(die[1]) : 0, die: !!die } : undefined
}

export const valuedSupplySlots = (value: number) => Math.floor(value / coinValues.gold)

export const defaultPurchaseMaterialValue = (id: string) => id === 'ingredients' ? ingredientHandfulValue : undefined

export function purchasePrice(choice: Purchase, rulings: Decisions['rulings'] = {}) {
  const item = itemById.get(choice.id)
  const metal = choice.metal ? metalById.get(choice.metal) : undefined
  if (!item || item.price === null || (choice.metal && (!metal || !item.metal))) return null
  if (choice.materialValue !== undefined) {
    return isValuedSupply(choice.id) && Number.isSafeInteger(choice.materialValue) && choice.materialValue > 0 ? choice.materialValue : null
  }
  if (metal && item.metal === 'table' && rulings[`metal-${itemKey(choice)}`] !== 'confirmed') return null
  return item.price * (metal?.multiplier ?? 1) + (item.id.startsWith(leagueEnchantedId('')) ? 100 * coinValues.gold : 0)
}

export const outsideInventory = (item: GearItem) => item.service || item.stationary || item.transport !== undefined || (item.slots === null && item.category === 'Animais, montarias e transporte')

export function stackSlots(slots: number, quantity: number) {
  return slots === 0 ? Math.ceil(quantity / inventoryRules.zeroSlotGroup) : slots * quantity
}

function carryingSlots(item: GearItem, knifeJuggler: boolean) {
  return knifeJuggler && item.weapon?.grip === '1h' && item.weapon.properties.includes('thrown') ? 0 : item.slots
}

function packSupplyForInventory(entry: Purchase, state: Decisions, legacyPackLots: boolean): Purchase {
  if (!isValuedSupply(entry.id) || entry.materialValue === undefined || entry.quantity <= 1) return entry
  const legacy = { id: entry.id, quantity: 1, materialValue: entry.materialValue * entry.quantity }
  if (legacyPackLots) return legacy
  const key = itemKey(legacy)
  const adjustment = state.tracking?.inventory?.find((row) => itemKey(row) === key)
  const stored = state.stored[key] ?? 0
  const note = state.tracking?.gearNotes?.[key]
  if (!adjustment && !stored && !note) return entry
  // Keep an old lot only when saved changes depended on that pack's original inventory key.
  const purchased = state.purchases.reduce((sum, row) => itemKey(row) === key
    && Number.isSafeInteger(row.quantity * legacy.materialValue) && Number.isSafeInteger(row.quantity) && row.quantity > 0
    ? sum + row.quantity : sum, 0)
  const quantity = purchased + (adjustment?.quantity ?? 0)
  const spent = adjustment?.materialSpent ?? 0
  return quantity < 0 || spent > quantity * legacy.materialValue
    || stored > quantity - Math.floor(spent / legacy.materialValue) || note && quantity === 0 ? legacy : entry
}

export function deriveGear(state: Decisions, abilities: Abilities, issue: IssueReporter, legacyPackLots = false) {
  const vanguard = abilities.heroClass?.id === 'vanguard'
  const pack = packById.get(state.pack)
  if (state.pack && !pack) issue('equipamento', 'pack', 'O pacote escolhido não existe no catálogo.', 'error')
  const lines = new Map<string, Line>()
  let balance = pack?.balance ?? startingWealth
  const add = (choice: Purchase, source: string, buyEach?: number) => {
    const template = itemById.get(choice.id)
    const slots = state.tracking?.relicSlots?.[choice.id]
    const item = template?.relic && template.slots === null && slots !== undefined ? { ...template, slots } : template
    if (!item) {
      issue('equipamento', 'pack', 'Um item do pacote está sem perfil no catálogo.', 'error')
      return
    }
    const key = itemKey(choice)
    const fixedMetal = namedRelicMaterial(choice.id)
    const metal = fixedMetal ? metalById.get(fixedMetal) : choice.metal ? metalById.get(choice.metal) : undefined
    const line = lines.get(key) ?? {
      key, item, metal, materialValue: choice.materialValue, startingQuantity: 0, quantity: 0, carried: 0, spent: 0, paid: 0, occupancy: null,
      equippedSlots: item.slots === null ? null : Math.max(0, item.slots + (metal?.equipSlots ?? 0)), sources: [],
    }
    line.quantity += choice.quantity
    if (buyEach !== undefined) {
      line.paid += buyEach * choice.quantity
      line.buyEach = buyEach
    }
    line.sources.push({ name: source, quantity: choice.quantity })
    lines.set(key, line)
  }
  for (const entry of freeStartingItems) add(entry, 'Gratuito')
  if (pack) for (const entry of [...commonPackItems, ...pack.items]) add(packSupplyForInventory(entry, state, legacyPackLots), pack.name)
  for (const choice of state.purchases) {
    const key = itemKey(choice)
    const price = purchasePrice(choice, state.rulings)
    if (choice.metal && itemById.get(choice.id)?.metal === 'table' && metalById.has(choice.metal) && state.rulings[`metal-${key}`] !== 'confirmed') {
      issue('equipamento', `metal-${key}`, gearRulings.metal.description)
      continue
    }
    if (price === null || !Number.isSafeInteger(choice.quantity) || choice.quantity < 1 || !Number.isSafeInteger(choice.quantity * price)) {
      issue('equipamento', `buy-${key}`, 'Revise o item, o material e a quantidade da compra.', 'error')
      continue
    }
    const paid = price * choice.quantity
    if (!Number.isSafeInteger(balance - paid)) {
      issue('equipamento', `buy-${key}`, 'Essa compra excede o intervalo de valores aceito.', 'error')
      continue
    }
    balance -= paid
    add(choice, 'Compra avulsa', price)
  }
  if (balance < 0) issue('equipamento', 'balance', 'As compras ultrapassaram a riqueza disponível.', 'error')
  for (const line of lines.values()) line.startingQuantity = line.quantity
  const inventory = new Map((state.tracking?.inventory ?? []).map((entry) => [itemKey(entry), entry]))
  for (const [key, entry] of inventory) {
    const item = itemById.get(entry.id)
    if (!item || item.service || entry.metal && (!item.metal || !metalById.has(entry.metal))) continue
    const starting = lines.get(key)?.startingQuantity ?? 0
    const quantity = starting + entry.quantity
    if (!Number.isSafeInteger(quantity)) {
      issue('equipamento', `buy-${key}`, `${item.name}: a quantidade ultrapassa o intervalo aceito.`, 'error')
      continue
    }
    if (entry.quantity > 0) add(entry, 'Recebido em jogo')
    else {
      const line = lines.get(key)
      if (line) {
        line.quantity = Math.max(0, quantity)
        line.spent = starting - line.quantity
      }
    }
  }
  for (const line of lines.values()) {
    const bundle = line.materialValue ?? coinValues.gold
    if (isValuedSupply(line.item.id)) {
      const value = Math.min(Number.MAX_SAFE_INTEGER, bundle * line.quantity)
      const spent = Math.min(value, inventory.get(line.key)?.materialSpent ?? 0)
      line.materialsRemaining = value - spent
      const consumedBundles = Math.floor(spent / bundle)
      line.spent += consumedBundles
      line.quantity -= consumedBundles
    }
    const stored = state.stored[line.key] ?? 0
    line.carried = line.quantity - (Number.isSafeInteger(stored) ? Math.min(line.quantity, Math.max(0, stored)) : 0)
    if (line.materialsRemaining !== undefined) line.carriedMaterials = Math.max(0, line.materialsRemaining - bundle * (line.quantity - line.carried))
  }
  for (const entry of state.tracking?.customInventory ?? []) {
    const { profile } = entry
    if (!profile) continue
    const item = customGearItem({ ...entry, profile })
    const key = itemKey({ id: item.id, quantity: entry.quantity, metal: profile.material })
    const metal = profile.material ? metalById.get(profile.material) : undefined
    lines.set(key, { key, item, metal, quantity: entry.quantity, carried: outsideInventory(item) ? entry.quantity : entry.carried,
      startingQuantity: 0, spent: 0, paid: 0, occupancy: null, equippedSlots: Math.max(0, entry.slots + (metal?.equipSlots ?? 0)),
      sources: [{ name: 'Personalizado', quantity: entry.quantity }] })
  }

  // Cardistry: any deck attacks as a Dagger that uses the Cast Skill.
  const cardistrySkill = abilities.countPerk('cardistry') > 0 ? abilities.castingSkill : undefined
  for (const line of lines.values()) {
    const thrown = alchemicalWeapon(line.item)
    if (thrown) line.item = { ...line.item, weapon: thrown }
  }
  if (cardistrySkill) for (const line of lines.values()) {
    if (!line.item.deck && !isCardDeck(line.item.id)) continue
    line.item = { ...line.item, weapon: { skills: [cardistrySkill] as unknown as WeaponProfile['skills'], properties: ['keen', 'thrown'],
      range: 'close', grip: '1h', damage: 4, die: true } }
  }
  const getWorn = (key: string, kind: 'armor' | 'backpack' | 'clothing') => {
    const line = lines.get(key)
    if (key && (!line?.item[kind] || !line.carried)) issue('equipamento', kind, 'O item a vestir precisa estar na carga e ser do tipo indicado.', 'error')
    return line?.item[kind] && line.carried ? line : undefined
  }
  const wornArmor = getWorn(state.armor, 'armor')
  const wornBackpack = getWorn(state.backpack, 'backpack')
  const defaultClothing = lines.get('casual-clothes')?.carried ? 'casual-clothes' : ''
  const wornClothing = state.clothing === noWornClothing ? undefined : getWorn(state.clothing || defaultClothing, 'clothing')

  const instanceKey = (line: Line, copy = 1) => line.key + '-' + copy
  const accessories = new Map<string, { line: Line; copy: number }>()
  for (const row of state.tracking?.equipmentState ?? []) {
    const line = lines.get(row.item)
    const slot = line && relicWearSlots[line.item.id]
    if (row.worn && line && slot && row.copy <= line.carried) accessories.set(slot, { line, copy: row.copy })
  }
  const boundRelics = (state.tracking?.boundRelics ?? []).filter(({ item, copy }) => {
    const line = lines.get(item)
    return line?.item.relic && copy <= line.quantity
  })
  const equipmentState = new Map((state.tracking?.equipmentState ?? []).map((row) => [row.item + '-' + row.copy, row]))
  const wings = accessories.get('feet')
  const bootsInFlight = !!(wings?.line.item.id === 'winged-boots'
    && equipmentState.get(instanceKey(wings.line, wings.copy))?.flight
    && boundRelics.some(({ item, copy }) => item === wings.line.key && copy === wings.copy))
  const flyingHarpy = abilities.ancestry?.id === 'harpy' &&
    (bootsInFlight || !!state.tracking?.concentration?.includes('ability-harpy-flight'))
  // Legacy saves may contain a previous hand loadout. Keep the inventory
  // intact while resolving that loadout as stowed for the duration of flight.
  if (flyingHarpy) state = { ...state, weapons: [], heldFocus: undefined, heldInstrument: undefined, heldLights: undefined }
  const equipped: { line: Line; grip: '1h' | '2h'; copy: number }[] = []
  const used = new Set<string>()
  for (const weapon of state.weapons) {
    const line = lines.get(weapon.item)
    const profile = line?.item.weapon
    const instance = `${weapon.item}-${weapon.copy}`
    if (!line || !profile || !Number.isSafeInteger(weapon.copy) || weapon.copy < 1 || weapon.copy > line.carried || used.has(instance)
      || !weaponGrips(line.item).includes(weapon.grip)) {
      issue('equipamento', 'wielding', 'Revise a arma equipada, a quantidade e a empunhadura.', 'error')
      continue
    }
    equipped.push({ line, grip: weapon.grip, copy: weapon.copy })
    used.add(instance)
  }
  const knifeJuggler = abilities.countPerk('knife-juggler') > 0
  const customItems = (state.tracking?.customInventory ?? []).filter((item) => !item.profile).map((item) => ({
    ...item, occupancy: stackSlots(item.slots, item.carried),
  }))
  let total = customItems.reduce((sum, item) => sum + item.occupancy, state.tracking?.fatigue ?? 0)
  const supplyRemainders = new Map<string, number>()
  const sortedLines = [...lines.values()].sort((a, b) => a.key.localeCompare(b.key))
  let unknownOccupancy = false
  for (const line of sortedLines) {
    const { item } = line
    if (outsideInventory(item) || !line.carried) {
      line.occupancy = 0
      continue
    }
    if (line.carriedMaterials !== undefined) {
      const remainder = (supplyRemainders.get(item.id) ?? 0) + line.carriedMaterials % coinValues.gold
      line.occupancy = valuedSupplySlots(line.carriedMaterials) + valuedSupplySlots(remainder)
      supplyRemainders.set(item.id, remainder % coinValues.gold)
      total += line.occupancy
      continue
    }
    const slots = carryingSlots(item, knifeJuggler)
    if (slots === null) {
      issue('equipamento', `slots-${line.key}`, `${item.name}: o catálogo não informa a ocupação deste item.`, 'error')
      unknownOccupancy = true
      continue
    }
    const worn = Number(line === wornClothing || line === wornBackpack)
    const held = knifeJuggler && item.weapon?.grip === '1h' && item.weapon.properties.includes('thrown')
      ? equipped.filter((weapon) => weapon.line === line).length : 0
    line.occupancy = stackSlots(slots, line.carried - worn - held)
    if (held) line.occupancy += stackSlots(line.equippedSlots ?? 0, held)
    if (line === wornArmor && line.equippedSlots !== null) line.occupancy += line.equippedSlots - slots
    total += line.occupancy
  }
  const might = abilities.attributes.might
  const classSlots = (abilities.heroClass?.slotsBonus ?? 0) * (abilities.heroClass?.id === 'merchant' ? 1 + Math.floor((abilities.level - 1) / 3) : 1)
  const packMuleSlots = 2 * abilities.countPerk('pack-mule')
  const ancestrySlots = abilities.ancestry?.slotsBonus ?? 0
  const slotBonus = packMuleSlots + classSlots + ancestrySlots
  const capacityBase = might === undefined ? null : inventoryRules.baseSlots + might

  const canLearnSpells = abilities.spellSlots.length > 0 || abilities.spells.length > 0
  const asHeldItem = (line: Line) => ({ line, hands: (line.item.slots ?? 1) >= 2 ? 2 : 1 })
  const instrumentOptions = sortedLines.filter(({ carried, item }) => carried > 0 && isMusicalInstrument(item)).map(asHeldItem)
  const lightOptions=sortedLines.filter(line=>line.carried>0&&isPortableLight(line.item.id))
  const heldLights=(['left','right'] as const).flatMap(hand=>{
    const line=lightOptions.find(l=>l.key===state.heldLights?.[hand])
    if(!line||hand==='right'&&state.heldLights?.left===line.key&&line.carried<2)return []
    return [{hand,line}]
  })
  const heldInstrument = instrumentOptions.find(({ line }) => line.key === (state.heldInstrument ?? state.heldFocus))
  const ordinaryFoci = canLearnSpells ? [...lines.values()].flatMap((line) => {
    const { item } = line
    const isFocus = item.focus || item.id === 'trinket'
      || ((item.deck || isCardDeck(item.id)) && abilities.countPerk('cardistry') > 0)
    return line.carried > 0 && isFocus ? [asHeldItem(line)] : []
  }) : []
  const harmonicResonance = canLearnSpells && abilities.countPerk('harmonic-resonance') > 0
  const focusOptions = harmonicResonance ? [...ordinaryFoci, ...instrumentOptions] : ordinaryFoci
  const heldFocus = ordinaryFoci.find(({ line }) => line.key === state.heldFocus)
  const dagger = state.ritualDagger && lines.get(state.ritualDagger.item)
  const ritualDagger = state.ritualDagger && dagger?.item.id === 'dagger' && abilities.countPerk('athame')
    && Number.isSafeInteger(state.ritualDagger.copy) && state.ritualDagger.copy >= 1 && state.ritualDagger.copy <= dagger.quantity
    ? { line: dagger, copy: state.ritualDagger.copy, bound: state.ritualDagger.bound === true,
      key: itemKey({ id: ritualDaggerItemId, quantity: 1, metal: dagger.metal?.id }),
      item: { ...dagger.item, id: ritualDaggerItemId, name: 'Adaga Ritual', original: 'Athame', focus: true as const, relic: true as const, page: 64 },
    } : undefined
  const isRitualDagger = (line: Line, copy: number) => ritualDagger?.line === line && ritualDagger.copy === copy
  const relicBondCount = boundRelics.length + Number(ritualDagger?.bound === true)
  const inventoryLines = sortedLines.flatMap<InventoryLine>((line) => {
    if (!ritualDagger || ritualDagger.line !== line) return [line]
    const carried = Number(ritualDagger.copy <= line.carried)
    const held = equipped.filter((weapon) => weapon.line === line)
    const remainingHeld = held.filter(({ copy }) => copy !== ritualDagger.copy).length
    const ordinaryCarried = line.carried - carried
    const ordinaryOccupancy = knifeJuggler ? stackSlots(0, ordinaryCarried - remainingHeld) + (line.equippedSlots ?? 0) * remainingHeld : ordinaryCarried
    const paid = Math.min(line.paid, line.buyEach ?? 0)
    const ritual: InventoryLine = {
      ...line, key: ritualDagger.key, stockKey: line.key, item: ritualDagger.item, quantity: 1, carried,
      occupancy: (line.occupancy ?? 0) - ordinaryOccupancy, relic: { power: 'loyalty', bound: ritualDagger.bound },
      spent: 0, paid, buyEach: paid ? line.buyEach : undefined,
    }
    return line.quantity > 1 ? [{ ...line, quantity: line.quantity - 1, carried: ordinaryCarried,
      occupancy: ordinaryOccupancy, paid: line.paid - paid }, ritual] : [ritual]
  })
  if (state.heldFocus && !heldFocus && (state.heldInstrument || heldInstrument?.line.key !== state.heldFocus))
    issue('equipamento', 'held-focus', 'Escolha um Foco válido que esteja na carga.', 'error')
  if (state.heldInstrument && !heldInstrument)
    issue('equipamento', 'held-instrument', 'Escolha um instrumento musical que esteja na carga.', 'error')
  if (state.ritualDagger && !ritualDagger) issue('equipamento', 'ritual-dagger', 'A adaga ritual precisa estar no inventário e exige a habilidade Adaga ritual.', 'error')
  const incapacitated = state.tracking?.conditions?.some(({ id }) =>
    id === 'incapacitated' || id === 'paralyzed' || id === 'unconscious')
  const organicMaul = !flyingHarpy && state.tracking?.organicMaul === true && abilities.countPerk('bully') > 0
    && !incapacitated && !state.tracking.wildShape && !equipped.length && !heldFocus && !heldInstrument && !heldLights.length
  const hands = organicMaul ? 2 : equipped.reduce((sum, { grip }) => sum + (grip === '2h' ? 2 : 1),
    (heldFocus?.hands ?? 0) + (heldInstrument?.hands ?? 0) + heldLights.length)
  const weaponSlots = equipped.reduce((sum, { line }) => sum + (line.equippedSlots ?? 0), 0)
  if (hands > 2 || weaponSlots > inventoryRules.equippedWeaponSlots) {
    issue('equipamento', 'wielding', 'Use no máximo duas mãos e três espaços de armas equipadas.', 'error')
  }
  const gish = abilities.countPerk('gish') > 0
  const weaponFocus = canLearnSpells && equipped.find(({ line, copy }) => gish
    || isRitualDagger(line, copy) || (cardistrySkill && (line.item.deck || isCardDeck(line.item.id))))
  const weaponFocusLine = weaponFocus ? (isRitualDagger(weaponFocus.line, weaponFocus.copy) && ritualDagger
    ? { ...weaponFocus.line, item: ritualDagger.item } : weaponFocus.line) : undefined
  const focus = (harmonicResonance ? heldInstrument?.line : undefined) ?? heldFocus?.line ?? weaponFocusLine
  const voiceTrinket = Boolean(abilities.ancestry?.innateCasting?.voiceTrinket)
  const castingEquipment = canLearnSpells ? { focus, ready: hands <= 2 && (hands === 0 || voiceTrinket || Boolean(focus)),
    focusOptions, voiceTrinket } : undefined
  const oilRitual = state.tracking?.oilRitual
  const oilWeapon = oilRitual && lines.get(oilRitual.item)
  const oil = oilRitual && ritualOilIds.has(oilRitual.oil) ? itemById.get(oilRitual.oil) : undefined
  const coating = abilities.countPerk('salbenist') && oilRitual && oilWeapon?.item.weapon && oil && oilRitual.copy <= oilWeapon.carried
    ? { ...oilRitual, oil } : undefined
  const weaponCoatings = new Map((state.tracking?.weaponOils ?? []).flatMap((record): [string, { item: string; copy: number; oil: GearItem }][] => {
    const line = lines.get(record.item)
    const oil = weaponCoatingIds.has(record.oil) && itemById.get(record.oil)
    return oil && line?.item.weapon && record.copy <= line.quantity
      ? [[`${record.item}-${record.copy}`, { ...record, oil }] as const] : []
  }))
  if (coating?.coated) weaponCoatings.set(`${coating.item}-${coating.copy}`, { ...coating, oil: coating.oil })

  const relicBoost = Number(abilities.heroClass?.id === 'merchant' && abilities.level >= 10)
  const wornArmorCopy = (state.tracking?.equipmentState ?? []).find((row) =>
    row.worn && row.item === wornArmor?.key && row.copy <= wornArmor.carried)?.copy ?? 1
  const equippedRelics = new Set([
    ...[wornArmor, wornBackpack, wornClothing, heldFocus?.line, heldInstrument?.line].flatMap((line) => line ? [instanceKey(line, line === wornArmor ? wornArmorCopy : 1)] : []),
    ...equipped.map(({ line, copy }) => instanceKey(line, copy)),
    ...[...accessories.values()].map(({ line, copy }) => instanceKey(line, copy)),
  ])
  const enchant = state.tracking?.localSpellEffects?.enchant
  const enchantments = new Map<string, OwnedImbueTarget>()
  if (enchant?.target && enchant.target !== 'self') {
    for (const target of [enchant.target, ...enchant.additionalItems ?? []]) {
      const owned = lines.get(target.item)
      if (owned && target.copy <= owned.quantity) enchantments.set(instanceKey(owned, target.copy), target)
    }
  }

  const propertiesFor = (line: Line, copy: number) => {
    const key = instanceKey(line, copy)
    const powers = enchant && enchant.target !== 'self' && enchant.target.item === line.key && enchant.target.copy === copy
      ? enchant.relicPowers : undefined
    const valid = powers && (enchant?.relicMana === undefined || validEnchantPowers(line.item, powers, enchant.relicMana,
      Boolean(line.item.focus || isRitualDagger(line, copy) || line.item.deck && cardistrySkill || gish && line.item.weapon)))
    return effectiveRelicPowers(line.item.relicProperties ?? [], valid ? powers : [], equippedRelics.has(key) ? relicBoost : 0)
  }
  const powerValue = (line: Line | undefined, id: string, copy = 1, usingWeapon = false) => {
    if (!line || (!usingWeapon && !equippedRelics.has(instanceKey(line, copy)))) return 0
    if (relicPowerNeedsBond(id) && !boundRelics.some((target) => target.item === line.key && target.copy === copy)) return 0
    const named = namedRelicById.get(line.item.id)
    if (named?.traits.includes('bound') && !boundRelics.some((target) => target.item === line.key && target.copy === copy)) return 0
    const power = propertiesFor(line, copy).find((power) => power.id === id)
    return power ? power.manual ? power.base : power.effective : 0
  }
  // Loyalty lets the bound wielder recall a relic without an Action.
  const returningWeapons = boundRelics.flatMap(({item,copy})=>{
    const line=lines.get(item)
    return line?.item.weapon && (powerValue(line,'loyalty',copy,true)>0 || abilities.heroClass?.id === 'magus' && abilities.level >= 2)
      ? [{weapon:instanceKey(line,copy),recall:'willed' as const}] : []
  })
  if(ritualDagger?.bound) returningWeapons.push({weapon:instanceKey(ritualDagger.line,ritualDagger.copy),recall:'willed'})
  const equippedInstances = [...equippedRelics].flatMap((key) => {
    const copy = Number(key.slice(key.lastIndexOf('-') + 1))
    const line = lines.get(key.slice(0, key.lastIndexOf('-')))
    return line ? [{ line, copy }] : []
  })
  const bestPower = (id: string) => Math.max(0, ...equippedInstances.map(({ line, copy }) => powerValue(line, id, copy)))
  const relicEffects = new Map(sortedLines.flatMap((line) => {
    const powers = propertiesFor(line, 1)
    return powers.length ? [[line.key, powers] as const] : []
  }))
  const relicProtection = bestPower('protection-bonus')
  const relicSpeed = 5 * bestPower('swiftness')
  const relicMinSpeed = accessories.get('feet')?.line.item.id === 'boots-of-the-hare' ? 30 : 0
  const relicClimb = bestPower('climbing') > 0
  const relicFly = bestPower('flying') > 0 || bootsInFlight
  const relicDarksight = bestPower('nightvision') > 0
  const hasBound = (id: string) => boundRelics.some(({ item }) => lines.get(item)?.item.id === id)
  const relicMinHp = hasBound('amulet-of-health') ? abilities.level * 6 : 0
  const rangedBracers = accessories.get('arms')?.line.item.id === 'bracers-of-archery' && hasBound('bracers-of-archery') ? 2 : 0
  const body = accessories.get('body')
  const relicSpellDamage = Math.max(powerValue(body?.line, 'trinket-bonus', body?.copy), powerValue(focus, 'trinket-bonus', weaponFocus && weaponFocus.line.key === focus?.key ? weaponFocus.copy : 1))
  const relicHolding = (line: Line, copy: number) => propertiesFor(line, copy).find(({ id }) => id === 'holding')?.effective ?? 0
  const internalContainer = ({ id, backpack }: GearItem) => backpack || /^(bag-of-holding|portable-hole|sack|pouch|bag)$/.test(id)
  const storageCapacity = new Map<string, number>()
  for (const line of sortedLines) {
    if (!internalContainer(line.item)) continue
    for (let copy = 1; copy <= Math.min(line.quantity, 999); copy++) {
      const slots = relicHolding(line, copy)
      if (slots) storageCapacity.set(instanceKey(line, copy), slots)
    }
  }
  const carryingBonus = Math.max(0, ...equippedInstances.map(({ line, copy }) =>
    internalContainer(line.item) ? 0 : powerValue(line, 'holding', copy)))
  const backpackSlots = wornBackpack ? inventoryRules.backpackPrintedCapacity : 0
  const capacity = capacityBase === null ? null : capacityBase + slotBonus + backpackSlots + carryingBonus
  if (capacity !== null && total > capacity) issue('equipamento', 'capacity', 'Alivie o inventário para respeitar o limite de espaços.', 'error')
  const armor = wornArmor?.item.armor
  const goldArmor = wornArmor?.metal?.id === 'gold' && armor
    ? { item: wornArmor.key, copy: wornArmorCopy, remaining: Math.max(0, armor.rating - (equipmentState.get(instanceKey(wornArmor, wornArmorCopy))?.armorWear ?? 0)) } : undefined
  const curse = Math.max(bestPower('vulnerability-curse'), ...boundRelics.flatMap(({ item, copy }) =>
    lines.get(item)?.item.id === 'armor-of-vulnerability' ? [equipmentState.get(item + '-' + copy)?.curseRank ?? 0] : []))
  const robeArmor = !armor && accessories.get('body')?.line.item.id === 'robe-of-the-archmagi' && hasBound('robe-of-the-archmagi') ? 2 : 0
  const armorParts = { equipped: goldArmor?.remaining ?? armor?.rating ?? robeArmor, metal: wornArmor?.metal?.armor ?? 0,
    ancestry: abilities.ancestry?.armorBonus ?? 0, relic: bestPower('armor-bonus'), curse }
  const armorRating = curse ? -curse : armorParts.equipped + armorParts.metal + armorParts.ancestry + armorParts.relic
  const armorPenalty = Math.max(0, (wornArmor?.equippedSlots ?? 0) - abilities.countPerk('skirmisher'))
  const restrained = armor && might === undefined && armor.might > 2 ? null : Boolean(armor && might !== undefined && might < armor.might)
  const akimbo = abilities.countPerk('akimbo-trigger') > 0 && equipped.length === 2
    && weaponSlots <= inventoryRules.equippedWeaponSlots
    && equipped.every(({ grip, line }) => grip === '1h' && line.item.weapon?.skills.includes('ranged'))
  const raging = !incapacitated && abilities.heroClass?.id === 'barbarian'
    && state.tracking?.conditions?.some(({ id }) => id === 'berserk')
  const rageBonus = raging ? Math.floor(abilities.level / 4) : undefined
  const rageDamageReduction = raging && (!armor || wornArmor?.item.id === 'light-armor' || wornArmor?.item.armorWeight === 'light') ? 1 : 0
  const indestructible = vanguard ? Math.floor(abilities.level / 4) : 0
  const weakness = Math.max(0, ...boundRelics.flatMap(({ item }) => lines.get(item)?.item.relicProperties
    ?.filter(({ id }) => id === 'weakness-curse').map(({ value }) => value) ?? []))
  const attacks = [
    ...(abilities.ancestry?.id === 'ratman' ? [describeAttack('filthy-bite', 'Mordida imunda',
      { ...unarmed, skills: ['brawl'], properties: [], damage: 4, die: true }, '1h', abilities, lines, Boolean(restrained))] : []),
    ...(hands < 2 ? [describeAttack('unarmed', 'Desarmado', unarmed, '1h', abilities, lines, Boolean(restrained))] : []),
    ...(organicMaul ? [describeAttack(organicMaulId, 'Marreta Orgânica', organicMaulProfile, '2h', abilities, lines,
      Boolean(restrained), undefined, false, indestructible, rageBonus)] : []),
    ...equipped.map(({ line, grip, copy }) => describeAttack(`${line.key}-${copy}`, line.item.name, line.item.weapon!, grip, abilities, lines,
      Boolean(restrained), line.metal, akimbo, indestructible, rageBonus,
      isRitualDagger(line, copy) ? ritualDagger : undefined, powerValue(line, 'weapon-bonus', copy))),
    // Cardistry: the deck held as Trinket also attacks.
    ...(cardistrySkill && heldFocus?.line.item.weapon && !used.has(`${heldFocus.line.key}-1`)
      ? [describeAttack(`${heldFocus.line.key}-1`, heldFocus.line.item.name, heldFocus.line.item.weapon, '1h', abilities, lines,
        Boolean(restrained), heldFocus.line.metal, false, 0, rageBonus, undefined,
        powerValue(heldFocus.line, 'weapon-bonus'))] : []),
  ]

  const throwableAttacks = incapacitated || flyingHarpy ? [] : [...lines.values()].flatMap(line => {
    const weapon = line.item.weapon
    if (!weapon?.properties.includes('thrown')) return []
    let unheld = 1
    while (used.has(line.key + '-' + unheld)) unheld++
    const grip = weaponGrips(line.item).find(grip => hands + (grip === '2h' ? 2 : 1) <= 2)
    return unheld > line.carried || !grip ? [] : [describeAttack(line.key + '-' + unheld, line.item.name, weapon, grip, abilities,
      lines, Boolean(restrained), line.metal, false, 0, rageBonus,
      isRitualDagger(line, unheld) ? ritualDagger : undefined, powerValue(line, 'weapon-bonus', unheld, true))]
  })

  const gunslinger = abilities.heroClass?.id === 'gunslinger'
  const deadeye = gunslinger ? Math.min(3, Math.max(0, state.tracking?.counters?.deadeye ?? 0)) : undefined
  const sharpshooter = abilities.countPerk('sharpshooter') > 0
    && state.tracking?.concentration?.includes('ability-sharpshooter')
  const badMedicineMargin = gunslinger && abilities.level >= 2 ? 11 - Math.floor((abilities.level + 2) / 4) : undefined
  const grit = gunslinger ? rankByFour(abilities.level) : 0
  const updateAttack = (attack: ReturnType<typeof describeAttack>) => {
    const ranged = attack.skills.some(({ id }) => id === 'ranged')
    const separator = attack.id.lastIndexOf('-')
    const line = separator < 0 ? undefined : lines.get(attack.id.slice(0, separator))
    const copy = Number(attack.id.slice(separator + 1))
    const weaponPower = (id: string) => line?.item.weapon && Number.isSafeInteger(copy)
      && copy > 0 && copy <= line.carried ? powerValue(line, id, copy, true) : 0
    const piercing = weaponPower('piercing')
    const anointed = weaponCoatings.get(attack.id)?.oil.id === 'oil-anointing'
    const silvered = !!anointed || weaponPower('smite') > 0
    const keen = weaponPower('ace-keen') > 0
      && attack.properties.some(({ id, active }) => id === 'keen' && active)
    const baseDamage = { ...attack.mechanics.damage, bonus: (attack.mechanics.damage.bonus ?? 0) - weakness + (ranged ? rangedBracers : 0) }
    const initial = potionAttackDamage({ ...baseDamage, ...(piercing && { armorIgnored: piercing }) }, state.tracking, ranged)
    const gold = initial.countdown ? equipmentState.get(attack.id)?.goldDie : undefined
    const damage = gold === 0 ? { ...initial, die: false, base: 0, steps: 0, countdown: false }
      : gold ? { ...initial, base: gold, steps: 0 } : initial
    const notes = [...attack.notes]
    if (piercing) notes.push({ id: 'piercing', pt: 'Ignora ' + piercing + ' de Armadura.', en: 'Ignores ' + piercing + ' Armor.' })
    if (silvered) notes.push(anointed ? { id: 'silver', pt: 'O óleo de unção deixa a arma Prateada.', en: 'Oil of Anointing makes the weapon Silvered.' }
      : { id: 'silver', pt: 'Castigo Sagrado deixa a arma Prateada.', en: 'Smite makes the weapon Silvered.' })
    const criticalParts = { ...attack.criticalParts, aceKeen: Number(keen),
      deadeye: ranged ? deadeye ?? 0 : 0, sharpshooter: Number(ranged && Boolean(sharpshooter)) }
    const crit = Math.max(1, attack.critic - criticalParts.aceKeen - criticalParts.deadeye - criticalParts.sharpshooter)
    const bonusDie = attack.properties.some(({ id, active }) => id === 'vicious' && active)
    const criticalDamage: DamageRoll | undefined = ranged && grit > 0 ? {
      ...damage,
      ...(bonusDie && (damage.die || damage.steps) && { count: (damage.count ?? 1) + 1 }),
      bonus: (damage.bonus ?? 0) + grit + Number(bonusDie && !damage.die && !damage.steps),
      exploding: true,
    } : undefined
    return { ...attack, damage: damageRollText(damage), mechanics: { ...attack.mechanics, damage }, notes, criticalParts,
      goldDie: initial.countdown ? gold ?? damageDie(initial).sides : undefined, piercing, critic: crit, criticalDamage, badMedicineMargin: ranged ? badMedicineMargin : undefined }
  }
  const hasShieldmaster = abilities.countPerk('shieldmaster') > 0 && attacks.some(({ properties }) =>
    properties.some(({ id, active }) => id === 'defense' && active))

  const metalConfirmations = [...lines.values()].flatMap(({ item, metal, key }) => metal && item.metal === 'table' && state.rulings[`metal-${key}`] === 'confirmed' ? [{
    id: key, pt: `A mesa confirmou a variante de ${item.name} em ${metal.name.toLocaleLowerCase('pt-BR')}.`,
    en: `The GM confirmed the ${metal.original.toLowerCase()} variant of ${item.original}.`,
  }] : [])
  return {
    pack, balance, lines: sortedLines, inventoryLines, customItems,
    capacity, capacityBase, slotBonus, capacityParts: { packMuleSlots, classSlots, ancestrySlots, backpackSlots, carryingBonus }, armorParts,
    occupied: unknownOccupancy ? null : total, wornArmor, wornArmorCopy, wornBackpack, wornClothing,
    rushBlockedByLoad: capacity !== null && !unknownOccupancy && total >= capacity,
    returningWeapons, relicEffects, enchantments, storageCapacity, goldArmor, relicProtection, relicSpeed, relicMinSpeed, relicClimb, relicFly, bootsInFlight, flyingHarpy, relicDarksight, relicMinHp, relicSpellDamage, armorRating, armorPenalty, rageDamageReduction, restrained, hands, weaponSlots, equipped, organicMaul, deadeye, hasShieldmaster,
    attacks: attacks.map(updateAttack), throwableAttacks: throwableAttacks.map(updateAttack),
    heldFocus, heldInstrument, instrumentOptions, heldLights,lightOptions, ritualDagger, boundRelics, relicBondCount, coating, weaponCoatings, castingEquipment, metalConfirmations,
  }
}

function describeAttack(id: string, name: string, profile: WeaponProfile, grip: '1h' | '2h', abilities: Abilities, lines: Map<string, Line>,
  restrained: boolean, metal?: Metal, akimbo = false, indestructible = 0, rageBonus?: number,
  ritualDagger?: { item: GearItem; bound: boolean }, relicDamage = 0) {
  const craft = abilities.countPerk('deft-hands') > 0 && profile.skills.includes('finesse')
  const attackSkills: readonly Skill[] = craft ? [...profile.skills, 'craft'] : profile.skills
  const trained = attackSkills.some((id) => abilities.trainings.has(id))
  const brawl = profile.skills.includes('brawl')
  const properties = new Set<WeaponProperty>(profile.properties)
  if (brawl && abilities.heroClass?.id === 'pugilist') properties.add('vicious')
  const active = [...properties].filter((id) => trained || id === 'thrown')
  const defenseWeapon = properties.has('defense')
  const wall = defenseWeapon && abilities.heroClass?.id === 'vanguard' ? Math.floor((abilities.level + 2) / 4) : 0
  const steps = Number(profile.grip === 'versatile' && grip === '2h')
    + Number(profile.skills.includes('ranged') && abilities.countPerk('marksmanship') > 0) + (metal?.dieSteps ?? 0) + wall
    + Number(rageBonus !== undefined)
  const potency = alchemyDamage[id.replace(/-\d+$/, '')] && !alchemyDamage[id.replace(/-\d+$/, '')]?.trigger
    ? potencyBonus(abilities.heroClass?.id, abilities.level) : 0
  const bonus = (metal?.damage ?? 0) + (defenseWeapon ? indestructible : 0) + potency + relicDamage
  const titleHolder = brawl && abilities.heroClass?.id === 'pugilist' && abilities.level >= 6
  const base = titleHolder ? abilities.level >= 10 ? 8 : 6 : profile.damage
  const die = titleHolder || profile.die
  const holyDiver = abilities.heroClass?.id === 'revelator' && abilities.level >= 10
  const normal: DamageRoll = { base, die, steps, bonus, exploding: titleHolder || !!rageBonus || potency > 0, countdown: metal?.countdown,
    ...(titleHolder && { explosionFrom: damageDie({ base, steps }).sides - 1 }),
    ...(rageBonus && { bonusPerDie: rageBonus }) }
  const alternative: DamageRoll | undefined = brawl && abilities.countPerk('dusted-knuckle')
    ? { ...normal, base: 4, die: true, bonus: (metal?.damage ?? 0) + relicDamage, explosionFrom: undefined, exploding: true } : undefined
  const ammo = profile.ammo ? [...lines.values()].filter(({ item, carried }) => carried > 0 && item.ammunition?.kind === profile.ammo) : undefined
  const notes: { id: string; pt: string; en: string }[] = []
  if (id === 'filthy-bite') notes.push({ id, pt: 'Ao causar dano, pode deixar o alvo Enjoado (Cd4) uma vez por Turno.', en: 'On damage, you may make the target Sickened (Cd4) once per Turn.' })
  if (relicDamage) notes.push({ id: 'weapon-bonus', pt: `Relíquia · +${relicDamage} de dano.`, en: `Relic · +${relicDamage} damage.` })
  if (titleHolder) {
    const { sides } = damageDie(normal)
    notes.push({ id: 'title-holder', pt: `Campeão: os dados explodem com ${sides - 1} ou ${sides}.`,
      en: `Title Holder: damage dice explode on ${sides - 1} or ${sides}.` })
  }
  const ranged = profile.skills.includes('ranged')
  const closeHindered = ranged && !akimbo
  if (closeHindered) notes.push({ id: 'close-ranged', pt: 'Testes de Pontaria contra alvos em alcance Imediato têm Desvantagem.', en: 'Ranged Checks against Close Targets are Hindered.' })
  if (ranged && akimbo) notes.push({ id: 'akimbo-trigger', pt: `${perkTitles['akimbo-trigger']}: o alcance Imediato deixa de impor Desvantagem aos seus testes de Pontaria.`, en: 'Akimbo Trigger: Close Targets no longer impose Hinder on your Ranged attacks.' })
  if (restrained) notes.push({ id: 'restrained', pt: 'Contido: seus ataques têm Desvantagem. Consulte as condições iniciais.', en: 'Restrained: your attacks are Hindered. Check your starting conditions.' })
  if (profile.ammo && !ammo?.length) notes.push({ id: 'no-ammunition', pt: 'Obtenha munição apropriada antes de usar esta arma.', en: 'Obtain suitable ammunition before using this weapon.' })
  if (metal?.description) notes.push({ id: metal.id, pt: metal.description, en: metalsEn[metal.id] })
  if (holyDiver && id !== 'unarmed' && metal?.id !== 'silver') notes.push({ id: 'blessed-weapon', pt: 'Bênção · a arma conta como prateada.',
    en: 'Bless · the weapon counts as Silvered.' })
  if (abilities.countPerk('knife-juggler') && profile.grip === '1h' && active.includes('thrown')) notes.push({ id: 'knife-juggler', pt: `${perkTitles['knife-juggler']}: arremessar esta arma a alcance Distante não causa Desvantagem por distância.`, en: 'Knife Juggler: throwing this weapon out to Far is not Hindered by range.' })
  const maximumRange = profile.range === 'far' ? null : rangeLimits[profile.range] * (active.includes('long') ? 2 : 1)
  const criticalParts = { keen: Number(active.includes('keen')),
    valor: valorReduction(abilities.heroClass?.id, abilities.level) }
  return {
    id, name: ritualDagger?.item.name ?? name, ...(ritualDagger && { ritualDagger: { bound: ritualDagger.bound } }),
    damage: damageRollText(normal), alternativeDamage: alternative ? damageRollText(alternative) : null,
    mechanics: { damage: normal, alternative, explosionFrom: titleHolder ? damageDie(normal).sides - 1 : undefined,
      ammunition: ammo?.map(({ item, carried }) => ({ item, carried })),
    },
    range: rangeNames[profile.range], rangeDoubled: active.includes('long'), grip: id === 'filthy-bite' ? null : gripNames[grip],
    rangeFeet: maximumRange, closeHindered,
    critic: 20 - criticalParts.keen - criticalParts.valor, criticalParts,
    criticEffect: attackCrit.pt,
    properties: [...properties].map((id) => ({ id, ...weaponProperties[id], active: active.includes(id) })),
    skills: attackSkills.map((id) => ({ id, name: skills[id].name, trained: abilities.trainings.has(id),
      difficulty: check(abilities.attributes[skills[id].stat], abilities.trainings.has(id)) })),
    ammunition: ammo?.map(({ item, carried }) => ({ name: item.name, quantity: carried, unlimitedTracking: item.ammunition?.container })),
    notes,
  }
}

export type GearAttack = ReturnType<typeof deriveGear>['attacks'][number]

export function baseMovement(dexterity: number | undefined) {
  if (dexterity === undefined) return null
  return dexterity < 4 ? 25 : dexterity < 6 ? 30 : 35
}
