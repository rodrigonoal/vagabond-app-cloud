import { potionBody } from './potion-time'
import type { GmSave } from '@vagabond/domain/gm-action-range'
import { gmDruidDamageTypes, gmFormHero, gmHeroForm } from '@vagabond/domain/gm-druid'
import type { GmDruidDamageType } from '@vagabond/domain/gm-druid'
import { gmFootprintsOverlap } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import type { GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import { contextualDamageTotal, edgedTotal } from '@vagabond/domain/quick-roll'
import type { QuickDiceResult } from '@vagabond/domain/quick-roll'
import { gmPotionResistance, gmDamageAfterProtection, gmHeroDamageDefense, gmRecipientImmune } from '@vagabond/domain/gm-resolution'
import { gmAddTimedCondition } from '@vagabond/domain/gm-tactical-events'
import { trapFavor, awardCritical, checkAccomplishment, rollCombatCheck } from './combat-dice'
import type { CombatRollChoice } from './combat-dice'
import { leagueCombatHero, recordLeagueCombatHero } from './combat-hero'
import { leagueSickness, recordLeagueSickness } from './combat-conditions'
import { surpriseProfile } from './combat-round'
import { markExpedition } from './expedition-xp'
import { leagueDice } from './league-dice'
import type { PartyHero, PartySave } from './party-save'
import { nextLeagueDawn } from './town-time'
import { trapEquipmentOptions } from './trap-equipment'

const saves = ['fortitude', 'reflex', 'will'] as const
const damageDice = [4, 6, 8, 10, 12] as const
export const maxTrapDamage = 4 * (damageDice.at(-1) ?? 12)
export type ContainerTrap = { save: GmSave; disarm?: 'lockpick'; pitfall?: never } & (
  { die: typeof damageDice[number]; damageType?: GmDruidDamageType; count?: 1 | 2 | 3; halfOnSave?: true; gas?: never; gearLoss?: true }
  | { gas: true; die?: never; damageType?: never; count?: never; halfOnSave?: never; gearLoss?: never }
)
export type ExplorationHazard = ContainerTrap | { pitfall: true; save?: never; disarm?: never; gas?: never; die?: never;
  damageType?: never; count?: never; halfOnSave?: never; gearLoss?: never }
export type FloorTrap = { room: number; token: number; hazard: ExplorationHazard; spent?: true }
export type TrapCheck = { token: number; hero: number; check?: QuickDiceResult; fromDisarm?: true; floor?: true; knownFloor?: true }
export type TrapReceipt = { token: number; hero: number; passed: boolean; lost: number; floor?: true;
  damageType?: GmDruidDamageType; half?: true; immune?: true; sickened?: true; depth?: number;
  gearLost?: { id: string; name: string; metal?: string } }
export type TrapCommand = { kind: 'trap-roll'; choice: CombatRollChoice } | { kind: 'trap-resolve'; takeLuck?: true; loseGear?: string }

export function validContainerTrap(value: unknown): value is ContainerTrap {
  if (!value || typeof value !== 'object' || !('save' in value) || !saves.some((save) => save === value.save)
    || 'pitfall' in value || 'disarm' in value && value.disarm !== 'lockpick') return false
  if ('gas' in value) return value.gas === true && !('die' in value) && !('damageType' in value)
    && !('count' in value) && !('halfOnSave' in value) && !('gearLoss' in value)
  return 'die' in value && damageDice.some((die) => die === value.die)
    && (!('damageType' in value) || gmDruidDamageTypes.some((type) => type === value.damageType))
    && (!('count' in value) || value.count === 1 || value.count === 2 || value.count === 3)
    && (!('halfOnSave' in value) || value.halfOnSave === true)
    && (!('gearLoss' in value) || value.gearLoss === true && value.save === 'reflex' && value.die === 6
      && 'damageType' in value && value.damageType === 'acid' && !('count' in value) && !('halfOnSave' in value))
}

export function validExplorationHazard(value: unknown): value is ExplorationHazard {
  return validContainerTrap(value) || !!value && typeof value === 'object'
    && 'pitfall' in value && value.pitfall === true && Object.keys(value).length === 1
}

export function validFloorTraps(value: unknown, rooms: readonly GmEncounter[]): value is FloorTrap[] {
  if (!Array.isArray(value)) return false
  const keys = new Set<string>()
  return value.every((trap) => {
    if (!trap || typeof trap !== 'object' || !validExplorationHazard(trap.hazard) || trap.hazard.disarm
      || trap.spent !== undefined && trap.spent !== true) return false
    const room = rooms.find(({ id }) => id === trap.room)
    if (!room?.tokens.some(({ id, kind, door, terrain, publication }) => id === trap.token && kind === 'object'
      && !door && terrain !== 'wall' && (!trap.spent || publication?.visible !== false))) return false
    const key = `${room.id}:${trap.token}`
    if (keys.has(key)) return false
    keys.add(key)
    return true
  })
}

export function firstFloorTrap(encounter: GmEncounter, actor: GmToken, points: readonly GmPoint[], traps: readonly FloorTrap[]) {
  const targets = traps.map((trap) => ({ trap, marker: encounter.tokens.find(({ id }) => id === trap.token)! }))
  for (const point of points) {
    const hit = targets.find(({ marker }) => gmFootprintsOverlap(marker, { ...actor, ...point }))
    if (hit) return { ...hit, point }
  }
}

export function trapCheckProfile(hero: PartyHero, hazard: ExplorationHazard, actor = leagueCombatHero(hero), known = false, fromDisarm = false) {
  if (!actor.hp) return
  const favor = trapFavor(hero, known, !!actor.combat?.perks.includes('archaeologist'))
  if (hazard.pitfall) {
    const detection = surpriseProfile(hero)
    if (detection) return { criticalAt: 20, difficulty: detection.difficulty, edge: detection.edgeBalance + favor }
    return
  }
  const difficulty = actor.saves?.[hazard.save]
  const bonus = gmPotionResistance(actor, hazard.damageType) ? 2 : 0
  const criticalAt = hazard.save === 'reflex' ? actor.combat?.reflexCrit ?? 20 : 20
  const perks = actor.combat?.perks
  const breaker = fromDisarm && perks?.includes('master-breaker')
  const gas = hazard.gas ? Number(!!perks?.includes('mithridatism')) + Number(hero.choices.ancestry === 'goblin') : 0
  if (difficulty != null) return { criticalAt, difficulty: difficulty - bonus,
    edge: favor + Number(!!breaker) + gas - Number(actor.conditions.includes('confused')) }
}

export function explorationTrapProfile(party: Pick<PartySave, 'exploration' | 'heroes'>) {
  const exploration = party.exploration
  const pending = exploration?.trap
  if (!exploration || !pending) return
  const locate = ({ token, room }: { token: number; room: number }) => token === pending.token && room === exploration.current
  const container = pending.floor ? undefined : exploration.containers?.find(locate)
  const floor = pending.floor ? exploration.floorTraps?.find((entry) => !entry.spent && locate(entry)) : undefined
  const hazard = floor?.hazard ?? container?.trap
  const hero = party.heroes.find(({ id, fallen }) => pending.hero === id && !fallen)
  if (!hazard || !hero) return
  const actor = leagueCombatHero(hero, hero.sickness)
  // Publishing the trap as it triggers must not retroactively grant Infiltrator.
  const check = trapCheckProfile(hero, hazard, actor, !!(container?.searched || pending.knownFloor), !!pending.fromDisarm)
  if (!check) return
  const room = exploration.rooms.find(({ id }) => id === exploration.current)
  const form = (room && gmHeroForm(room, hero.id)) ?? potionBody(hero)
  return { container, floor, hazard, hero, actor, form, ...check }
}

export function trapCheckPassed(check: QuickDiceResult, difficulty: number) {
  const group = check.groups[0]
  return edgedTotal(group.dice[0], group.edge, 0) >= difficulty
}

export function acidTrapEquipment(party: PartySave, profile: NonNullable<ReturnType<typeof explorationTrapProfile>>) {
  const check = party.exploration?.trap?.check
  if (!profile.hazard.gearLoss || !check || trapCheckPassed(check, profile.difficulty)) return []
  const target = gmFormHero(profile.actor, profile.form)
  const { immune, weak } = gmHeroDamageDefense(target, profile.form, 'acid').defense
  return immune && !weak ? [] : trapEquipmentOptions(profile.hero)
}

export function trapProtection({ actor, form, hazard, hero }: NonNullable<ReturnType<typeof explorationTrapProfile>>) {
  const target = gmFormHero(actor, form)
  const protection = gmHeroDamageDefense(target, form, hazard.damageType ?? 'blunt')
  const { immune, weak, reduction } = protection.defense
  const gasImmune = hazard.gas && (gmHeroDamageDefense(target, form, 'poison').defense.immune
    || gmRecipientImmune({ type: 'hero', id: hero.id, name: actor.name, participant: target, form }, 'sickened'))
  const immuneToTrap = !hazard.pitfall && (hazard.gas ? gasImmune : immune && !weak)
  const resisted = gmPotionResistance(target, hazard.damageType) ? (hazard.count ?? 1) + Number(weak) : 0
  return { protection, weak, resisted, reduction: reduction + resisted, armor: weak ? 0 : target.armor ?? 0, immuneToTrap }
}

export function advanceExplorationTrap(party: PartySave, command: TrapCommand): PartySave | undefined {
  const { exploration } = party
  const pending = exploration?.trap
  if (!exploration || !pending || exploration.outside || exploration.collapse || party.battle || party.road?.pending) return
  const profile = explorationTrapProfile(party)
  if (!profile) return
  const { container, floor, hazard, hero, actor, difficulty, edge } = profile
  if (command.kind === 'trap-roll') {
    const rolled = rollCombatCheck(hero, exploration.random, pending.check, edge, command.choice)
    if (!rolled) return
    return { ...party, heroes: party.heroes.map((entry) => entry.id === hero.id ? rolled.hero : entry),
      exploration: { ...exploration, random: rolled.random, trap: { ...pending, check: rolled.check } } }
  }
  const group = pending.check?.groups[0]
  if (!group) return
  const critical = group.dice[0][0] >= profile.criticalAt
  if (command.takeLuck && !critical) return
  const avoided = critical && !hazard.pitfall && !command.takeLuck
  const success = trapCheckPassed(pending.check!, difficulty)
  const passed = success || avoided
  const sacrificed = command.loseGear === undefined ? undefined
    : acidTrapEquipment(party, profile).find(({ line }) => line.key === command.loseGear)
  if (command.loseGear !== undefined && (!sacrificed || avoided)) return
  const gearLost = sacrificed && { id: sacrificed.line.item.id, name: sacrificed.line.item.name, metal: sacrificed.line.metal?.id }
  const half = passed && !avoided && hazard.halfOnSave === true
  const dice = leagueDice(exploration.random)
  const depth = hazard.pitfall && !passed ? dice.roll([{ sides: 6, count: 1 }]).groups[0].dice[0][0] : undefined
  const fallDice = Math.floor((depth ?? 0) / 2)
  const { protection, weak, reduction, armor, immuneToTrap } = trapProtection(profile)
  const due = !passed || half
  const blocked = due && immuneToTrap
  const rolled = due && !blocked && !sacrificed && hazard.die ? contextualDamageTotal(dice.roll([{
    sides: hazard.die, count: (hazard.count ?? 1) + Number(weak), damage: { fixed: 0, perDie: 0 },
  }])) ?? 0 : 0
  const damage = gmDamageAfterProtection(rolled, armor, reduction, half)
  const hp = actor.hp ?? 0
  const fallDamage = fallDice ? dice.roll([{ sides: 6, count: fallDice }]).groups[0].dice.reduce((sum, [face]) => sum + face, 0) : 0
  const lost = Math.min(hp, depth
    ? actor.combat?.perks.includes('cat-like-reflexes') ? Math.floor(fallDamage / 2) : fallDamage
    : protection.half ? Math.floor(damage / 2) : damage)
  const poisoned = hazard.gas && due && !blocked
    ? recordLeagueSickness(gmAddTimedCondition(actor, 'sickened', 4, 'round'), actor.effects ?? [], 1, 4, true) : undefined
  const sickness = poisoned && leagueSickness(poisoned.effects)
  const sickened = !!sickness?.some(({ sicknessDamage }) => sicknessDamage?.poison)
  const affected = sickened && poisoned ? { ...recordLeagueCombatHero(hero, {
    ...poisoned, conditions: [...new Set([...poisoned.conditions, 'sickened' as const])],
  }), sickness } : lost ? recordLeagueCombatHero(hero, { ...actor, hp: hp - lost,
    conditions: depth && !actor.conditions.includes('prone') ? [...actor.conditions, 'prone'] : actor.conditions })
    : sacrificed ? { ...hero, choices: { ...hero.choices, ...sacrificed.patch } } : hero
  const hurt = awardCritical(affected, critical, command.takeLuck)
  const updated = hurt.fallen ? { ...hurt, dungeonDeathDawn: nextLeagueDawn(party.elapsedShifts) } : hurt
  const result: PartySave = { ...party, heroes: party.heroes.map((entry) => entry.id === hero.id ? updated : entry),
    ...(sickened && party.sicknessRandom === undefined && { sicknessRandom: dice.state }),
    exploration: { ...exploration, random: dice.state, trap: undefined,
      lastTrap: { token: pending.token, hero: hero.id, passed, lost, ...(pending.floor && { floor: pending.floor }),
        ...(hazard.damageType && { damageType: hazard.damageType }), ...(half && { half: true as const }),
        ...(blocked && { immune: true as const }), ...(sickened && { sickened: true as const }), ...(depth && { depth }),
        ...(gearLost && { gearLost }) },
      floorTraps: exploration.floorTraps?.map((entry) => entry === floor ? { ...entry, spent: true as const } : entry),
      containers: exploration.containers?.map((entry) => entry === container
        ? { ...entry, trap: undefined, ...(pending.fromDisarm ? { sprung: true as const } : { opened: true as const }) } : entry) } }
  const accomplishment = avoided && !success ? undefined : checkAccomplishment(pending.check, success)
  return accomplishment ? markExpedition(result, accomplishment) : result
}
