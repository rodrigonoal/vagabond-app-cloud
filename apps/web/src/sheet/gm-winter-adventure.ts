import { currentGmEncounter, currentGmSession, gmLimits, nextGmId, placeParticipant } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmSession, GmTable, GmToken } from '@vagabond/domain/gm-table'
import { addProfileEnemies } from '@vagabond/domain/gm-enemy-factory'
import { gmFootprintCells, gmFootprintHasCell, gmFootprintsOverlap } from '@vagabond/domain/gm-grid'

export function winterParty(table: GmTable) {
  const { heroIds } = currentGmEncounter(currentGmSession(table))
  const available = table.heroes.filter(hero => !hero.archived)
  const group = available.filter(hero => heroIds.includes(hero.id))
  return group.length ? group : available
}

// Only copy the maps and their own participants. The sample heroes in the
// downloadable backup mark the entrances and must never replace a player's sheet.
export function addWinterAdventure(table: GmTable, template: GmTable, start: number, area: number) {
  if (table.sessions.length + template.sessions.length > gmLimits.sessions) return table
  const sessions = [...table.sessions]
  const group = winterParty(table)
  let activeSession = table.activeSession
  for (const session of template.sessions) {
    const id = nextGmId(sessions)
    if (session.id === start) activeSession = id
    let name = session.name
    for (let n = 2; sessions.some(s => s.name === name); n++) name = session.name + ' (' + n + ')'
    const encounters = session.encounters.map(board => ({
      ...board,
      heroIds: group.map(hero => hero.id),
      tokens: board.tokens.flatMap(token => {
        if (!token.heroId) return [token]
        const hero = group[template.heroes.findIndex(h => h.id === token.heroId)]
        return hero ? [{ ...token, heroId: hero.id, name: hero.name, color: hero.color, symbol: hero.symbol }] : []
      }),
    }))
    const activeEncounter = session.id === start && encounters.some(board => board.id === area)
      ? area : session.activeEncounter
    sessions.push({ ...session, id, name, encounters, activeEncounter })
  }
  return { ...table, sessions, activeSession }
}

// A pump can only affect the original unlabelled floor patches. Leave the
// statues, walkways, user annotations, summons and magical water alone.
function floor(token: GmToken) {
  return token.kind === 'object' && !token.name && !token.notes && !token.scenery && token.symbol === 'waves'
    && ((token.surface === 'water' && token.terrain === 'water') || (token.surface === 'stone' && !token.terrain))
}

function workshops(session: GmSession) {
  const names = ['10 · Fonte dos Desejos', '11 · Dormitório dos Duendes', '12 · Confeitaria Alquímica',
    '13 · Departamento de Brinquedos Bélicos']
  return session.encounters.filter(board => names[board.id - 11] === board.name &&
    board.tokens.some(token => token.surface === 'planks') && board.tokens.some(floor))
}

export function workshopWater(session: GmSession) {
  const rooms = workshops(session)
  if (rooms.length !== 4) return undefined
  return rooms.some(board => board.tokens.some(token => floor(token) && token.terrain === 'water'))
}

export function setWorkshopWater(session: GmSession, flooded: boolean): GmSession {
  const rooms = workshops(session)
  if (rooms.length !== 4) return session
  const surface = flooded ? 'water' : 'stone'
  return { ...session, encounters: session.encounters.map(board => rooms.includes(board) ? {
    ...board, surface,
    tokens: board.tokens.map(token => floor(token) ? { ...token, surface, terrain: flooded ? 'water' : undefined } : token),
  } : board) }
}

function westWall(token: GmToken) {
  return token.kind === 'object' && token.terrain === 'wall' && token.x === 0 && token.width === 2 &&
    (token.scenery === 'ledge' && token.y === 18 && token.height === 1 ||
      token.scenery === 'grotto' && token.y >= 8 && token.y <= 16 && token.y % 2 === 0 && token.height === 2)
}

export function canOpenBay(board: GmEncounter) {
  return board.name === '17 · Salão da Grande Festa · chegada' && board.columns === 30 && board.rows === 19 &&
    new Set(board.tokens.filter(westWall).map(token => token.y)).size === 6
}

// Resolve the breach only when the GM confirms. Never reset a battle by
// swapping in the reference encounter, or resurrect an existing Rodolpho.
export function openWinterBay(board: GmEncounter): GmEncounter {
  if (!canOpenBay(board)) return board
  const tokens = board.tokens.filter(token => !westWall(token))
  tokens.push({ id: nextGmId(tokens), kind: 'object', name: '', x: 0, y: 8, width: 2, height: 1,
    symbol: 'box', color: 'ink', scenery: 'strand', terrain: 'water', publication: { visible: true } })
  tokens.push({ id: nextGmId(tokens), kind: 'object', name: '', x: 0, y: 9, width: 2, height: 10,
    symbol: 'waves', color: 'blue', surface: 'sea', terrain: 'water', publication: { visible: true } })
  const opened = { ...board, tokens }
  const existing = board.enemies.find(enemy => enemy.profileId === 'titio-rodolpho')
  const next = existing ? opened : addProfileEnemies(opened, 'titio-rodolpho', 'Rodolpho', 1)
  const stag = next.enemies.find(enemy => enemy.profileId === 'titio-rodolpho')
  if (!stag?.hp || tokens.some(token => token.enemyId === stag.id)) return next
  const water = tokens.filter(token => token.terrain === 'water')
  const obstacles = tokens.filter(token => token.kind !== 'object' || token.terrain === 'wall')
  for (let y = 10; y <= 16; y++) {
    const body = { x: 1, y, width: 3, height: 3 }
    if (obstacles.some(token => gmFootprintsOverlap(body, token)) ||
      !gmFootprintCells(body).every(cell => water.some(tile => gmFootprintHasCell(tile, cell)))) continue
    const placed = placeParticipant(next, { type: 'creature', id: stag.id }, body.x, body.y)
    if (placed === next) return next
    Object.assign(placed.tokens.at(-1)!, body, { name: stag.name, movementMode: 'swim', speeds: { walk: 0 } })
    return placed
  }
  return next
}
