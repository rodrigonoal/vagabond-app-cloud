import { deriveCharacter } from '@vagabond/domain/character'
import { rangeLimits } from '@vagabond/domain/gear'
import { gmActionCellDistance } from '@vagabond/domain/gm-action-range'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { gmImmobile, gmSquareVisibility } from '@vagabond/domain/gm-movement'
import { linkedToken } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import { edgedTotal } from '@vagabond/domain/quick-roll'
import type { QuickDiceResult } from '@vagabond/domain/quick-roll'
import { planInventoryChange } from '@vagabond/domain/sheet-inventory'
import { currentResources, sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import { trapFavor, awardCritical, checkAccomplishment, rollCombatCheck } from './combat-dice'
import type { CombatRollChoice } from './combat-dice'
import type { LeagueBattle } from './combat-round'
import { leagueCombatTerrain, leagueHeroInAntimagic } from './enemy-antimagic'
import { projectLeagueMagicConditions } from './combat-hero'

export type DoorCheck = { kind: 'door-check'; hero: number; door: number; check?: QuickDiceResult }
export type DoorCommand =
  | { kind: 'door-open' | 'door-pick'; hero: number; door: number }
  | { kind: 'door-roll'; choice: CombatRollChoice }
  | { kind: 'door-accept'; takeLuck?: true }
  | { kind: 'door-cancel' }
export type DoorReceipt = { door: number; result: 'opened' | 'failed' | 'damaged' | 'broken'; noise: boolean; brokenPick: boolean; knock?: true; mute?: true; quiet?: true; hpLost?: number }

export function leagueDoorCanReach(encounter: GmEncounter, actor: GmToken, door: GmToken) {
  const terrain = leagueCombatTerrain(encounter)
  const visible = gmSquareVisibility({ ...terrain, tokens: terrain.tokens.filter(({ id }) => id !== door.id) })
  return gmFootprintCells(actor).some((origin) => gmFootprintCells(door).some((cell) =>
    gmActionCellDistance([origin], cell) <= rangeLimits.close && visible(origin, cell)))
}

export function leagueDoorProfile(state: LeagueBattle, owner: number, marker: number, disarm = false) {
  const { encounter } = state
  const door = encounter.tokens.find(({ id, door, publication }) => id === marker && door && publication?.visible !== false)
  const hero = state.heroes.find(({ id, fallen }) => id === owner && !fallen)
  const actor = linkedToken(encounter, { type: 'hero', id: owner })
  if (!door || !hero || !actor || door.door === 'open' || state.phase !== 'heroes'
    || state.missedFirstTurn?.includes(owner) && encounter.time.round === 1) return
  const sheet = deriveCharacter(hero.choices)
  const acting = leagueHeroInAntimagic(encounter, owner) ? projectLeagueMagicConditions(hero, state.effects[owner]) : hero
  const { active } = sheetConditionEffects(sheet, acting.choices.tracking)
  if (!currentResources(sheet, hero.choices.tracking).hp || hero.choices.tracking?.wildShape || gmImmobile([...active])
    || active.has('berserk')) return
  if (!leagueDoorCanReach(encounter, actor, door)) return
  const pick = sheet.gear.lines.find(({ item, carried }) => item.id === 'lockpick' && carried > 0)
  const difficulty = sheet.skillList.find(({ id }) => id === 'finesse')?.difficulty
  return { door, hero, sheet, pick, difficulty, handFree: sheet.gear.hands < 2, edge: (disarm ? trapFavor(hero, true, sheet.countPerk('archaeologist') > 0) : 0) - Number(active.has('confused')) - Number(active.has('blinded')),
    actionReady: !encounter.acted?.heroIds.includes(owner) }
}

export function openDoor(door: GmToken): GmToken {
  return { ...door, door: 'open', doorDurability: undefined, terrain: undefined, mapRole: 'opening' }
}

export function damageLeagueDoor(door: GmToken, damage: number): GmToken {
  const durability = door.doorDurability
  if (!durability || damage <= 0) return door
  const hp = durability.hp - damage
  return hp <= 0 ? openDoor(door) : { ...door, doorDurability: { ...durability, hp } }
}

export function advanceLeagueDoor(state: LeagueBattle, command: DoorCommand, disarm = false): LeagueBattle | undefined {
  const pending = state.pending?.kind === 'door-check' ? state.pending : undefined
  if (state.pending && !pending || state.phase !== 'heroes') return
  if (command.kind === 'door-open' || command.kind === 'door-pick') {
    if (pending) return
    const profile = leagueDoorProfile(state, command.hero, command.door)
    if (!profile) return
    if (command.kind === 'door-open') {
      if (profile.door.door !== 'closed' || !profile.handFree) return
      return { ...state, encounter: { ...state.encounter, tokens: state.encounter.tokens.map((token) =>
        token.id === command.door ? openDoor(token) : token) },
        lastDoor: { door: command.door, result: 'opened', noise: false, brokenPick: false } }
    }
    if (profile.door.door !== 'locked' || !profile.pick || profile.difficulty == null || !profile.handFree || !profile.actionReady) return
    return { ...state, pending: { kind: 'door-check', hero: command.hero, door: command.door } }
  }
  if (!pending) return
  const profile = leagueDoorProfile(state, pending.hero, pending.door, disarm)
  if (!profile?.pick || profile.difficulty == null || !profile.handFree || !profile.actionReady || profile.door.door !== 'locked') return
  if (command.kind === 'door-cancel') return pending.check ? undefined : { ...state, pending: undefined }
  if (command.kind === 'door-roll') {
    const rolled = rollCombatCheck(profile.hero, state.random, pending.check, profile.edge, command.choice)
    if (!rolled) return
    return { ...state, random: rolled.random, heroes: state.heroes.map((hero) => hero.id === rolled.hero.id ? rolled.hero : hero),
      pending: { ...pending, check: rolled.check } }
  }
  if (command.kind !== 'door-accept') return
  const roll = pending.check?.groups[0]
  if (!roll || command.takeLuck && roll.dice[0][0] !== 20) return
  const pass = edgedTotal(roll.dice[0], roll.edge, 0) >= profile.difficulty
  const brokenPick = !pass && profile.sheet.countPerk('master-breaker') === 0
  const hero = awardCritical(profile.hero, roll.dice[0][0] === 20, command.takeLuck)
  const removed = brokenPick ? planInventoryChange(hero.choices, profile.sheet, { id: 'lockpick',
    quantity: profile.pick.quantity - 1, carried: profile.pick.carried - 1 }) : undefined
  if (removed && 'error' in removed) return
  const mark = checkAccomplishment(pending.check, pass)
  const { encounter } = state
  return { ...state, pending: undefined,
    heroes: state.heroes.map((member) => member.id !== hero.id ? member
      : removed ? { ...hero, choices: { ...hero.choices, ...removed.patch } } : hero),
    encounter: { ...encounter, acted: { heroIds: [...encounter.acted?.heroIds ?? [], hero.id], enemyIds: encounter.acted?.enemyIds ?? [] },
      tokens: pass ? encounter.tokens.map((token) => token.id === pending.door ? openDoor(token) : token) : encounter.tokens },
    lastDoor: { door: pending.door, result: pass ? 'opened' : 'failed', noise: !pass, brokenPick },
    ...(mark && { checkMarks: [...new Set([...state.checkMarks ?? [], mark])] }) }
}
