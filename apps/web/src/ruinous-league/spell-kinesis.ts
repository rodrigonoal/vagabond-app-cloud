import { feetPerSquare } from '@vagabond/domain/distance'
import { rangeLimits } from '@vagabond/domain/gear'
import { gmFootprintCells, gmFootprintsOverlap, type GmPoint } from '@vagabond/domain/gm-grid'
import { gmTraceMovement } from '@vagabond/domain/gm-path'
import { gmTokenSize } from '@vagabond/domain/gm-size'
import { canPlaceToken, type GmEncounter, type GmToken } from '@vagabond/domain/gm-table'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { leagueCombatTerrain } from './enemy-antimagic'
import { recordLeagueTravel } from './league-travel'
import { damageLeagueDoor } from './doors'

export type Launch = { target: number; to: GmPoint; struck?: number; damage?: number }
export const launching = (spell: unknown, mode: unknown) => spell === 'kinesis' && (mode === 'effect' || mode === 'both')

export function launchLimit(board: GmEncounter, id: number, level: number) {
  const subject = board.tokens.find(t => t.enemyId === id && t.publication?.visible !== false)
  const enemy = board.enemies.find(e => e.id === id && e.hp > 0)
  const hd = gmReferenceProfileById.get(enemy?.profileId ?? '')?.hd
  if (!subject || !enemy || !hd) return
  const size = gmTokenSize(subject, board.enemies, [])
  const secured = !!subject.grapple || enemy.conditions.includes('restrained') || board.tokens.some(t => t.grapple?.by === subject.id)
  return { subject, hd, size, secured, required: Math.max(0, size, hd - level) }
}

// Fly along the GM grid ray. The last unoccupied anchor becomes the landing
// cell. A collision on the first step still hits both participants.
export function planLaunch(board: GmEncounter, id: number, to: GmPoint, level: number, steps: number,
  fallen: ReadonlySet<number>) {
  const limit = launchLimit(board, id, level)
  if (!limit || limit.secured || steps < limit.required || board.grid?.mode === 'hex'
    || !Number.isInteger(to.x) || !Number.isInteger(to.y) || !canPlaceToken(board, to.x, to.y)) return
  const { subject } = limit
  const range = (p: GmPoint) => Math.hypot(subject.x - p.x, subject.y - p.y) * feetPerSquare
  if (!range(to) || range(to) > rangeLimits.near) return
  const obstacles = leagueCombatTerrain(board).tokens.filter(t => t.id !== subject.id && t.publication?.visible !== false &&
    (t.enemyId ? board.enemies.some(e => e.id === t.enemyId && e.hp > 0)
      : t.heroId ? !fallen.has(t.heroId) : t.terrain === 'wall' || t.spellIce || t.doorDurability))
  const path: GmPoint[] = []
  gmTraceMovement(subject, [], to, undefined, p => path.push(p))
  let landing = { x: subject.x, y: subject.y }
  let hit: GmToken | undefined
  for (const point of path) {
    const candidate = { ...subject, ...point }
    if (gmFootprintCells(candidate).some(p => !canPlaceToken(board, p.x, p.y))) return
    hit = obstacles.find(t => gmFootprintsOverlap(candidate, t))
    if (hit) break
    landing = point
  }
  return { subject, hit, landing, feet: range(landing) }
}

export function launchPoints(board: GmEncounter, token: GmToken) {
  const points: GmPoint[] = []
  const radius = Math.floor(rangeLimits.near / feetPerSquare)
  for (let y = Math.max(0, token.y - radius); y <= Math.min(board.rows - 1, token.y + radius); y++) {
    for (let x = Math.max(0, token.x - radius); x <= Math.min(board.columns - 1, token.x + radius); x++) {
      const distance = Math.hypot(x - token.x, y - token.y)
      if (distance && distance <= radius) points.push({ x, y })
    }
  }
  return points
}

export function resolveLaunch(board: GmEncounter, plan: NonNullable<ReturnType<typeof planLaunch>>, rolled: number) {
  const { subject, hit, landing } = plan
  const damage = hit?.doorDurability && Math.min(hit.doorDurability.hp, Math.max(0, rolled - hit.doorDurability.armor))
  const receipt: Launch = { target: subject.enemyId!, to: landing, struck: hit?.id, damage }
  const tokens = board.tokens.map(t => {
    if (damage && t.id === hit?.id) return damageLeagueDoor(t, damage)
    if (t.id !== subject.id || !plan.feet) return t
    const next = { ...t, ...landing }
    recordLeagueTravel(t, next, [landing])
    return next
  })
  return { encounter: { ...board, tokens }, receipt }
}
