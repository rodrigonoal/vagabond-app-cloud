import { gaseous } from './potion-time'
import { revealPotionUser } from './potion-time'
import { deriveCharacter } from '@vagabond/domain/character'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { gmSquareVisibility } from '@vagabond/domain/gm-movement'
import { linkedToken } from '@vagabond/domain/gm-table'
import { edgedTotal } from '@vagabond/domain/quick-roll'
import type { QuickDiceResult } from '@vagabond/domain/quick-roll'
import { currentResources, modifierTotal, sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import { estimateSpell, spellForCalculator } from '@vagabond/domain/spell-calculator'
import { criticalCast, awardCritical, checkAccomplishment, rollCombatCheck } from './combat-dice'
import type { CombatRollChoice } from './combat-dice'
import { checkRoll } from './combat-save'
import { leagueLeylineFavor } from './combat-leyline'
import { leagueDoorCanReach, openDoor } from './doors'
import { leagueCombatTerrain, leagueHeroInAntimagic } from './enemy-antimagic'
import { markExpedition } from './expedition-xp'
import type { Exploration } from './exploration'
import type { PartyHero, PartySave } from './party-save'

export type DoorSilence = { room: number; door: number; hero: number; continual?: true }
export const doorSilence = (e: Exploration, door: number) => e.silences?.find(s => s.room === e.current && s.door === door)
type KnockTarget = { spell?: 'mute'; hero: number; door: number; delivery: 'touch' | 'remote' }
export type ExplorationKnock = KnockTarget & { check?: QuickDiceResult }
export type KnockCommand = { kind: 'mute-end'; door: number } | (KnockTarget & { kind: 'knock-start' }) | { kind: 'knock-cancel' }
  | { kind: 'knock-roll'; choice: CombatRollChoice } | { kind: 'knock-confirm'; takeLuck?: true }

export function explorationKnockProfile(exploration: Exploration, heroes: readonly PartyHero[], target: KnockTarget) {
  const { hero: id, door: idDoor, delivery } = target
  const spell = target.spell ?? 'knock'
  if (target.spell !== undefined && target.spell !== 'mute' || spell === 'mute' && doorSilence(exploration, idDoor)) return
  if (exploration.outside || exploration.collapse || exploration.check || exploration.trap || exploration.tracking || exploration.pickpocket
    || delivery !== 'touch' && delivery !== 'remote') return
  const hero = heroes.find((member) => member.id === id && !member.fallen && !gaseous(member))
  const room = exploration.rooms.find(({ id }) => id === exploration.current)
  const door = room?.tokens.find(({ id, door, publication }) => id === idDoor && (door === 'locked' || spell === 'mute' && door === 'closed') && publication?.visible !== false)
  const actor = room && linkedToken(room, { type: 'hero', id })
  if (!hero || !room || !door || !actor || hero.choices.tracking?.wildShape) return
  const tracking = hero.choices.tracking
  const sheet = deriveCharacter(hero.choices)
  const source = spellForCalculator(sheet, spell)?.casts.find(({ difficulty }) => difficulty !== null)
  const { hp, mana, maxMana, luck } = currentResources(sheet, tracking)
  const { active } = sheetConditionEffects(sheet, tracking)
  if (!hp || source?.difficulty == null || spell === 'mute' && active.has('dazed')) return
  const estimate = estimateSpell(sheet, { spellId: spell, delivery, mode: 'effect', elvenDiscount: !!source.discount },
    { currentHp: hp, currentMana: mana, maximumMana: maxMana, conditionIds: [...active], castMaxModifier: modifierTotal(tracking, 'cast-max') })
  const terrain = leagueCombatTerrain(room)
  const view = gmSquareVisibility({ ...terrain, tokens: terrain.tokens.filter(({ id }) => id !== door.id) })
  const inRange = delivery === 'touch' ? leagueDoorCanReach(room, actor, door)
    : !active.has('blinded') && gmFootprintCells(actor).some((origin) => gmFootprintCells(door).some((cell) => view(origin, cell)))
  if (!estimate?.handsReady || !inRange || estimate.prohibitingConditions.length || estimate.cast.exceedsLimit
    || estimate.cast.exceedsPool || estimate.cast.missingMana) return
  return { hero, door, room, difficulty: source.difficulty, mana: mana ?? 0, cost: estimate.cast.mana, luck: luck ?? 0,
    blocked: leagueHeroInAntimagic(room, id), edge: leagueLeylineFavor(room, id) - Number(active.has('confused')) }
}

export function validExplorationKnock(value: unknown, exploration: Exploration, heroes: PartyHero[]): value is ExplorationKnock {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const pending = value as ExplorationKnock
  return (pending.check === undefined || checkRoll(pending.check)) && !!explorationKnockProfile(exploration, heroes, pending)
}

export function advanceExplorationKnock(party: PartySave, command: KnockCommand) {
  const { exploration, heroes } = party
  if (!exploration || party.battle || party.road?.pending) return
  const pending = exploration.knock
  if (command.kind === 'mute-end') {
    const held = doorSilence(exploration, command.door)
    if (!held || pending || exploration.check || exploration.tracking || exploration.trap || exploration.pickpocket || exploration.collapse) return
    return { party: { ...party, exploration: { ...exploration, lastDoor: undefined,
      silences: exploration.silences?.filter(s => s !== held) } }, noisy: false }
  }
  if (command.kind === 'knock-start' && pending) return
  const target = command.kind === 'knock-start' ? command : pending
  const profile = target && explorationKnockProfile(exploration, heroes, target)
  if (!target || !profile) return
  const { hero, room, door } = profile
  if (command.kind === 'knock-start') {
    const { hero, door, delivery } = command
    return { party: { ...party, exploration: { ...exploration, knock: { hero, door, delivery, ...(command.spell && { spell: command.spell }) } } }, noisy: false }
  }
  if (!pending) return
  const check = pending.check
  if (command.kind === 'knock-cancel') return !check
    ? { party: { ...party, exploration: { ...exploration, knock: undefined } }, noisy: false } : undefined
  if (command.kind === 'knock-roll') {
    if (profile.blocked && command.choice !== 'roll') return
    const rolled = rollCombatCheck(hero, exploration.random, check, profile.edge, command.choice)
    if (!rolled) return
    return { party: { ...party, heroes: heroes.map((entry) => entry === hero ? rolled.hero : entry),
      exploration: { ...exploration, random: rolled.random, knock: { ...pending, check: rolled.check } } }, noisy: false }
  }
  const group = check?.groups[0]
  const critical = !profile.blocked && criticalCast(hero, group?.dice[0][0])
  if (!group || command.takeLuck && !critical) return
  const passed = !profile.blocked && edgedTotal(group.dice[0], group.edge, 0) >= profile.difficulty
  const paid = { ...hero, choices: { ...hero.choices, tracking: { ...hero.choices.tracking, mana: profile.mana - profile.cost } } }
  const updatedHero = awardCritical(paid, critical, command.takeLuck)
  if (!updatedHero) return
  const mark = checkAccomplishment(check, passed)
  const mute = pending.spell === 'mute'
  const quiet = !mute && !!doorSilence(exploration, door.id)
  const noisy = passed && !mute && !quiet
  const continual = mute && passed && critical && !command.takeLuck
  const silences = exploration.silences ?? []
  const resolved: PartySave = { ...party, heroes: heroes.map((entry) => entry === hero ? revealPotionUser(updatedHero) : entry),
    exploration: { ...exploration, knock: undefined, scenes: exploration.scenes + 1,
      silences: mute && passed ? [...silences.filter(s => continual || s.continual || s.hero !== hero.id),
        { room: room.id, door: door.id, hero: hero.id, ...(continual && { continual: true as const }) }] : exploration.silences,
      rooms: passed && !mute ? exploration.rooms.map((entry) => entry === room
        ? { ...room, tokens: room.tokens.map((token) => token === door ? openDoor(door) : token) } : entry) : exploration.rooms,
      lastDoor: mute ? passed ? undefined : { door: door.id, result: 'failed', noise: false, brokenPick: false, mute: true }
        : { door: door.id, result: passed ? 'opened' : 'failed', noise: noisy, brokenPick: false, knock: true, ...(passed && quiet && { quiet: true }) } } }
  return { party: mark ? markExpedition(resolved, mark) : resolved, noisy, anchor: door.id }
}
