import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { gmMovementDistance, gmMovementLeg } from '@vagabond/domain/gm-path'
import { gmLimits, linkedToken, moveGmToken, nextGmId, toggleGmActed } from '@vagabond/domain/gm-table'
import type { GmCreatureGripKind, GmEncounter, GmEnemy, GmGripKind, GmToken } from '@vagabond/domain/gm-table'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { gmFinishEffect } from '@vagabond/domain/gm-tactical-events'
import { recordCombatExpenditure, unobstructedCombatLandings } from './combat-movement'
import type { CombatMovement } from './combat-movement'
import { acceptsGrip, gripDistance, grippingCreatures, liveCreatureGrip } from './combat-contact'
import type { HeroLink } from './PlayArea'
import type { HeroSpellCondition } from './spell-effects'

export type GripEscape = { actor: number; source: number; round: number; save: 'fortitude' | 'reflex'; difficulty: number; dice: number[]; hinder?: number }

export function isGripEscape(value: unknown): value is GripEscape {
  if (!value || typeof value !== 'object') return false
  const roll = value as GripEscape
  const integer = (value: number, min: number, max: number) => Number.isInteger(value) && value >= min && value <= max
  return integer(roll.actor, 1, gmLimits.heroes) && integer(roll.source, 1, gmLimits.number) && integer(roll.round, 1, gmLimits.number)
    && (roll.save === 'fortitude' || roll.save === 'reflex') && integer(roll.difficulty, -gmLimits.number, gmLimits.number)
    && Array.isArray(roll.dice) && integer(roll.dice.length, 1, roll.save === 'reflex' ? 2 : 1)
    && roll.dice.every(face => integer(face, 1, 20)) && (roll.hinder === undefined || integer(roll.hinder, 1, 6))
}

export function rollGripEscape(hero: HeroLink, actor: number, source: number, round: number, save: GripEscape['save']): GripEscape | undefined {
  const difficulty = hero.saves?.[save]
  if (difficulty == null) return
  const count = save === 'reflex' && hero.heroClass === 'dancer' ? 2 : 1
  const dice = rollQuickDice([{ sides: 20, count }]).groups[0]!.dice.map(chain => chain[0]!)
  const hindered = hero.conditionIds?.includes('confused')
    && !(save === 'reflex' && (hero.ancestry === 'halfling' || hero.ancestry === 'goblin'))
  const hinder = hindered ? rollQuickDice([{ sides: 6, count: 1 }]).groups[0]!.dice[0]![0] : undefined
  return { actor, source, round, save, difficulty, dice, hinder }
}

export function gripEscapePassed(roll: GripEscape) {
  const face = Math.max(...roll.dice)
  return face === 20 || face - (roll.hinder ?? 0) >= roll.difficulty
}

export const gripName = (kind: GmGripKind) => kind === 'frog-tongue' ? 'Língua' : kind === 'crocodile-bite' ? 'Mordida' : 'Agarrão'

function pullClose(board: GmEncounter, motion: CombatMovement | undefined, source: GmToken, target: GmToken) {
  if (gripDistance(board, source, target) <= 1) return board
  const occupied = new Set(board.tokens.filter(token => token.id !== target.id && !token.allowPassage
    && !board.enemies.some(enemy => enemy.id === token.enemyId && enemy.hp === 0)).flatMap(token => gmFootprintCells(token))
    .map(cell => cell.x + ',' + cell.y))
  const candidates = unobstructedCombatLandings(board, motion, target).filter(point => gripDistance(board, source, { ...target, ...point }) === 1)
    .sort((a, b) => gmMovementDistance(target, a) - gmMovementDistance(target, b) || a.y - b.y || a.x - b.x)
  const landing = candidates.find(point => gmMovementLeg(target, point, step => ({
    blocked: gmFootprintCells({ ...target, ...step }).some(cell => {
      const key = cell.x + ',' + cell.y
      return occupied.has(key) || motion?.terrain[key] === 'wall'
    }),
  })).cost !== Infinity)
  return landing ? moveGmToken(board, target.id, landing.x, landing.y) : board
}

export function applyCreatureGrip(board: GmEncounter, motion: CombatMovement | undefined, enemy: number, target: GmToken,
  kind: GmCreatureGripKind, smallHero?: boolean): GmEncounter {
  const source = linkedToken(board, { id: enemy, type: 'creature' })
  if (!source || !acceptsGrip(board, source, target, kind, smallHero)) return board
  const moved = kind === 'frog-tongue' ? pullClose(board, motion, source, target) : board
  return { ...moved, tokens: moved.tokens.map(token => token === source ? { ...token, grip: { kind, target: target.id } } : token) }
}

export function escapeCreatureGrip(board: GmEncounter, movement: CombatMovement | undefined, marker: GmToken, sourceId?: number) {
  const victim = board.enemies.find(enemy => enemy.id === marker.enemyId)
  if (!victim?.hp || board.acted?.enemyIds.includes(victim.id)
    || victim.conditions.some(id => id === 'incapacitated' || id === 'paralyzed' || id === 'unconscious' || id === 'berserk')) return
  const source = grippingCreatures(board, marker.id, movement).find(token => token.enemyId !== undefined && (sourceId === undefined || sourceId === token.id))
  if (!source) return
  return releaseEnemyGrip(board, movement, marker, source)
}

export function releaseHeroGrips(board: GmEncounter, actors?: readonly number[]) {
  if (!actors?.length || !board.tokens.some(token => token.heroId !== undefined && actors.includes(token.heroId) && token.grip?.kind === 'hero-grapple')) return board
  return { ...board, tokens: board.tokens.map(token => token.heroId !== undefined && actors.includes(token.heroId) && token.grip?.kind === 'hero-grapple'
    ? { ...token, grip: undefined } : token) }
}

export function releaseEnemyGrip(board: GmEncounter, movement: CombatMovement | undefined, marker: GmToken, source: GmToken) {
  const released = { ...board, tokens: board.tokens.map(token => token === source ? { ...token, grip: undefined } : token) }
  const { tactical } = syncCombatGrips(released, movement)
  return { source, board: toggleGmActed(tactical, 'enemyIds', marker.enemyId!),
    movement: recordCombatExpenditure(tactical, movement, marker.id, 'escape', undefined, true) }
}

function syncEnemyGrips(enemy: GmEnemy, held: ReadonlyMap<number, GmGripKind> | undefined) {
  let next = (enemy.effects ?? []).reduce((value, effect) => effect.grip !== undefined && !held?.has(effect.grip)
    ? gmFinishEffect(value, effect, undefined, true) : value, enemy)
  for (const [grip, kind] of held ?? []) {
    const effects = next.effects ?? []
    if (effects.some(effect => effect.grip === grip) || effects.length >= gmLimits.counters) continue
    const already = next.conditions.includes('restrained')
    const endsCondition = !already || effects.some(effect => effect.condition === 'restrained' && effect.endsCondition)
    next = { ...next,
      conditions: already ? next.conditions : [...next.conditions, 'restrained'],
      effects: [...effects, { id: nextGmId(effects), name: gripName(kind), condition: 'restrained', timing: 'manual', endsCondition, grip }] }
  }
  return next
}

export function syncCombatGrips(board: GmEncounter, motion: CombatMovement | undefined, heroEffects?: HeroSpellCondition[]) {
  if (!board.tokens.some(token => token.grip) && !heroEffects?.some(effect => effect.grip !== undefined)
    && !board.enemies.some(enemy => enemy.effects?.some(effect => effect.grip !== undefined))) return { tactical: board, heroes: heroEffects }
  const held = new Map<number, Map<number, GmGripKind>>()
  const tokens = board.tokens.map(source => {
    if (!source.grip) return source
    const grip = liveCreatureGrip(board, source, motion)
    const disabled = source.heroId !== undefined && heroEffects?.some(effect => effect.actor === source.heroId && !effect.outsideArea
      && (effect.condition === 'paralyzed' || effect.condition === 'unconscious'))
    if (!grip || disabled) return { ...source, grip: undefined }
    const grips = held.get(grip.target) ?? new Map()
    grips.set(source.id, grip.kind)
    held.set(grip.target, grips)
    return source
  })
  const enemies = board.enemies.map(enemy => {
    const marker = tokens.find(token => token.enemyId === enemy.id)
    return syncEnemyGrips(enemy, marker && held.get(marker.id))
  })
  const remaining = heroEffects?.filter(effect => effect.grip === undefined || held.get(effect.token)?.has(effect.grip)) ?? []
  const added = tokens.flatMap(token => {
    if (token.heroId === undefined) return []
    const actor = token.heroId
    return Array.from(held.get(token.id)?.keys() ?? []).filter(grip => !remaining.some(effect => effect.token === token.id && effect.grip === grip))
      .map((grip): HeroSpellCondition => ({ actor, token: token.id, condition: 'restrained', grip,
        duration: { key: 'grip-' + grip, round: board.time.round, continual: true } }))
  })
  const tactical = tokens.some((token, index) => token !== board.tokens[index]) || enemies.some((enemy, index) => enemy !== board.enemies[index])
    ? { ...board, tokens, enemies } : board
  return { tactical, heroes: added.length ? [...remaining, ...added] : remaining.length === heroEffects?.length ? heroEffects : remaining.length ? remaining : undefined }
}
