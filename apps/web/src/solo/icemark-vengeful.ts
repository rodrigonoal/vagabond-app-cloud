import { gmFootprintCells, gmGridSteps } from '@vagabond/domain/gm-grid'
import { linkedToken, nextGmId, patchGmEnemy, placeParticipant, removeGmEnemy } from '@vagabond/domain/gm-table'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import { addProfileEnemies } from '../sheet/GmEnemies'
import type { Text } from './catalog'
import type { CombatMovement } from './combat-movement'
import type { EnemyGroup } from './icemark-missions'

export const vengefulProfile = 'vengeful-icemark'
export const skeletonServantProfile = 'skeleton-servant-icemark'
export const vengefulName: Text = ['O Vingativo', 'The Vengeful']
const servantName: Text = ['Servo Esqueleto', 'Skeleton Servant']
export type GuardReturn = { enemy: number; round: number }

export function vengefulRoster(companySize: number): EnemyGroup[] {
  const ruler: EnemyGroup = { profile: vengefulProfile, name: vengefulName, count: 1, morale: null }
  const guards: EnemyGroup = { profile: skeletonServantProfile, name: servantName, count: companySize - 1, morale: null }
  return companySize > 1 ? [ruler, guards] : [ruler]
}

export function vengefulSlain(board: GmEncounter) {
  return board.enemies.some(enemy => enemy.profileId === vengefulProfile && enemy.hp === 0)
}

function raiseGuard(board: GmEncounter, ruler: number, fallen: number, movement?: CombatMovement) {
  const marker = linkedToken(board, { id: ruler, type: 'creature' })
  if (!marker) return board
  const hex = board.grid?.mode === 'hex'
  const origin = gmFootprintCells(marker, hex)
  const dead = new Set(board.enemies.filter(enemy => !enemy.hp).map(enemy => enemy.id))
  const occupied = board.tokens.filter(token => token.enemyId === undefined || !dead.has(token.enemyId))
  const cells = new Set(occupied.flatMap(token => gmFootprintCells(token, hex)).map(point => point.x + ',' + point.y))
  for (let y = Math.max(0, marker.y - 1); y < Math.min(board.rows, marker.y + (marker.height ?? 1) + 1); y++) {
    for (let x = Math.max(0, marker.x - 1); x < Math.min(board.columns, marker.x + (marker.width ?? 1) + 1); x++) {
      const key = x + ',' + y
      if (cells.has(key) || movement?.terrain[key] === 'wall' || !origin.some(point => gmGridSteps(point, { x, y }, hex) === 1)) continue
      const withoutCorpse = removeGmEnemy(board, fallen)
      const raised = addProfileEnemies(withoutCorpse, skeletonServantProfile, servantName[0], 1)
      const servant = raised.enemies.at(-1)
      if (!servant || raised === withoutCorpse) return board
      const id = nextGmId(board.enemies)
      const withNewGuard = patchGmEnemy(raised, servant.id, enemy => ({ ...enemy, id }))
      const placed = placeParticipant(withNewGuard, { type: 'creature', id }, x, y)
      if (placed === withNewGuard) return board
      const tokenId = nextGmId(board.tokens)
      return { ...placed, tokens: placed.tokens.map(token => token.enemyId === id ? { ...token, id: tokenId } : token) }
    }
  }
  return board
}

// Icemark p. 308. Each death gets one attempt when the following round opens.
export function resolveVengefulGuard(previous: GmEncounter, board: GmEncounter, queue: GuardReturn[] | undefined, movement?: CombatMovement) {
  const ruler = board.enemies.find(enemy => enemy.profileId === vengefulProfile && enemy.hp > 0)
  if (!ruler) return { board, queue: undefined, arrivals: 0 }
  const standing = new Set(previous.enemies.filter(enemy => enemy.profileId === skeletonServantProfile && enemy.hp > 0).map(enemy => enemy.id))
  const fallen = board.enemies.filter(enemy => enemy.profileId === skeletonServantProfile && enemy.hp === 0)
  const pending = (queue ?? []).filter(entry => fallen.some(enemy => enemy.id === entry.enemy))
  for (const enemy of fallen) {
    if (standing.has(enemy.id) && !pending.some(entry => entry.enemy === enemy.id))
      pending.push({ enemy: enemy.id, round: previous.time.round + 1 })
  }
  let next = board
  let arrivals = 0
  for (const entry of pending) {
    if (entry.round !== board.time.round) continue
    const raised = raiseGuard(next, ruler.id, entry.enemy, movement)
    if (raised !== next) arrivals++
    next = raised
  }
  const remaining = pending.filter(entry => entry.round > board.time.round)
  const scheduled = queue?.length === remaining.length && remaining.every((entry, index) => entry === queue[index])
    ? queue : remaining.length ? remaining : undefined
  return { board: next, queue: scheduled, arrivals }
}
