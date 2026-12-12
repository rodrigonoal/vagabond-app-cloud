import { creatureProfiles, eligibleCreature } from '@vagabond/rulebook/creature-profiles'
import type { Character } from './character'
import { eligibleBestiaryCreature } from './player-creatures'

export const summonFocus = 'ability-conjurer'
export const raiseSpell = 'raise'
export const beastSpell = 'beast'
export const explosiveZombie = 'zombie-boomer'
export const creatureNameLimit = 80
export const creatureNoteLimit = 240

export type PlayCreature = { profileId: string; name: string; hp: number; uses?: string }
type RaisedCreature = PlayCreature & { id: string; bodyId: string }
export type RaisedGroup = { id: string; sustained: boolean; creatures: RaisedCreature[] }
export type PlayCreatures = {
  homunculus?: PlayCreature
  companion?: PlayCreature
  familiar?: PlayCreature
  summon?: PlayCreature
  summonActive?: true
  reanimated?: PlayCreature
  raised?: RaisedGroup[]
  beasts?: RaisedGroup[]
}

export const playCreatureProfiles = new Map(creatureProfiles.flatMap((profile) =>
  String(profile.hp).split('/').flatMap((value, index, values) => {
    const hp = Number(value)
    if (!Number.isSafeInteger(hp) || hp <= 0) return []
    if (values.length === 1) return [[profile.id, { ...profile, hp }] as const]
    const size = ['Small', 'Medium'][index]
    if (profile.size !== '[Small/Medium]' || !size) return []
    const id = `${profile.id}-${size.toLowerCase()}`
    return [[id, { ...profile, id, size, hp, name: `${profile.name} (${index === 0 ? 'Pequeno' : 'Médio'})`,
      original: `${profile.original} (${size})` }] as const]
  })))

export const creaturePerks = { companion: 'animal-companion', familiar: 'familiar', summon: 'conjurer', reanimated: 'reanimator' } as const
export type CreatureOrigin = keyof typeof creaturePerks

export function profilesForCreature(origin: CreatureOrigin | 'raised' | 'beasts', level: number) {
  return [...playCreatureProfiles.values()].filter((profile) =>
    eligibleCreature(profile, origin === 'reanimated' || origin === 'raised' ? 'raise' : origin === 'beasts' ? 'druid' : origin, level)
    && (origin !== 'summon' || eligibleBestiaryCreature(profile, 'summon')))
}

export type RaisedBody = { id: string; bodyId: string; name: string; explosive?: boolean }

export function planRaisedGroup(sheet: Character, bodies: readonly RaisedBody[], effectiveLevel: number, sustained: boolean, kind: 'raised' | 'beasts' = 'raised'): RaisedGroup | undefined {
  if (!bodies.length || new Set(bodies.map(({ id }) => id)).size !== bodies.length) return
  let dv = 0
  const creatures: RaisedCreature[] = []
  for (const { id, bodyId, name, explosive } of bodies) {
    const body = playCreatureProfiles.get(bodyId)
    const profile = playCreatureProfiles.get(explosive ? explosiveZombie : bodyId)
    if (!body || !profile || !eligibleCreature(body, kind === 'beasts' ? 'druid' : 'raise', effectiveLevel) || name.length > creatureNameLimit
      || (explosive && (kind === 'beasts' || !sheet.countPerk('infesting-burst')))) return
    dv += body.hd
    if (dv > effectiveLevel) return
    creatures.push({ id, bodyId, profileId: profile.id, name: name.trim(), hp: profile.hp })
  }
  return { id: bodies[0].id, creatures, sustained }
}

export function creaturesAfterFocus(creatures: PlayCreatures | undefined, focus: readonly string[]): PlayCreatures | undefined {
  if (!creatures) return
  const { summonActive, raised, beasts, ...saved } = creatures
  const groups = focus.includes(raiseSpell) ? raised : raised?.filter((group) => !group.sustained)
  const summonedBeasts = focus.includes(beastSpell) ? beasts : beasts?.filter((group) => !group.sustained)
  const next = { ...saved, ...(summonActive && focus.includes(summonFocus) && { summonActive }),
    ...(groups?.length && { raised: groups }), ...(summonedBeasts?.length && { beasts: summonedBeasts }) }
  return Object.keys(next).length ? next : undefined
}

export function recordRaisedGroup(creatures: PlayCreatures | undefined, group: RaisedGroup, kind: 'raised' | 'beasts' = 'raised'): PlayCreatures {
  const others = creatures?.[kind]?.filter((prior) => !group.sustained || !prior.sustained) ?? []
  return { ...creatures, [kind]: [...others, group] }
}

const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
const validId = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-z-]{1,40}$/.test(value)

function readCreature(value: unknown): PlayCreature | undefined {
  if (!record(value) || typeof value.profileId !== 'string' || typeof value.name !== 'string'
    || value.name.length > creatureNameLimit || typeof value.hp !== 'number' || !Number.isSafeInteger(value.hp)) return
  const profile = playCreatureProfiles.get(value.profileId)
  if (!profile || value.hp < 0 || value.hp > profile.hp) return
  return { profileId: profile.id, name: value.name.trim(), hp: value.hp,
    ...(typeof value.uses === 'string' && value.uses.length <= creatureNoteLimit && { uses: value.uses }) }
}

export function readPlayCreatures(value: unknown, focus: readonly string[]): PlayCreatures | undefined {
  if (!record(value)) return
  const parsed: PlayCreatures = {}
  const homunculus = readCreature(value.homunculus)
  if (homunculus?.profileId === 'homunculus') parsed.homunculus = homunculus
  for (const origin of ['companion', 'familiar', 'summon', 'reanimated'] as const) {
    const entry = readCreature(value[origin])
    const profile = entry && playCreatureProfiles.get(entry.profileId)
    if (entry && profile && (origin !== 'familiar' || entry.hp > 0) && eligibleCreature(profile, origin === 'reanimated' ? 'raise' : origin, Infinity)
      && (origin !== 'summon' || eligibleBestiaryCreature(profile, 'summon'))) parsed[origin] = entry
  }
  if (parsed.summon?.hp && value.summonActive === true) parsed.summonActive = true
  for (const kind of ['raised', 'beasts'] as const) {
    const recorded = value[kind]
    if (!Array.isArray(recorded)) continue
    const groups = new Set<string>()
    const bodies = new Set<string>()
    for (const group of recorded) {
      if (!record(group) || !validId(group.id) || groups.has(group.id) || typeof group.sustained !== 'boolean'
        || !Array.isArray(group.creatures) || group.creatures.length > 100) continue
      const creatures = group.creatures.flatMap((raw): RaisedCreature[] => {
        if (!record(raw) || !validId(raw.id) || bodies.has(raw.id) || typeof raw.bodyId !== 'string') return []
        const body = playCreatureProfiles.get(raw.bodyId)
        const entry = readCreature(raw)
        if (!body || !entry || !eligibleCreature(body, kind === 'beasts' ? 'druid' : 'raise', Infinity)
          || (entry.profileId !== body.id && (kind === 'beasts' || entry.profileId !== explosiveZombie))) return []
        bodies.add(raw.id)
        return [{ ...entry, id: raw.id, bodyId: body.id }]
      })
      if (!creatures.length) continue
      groups.add(group.id)
      parsed[kind] = recordRaisedGroup(parsed, { id: group.id, sustained: group.sustained, creatures }, kind)[kind]
    }
  }
  return creaturesAfterFocus(parsed, focus)
}
