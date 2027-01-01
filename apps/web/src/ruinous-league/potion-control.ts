import { deriveCharacter } from '@vagabond/domain/character'
import { gmRecipientImmune } from '@vagabond/domain/gm-resolution'
import { gmTokenSide } from '@vagabond/domain/gm-size'
import { gmLimits, linkedToken, type GmEnemy } from '@vagabond/domain/gm-table'
import { gmFinishEffect } from '@vagabond/domain/gm-tactical-events'
import { edgedTotal, type QuickDiceResult } from '@vagabond/domain/quick-roll'
import { recordLeagueRoundCondition } from './combat-conditions'
import { awardCritical, checkAccomplishment } from './combat-dice'
import { leagueCombatHero } from './combat-hero'
import type { LeagueBattle } from './combat-round'
import { controlType, isControl, type ControlDrink } from './control-dose'
import { leagueCombatTerrain, leagueEnemyInAntimagic } from './enemy-antimagic'
import { leagueShotBlock } from './hero-attack'
import { leagueBlessed, rollBlessedSave, type SaveRoll } from './spell-bless'
import { canMaintainFocus, planLeagueFocus, startLeagueFocus, updateLeaguePaidFocus } from './spell-focus'

export type Control = { hero: number; enemy: number; potion: ControlDrink; commanded?: number; moved?: number; acted?: number }
type Attempt = Pick<Control, 'hero' | 'enemy' | 'potion'> & { cost: 'action' | 'move' }
export type ControlSave = Attempt & { kind: 'control'; check: QuickDiceResult; blessing?: number }
export type ControlCommand = Attempt & { kind: 'control-roll'; choice: SaveRoll }
  | { kind: 'control-accept'; takeLuck?: true; useAction?: true }
  | { kind: 'command-control'; hero: number; cost: 'action' | 'move' }
  | { kind: 'control-passage'; hero: number }

export function controlTargets(state: LeagueBattle, id: number, potion: ControlDrink) {
  const board = state.encounter
  const actor = linkedToken(board, { type: 'hero', id })
  if (!actor || !state.heroes.some(h => h.id === id && !h.fallen && h.potions?.some(p => p.id === potion))) return []
  return board.enemies.flatMap(enemy => {
    const token = linkedToken(board, { type: 'creature', id: enemy.id })
    if (!enemy.hp || !token || token.publication?.visible === false || gmTokenSide(token) !== 'opposition') return []
    const reason = !controlType(enemy.profileId, potion) ? 'type' : gmRecipientImmune({ type: 'creature',
      participant: enemy, id: enemy.id, name: enemy.name }, 'charmed') ? 'immune'
      : leagueShotBlock(leagueCombatTerrain(board), actor, token, null) ? 'wall'
      : leagueEnemyInAntimagic(board, enemy.id) ? 'antimagic'
      : (enemy.effects?.length ?? 0) >= gmLimits.counters ? 'full' : undefined
    return [{ enemy, reason }]
  })
}

export function controlProfile(state: LeagueBattle, attempt: Attempt) {
  const { hero, enemy, potion } = attempt
  const member = state.heroes.find(h => h.id === hero)
  if (!member || state.phase !== 'heroes' || state.secondWeapons?.[hero] || !isControl(potion)
    || state.control?.some(c => c.hero === hero) || !canMaintainFocus(member)
    || !controlTargets(state, hero, potion).some(o => o.enemy.id === enemy && !o.reason)) return
  const actor = leagueCombatHero(member, state.effects[hero])
  const plan = planLeagueFocus(state.focus, member, potion)
  if (actor.saves.will == null || !plan?.next) return
  return { member, difficulty: actor.saves.will, edge: -Number(actor.conditions.includes('confused')),
    replaces: plan.replaces, luck: actor.combat?.luck ?? 0 }
}

export function controlPass(check: QuickDiceResult, difficulty: number, blessing = 0) {
  const group = check.groups[0]
  return edgedTotal(group.dice[0], group.edge, 0) + blessing >= difficulty
}

function controlBeing(enemy: GmEnemy, command: Control) {
  const next = recordLeagueRoundCondition(enemy, 'charmed', command.potion)
  return { ...next, effects: next.effects?.map(e => e.name !== command.potion ? e
    : { ...e, timing: 'manual' as const, remaining: undefined, charmCaster: command.hero }) }
}

export function tryControl(state: LeagueBattle, command: Extract<ControlCommand, { kind: 'control-roll' | 'control-accept' }>) {
  const pending = state.pending?.kind === 'control' ? state.pending : undefined
  if (state.pending && !pending) return
  const attempt = pending ?? (command.kind === 'control-roll' ? command : undefined)
  if (!attempt) return
  const { hero, enemy, potion, cost } = attempt
  const profile = controlProfile(state, attempt)
  if (!profile) return
  const { member, edge } = profile
  if (command.kind === 'control-roll') {
    if (command.hero !== hero || command.enemy !== enemy || command.cost !== cost || command.potion !== potion) return
    const rolled = rollBlessedSave(state.random, member, pending?.check, edge, command.choice,
      !!leagueBlessed(state, hero), pending?.blessing)
    if (!rolled) return
    return { ...state, random: rolled.random, heroes: state.heroes.map(h => h === member ? rolled.hero : h),
      pending: { kind: 'control' as const, hero, enemy, potion, cost, check: rolled.check, blessing: rolled.blessing } }
  }
  if (!pending || command.takeLuck && command.useAction ||
    (command.takeLuck || command.useAction) && pending.check.groups[0].dice[0][0] !== 20) return
  const paid = awardCritical(member, pending.check.groups[0].dice[0][0] === 20, command.takeLuck)
  if (!paid) return
  const passed = controlPass(pending.check, profile.difficulty, pending.blessing)
  const mark = checkAccomplishment(pending.check, passed)
  const focus = startLeagueFocus(state.focus, member, { spell: potion, targets: [hero] })
  if (!focus || focus === state.focus) return
  const result: LeagueBattle = { ...state, pending: undefined,
    focus: passed ? focus : updateLeaguePaidFocus(focus, hero, potion),
    heroes: state.heroes.map(h => h === member ? paid : h),
    ...(mark && { checkMarks: [...new Set([...state.checkMarks ?? [], mark])] }) }
  if (!passed) return result
  const bond = { hero, enemy, potion, ...(command.useAction && { commanded: state.encounter.time.round }) }
  const board = state.encounter
  // The creature stands down. It is neither a summoned ally nor a casualty.
  return { ...result, control: [...state.control ?? [], bond], encounter: { ...board,
    enemies: board.enemies.map(e => e.id === enemy ? controlBeing(e, bond) : e),
    tokens: board.tokens.map(t => t.enemyId === enemy ? { ...t, side: 'neutral' as const } : t) } }
}

export function releaseControl(state: LeagueBattle, command: Control, passage = false): LeagueBattle {
  const board = state.encounter
  const control = state.control?.filter(c => c !== command)
  const focus = state.focus?.[command.hero]?.some(f => f.spell === command.potion)
    ? updateLeaguePaidFocus(state.focus, command.hero, command.potion) : state.focus
  return { ...state, focus, control: control?.length ? control : undefined,
    encounter: { ...board, tokens: passage ? board.tokens : board.tokens.map(t => t.enemyId !== command.enemy ? t
      : { ...t, side: 'opposition' as const }),
    enemies: board.enemies.map(e => {
      const fx = e.id === command.enemy && e.effects?.find(effect => effect.name === command.potion)
      return fx ? gmFinishEffect(e, fx, undefined, true) : e
    }) } }
}

export function syncControl(state: LeagueBattle) {
  for (const bond of state.control ?? []) {
    const enemy = state.encounter.enemies.find(e => e.id === bond.enemy)
    if (state.phase !== 'heroes' && state.phase !== 'enemies' || !enemy?.hp ||
      !enemy.effects?.some(e => e.charmCaster === bond.hero && e.name === bond.potion)
      || !state.focus?.[bond.hero]?.some(f => f.spell === bond.potion)
      || !state.heroes.some(h => !h.fallen && h.id === bond.hero && h.potions?.some(p => p.id === bond.potion)))
      state = releaseControl(state, bond)
  }
  return state
}

export function controlDifficulty(state: LeagueBattle, id: number) {
  const caster = state.heroes.find(h => h.id === id)
  return caster && deriveCharacter(caster.choices).skillList.find(s => s.id === 'leadership')?.difficulty
}
