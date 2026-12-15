import { creatureEncounterHp, creatureVariants, gmEncounterCreatureById } from '@vagabond/rulebook/gm-creatures'
import { itemById } from './gear'
import { gmLimits, nextGmId } from './gm-table'
import type { GmEncounter, GmEnemy } from './gm-table'

export function addProfileEnemies(encounter: GmEncounter, profileId: string, name: string, copies: number, variant = 0,
  { armor, morale: moraleOverride, namedId, weapon, undead, summonerHp, resolvedHp, ally }: {
    armor?: number; morale?: number | null; namedId?: string; weapon?: string; undead?: true; summonerHp?: number; resolvedHp?: number; ally?: boolean
  } = {}): GmEncounter {
  const profile = gmEncounterCreatureById.get(profileId)
  const carried = weapon ? itemById.get(weapon) : undefined
  if (!profile || weapon && !carried?.weapon || !Number.isInteger(copies) || copies < 1 || encounter.enemies.length + copies > gmLimits.enemies) return encounter
  const selectedVariant = creatureVariants(profile)[variant]
  const maxHp = (profile.hp === null ? resolvedHp : undefined) ?? creatureEncounterHp(profile, variant, summonerHp)
  if (!selectedVariant || maxHp === undefined || !Number.isInteger(maxHp) || maxHp < 1 || maxHp > gmLimits.number) return encounter
  const { morale } = selectedVariant
  const enemies = [...encounter.enemies]
  for (let index = 0; index < copies; index++) {
    enemies.push({ id: nextGmId(enemies), name: uniqueGmEnemyName(enemies, name), profileId, ...(namedId && { namedId }), variant, hp: maxHp, maxHp, armor: armor ?? profile.armor,
      morale: moraleOverride === undefined ? morale : moraleOverride,
      ...(profile.fortified && { counters: [{ id: 1, name: 'Fortificado', value: profile.fortified, max: profile.fortified }] }),
      ...(weapon && { weapon }), ...(undead && { undead }), attacks: carried?.name ?? '', conditions: [],
      ...(ally ? { kind: 'npc' as const, color: 'green' as const, symbol: 'person' as const } : { color: 'red' as const, symbol: 'skull' as const }) })
  }
  return { ...encounter, enemies }
}

export function uniqueGmEnemyName(enemies: GmEnemy[], name: string) {
  let instance = name
  let suffix = 2
  while (enemies.some((enemy) => enemy.name === instance)) instance = `${name.slice(0, gmLimits.name - 8)} ${suffix++}`
  return instance
}
