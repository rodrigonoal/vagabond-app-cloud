import { winterProfiles, winterById } from './gm-titio'
import { creatureProfiles } from './creature-profiles'
import { creatureActions } from './creature-actions'
import type { CreatureProfile } from './creature-profiles'
import profileFacts from './gm-reference-profile-facts.json' with { type: 'json' }
import profileExtensions from './gm-reference-profile-extensions.json' with { type: 'json' }
import { gmProfilesPt } from './gm-reference-profile-pt'
import { creatureDescriptions } from './creature-descriptions'

type ProfileBase = Omit<CreatureProfile, 'stats' | 'hp' | 'hd'> & { hp: number | string | null; hd: number | null; source?: 'icemark' | 'titio' }
type SourceFacts = { threat: string; stats: Record<string, string>; actions: string[]; description?: string }
const facts: Record<string, SourceFacts> = profileFacts
const extensions: Record<string, Omit<ProfileBase, 'id'>> = profileExtensions as Record<string, Omit<ProfileBase, 'id'>>

export const creatureDamage = [
  ['Acid', 'Ácido'], ['Blunt', 'Contusão'], ['Cold', 'Frio'], ['Fire', 'Fogo'], ['Magic', 'Magia'], ['Physical', 'Físico'],
  ['Pierce', 'Perfuração'], ['Poison', 'Veneno'], ['Shock', 'Choque'], ['Slash', 'Corte'],
] as const
export const creatureMovement = [
  ['Climb', 'Escalar'], ['Cling', 'Aderir'], ['Fly', 'Voar'], ['Glide', 'Planar'], ['Phase', 'Movimento em Fase'], ['Swim', 'Nadar'],
] as const
const movementPatterns = creatureMovement.map(([id]) => ({ id, pattern: new RegExp(`\\b${id}\\b`, 'i') }))
const damagePatterns = creatureDamage.map(([id]) => ({
  id, pattern: new RegExp(`\\b${id} (?:damage|dmg)\\b|\\b(?:damage|dmg) (?:is|of type) ${id}\\b`, 'i'),
}))
export const creatureZones: Record<string, string> = { Frontline: 'Vanguarda', Midline: 'Linha Intermediária', Backline: 'Retaguarda' }
export const creatureStatNames: Record<string, string> = {
  HD: 'Dados de Vida', HP: 'Pontos de Vida', Speed: 'Velocidade', Zone: 'Zona', Morale: 'Moral', '# Appearing': 'Quantidade encontrada', Senses: 'Sentidos',
  Armor: 'Armadura', Fortified: 'Fortificado', Immune: 'Imunidades', Weak: 'Fraquezas', 'Status Immunities': 'Imunidades a Estados', Resistant: 'Resistências',
}
const recognizedTypes = /\b(?:Artificial|Beast|Cryptid|Fae|Humanlike|Outer|Primordial|Undead|Beyonder|Divine|Djinn|Hellspawn|Plant|Shapechanger|Slime|Wyrm)\b/g
const values = (value: string | number | null | undefined) => String(value ?? '').split('/').flatMap((part) => {
  const parsed = Number.parseFloat(part)
  return Number.isFinite(parsed) ? [parsed] : []
})
const sourceLinks: Record<string, string[]> = {
  dungeonheart: ['dungeonheart-invocacao'], 'flail-snail': ['concha-refletora'], tarrasque: ['carapaca-refletora'],
  'sphinx-archon': ['esfinge-distorcao'], 'grim-reaper': ['baralho-muitas-coisas'], angel: ['anjo-dominador'], ogler: ['ogler-raios'], lich: ['lich-dominador'],
}

const profiles: ProfileBase[] = [...creatureProfiles, ...winterProfiles, ...Object.entries(extensions).map(([id, entry]) => ({ ...entry, id }))]
const allGmReferenceProfiles = profiles.map((profile) => {
  const winter = winterById.get(profile.id)
  const source = winter ?? facts[profile.id]
  const { stats, threat, actions, description } = source
  const moves = movementPatterns.filter(({ pattern }) => pattern.test(stats.Speed ?? '')).map(({ id }) => id)
  const endOfActions = actions.indexOf('ABILITIES')
  const attacks = endOfActions === -1 ? actions : actions.slice(0, endOfActions)
  const damage = damagePatterns.filter(({ pattern }) => attacks.some((line) => pattern.test(line))).map(({ id }) => id)
  const existing = creatureActions[profile.id]
  const translation = winter?.translation ?? gmProfilesPt[profile.id] ?? (profile.beast ? [...profile.beast.actions, ...profile.beast.abilities].map(({ pt }) => pt)
    : [...existing?.actions ?? [], ...existing?.abilities ?? []].map(({ pt }) => `${pt.name}: ${pt.text}`))

  return { ...profile, adventure:winter?.entry, stats, threat, description, overview: creatureDescriptions[profile.id], actions, translation, moves, damage,
    types: [...profile.type.matchAll(recognizedTypes)].map(([type]) => type),
    boss: profile.id === 'dungeonheart',
    links: sourceLinks[profile.id] ?? [],
    numbers: { hd: values(stats.HD?.split(' ')[0] ?? profile.hd), hp: values(profile.hp), threat: values(threat), armor: values(stats.Armor), morale: values(stats.Morale) },
  }
})

export const gmReferenceProfiles = allGmReferenceProfiles.filter(profile => !profile.source)
export const gmTitioProfiles = allGmReferenceProfiles.filter(profile => profile.source === 'titio')
export const gmIcemarkProfiles = allGmReferenceProfiles.filter(profile => profile.source === 'icemark')
export type GmReferenceProfile = typeof allGmReferenceProfiles[number]
export type GmProfileNumber = keyof GmReferenceProfile['numbers']
export const gmReferenceProfileById = new Map(allGmReferenceProfiles.map((profile) => [profile.id, profile]))
