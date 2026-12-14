import { buildGmGeometry, gmLayoutDimensions } from '@vagabond/domain/gm-encounter-layout'
import type { GmLayoutControls } from '@vagabond/domain/gm-encounter-layout'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { gmLimits, newEncounter, nextGmId } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import type { Exploration, Passage } from './exploration'
import { leagueDice } from './league-dice'
import { placeLeagueRoomTrap, rollLeagueRoomEvent } from './exploration-room-traps'

// The two Elements dice select shape and outgoing doors independently.
const shapes = ['cross', 'long', 'square', 'octagon', 'rectangle', 'rectangle'] as const
const outgoing = [0, 1, 1, 1, 2, 2] as const

export function leagueFrontier(exploration: Exploration, door: number) {
  return !exploration.conclusion && exploration.rooms.length < gmLimits.encounters
    && exploration.frontier?.some((end) => end.room === exploration.current && end.door === door)
}

export function placeLeagueRoomFeature(room: GmEncounter, feature: Pick<GmToken, 'name' | 'kind' | 'symbol' | 'color'>) {
  if (room.tokens.length >= gmLimits.tokens) return
  const center = { x: Math.floor(room.columns / 2), y: Math.floor(room.rows / 2) }
  const occupied = new Set(room.tokens.flatMap((token) => gmFootprintCells(token)).map(({ x, y }) => y * room.columns + x))
  let position = center
  let distance = Infinity
  for (let y = 0; y < room.rows; y++) {
    for (let x = 0; x < room.columns; x++) {
      const gap = Math.max(Math.abs(x - center.x), Math.abs(y - center.y))
      if (gap >= distance || occupied.has(y * room.columns + x)) continue
      position = { x, y }
      distance = gap
    }
  }
  if (!Number.isFinite(distance)) return
  const token: GmToken = { ...feature, ...position, id: nextGmId(room.tokens) }
  return { token, encounter: { ...room, tokens: [...room.tokens, token] } }
}

export function discoverLeagueRoom(exploration: Exploration, door: number) {
  if (!leagueFrontier(exploration, door)) return
  const dice = leagueDice(exploration.random)
  const [[shapeFace], [doorFace]] = dice.roll([{ sides: 6, count: 2 }]).groups[0].dice
  const shape = shapes[shapeFace - 1]
  const exits = outgoing[doorFace - 1]
  const control: GmLayoutControls = { environment: shape === 'long' ? 'corridor' : 'room', shape,
    outerWalls: 'yes', entrances: 1 + exits, obstacles: 'none', terrainDensity: 'none', arrival: 'west' }
  const random = dice.state
  const dimensions = gmLayoutDimensions(control, 12, 8, 7, random)
  const { columns, rows } = dimensions
  const id = nextGmId(exploration.rooms)
  const { tokens } = buildGmGeometry({ columns, rows }, shape, control, random, random, random, 1)
  const first = tokens.find(({ mapRole }) => mapRole === 'opening')
  if (!first) return
  const entrance: GmToken = { ...first, door: 'open' }
  const frontier: Passage[] = []
  const board = tokens.map((token): GmToken => {
    if (token.mapRole !== 'opening') return token
    if (token.id === entrance.id) return entrance
    frontier.push({ room: id, door: token.id })
    const locked = frontier.length === 1 && (doorFace === 2 || doorFace === 5)
    return { ...token, mapRole: undefined, door: locked ? 'locked' : 'closed', terrain: 'wall', doorDurability: { hp: 8, armor: 1 } }
  })
  const area = { ...newEncounter(id), columns, rows, tokens: board }
  const event = exploration.generatedTrapEvents && !exploration.generatedEncounters && rollLeagueRoomEvent(dice) <= 4
    ? placeLeagueRoomTrap(area, dice) : undefined
  const room = event ? event.room : area
  const from = { room: exploration.current, door }
  const next: Exploration = { ...exploration, random: dice.state, rooms: [...exploration.rooms, room],
    ...(exploration.generatedEncounters && { proceduralRooms: { ...exploration.proceduralRooms, [id]: 'new' } }),
    ...(event && { floorTraps: [...exploration.floorTraps ?? [], event.trap] }),
    passages: [...exploration.passages, [from, { room: id, door: entrance.id }]],
    frontier: [...exploration.frontier!.filter((end) => end.room !== from.room || end.door !== from.door), ...frontier] }
  return { exploration: next, room, door: entrance }
}
