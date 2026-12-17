import { buildGmGeometry, gmLayoutDimensions, judgeGmEnvironment } from '@vagabond/domain/gm-encounter-layout'
import type { GmLayoutControls } from '@vagabond/domain/gm-encounter-layout'
import { gmSeededRandom } from '@vagabond/domain/gm-generation-random'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { gmLimits, newEncounter, nextGmId } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import type { Exploration, Passage } from './exploration'
import { leagueDice } from './league-dice'
import { placeLeagueRoomTrap, rollLeagueRoomEvent } from './exploration-room-traps'

// The two Elements dice select shape and outgoing doors independently.
const outgoing = [0, 1, 1, 1, 2, 2] as const
const roomLayouts = [
  [{ environment: 'columns', shape: 'cross', barriers: 'lanes' }, { environment: 'connectedCaves', shape: 'cross' }],
  [{ environment: 'corridor', shape: 'long' }, { environment: 'corridor', shape: 'l' }, { environment: 'corridor', shape: 't' }],
  [{ environment: 'columns', shape: 'square', barriers: 'lanes' }, { environment: 'room', shape: 'square', terrainType: 'water' }],
  [{ environment: 'naturalChamber', shape: 'octagon' }, { environment: 'cave', shape: 'octagon', terrainType: 'water' }],
  [{ environment: 'hall', shape: 'alcoves' }, { environment: 'columns', shape: 'rectangle', barriers: 'lanes' }],
  [{ environment: 'connectedRooms', shape: 'connected', sections: 2 }, { environment: 'hall', shape: 'rectangle', terrainType: 'water' }],
] as const satisfies readonly (readonly GmLayoutControls[])[]

function buildLeagueRoom(shapeFace: number, exits: number, seed: number) {
  const variants = roomLayouts[shapeFace - 1]
  const detail = gmSeededRandom(seed ^ 0x74657272)
  const chosen = variants[Math.floor(detail() * variants.length)]
  const control: GmLayoutControls = { outerWalls: 'yes', entrances: 1 + exits, arrival: 'west',
    obstacles: shapeFace === 2 ? 'few' : 'moderate', terrainDensity: 'few', ...chosen }
  const dimensions = gmLayoutDimensions(control, 12, 8, 7, seed)
  for (let attempt = 0; attempt < 4; attempt++) {
    const geometry = buildGmGeometry(dimensions, dimensions.shape, control, seed,
      Math.floor(detail() * 0x1_0000_0000), Math.floor(detail() * 0x1_0000_0000), 1, 'rolled')
    const dry = geometry.tiles.map((tile) => tile.terrain === 'water' ? { terrain: 'wall' as const } : tile)
    const layout = judgeGmEnvironment(dimensions, dry, control.environment)
    if (layout.connected && layout.obstacles) return { ...dimensions, tokens: geometry.tokens }
  }
  const clear = { ...control, obstacles: 'none' as const, terrainDensity: 'none' as const }
  const geometry = buildGmGeometry(dimensions, dimensions.shape, clear, seed, seed, seed, 1, 'rolled')
  if (judgeGmEnvironment(dimensions, geometry.tiles, control.environment).connected) return { ...dimensions, tokens: geometry.tokens }
  const fallback = buildGmGeometry(dimensions, 'rectangle', clear, seed, seed, seed, 1, 'rolled')
  return { ...dimensions, tokens: fallback.tokens }
}

export function leagueFrontier(exploration: Exploration, door: number) {
  return !exploration.conclusion && exploration.rooms.length < gmLimits.encounters
    && exploration.frontier?.some((end) => end.room === exploration.current && end.door === door)
}

export function placeLeagueRoomFeature(room: GmEncounter, feature: Pick<GmToken, 'name' | 'kind' | 'symbol' | 'color' | 'publication'>) {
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
  const exits = outgoing[doorFace - 1]
  const random = dice.state
  const { columns, rows, tokens } = buildLeagueRoom(shapeFace, exits, random)
  const id = nextGmId(exploration.rooms)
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
