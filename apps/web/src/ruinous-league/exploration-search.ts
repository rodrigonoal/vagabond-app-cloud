import { rangeLimits } from '@vagabond/domain/gear'
import { gmActionCellDistance } from '@vagabond/domain/gm-action-range'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmImmobile, gmSquareVisibility } from '@vagabond/domain/gm-movement'
import { canPlaceToken, linkedToken } from '@vagabond/domain/gm-table'
import type { GmToken } from '@vagabond/domain/gm-table'
import { leagueCombatHero } from './combat-hero'
import { markExpedition } from './expedition-xp'
import { advanceExplorationScene } from './exploration-clock'
import type { Exploration } from './exploration'
import type { PartySave } from './party-save'

export type Searchable = { room: number; token: number }
export type SearchReceipt = { scene?: number; point: GmPoint; traps: number; discoveries: number }
export type SearchCommand = { kind: 'search-area'; hero: number; point: GmPoint }

export function searchArea({ x, y }: GmPoint) {
  return [{ x, y }, { x: x + 1, y }, { x, y: y + 1 }, { x: x + 1, y: y + 1 }]
}

// Rank only the visible clue squares. The hidden trigger must never decide where the search points.
export function clueSearch(anchors: GmPoint[], marked: GmPoint[]) {
  const count = (anchor: GmPoint) => searchArea(anchor).filter(cell =>
    marked.some(({ x, y }) => cell.x === x && cell.y === y)).length
  const best = anchors.map(point => ({ point, count: count(point) })).sort((a, b) => b.count - a.count)[0]
  return best?.count ? best : undefined
}

export function searchAreaAnchors(party: PartySave, hero: number): GmPoint[] {
  const { exploration } = party
  if (!exploration || exploration.outside || exploration.collapse || exploration.check || exploration.trap
    || party.battle || party.road?.pending) return []
  const room = exploration.rooms.find(({ id }) => id === exploration.current)
  const member = party.heroes.find(({ id }) => id === hero)
  const marker = room && linkedToken(room, { type: 'hero', id: hero })
  const actor = member && leagueCombatHero(member)
  if (!room || !marker || !actor?.hp || gmImmobile(actor.conditions)) return []
  const origins = gmFootprintCells(marker)
  const visible = gmSquareVisibility(room, false, true)
  const withinReach = (point: GmPoint) => canPlaceToken(room, point.x, point.y)
    && gmActionCellDistance(origins, point) <= rangeLimits.close && origins.some((origin) => visible(origin, point))
  const anchors: GmPoint[] = []
  for (let y = marker.y - 2; y < marker.y + (marker.height ?? 1) + 1; y++) {
    for (let x = marker.x - 2; x < marker.x + (marker.width ?? 1) + 1; x++) {
      if (searchArea({ x, y }).every(withinReach)) anchors.push({ x, y })
    }
  }
  return anchors
}

export function revealSearchable(exploration: Exploration, marker: GmToken, room: number) {
  const searchables = exploration.searchables
  if (!searchables?.some((entry) => entry.room === room && entry.token === marker.id)) return { exploration, marker }
  return {
    exploration: { ...exploration, searchables: searchables.filter((entry) => entry.room !== room || entry.token !== marker.id) },
    marker: { ...marker, publication: { ...marker.publication, visible: true } },
  }
}

export function advanceExplorationSearch(party: PartySave, command: SearchCommand): PartySave | undefined {
  const { exploration } = party
  if (!exploration || !searchAreaAnchors(party, command.hero).some(({ x, y }) => x === command.point.x && y === command.point.y)) return
  const room = exploration.rooms.find(({ id }) => id === exploration.current)!
  const area = searchArea(command.point)
  const covered = new Set(room.tokens.filter((token) => gmFootprintCells(token)
    .some(({ x, y }) => area.some((cell) => cell.x === x && cell.y === y))).map(({ id }) => id))
  let revealed = exploration
  let discoveries = 0
  let traps = 0
  const tokens = room.tokens.map((marker) => {
    if (!covered.has(marker.id)) return marker
    const reveal = revealSearchable(revealed, marker, room.id)
    revealed = reveal.exploration
    if (reveal.marker !== marker) discoveries++
    if (marker.publication?.visible === false && exploration.floorTraps?.some(({ room: id, token, spent }) =>
      id === room.id && token === marker.id && !spent)) {
      traps++
      return { ...reveal.marker, publication: { ...reveal.marker.publication, visible: true } }
    }
    return reveal.marker
  })
  const containers = revealed.containers?.map((container) => {
    if (container.room !== room.id || !covered.has(container.token) || container.opened || container.searched
      || !tokens.some(({ id, publication }) => id === container.token && publication?.visible !== false)) return container
    if (container.trap) traps++
    return { ...container, searched: true as const }
  })
  const result = { ...party, exploration: { ...revealed, containers, scenes: exploration.scenes + 1,
    rooms: revealed.rooms.map((entry) => entry.id === room.id ? { ...room, tokens } : entry),
    lastSearch: { scene: exploration.scenes + 1, point: command.point, traps, discoveries } } }
  return advanceExplorationScene(discoveries ? markExpedition(result, 'discovery') : result, 1, 'search')
}
