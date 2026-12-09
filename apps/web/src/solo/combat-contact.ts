import { feetPerSquare } from '@vagabond/domain/distance'
import { rangeLimits } from '@vagabond/domain/gear'
import { gmFootprintCells, gmFootprintDistance } from '@vagabond/domain/gm-grid'
import { gmMovementLeg } from '@vagabond/domain/gm-path'
import { gmSizes } from '@vagabond/domain/gm-table'
import type { GmCreatureGripKind, GmEncounter, GmHeroGrip, GmToken } from '@vagabond/domain/gm-table'
import { creatureVariants, gmCreatureById } from '@vagabond/rulebook/gm-creatures'
import type { CombatMovement } from './combat-movement'
import { enemyImmuneToCondition } from './spell-effects'

export function creatureSize(board: GmEncounter, token: GmToken, smallHero = false) {
  if (token.size) return gmSizes.indexOf(token.size)
  if (token.heroId !== undefined && smallHero) return 0
  const enemy = board.enemies.find(item => item.id === token.enemyId)
  const profile = enemy?.profileId ? gmCreatureById.get(enemy.profileId) : undefined
  const variant = profile && creatureVariants(profile)[enemy?.variant ?? 0]
  const size = variant ? gmSizes.findIndex(size => size === variant.size.toLowerCase()) : -1
  const area = (token.width ?? 1) * (token.height ?? 1)
  return size >= 0 ? size : area >= 17 ? 5 : area >= 10 ? 4 : area >= 5 ? 3 : area > 1 ? 2 : 1
}

export function attackLineClear(board: GmEncounter, motion: CombatMovement | undefined,
  from: Parameters<typeof gmFootprintCells>[0], to: Parameters<typeof gmFootprintCells>[0]) {
  if (board.grid?.mode === 'hex' || !motion || !Object.values(motion.terrain).includes('wall')) return true
  const targets = gmFootprintCells(to)
  return gmFootprintCells(from).some(origin => targets.some(point => gmMovementLeg(origin, point,
    cell => ({ blocked: motion.terrain[`${cell.x},${cell.y}`] === 'wall' })).cost !== Infinity))
}

export function grippingCreatures(board: GmEncounter, token: number, movement?: CombatMovement) {
  return board.tokens.filter(source => source.grip?.target === token && liveCreatureGrip(board, source, movement))
}

export const gripReach = { 'frog-tongue': rangeLimits.near / feetPerSquare, 'crocodile-bite': 1 }
export const gripDistance = (board: GmEncounter, a: GmToken, b: GmToken) => gmFootprintDistance(a, b, board.grid?.mode === 'hex')

export function creatureGripKind(profile?: string): GmCreatureGripKind | undefined {
  if (profile === 'frog-toad-giant') return 'frog-tongue'
  if (profile === 'alligator-crocodile' || profile === 'alligator-crocodile-giant') return 'crocodile-bite'
}

export function acceptsGrip(board: GmEncounter, source: GmToken, target: GmToken, kind: GmCreatureGripKind, smallHero?: boolean) {
  const sizeLimit = kind === 'frog-tongue' ? 1 : creatureSize(board, source)
  return target.kind !== 'object' && target.id !== source.id && creatureSize(board, target, smallHero) <= sizeLimit
}

export function heroGripInReach(board: GmEncounter, source: GmToken, target: GmToken, grip: Pick<GmHeroGrip, 'reach' | 'size'>, motion?: CombatMovement) {
  const enemy = board.enemies.find(enemy => enemy.id === target.enemyId)
  return source.heroId !== undefined && !!enemy?.hp && !enemyImmuneToCondition(enemy, 'restrained')
    && creatureSize(board, target) <= gmSizes.indexOf(grip.size) + 1
    && gripDistance(board, source, target) <= grip.reach && attackLineClear(board, motion, source, target)
}

export function liveCreatureGrip(board: GmEncounter, source: GmToken, motion?: CombatMovement) {
  const grip = source.grip
  if (!grip) return
  const enemy = board.enemies.find(enemy => enemy.id === source.enemyId)
  const target = board.tokens.find(token => token.id === grip.target)
  if (grip.kind === 'hero-grapple') {
    if (target && heroGripInReach(board, source, target, grip, motion)) return { ...grip, source, victim: target }
    return
  }
  if (enemy?.hp && !enemy.conditions.some(id => id === 'incapacitated' || id === 'paralyzed' || id === 'unconscious')
    && creatureGripKind(enemy.profileId) === grip.kind && target && acceptsGrip(board, source, target, grip.kind)
    && !board.enemies.some(enemy => enemy.id === target.enemyId && !enemy.hp)
    && gripDistance(board, source, target) <= gripReach[grip.kind] && attackLineClear(board, motion, source, target)) return { ...grip, source, victim: target }
}
