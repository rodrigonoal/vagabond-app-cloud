import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { gmRecipientImmune } from '@vagabond/domain/gm-resolution'
import { gmAddTimedCondition } from '@vagabond/domain/gm-tactical-events'
import { gmLimits, nextGmId, type GmEnemy } from '@vagabond/domain/gm-table'

const sources = {
  'acid-basic': 'acid', 'acid-oxidizing': 'acid', 'acid-defoliator': 'acid',
  'alchemists-fire': 'fire', 'frigid-azote': 'cold', 'holy-water': 'untyped', 'dwarfblind-stone': 'untyped',
  'levin-shell': 'shock', 'thunderstone': 'untyped', 'tanglefoot-bag': 'untyped',
} as const
export type Flask = keyof typeof sources
export type FlaskSource = typeof sources[Flask]
export const flaskItem = (id?: string): id is Flask => !!id && Object.hasOwn(sources, id)
export function weaponFlask(weapon: string) {
  const item = weapon.replace(/-\d+$/, '')
  return flaskItem(item) ? item : undefined
}
export const flaskSource = (item: Flask) => sources[item]
export const physicalSource = (id: unknown) => id === 'blunt' || id === 'pierce' || id === 'slash'

export function holyTarget(enemy?: GmEnemy) {
  return !!enemy?.raisedBy || !!gmReferenceProfileById.get(enemy?.profileId ?? '')?.types.some(t => t === 'Undead' || t === 'Hellspawn')
}

export function flaskContact(enemy: GmEnemy, item: Flask, immune: boolean, hero: number, potency: number): GmEnemy {
  const effects = enemy.effects ?? []
  if (item === 'levin-shell' || item === 'thunderstone' || !enemy.hp || effects.length >= gmLimits.counters) return enemy
  const profile = gmReferenceProfileById.get(enemy.profileId ?? '')
  if (item === 'frigid-azote') {
    if (immune || effects.some(e => e.name === item)) return enemy
    return { ...enemy, effects: [...effects, { id: nextGmId(effects), name: item, timing: 'round', remaining: 1 }] }
  }
  const blind = item === 'dwarfblind-stone'
  if (blind ? !/Darksight|Darkvision/i.test(profile?.stats.Senses ?? '')
    : item === 'acid-defoliator' ? !profile?.types.includes('Plant') && enemy.profileId !== 'wood-golem'
      : item === 'acid-oxidizing' ? enemy.profileId !== 'iron-golem'
        : immune || item === 'holy-water' && !holyTarget(enemy)) return enemy
  const condition = blind ? 'blinded' : 'burning'
  if (gmRecipientImmune({ type: 'creature', id: enemy.id, name: enemy.name, participant: enemy }, condition)) return enemy
  // Reapplying one preparation from one attacker refreshes it. Keep spell fires separate.
  const key = 'flask:' + item + ':' + hero + ':'
  const prior = effects.find(e => e.name.startsWith(key))
  const die = blind || item === 'alchemists-fire' ? 6 : 4
  const timed = prior ? enemy : gmAddTimedCondition(enemy, condition, die, blind ? 'round' : 'turn-start')
  const id = prior?.id ?? timed.effects?.at(-1)?.id
  return { ...timed, conditions: [...new Set<GmEnemy['conditions'][number]>([...enemy.conditions, condition])],
    effects: timed.effects?.map(e => e.id !== id ? e : { ...e, name: key + potency, die, lastRoll: undefined,
      ...(!blind && { burnSource: hero }) }) }
}
