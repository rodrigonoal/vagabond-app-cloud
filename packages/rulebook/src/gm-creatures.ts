import { creatureProfiles } from './creature-profiles'
import type { CreatureProfile } from './creature-profiles'
import { gmTitioProfiles, gmIcemarkProfiles, gmReferenceProfiles } from './gm-reference-profiles'
import actionData from './gm-creature-actions.json' with { type: 'json' }

// Alpha 4 bestiary. These rows index action names, types and damage where printed directly,
// along with Morale. The source page carries the full action and ability descriptions.
type Action = [name: string, type: string, damage: string]
const actions = actionData as unknown as Record<string, [morale: number | null, actions: Action[]]>
type GmCreature = CreatureProfile & {
  morale: number | null; armor: number | null; attacks: Action[]
  source?: 'icemark' | 'titio'; fortified?: number
  referenceText?: { pt: string[]; en: string[] }
}
export type GmEncounterCreature = GmCreature | (Omit<GmCreature, 'hd' | 'hp'> & {
  hd: null; hp: null; hpRule: 'half-summoner'
})
const libraryIds = new Set(creatureProfiles.map(({ id }) => id))
const parsedNumber = (text: string | undefined) => {
  const parsed = Number.parseInt(text ?? '', 10)
  return Number.isFinite(parsed) ? parsed : null
}

export const gmCreatures: GmCreature[] = creatureProfiles.map((profile) => {
  const [morale, attacks] = actions[profile.id]
  return { ...profile, morale, attacks, armor: parsedNumber(profile.stats.Armor) }
})
const titioCreatures: GmCreature[] = []
const icemarkCreatures: GmCreature[] = []
const variableCreatures: GmEncounterCreature[] = []
for (const { id, name, original, page, size, type, hd, hp, stats, source, translation, actions: printed } of [...gmReferenceProfiles, ...gmIcemarkProfiles, ...gmTitioProfiles]) {
  if (libraryIds.has(id)) continue
  const en: string[] = []
  for (const line of printed) {
    if (['ACTIONS', 'ABILITIES', 'VARIANTS'].includes(line)) continue
    if (line.includes(':') || !en.length) en.push(line)
    else en[en.length - 1] += ' ' + line
  }
  const profile = { id, name, original, page, size, type, stats, source,
    armor: parsedNumber(stats.Armor), morale: parsedNumber(stats.Morale), fortified: parsedNumber(stats.Fortified) ?? undefined, attacks: [],
    referenceText: { pt: translation.length ? translation : en, en: source==='titio'?translation:en } }
  if (id === 'grim-reaper') variableCreatures.push({ ...profile, hd: null, hp: null, hpRule: 'half-summoner' })
  else if (hd !== null && typeof hp === 'number' && Number.isInteger(hp) && hp > 0) {
    const catalog = source === 'titio' ? titioCreatures : source === 'icemark' ? icemarkCreatures : gmCreatures
    catalog.push({ ...profile, hd, hp })
  }
}
export const gmCreatureById = new Map([...gmCreatures, ...icemarkCreatures, ...titioCreatures].map((entry) => [entry.id, entry]))
export const gmEncounterCreatures: GmEncounterCreature[] = [...gmCreatures, ...variableCreatures, ...icemarkCreatures, ...titioCreatures]
export const gmEncounterCreatureById = new Map(gmEncounterCreatures.map((entry) => [entry.id, entry]))

export function creatureVariants(profile: GmCreature): { size: string; hp: number; morale: number | null }[]
export function creatureVariants(profile: GmEncounterCreature): { size: string; hp: number | null; morale: number | null }[]
export function creatureVariants(profile: GmEncounterCreature) {
  if (profile.hp === null) return [{ size: profile.size, hp: null, morale: profile.morale }]
  if (profile.beast?.size === '[Small/Medium]') {
    const hp = String(profile.hp).split('/').map(Number)
    const morale = profile.beast.stats.Morale?.split('/').map(Number)
    return [
      { size: 'Small', hp: hp[0], morale: morale?.[0] ?? profile.morale },
      { size: 'Medium', hp: hp[1], morale: morale?.[1] ?? profile.morale },
    ]
  }
  return [{ size: profile.size, hp: Number(profile.hp), morale: profile.morale }]
}

export function creatureEncounterHp(profile: GmEncounterCreature, variant: number, summonerHp?: number) {
  if (profile.hp !== null) return creatureVariants(profile)[variant]?.hp
  if (summonerHp !== undefined && Number.isSafeInteger(summonerHp) && summonerHp >= 2) return Math.floor(summonerHp / 2)
}

const actionTypes: Record<string, string> = {
  'Melee Attack': 'Armas Brancas', 'Ranged Attack': 'À distância', Attack: 'Ataque',
  Cast: 'Conjurar', Use: 'Usar', Rush: 'Correr', Ability: 'Habilidade',
  Action: 'Ação', Endure: 'Fortitude', Reflex: 'Reflexo', Will: 'Vontade',
}
export const actionType = (type: string, english: boolean) => english ? type : actionTypes[type] ?? type
