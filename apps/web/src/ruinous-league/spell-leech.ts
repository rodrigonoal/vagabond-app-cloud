import { gmLimits, nextGmId, type GmTimedEffect } from '@vagabond/domain/gm-table'
import type { LeagueBattle } from './combat-round'
import type { PartySave } from './party-save'

// A Shift is 36 ten-minute Scenes. Equal expiry times can share one counter.
// Age has no derived combat modifier. Never edit the original character's age.
const scenes = 36
const years = (effect: GmTimedEffect) => effect.timing === 'scene' && /^age:[1-9]\d{0,8}$/.test(effect.name)
  ? Number(effect.name.slice(4)) : 0
export const ageBonus = (effects?: GmTimedEffect[]) => effects?.reduce((sum, effect) => sum + years(effect), 0) ?? 0

export function applyAge(effects: GmTimedEffect[] = [], amount: number): GmTimedEffect[] {
  const prior = effects.find(effect => years(effect) && effect.remaining === scenes)
  if (prior) return effects.map(effect => effect === prior ? { ...effect, name: 'age:' + (years(effect) + amount) } : effect)
  return effects.length >= gmLimits.counters ? effects : [...effects,
    { id: nextGmId(effects), name: 'age:' + amount, timing: 'scene', remaining: scenes }]
}

export function leechThroughRound(effects: GmTimedEffect[] = [], caster: number): GmTimedEffect[] {
  const name = 'leech:' + caster
  return effects.length >= gmLimits.counters || effects.some(effect => effect.name === name)
    ? effects : [...effects, { id: nextGmId(effects), name, timing: 'round', remaining: 1 }]
}

export function leechActive(battle: Pick<LeagueBattle, 'focus' | 'effects' | 'encounter'>, caster: number, target: number, hero = false) {
  const effects = hero ? battle.effects[target] : battle.encounter.enemies.find(enemy => enemy.id === target)?.effects
  return effects?.some(effect => effect.name === 'leech:' + caster || effect.name.startsWith('hex-leech:' + caster + ':')) || battle.focus?.[caster]?.some(effect =>
    effect.spell === 'leech' && effect.paidThrough === battle.encounter.time.round && (hero ? effect.targets : effect.enemies).includes(target))
}

export function advanceAge(party: PartySave, elapsed = scenes): PartySave {
  const tick = (effects: GmTimedEffect[]) => effects.flatMap(effect => !years(effect) ? [effect]
    : (effect.remaining ?? 0) > elapsed ? [{ ...effect, remaining: effect.remaining! - elapsed }] : [])
  const { exploration } = party
  const heroes = party.heroes.some(hero => hero.ageing?.length) ? party.heroes.map(hero => {
    if (!hero.ageing) return hero
    const ageing = tick(hero.ageing)
    return { ...hero, ageing: ageing.length ? ageing : undefined }
  }) : party.heroes
  const hasAge = (room: LeagueBattle['encounter']) => room.enemies.some(enemy => ageBonus(enemy.effects))
  if (!exploration?.rooms.some(hasAge)) return heroes === party.heroes ? party : { ...party, heroes }
  const rooms = exploration.rooms.map(room => !hasAge(room) ? room : { ...room, enemies: room.enemies.map(enemy =>
    !enemy.effects || !ageBonus(enemy.effects) ? enemy : { ...enemy, effects: tick(enemy.effects) }) })
  return { ...party, heroes, exploration: { ...exploration, rooms } }
}
