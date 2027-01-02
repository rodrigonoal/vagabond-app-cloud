import { hasActiveHarpyFlight } from './concentration'
import type { Decisions } from './choices'
import { printedDamageRoll } from './attack-dice'
import { handLoadout } from './gear-actions'
import type {HeldLight} from './light-items'
import {isPortableLight} from './light-items'
import { spellById } from './abilities'
import type { Character } from './character'
import { isMusicalInstrument, itemById, leagueEnchantedId, preferredAttackSkill } from './gear'
import { alchemyDamage } from '@vagabond/rulebook/alchemy-effects'

import type { GmDruidDamageType } from './gm-druid'
import type { GmCondition, GmMovementMode } from './gm-table'
import { currentResources } from './sheet-tracking'
import type { SheetTracking } from './sheet-tracking'
import { trackedStatistics } from './tracked-statistics'
import { englishSkills } from '@vagabond/rulebook/locale'
import { traitText } from '@vagabond/rulebook/draconic'
import type { DraconicElement } from '@vagabond/rulebook/draconic'
import { situationalSaveReminders } from './save-reminders'
import { holyDiverSaves } from './class-modifiers'

import { gmDamageType, weaponMagic, type WeaponMagic } from './weapon-magic'
export { gmSpellDamageType } from './weapon-magic'

// Snapshots include both display names, even on desks saved before damage type suggestions.
// These are editable defaults. An explicit type from the action or spell takes precedence.
const weaponDefaults: Partial<Record<GmDruidDamageType, string[]>> = {
  slash: ['battleaxe', 'greataxe', 'greatsword', 'handaxe', 'longsword', 'poleblade', 'shortsword',
    'chain-whip', 'leather-whip', 'league-halberd', 'league-longsword-plus-one', 'dyrnwyn', 'luck-blade',
    'moonlit-blade', 'skyhowel', 'voidedge', 'vorpal-blade', 'playing-cards', 'marked-cards', 'tarot-cards', 'deck-of-many-things'],
  pierce: ['arbalest', 'crossbow', 'light-crossbow', 'dagger', 'handgun', 'javelin', 'katar', 'lance', 'longbow',
    'morningstar', 'pike', 'rapier', 'rifle', 'spiked-shield', 'shortbow', 'shotgun', 'sawn-off-shotgun', 'spear',
    'league-hand-crossbow', 'black-wing', 'blink-dagger', 'standard-of-the-herald', 'tally-ho'],
  blunt: ['glass-bottle', 'caestus', 'club', 'flail', 'greatclub', 'light-hammer', 'lucerne', 'mace', 'maul',
    'shield', 'greatshield', 'sling', 'staff', 'warhammer', 'loyalty-shield', 'magistaff', 'sunder',
    'dwarfblind-stone', 'thunderstone', 'tanglefoot-bag'],
  magic: ['holy-water'],
}
const byAttackName = new Map<string, GmDruidDamageType>()
function addNames(type: GmDruidDamageType, ...names: string[]) {
  for (const name of names) byAttackName.set(name.toLowerCase(), type)
}
for (const type of Object.keys(weaponDefaults) as GmDruidDamageType[]) {
  for (const id of weaponDefaults[type]!) {
    for (const key of [id, leagueEnchantedId(id)]) {
      const item = itemById.get(key)
      if (item) addNames(type, item.original, item.name)
    }
  }
}
for (const [id, damage] of Object.entries(alchemyDamage)) {
  const item = itemById.get(id)
  if (item && damage?.type && !damage.trigger) addNames(gmDamageType[damage.type], item.original, item.name)
}
for (const spell of spellById.values()) {
  if (spell.damageBase) addNames(gmDamageType[spell.damageBase], spell.original, spell.name)
}
addNames('blunt', 'Unarmed', 'Desarmado', 'Marreta Orgânica', 'Organic Maul', 'Caestus', 'Hoof', 'Hooves',
  'Stomp', 'Slam', 'Pancada', 'Trample', 'Fist', 'Headbutt', 'Rock', 'Buckler', 'Tail', 'Tentacle', 'Constrict')
addNames('pierce', 'Bite', 'Mordida', 'Sting', 'Stinger', 'Tusk', 'Horn', 'Horns', 'Beak', 'Fang', 'Trident',
  'Light Crossbow', 'Dagger Throw', 'Drain', 'Latch', 'Spike', 'Tail Spike', 'Chomp', 'Gore', 'Talon', 'Snakebite')
addNames('slash', 'Sword', 'Espada', 'Axe', 'Machado', 'Slash', 'Claw', 'Claws', 'Garra', 'Cutlass', 'Scythe', 'Colossal Sword')
addNames('fire', 'Fireball', 'Firebolt', 'Flame', 'Holy Flame', 'Flare', 'Hellfire', 'Fire Breath', 'Hurl Fire', 'Magma Jet')
addNames('cold', 'Blizzard', 'Ice Knife', 'Frost Breath', 'Cone of Cold', 'Chill Touch', 'Bola de gelo')
addNames('shock', 'Lightning Bolt', 'Shock', 'Choque', 'Life Zap')
addNames('acid', 'Acid Spit', 'Spit Acid', 'Acid Spray')
addNames('poison', 'Noxious Gas', 'Caustic Venom')
addNames('magic', 'Mind Blast', 'Necrotic Blast', 'Death Ray', 'Life Drain', 'Energy Drain')

export function gmAttackDamageType(names: readonly [string, string]) {
  for (const name of [names[1], names[0]]) {
    const type = byAttackName.get(name.replace(/^\(\+\d+\)\s*/, '').split(' · ')[0].trim().toLowerCase())
    if (type) return type
  }
}

type GmCastCheck = { names: [string, string]; difficulty: number }
type GmCombatRule = { id?: string; names: [string, string]; text: [string, string] }

export type GmHeroCombat = {
  brawl?: number
  sprite?: Character['sprite']
  classId?: string
  sneakDice?: number
  hunter?: true
  hexTarget?: string
  might?: number
  studiedDice?: number
  breathPrepared?: boolean
  castCheck?: GmCastCheck
  castMax?: number; spellBonus?: number; instrument?: boolean; handsReady?: boolean
  weaponMagic?: WeaponMagic[]
  released?: string[]
  attacks: { sneak?: true; markBenefit?: true; bite?: true; weapon?: string; names: [string, string]; range: number | null; thrown?: true; cleave?: true; cone?: true; grapple?: true; ranged?: boolean; damage: string; restingDamage?: string;
    defense?: number; crit?: number; difficulty?: number; piercing?: number; metal?: string; relic?: boolean; bonus?: number; notes?: [string, string][] }[]
  spells: string[]
  spellCasting?: { id: string; checks: { names: [string, string]; difficulty: number | null; discount?: number }[];
    deliveryDiscount?: number; temporary?: boolean }[]
  heldLights?: HeldLight[]
  equipment?: { names: [string, string]; quantity: number; key?: string; carried?: number }[]
  loadout?: Partial<Record<'left' | 'right' | 'armor' | 'backpack' | 'clothing', string>>
  perks: string[]
  traits?: GmCombatRule[]
  features?: GmCombatRule[]
  modes: GmMovementMode[]
  luck: number | null
  fatigue: number
  size?: number
  baseSpeed?: number
  rushBlockedByLoad?: boolean
  immunities?: readonly GmCondition[]
  damageImmunities?: GmDruidDamageType[]
  halfDamageType?: DraconicElement
  rageReduction?: 1
  damageReduction?: { amount: number } & ({ type: GmDruidDamageType; spellId?: never } | { spellId: string; type?: never })
  ignoresReflexHinder?: boolean
  reflexCrit?: number
  saveNotes?: [string, string][]
  modifiers: { kind: string; amount: number; note: string }[]
}

export function gmCombatGear(gear: Character['gear'], includeKeys = false) {
  const attacks: GmHeroCombat['attacks'] = gear.attacks.map(({ id, name, rangeFeet, properties, damage, skills, critic, notes, mechanics }) => {
    const equipment = gear.equipped.find(({ line, copy }) => `${line.key}-${copy}` === id)
    const names: [string, string] = [name, equipment?.line.item.original ?? (id === 'unarmed' ? 'Unarmed' : id === 'filthy-bite' ? 'Filthy Bite' : name)]
    return { ...(id === "filthy-bite" && {bite:true as const}), ...(includeKeys && equipment && {weapon:id}), names, range: rangeFeet, difficulty: preferredAttackSkill(skills)?.difficulty ?? undefined,
      piercing: mechanics.damage.armorIgnored, metal: notes.some(n => n.id === 'silver' || n.id === 'blessed-weapon') ? 'silver' : equipment?.line.metal?.id,
      relic: !!equipment?.line.item.relic || notes.some(n=>n.id==='weapon-bonus'), bonus: printedDamageRoll(damage)?.bonus,
      ...(properties.some(({ id, active }) => id === 'cleave' && active) && { cleave: true as const }),
      ...(properties.some(({id,active}) => id === 'grapple' && active) && { grapple:true as const }),
      thrown: properties.some(({ id, active }) => id === 'thrown' && active) ? true as const : undefined,
      ...(id !== 'unarmed' && (skills.some(skill => skill.id === 'finesse' || skill.id === 'ranged') || properties.some(prop => prop.active && prop.id === 'keen')) && {sneak:true as const}),
      ...(properties.some(prop => prop.active && (prop.id === 'keen' || prop.id === 'vicious')) && {markBenefit:true as const}),
      ranged: skills.some(({ id }) => id === 'ranged'), damage, crit: critic, notes: notes.map(({ pt, en }) => [pt, en]),
      defense: properties.some(({ id, active }) => id === 'defense' && active) ? preferredAttackSkill(skills)?.difficulty ?? undefined : undefined }
  })
  const equipment: NonNullable<GmHeroCombat['equipment']> = gear.lines.filter(({ quantity }) => quantity > 0)
    .map(({ item, metal, quantity, key, carried }) => ({
      ...(includeKeys && { key, carried }),
      names: metal ? [`${item.name} · ${metal.name}`, `${item.original} · ${metal.original}`] : [item.name, item.original],
      quantity,
    }))
  const heldLights:HeldLight[]=gear.heldLights.flatMap(({hand,line})=>isPortableLight(line.item.id)?[{id:line.item.id,slot:hand}]:[])
  for(const {line,copy} of gear.equipped){
    if(line.item.id==='moonlit-blade')heldLights.push({id:'moonlit-blade',slot:'gear'})
    if(gear.weaponCoatings.get(line.key+'-'+copy)?.oil.id==='oil-bladefire')heldLights.push({id:'oil-bladefire',slot:'gear'})
  }
  return { attacks, equipment, heldLights }
}

export function gmReflexCrit(sheet: Character) {
  return sheet.heroClass?.id === 'jester' && sheet.level >= 2 ? 20 - Math.ceil(sheet.level / 4) : undefined
}

export function gmHeroCombat(sheet: Character, tracking?: SheetTracking, includeKeys = false): GmHeroCombat {
  const { luck } = currentResources(sheet, tracking)
  const casting = sheet.skillList.find(({ id }) => id === sheet.castingSkill)
  const castCheck: GmHeroCombat['castCheck'] = casting?.difficulty == null ? undefined : {
    names: [casting.name, englishSkills[casting.id]], difficulty: casting.difficulty,
  }
  const { attacks, equipment, heldLights } = gmCombatGear(sheet.gear, includeKeys)
  if (sheet.natural) attacks.push({ names: [sheet.natural.name, 'Breath Attack'], range: 15, damage: '2d6!', cone: true })
  const modes: GmMovementMode[] = []
  if (hasActiveHarpyFlight(sheet, tracking?.concentration) || sheet.gear.bootsInFlight) modes.push('fly')
  if (sheet.modes.some(({ name }) => name === 'Escalada')) modes.push('climb')
  if (sheet.modes.some(({ name }) => name === 'Natação')) modes.push('swim')
  const reduction = sheet.damageReduction
  const damageReduction = reduction && { type: gmDamageType[reduction.damage], amount: reduction.amount }
  const spellCasting: GmHeroCombat['spellCasting'] = sheet.spells.map(({ entry, casts, ancestryDeliveryDiscount, temporary }) => ({
    id: entry.id,
    checks: casts.map(({ id, name, difficulty, discount }) => ({ names: [name, englishSkills[id]], difficulty, discount })),
    deliveryDiscount: ancestryDeliveryDiscount,
    temporary,
  }))
  const rules = (entries: Character['traits']): GmCombatRule[] => entries.map((entry) => ({
    id: entry.id,
    names: [entry.name, entry.original],
    text: [traitText(entry, sheet.draconicElement, false), traitText(entry, sheet.draconicElement, true)],
  }))
  const saveNotes: [string, string][] = sheet.saveConditions.map(({ pt, en }) => [pt, en])
  if (sheet.features.some(({ id }) => id === 'revelator-holy-diver')) saveNotes.push([holyDiverSaves.bless.pt, holyDiverSaves.bless.en])
  for (const { entry, text } of situationalSaveReminders(sheet)) {
    saveNotes.push([`${entry.name} · ${text[0]}`, `${entry.original} · ${text[1]}`])
  }
  const focus = sheet.gear.castingEquipment?.focus?.item
  const magic = weaponMagic(sheet,tracking)
  return { might: sheet.attributes.might, studiedDice: tracking?.counters?.study ?? 0,
    ...(sheet.heroClass?.id === 'witch' && tracking?.hex?.effects.length && { hexTarget: tracking.hex.target }),
    ...(sheet.natural && {breathPrepared: !!tracking?.counters?.['dragon-breath']}),
    ...(magic.length&&{weaponMagic:magic}), castMax: trackedStatistics(sheet, tracking).castMax ?? undefined,
    spellBonus: sheet.gear.relicSpellDamage, instrument: !!focus && isMusicalInstrument(focus),
    handsReady: sheet.gear.castingEquipment?.ready !== false, sprite: sheet.sprite, classId: sheet.heroClass?.id, castCheck, spellCasting, attacks, equipment, ...(heldLights.length&&{heldLights}), modes, luck, fatigue: Math.min(5, tracking?.fatigue ?? 0),
    ...(sheet.countPerk('bully') && { brawl: sheet.skillList.find(s => s.id === 'brawl')?.difficulty ?? undefined }),
    size: sheet.ancestry ? sheet.ancestry.size === 'Pequeno' ? 0 : 1 : undefined, baseSpeed: sheet.speedBase ?? undefined, rushBlockedByLoad: sheet.gear.rushBlockedByLoad,
    immunities: sheet.immunities, damageReduction, halfDamageType: sheet.draconicElement || undefined,
    ...(sheet.gear.rageDamageReduction && { rageReduction: 1 as const }),
    ...(sheet.damageImmunities.length && { damageImmunities: sheet.damageImmunities.map((damage) => gmDamageType[damage]) }),
    ignoresReflexHinder: sheet.traits.some(({ id }) => id === 'nimble'),
    reflexCrit: gmReflexCrit(sheet),
    ...(sheet.sneakAttackDice && {sneakDice:sheet.sneakAttackDice}),
    ...(sheet.features.some(feature => feature.id === 'hunters-mark') && {hunter:true as const}),
    saveNotes, traits: rules(sheet.traits), features: rules(sheet.features),
    spells: sheet.spells.map(({ entry }) => entry.id), perks: sheet.perks.map(({ entry }) => entry.id),
    modifiers: (tracking?.modifiers ?? []).slice(0, 100).map(({ kind, amount, note }) => ({
      kind, amount: Math.max(-10000, Math.min(10000, amount)), note: note.slice(0, 8000),
    })) }
}

export function gmSharedSheetContext(sheet: Character, tracking?: SheetTracking, choices?: Decisions) {
  const effective = trackedStatistics(sheet, tracking)
  const conditions = [...new Set<GmCondition>([
    ...sheet.conditions.map(() => 'restrained' as const), ...tracking?.conditions?.map(({ id }) => id) ?? [],
  ])]
  const combat = gmHeroCombat(sheet, tracking, !!choices)
  if (choices) {
    // Share resolved equipment only. The table never stores the original decisions or private notes.
    const { left, right } = handLoadout(choices, sheet.gear)
    combat.loadout = { left: left?.id, right: right?.id, armor: sheet.gear.wornArmor?.key,
      clothing: sheet.gear.wornClothing?.key, backpack: sheet.gear.wornBackpack?.key }
  }
  return { effective, conditions, combat }
}
