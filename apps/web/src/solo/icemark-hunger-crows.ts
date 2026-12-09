import { gmFootprintCells, gmGridSteps } from '@vagabond/domain/gm-grid'
import { gmLimits, linkedToken, placeParticipant } from '@vagabond/domain/gm-table'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import { addProfileEnemies } from '../sheet/GmEnemies'
import type { Text } from './catalog'
import type { CombatMovement } from './combat-movement'
import type { EnemyGroup } from './icemark-missions'

// Icemark p. 363. Roll one d10 per bird, with a Gorecrow on each 10.
export const hungerCrowName: Text = ['Corvo Faminto', 'Hunger Crow']
export const gorecrowName: Text = ['Corvo da Carnificina', 'Gorecrow']

export function hungerCrowRoster(count: number, faces: readonly number[], reinforcements = 0) {
  const greater = faces.filter(face => face === 10).length
  const roster: EnemyGroup[] = [
    { profile: 'hunger-crow', name: hungerCrowName, count: faces.length - greater + reinforcements },
    { profile: 'gorecrow', name: gorecrowName, count: greater },
  ]
  return { roster: roster.filter(group => group.count > 0), remaining: count - faces.length }
}

export function fallenHungerCrows(board?: GmEncounter) {
  return board?.enemies.filter(enemy => enemy.hp === 0 && (enemy.profileId === 'hunger-crow' || enemy.profileId === 'gorecrow')).length ?? 0
}

export function hungerCrowSpoils(faces: readonly number[]) {
  const feathers = faces.filter(face => face <= 3).length
  return [
    { name: ['Pena de Corvo', 'Crow Feather'] as Text, note: ['Alquimia · Icemark p. 363', 'Alchemy · Icemark p. 363'] as Text, quantity: feathers },
    { name: ['Olho de Corvo', 'Crow’s Eye'] as Text, note: ['Alquimia · Icemark p. 363', 'Alchemy · Icemark p. 363'] as Text, quantity: faces.length - feathers },
  ].filter(material => material.quantity > 0)
}

export function summonHungerCrow(board: GmEncounter, source: number, movement?: CombatMovement) {
  if (board.enemies.length >= gmLimits.enemies) return board
  const marker = linkedToken(board, { id: source, type: 'creature' })
  const hex = board.grid?.mode === 'hex'
  const occupied = new Set(board.tokens.flatMap(token => gmFootprintCells(token, hex)).map(point => point.x + ',' + point.y))
  const origin = marker ?? { x: 0, y: 0 }
  let landing = { x: 0, y: 0 }
  let distance = Infinity
  for (let y = 0; y < board.rows; y++) {
    for (let x = 0; x < board.columns; x++) {
      const key = x + ',' + y
      if (occupied.has(key) || movement?.terrain[key] === 'wall') continue
      const steps = gmGridSteps(origin, { x, y }, hex)
      if (steps < distance) {
        landing = { x, y }
        distance = steps
      }
    }
  }
  if (!Number.isFinite(distance)) return board
  const reinforced = addProfileEnemies(board, 'hunger-crow', hungerCrowName[0], 1)
  const bird = reinforced.enemies.at(-1)
  return bird && reinforced !== board
    ? placeParticipant(reinforced, { type: 'creature', id: bird.id }, landing.x, landing.y)
    : board
}
