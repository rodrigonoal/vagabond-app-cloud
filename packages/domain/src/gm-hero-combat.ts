import { spellById } from './abilities'
import { hasCombatFlight } from './concentration'
import type { Character } from './character'
import { isMusicalInstrument, preferredAttackSkill } from './gear'
import type { DamageBase } from '@vagabond/rulebook/magic'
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

const gmDamageType: Record<DamageBase, GmDruidDamageType> = {
  Ácido: 'acid', Choque: 'shock', Contusão: 'blunt', Fogo: 'fire', Frio: 'cold', Magia: 'magic', Veneno: 'poison',
}

export function gmSpellDamageType(spellId: string | undefined) {
  const damage = spellId && spellById.get(spellId)?.damageBase
  return damage ? gmDamageType[damage] : undefined
}

type GmCastCheck = { names: [string, string]; difficulty: number }
type GmCombatRule = { names: [string, string]; text: [string, string] }

export type GmHeroCombat = {
  sprite?: Character['sprite']
  classId?: string
  castCheck?: GmCastCheck
  attacks: { names: [string, string]; range: number | null; thrown?: true; cone?: true; ranged?: boolean; damage: string;
    defense?: number; crit?: number; skill?: { names: [string, string]; difficulty: number | null }; notes?: [string, string][] }[]
  delivery?: { limit: number | null; resonant: boolean; ready: boolean }
  spells: string[]
  spellCasting?: { id: string; checks: { names: [string, string]; difficulty: number | null; discount?: number }[];
    deliveryDiscount?: number; temporary?: boolean }[]
  equipment?: { names: [string, string]; quantity: number }[]
  perks: string[]
  traits?: GmCombatRule[]
  features?: GmCombatRule[]
  modes: GmMovementMode[]
  luck: number | null
  fatigue: number
  size?: number
  rushBlockedByLoad?: boolean
  immunities?: readonly GmCondition[]
  damageImmunities?: GmDruidDamageType[]
  halfDamageType?: DraconicElement
  damageReduction?: { amount: number } & ({ type: GmDruidDamageType; spellId?: never } | { spellId: string; type?: never })
  ignoresReflexHinder?: boolean
  reflexCrit?: number
  saveNotes?: [string, string][]
  modifiers: { kind: string; amount: number; note: string }[]
}

export function gmHeroCombat(sheet: Character, tracking?: SheetTracking): GmHeroCombat {
  const { luck } = currentResources(sheet, tracking)
  const casting = sheet.skillList.find(({ id }) => id === sheet.castingSkill)
  const castCheck: GmHeroCombat['castCheck'] = casting?.difficulty == null ? undefined : {
    names: [casting.name, englishSkills[casting.id]], difficulty: casting.difficulty,
  }
  const attacks: GmHeroCombat['attacks'] = sheet.gear.attacks.map(({ id, name, rangeFeet, properties, damage, skills, critic, notes }) => {
    const equipment = sheet.gear.equipped.find(({ line, copy }) => `${line.key}-${copy}` === id)
    const names: [string, string] = [name, equipment?.line.item.original ?? (id === 'unarmed' ? 'Unarmed' : name)]
    const skill = preferredAttackSkill(skills)
    const check = skill && sheet.skillList.find(({ id }) => id === skill.id)
    return { names, range: rangeFeet, thrown: properties.some(({ id, active }) => id === 'thrown' && active) ? true as const : undefined,
      ranged: skills.some(({ id }) => id === 'ranged'), damage, crit: critic, notes: notes.map(({ pt, en }) => [pt, en]),
      ...(check && { skill: { names: [check.name, englishSkills[check.id]] as [string, string], difficulty: skill!.difficulty } }),
      defense: properties.some(({ id, active }) => id === 'defense' && active) ? skill?.difficulty ?? undefined : undefined }
  })
  if (sheet.natural) attacks.push({ names: [sheet.natural.name, 'Breath Attack'], range: 15, damage: '2d6!', cone: true })
  const equipment: NonNullable<GmHeroCombat['equipment']> = sheet.gear.lines.filter(({ quantity }) => quantity > 0)
    .map(({ item, metal, quantity }) => ({
      names: metal ? [`${item.name} · ${metal.name}`, `${item.original} · ${metal.original}`] : [item.name, item.original],
      quantity,
    }))
  const modes: GmMovementMode[] = []
  if (hasCombatFlight(sheet, tracking?.concentration)) modes.push('fly')
  if (sheet.gear.relicClimb || sheet.modes.some(({ name }) => name === 'Escalada')) modes.push('climb')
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
    names: [entry.name, entry.original],
    text: [traitText(entry, sheet.draconicElement, false), traitText(entry, sheet.draconicElement, true)],
  }))
  const saveNotes: [string, string][] = sheet.saveConditions.map(({ pt, en }) => [pt, en])
  if (sheet.features.some(({ id }) => id === 'revelator-holy-diver')) saveNotes.push([holyDiverSaves.bless.pt, holyDiverSaves.bless.en])
  for (const { entry, text } of situationalSaveReminders(sheet)) {
    saveNotes.push([`${entry.name} · ${text[0]}`, `${entry.original} · ${text[1]}`])
  }
  const focus = sheet.gear.castingEquipment?.focus?.item
  const delivery = { limit: trackedStatistics(sheet, tracking).castMax, ready: sheet.gear.castingEquipment?.ready !== false,
    resonant: !!focus && isMusicalInstrument(focus) && sheet.countPerk('harmonic-resonance') > 0 }
  return { sprite: sheet.sprite, classId: sheet.heroClass?.id, castCheck, spellCasting, attacks, equipment, modes, luck, delivery, fatigue: Math.min(5, tracking?.fatigue ?? 0),
    size: sheet.ancestry ? sheet.ancestry.size === 'Pequeno' ? 0 : 1 : undefined, rushBlockedByLoad: sheet.gear.rushBlockedByLoad,
    immunities: sheet.immunities, damageReduction, halfDamageType: sheet.draconicElement || undefined,
    ...(sheet.damageImmunities.length && { damageImmunities: sheet.damageImmunities.map((damage) => gmDamageType[damage]) }),
    ignoresReflexHinder: sheet.traits.some(({ id }) => id === 'nimble'),
    reflexCrit: sheet.heroClass?.id === 'jester' && sheet.level >= 2 ? 20 - Math.ceil(sheet.level / 4) : undefined,
    saveNotes, traits: rules(sheet.traits), features: rules(sheet.features),
    spells: sheet.spells.map(({ entry }) => entry.id), perks: sheet.perks.map(({ entry }) => entry.id),
    modifiers: (tracking?.modifiers ?? []).slice(0, 100).map(({ kind, amount, note }) => ({
      kind, amount: Math.max(-10000, Math.min(10000, amount)), note: note.slice(0, 8000),
    })) }
}

export function gmSharedSheetContext(sheet: Character, tracking?: SheetTracking) {
  const effective = trackedStatistics(sheet, tracking)
  const conditions = [...new Set<GmCondition>([
    ...sheet.conditions.map(() => 'restrained' as const), ...tracking?.conditions?.map(({ id }) => id) ?? [],
  ])]
  return { effective, conditions, combat: gmHeroCombat(sheet, tracking) }
}
