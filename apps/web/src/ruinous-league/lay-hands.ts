import { gmHeroForm } from '@vagabond/domain/gm-druid'
import { gmImmobile } from '@vagabond/domain/gm-movement'
import { linkedToken, type GmCondition, type GmEncounter, type GmTimedEffect } from '@vagabond/domain/gm-table'
import { rangeLimits } from '@vagabond/domain/gear'
import { leagueCombatHero } from './combat-hero'
import { leagueCombatTerrain } from './enemy-antimagic'
import { leagueFeature, leagueVirtuoso } from './hero-features'
import { leagueShotBlock } from './hero-attack'
import { leagueDice } from './league-dice'
import type { PartyHero, PartySave } from './party-save'
import { doomActive, enemyDoomed } from './spell-doom'
import { needsProfile } from './potion-time'

export type HandsTarget = { hero: number; target: number; creature?: true }
export type HandsCommand = HandsTarget & { kind: 'lay-hands'; cost: 'action' | 'move' }
const cleansable: GmCondition[] = ['blinded', 'paralyzed', 'sickened']
export type HandsReceipt = HandsTarget & {
  dice: number[]; level: number; penalty: number; restored: number; removed: GmCondition[]
  cost?: 'action' | 'move' | 'both'
}
export function validHandsLog(value: unknown): value is HandsReceipt {
  if (!value || typeof value !== 'object') return false
  const r = value as HandsReceipt
  const positive = (v: number) => Number.isSafeInteger(v) && v > 0
  if (!positive(r.hero) || !positive(r.target) || r.creature !== undefined && r.creature !== true ||
    !positive(r.level) || r.level > 4 || !Array.isArray(r.dice) || ![1, 2].includes(r.dice.length) ||
    !r.dice.every((v, i) => positive(v) && v <= (i ? 6 : 4)) ||
    r.penalty !== 0 && r.penalty !== r.dice.length * 2) return false
  const maximum = Math.max(0, r.level + r.dice.reduce((a,b) => a+b) - r.penalty)
  return Number.isSafeInteger(r.restored) && r.restored >= 0 && r.restored <= maximum &&
    Array.isArray(r.removed) && (!r.removed.length || r.level === 4 && !!r.restored) &&
    new Set(r.removed).size === r.removed.length && r.removed.every(c => cleansable.includes(c)) &&
    (r.cost === undefined || r.cost === 'action' || r.cost === 'move' || r.cost === 'both')
}

type Group = { heroes: PartyHero[]; encounter?: GmEncounter; effects?: Record<number, GmTimedEffect[]> }
export function handsOptions({ heroes, encounter, effects }: Group, id: number) {
  const healer = heroes.find(h => h.id === id)
  if (!healer || !leagueFeature(healer, 'revelator-lay-on-hands')) return
  const actor = leagueCombatHero(healer, effects?.[id])
  const source = encounter && linkedToken(encounter, { type: 'hero', id })
  const mana = actor.mana ?? 0
  const level = actor.level!
  const inspire = leagueVirtuoso(effects?.[id], 'inspiration')
  const cleanse = leagueFeature(healer, 'revelator-paragon-s-aura')
  const terrain = encounter && leagueCombatTerrain(encounter)
  const blocked = !actor.hp || gmImmobile(actor.conditions) || actor.conditions.includes('berserk') ||
    healer.stoneCurse || healer.choices.tracking?.potionForm || healer.choices.tracking?.wildShape ||
    encounter && (!source || gmHeroForm(encounter, id))
  const candidates = [
    ...heroes.map(h => ({ member: leagueCombatHero(h, effects?.[h.id]), creature: undefined })),
    ...(encounter && effects ? encounter.enemies.map(member => ({ member, creature: true as const })) : []),
  ]
  const options = candidates.flatMap(({ member, creature }) => {
    const { id: target, hp, maxHp, conditions } = member
    const token = encounter && linkedToken(encounter, { type: creature ? 'creature' : 'hero', id: target })
    if (!hp || !maxHp || encounter && (!token || token.publication?.visible === false)) return []
    const obstruction = terrain && source && token && token !== source && leagueShotBlock(terrain, source, token, rangeLimits.close)
    const doom = encounter && (creature ? enemyDoomed(encounter, target) : doomActive({ encounter, effects: effects ?? {} }, target))
    const reason = blocked ? 'blocked-actor' : !mana ? 'mana' : obstruction || (doom ? 'doom' : hp >= maxHp ? 'full' : undefined)
    const penalty = conditions.includes('sickened') ? (inspire ? 4 : 2) : 0
    const removed = cleanse ? cleansable.filter(c => conditions.includes(c)) : []
    const after = (roll: number) => Math.min(maxHp, hp + Math.max(0, level + roll - penalty))
    return [{ target, creature, name: member.name, hp, maxHp, penalty, removed, reason, after,
      min: after(inspire ? 2 : 1), max: after(inspire ? 10 : 4) }]
  })
  return { mana, level, inspire, options }
}

export function layHands(group: Group, command: HandsTarget, seed: number) {
  const { hero, target, creature } = command
  const plan = handsOptions(group, hero)
  const chosen = plan?.options.find(o => o.target === target && o.creature === creature)
  if (!plan || !chosen || chosen.reason) return
  const rng = leagueDice(seed)
  const dice = rng.roll(plan.inspire ? [{ sides: 4, count: 1 }, { sides: 6, count: 1 }] : [{ sides: 4, count: 1 }])
    .groups.flatMap(g => g.dice.flat())
  const hp = chosen.after(dice.reduce((sum, d) => sum + d, 0))
  const restored = hp - chosen.hp
  const removed = restored ? chosen.removed : []
  const receipt: HandsReceipt = { hero, target, creature, dice, level: plan.level, penalty: chosen.penalty, restored, removed }
  const clean = (entries?: GmTimedEffect[]) => entries?.filter(e =>
    !(e.condition && removed.includes(e.condition)) && !(e.sicknessDamage && removed.includes('sickened')))
  const heroes = group.heroes.map(member => {
    const recipient = !creature && member.id === target
    if (!recipient && member.id !== hero) return member
    const tracking = { ...member.choices.tracking }
    if (member.id === hero) tracking.mana = plan.mana - 1
    if (recipient) {
      tracking.hp = hp
      if (removed.length) tracking.conditions = tracking.conditions?.filter(c => !removed.includes(c.id))
    }
    return { ...member, ...(recipient && removed.includes('sickened') && { sickness: undefined }),
      choices: { ...member.choices, tracking } }
  })
  const encounter = group.encounter
  return { heroes, receipt, random: rng.state,
    effects: creature ? group.effects : { ...group.effects, [target]: clean(group.effects?.[target]) ?? [] },
    encounter: creature && encounter ? { ...encounter, enemies: encounter.enemies.map(e => e.id !== target ? e :
      { ...e, hp, conditions: e.conditions.filter(c => !removed.includes(c)), effects: clean(e.effects) }) } : encounter }
}

export function partyLayHands(party: PartySave, command: HandsTarget, seed: number) {
  const e = party.exploration
  if (party.battle || party.road?.pending || command.creature || party.heroes.some(needsProfile) ||
    e && (e.collapse || e.check || e.tracking || e.trap || e.pickpocket || e.knock)) return
  const encounter = e && !e.outside ? e.rooms.find(room => room.id === e.current) : undefined
  if (e && !e.outside && !encounter) return
  const result = layHands({ heroes: party.heroes, encounter }, command, party.recoveryRandom ?? seed)
  return result && { ...party, heroes: result.heroes, recoveryRandom: result.random, lastHands: result.receipt }
}
