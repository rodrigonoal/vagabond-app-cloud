import { addProfileEnemies } from '@vagabond/domain/gm-enemy-factory'
import { gmPlaceSizedParticipant } from '@vagabond/domain/gm-size'
import { sceneryDraft } from '@vagabond/domain/gm-scenery'
import type { GmSceneryId } from '@vagabond/domain/gm-scenery'
import { encounterSnapshot, newEncounter, nextGmId } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmHero, GmToken } from '@vagabond/domain/gm-table'

// The central aisle connects the south door to the hearth. The two rows
// reserved for each hero also fit a centaur's existing north/south footprint.
const party = [[5, 6], [6, 8], [3, 5], [7, 6]]
const opponents = [
  ['bandit', 'Bandido', 'Bandit', 9, 5],
  ['thug', 'Capanga', 'Thug', 11, 6],
  ['archer', 'Arqueiro', 'Archer', 9, 2],
] as const

export function tavernEncounter(id: number, heroes: readonly GmHero[], english: boolean) {
  const group = heroes.slice(0, party.length)
  const tokens: GmToken[] = []
  const wall = (x: number, y: number, width: number, height: number) => tokens.push({
    id: nextGmId(tokens), kind: 'object', symbol: 'wall', terrain: 'wall', name: '', color: 'steel', x, y, width, height,
  })
  const place = (asset: GmSceneryId, x: number, y: number, mirrored = false, vertical = false) => tokens.push({
    ...sceneryDraft(asset), id: nextGmId(tokens), x, y, mirrored,
    ...(vertical && { width: 1, height: 2 }),
    ...(asset !== 'chair' && asset !== 'bench' && { terrain: 'wall', mapRole: 'obstacle' } as const),
  })
  const dining = (x: number, y: number) => {
    place('table', x, y)
    place('chair', x-1, y)
    place('chair', x+2, y, true)
  }
  wall(0, 0, 14, 1)
  wall(0, 1, 1, 9)
  wall(13, 1, 1, 9)
  wall(0, 10, 6, 1)
  wall(7, 10, 7, 1)
  tokens.push({ id: nextGmId(tokens), kind: 'object', symbol: 'door', color: 'ink', name: '',
    x: 6, y: 10, door: 'open', mapRole: 'opening' })
  place('bookshelf', 1, 1)
  place('fireplace', 5, 1)
  place('cabinet', 11, 1)
  place('barrel', 12, 1)
  place('counter', 8, 3)
  place('counter', 10, 3, true)
  place('counter', 11, 4, false, true)
  place('barrel', 12, 3)
  dining(3, 3)
  dining(9, 8)
  place('bench', 9, 9)
  place('barrel', 1, 8)
  place('barrel', 2, 8)
  place('crate', 1, 9)
  wall(1, 7, 2, 1)

  let board: GmEncounter = { ...newEncounter(id, english ? 'The Copper Cup' : 'A Caneca de Cobre'),
    surface: 'wood', columns: 14, rows: 11, heroIds: group.map(hero => hero.id), tokens }
  for (const [i, hero] of group.entries()) {
    const [x,y] = party[i]
    board = gmPlaceSizedParticipant(board, { type: 'hero', id: hero.id }, {x,y}, hero)
  }
  for (const [profile, pt, en, x, y] of opponents) {
    board = addProfileEnemies(board, profile, english ? en : pt, 1)
    board = gmPlaceSizedParticipant(board, { type: 'creature', id: board.enemies.at(-1)!.id }, {x,y})
  }
  return { ...board, prepared: encounterSnapshot(board) }
}
