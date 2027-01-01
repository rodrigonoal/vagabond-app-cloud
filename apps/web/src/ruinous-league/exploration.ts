import { projectPotionForms } from './spell-form'
import { revealPotionUser } from './potion-time'
import { awayHexes, endHex } from './hero-hex'
import { recordLeagueTravel } from './league-travel'
import { gmMoveTo } from '@vagabond/domain/gm-facing'
import { gmFootprintCells, gmFootprintsOverlap } from '@vagabond/domain/gm-grid'
import { preferredAttackSkill } from '@vagabond/domain/gear'
import { gmDruidDamageTypes } from '@vagabond/domain/gm-druid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmImmobile, gmMovementCells, gmParticipantMovement, gmTerrainAt } from '@vagabond/domain/gm-movement'
import { gmTraceMovement } from '@vagabond/domain/gm-path'
import type { GmRouteRequest } from '@vagabond/domain/gm-path'
import { gmTokenSide } from '@vagabond/domain/gm-size'
import { canPlaceToken, gmHeroAppearance, gmLimits, isGmEncounter, linkedToken, nextGmId } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmMovementMode, GmToken } from '@vagabond/domain/gm-table'
import type { LeagueBattle } from './combat-round'
import { beginLeagueBattle, beginLeagueContact } from './combat-round'
import { checkRoll } from './combat-save'
import { expireLeagueCombatConditions } from './combat-conditions'
import { keepStoneCurse, leagueCombatHero, standLeagueHero } from './combat-hero'
import { advanceLeagueDoor, leagueDoorCanReach, leagueDoorProfile } from './doors'
import type { DoorCheck, DoorCommand, DoorReceipt } from './doors'
import { arriveFromExpedition, beginExpedition, markExpedition } from './expedition-xp'
import { ruinsDistance } from './party-save'
import type { PartyHero, PartySave } from './party-save'
import { advanceExplorationClock, advanceExplorationScene, collapseCauses, type CollapseCause, explorationClockLimit } from './exploration-clock'
import { takeExplorationBreather } from './exploration-breather'
import { planStoneRemedy } from './petrification'
import type { StoneRemedy } from './petrification'
import { doorSilence, type DoorSilence, advanceExplorationKnock, validExplorationKnock } from './exploration-knock'
import type { ExplorationKnock, KnockCommand } from './exploration-knock'
import { turnLeagueHero } from './hero-facing'
import { prepareLeagueImbue } from './hero-imbue'
import { leagueSavedMark } from './hero-features'
import { applyLeagueSpellCast, beginLeagueSpellCast } from './hero-spell'
import { spellForCalculator } from '@vagabond/domain/spell-calculator'
import { deriveCharacter } from '@vagabond/domain/character'
import { hasLeagueOpposition, rollExplorationEncounter, validExplorationPatrol } from './exploration-encounters'
import type { ExplorationEncounterRoll, ExplorationPatrol } from './exploration-encounters'
import { advanceTownTime, dateStudyGain, leagueDate, nextLeagueDawn } from './town-time'
import { leagueDice } from './league-dice'
import { explorationCellIndex, revealedExplorationCells } from './exploration-visibility'
import { advanceExplorationContainer, containerLockBoard, containerRecipient, explorationContainer, validExplorationContainers } from './exploration-containers'
import type { ContainerCommand, ExplorationContainer } from './exploration-containers'
import { advanceExplorationTrap, explorationTrapProfile, firstFloorTrap, maxTrapDamage, trapCheckProfile, validFloorTraps } from './exploration-traps'
import type { FloorTrap, TrapCheck, TrapCommand, TrapReceipt } from './exploration-traps'
import { advanceExplorationSearch, revealSearchable } from './exploration-search'
import type { Searchable, SearchCommand, SearchReceipt } from './exploration-search'
import { advanceExplorationTrade, advancePickpocket, validExplorationMerchants, validPickpocket } from './exploration-merchants'
import type { ExplorationMerchant, MerchantCommand, PickpocketCheck } from './exploration-merchants'
import { advanceExplorationTracking, canFollowTracks, markedTrackingRoom, trackingProfile } from './exploration-tracking'
import type { TrackCommand, TrackingCheck } from './exploration-tracking'
import { discoverLeagueRoom } from './exploration-rooms'
import { rollLeagueRoomEncounter, validRoomEncounterTable } from './exploration-room-encounters'
import type { RoomEncounterTable } from './exploration-room-encounters'
import { placeLeagueRoomTrap, rollLeagueRoomEvent } from './exploration-room-traps'
import { placeLeagueRoomWares, validRoomWaresTable } from './exploration-room-wares'
import type { RoomWaresTable } from './exploration-room-wares'
import { placeLeagueRoomContainer, placeLeagueSalvage, validRoomContainerTable } from './exploration-room-containers'
import type { RoomContainerTable } from './exploration-room-containers'
import { combineLeagueTreasure, restoreLeagueTreasure } from './exploration-room-treasure'
import { placeLeagueEnemy } from './enemy-placement'
import { readLeagueScroll, type ReadScroll } from './enchantment'
import { leagueGround, leagueHeroInAntimagic, leagueParticipantMovement } from './enemy-antimagic'
import { changeLeagueArmor } from './hero-armor'
import { changeLeagueHand } from './hero-hands'
import type { HandChange } from './hero-hands'
import { applyLeagueWeaponAttack, beginLeagueWeaponAttack, rollLeagueWeaponCheck } from './hero-attack'

export type Passage = { room: number; door: number }
type ExplorationCheck = DoorCheck & { container?: true; disarm?: true }
export type DungeonLayout = Pick<Exploration, 'rooms' | 'passages' | 'frontier' | 'generatedTrapEvents' | 'generatedEvents' | 'generatedEncounters'
  | 'generatedWares' | 'generatedContainers' | 'patrols' | 'respiteRooms' | 'containers' | 'merchants' | 'floorTraps' | 'searchables' | 'finale'>
  & { entry: Passage; revealOnSight?: true }
export type Exploration = {
  current: number; visited: number[]; rooms: GmEncounter[]; passages: [Passage, Passage][]
  frontier?: Passage[]
  generatedTrapEvents?: true
  generatedEvents?: true
  generatedEncounters?: RoomEncounterTable
  generatedWares?: RoomWaresTable
  generatedContainers?: RoomContainerTable
  proceduralRooms?: Record<number, 'new' | 'ready'>
  random: number; scenes: number; check?: ExplorationCheck; lastDoor?: DoorReceipt
  entry?: Passage; outside?: true
  progress?: number; collapse?: { dawn: number; returned?: true; cause?: CollapseCause; from?: number }
  patrols?: ExplorationPatrol[]; lastEncounterRoll?: ExplorationEncounterRoll; respiteRooms?: number[]; fog?: Record<number, number[]>
  containers?: ExplorationContainer[]; merchants?: ExplorationMerchant[]
  pickpocket?: PickpocketCheck; knock?: ExplorationKnock; silences?: DoorSilence[]
  trap?: TrapCheck; lastTrap?: TrapReceipt; floorTraps?: FloorTrap[]; searchables?: Searchable[]; lastSearch?: SearchReceipt
  arrivalDoor?: number; tracking?: TrackingCheck; tracks?: 'found' | 'missed' | 'arriving'
  tracksRoom?: number
  cycle?: { day: number; layouts: DungeonLayout[] }
  finale?: { room: number; enemy: number }
  conclusion?: { completedAt: number; heroes: { name: string; fallen: boolean }[] }
}
export type ExplorationCommand = StoneRemedy | DoorCommand | ContainerCommand | TrapCommand | SearchCommand | MerchantCommand | TrackCommand | KnockCommand
  | { kind: 'turn'; hero: number; direction: -1 | 1 }
  | { kind: 'imbue-prepare'; hero: number; weapon: string; spell: string; steps: number }
  | { kind: 'explore-cure'; hero: number; target: number; delivery: 'touch' | 'remote'; steps: number }
  | ReadScroll
  | { kind: 'armor-change'; hero: number; armor: string }
  | ({ kind: 'hand-change' } & HandChange)
  | { kind: 'container-pick'; hero: number; token: number; disarm?: true }
  | { kind: 'travel-room'; hero: number; door: number }
  | { kind: 'door-break'; hero: number; door: number; weapon: string }
  | { kind: 'explore-move'; hero: number; point: GmPoint; mode?: GmMovementMode; avoidKnownTraps?: boolean }
  | { kind: 'explore-stand'; hero: number }
  | { kind: 'breather'; heroes: number[] }

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const integer = (value: unknown, min: number, max = Number.MAX_SAFE_INTEGER): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max

function startDungeonLayout(layout: DungeonLayout, random: number): Exploration {
  const { entry, rooms, passages, frontier, generatedTrapEvents, generatedEvents, generatedEncounters, generatedWares, generatedContainers,
    patrols, respiteRooms, containers, merchants, floorTraps, searchables, revealOnSight, finale } = layout
  return { entry, rooms, passages, frontier, generatedTrapEvents, generatedEvents, generatedEncounters, generatedWares, generatedContainers,
    patrols, respiteRooms, containers, merchants, floorTraps, searchables, finale,
    current: entry.room, visited: [], random, scenes: 0, progress: 0, outside: true, ...(revealOnSight && { fog: {} }) }
}

function validDungeonLayout(value: unknown): value is DungeonLayout {
  if (!record(value) || !record(value.entry) || value.revealOnSight !== undefined && value.revealOnSight !== true) return false
  const layout = readExploration(startDungeonLayout(value as unknown as DungeonLayout, 1), [])
  if (!layout || layout.rooms.some(({ heroIds, tokens }) => heroIds.length || tokens.some(({ heroId }) => heroId !== undefined))) return false
  const reachable = new Set([layout.current])
  const pending = [layout.current]
  for (const room of pending) {
    for (const [a, b] of layout.passages) {
      const neighbor = a.room === room ? b.room : b.room === room ? a.room : undefined
      if (neighbor !== undefined && !reachable.has(neighbor)) {
        reachable.add(neighbor)
        pending.push(neighbor)
      }
    }
  }
  return reachable.size === layout.rooms.length
}

export function readDungeonLayouts(value: unknown): DungeonLayout[] | undefined {
  return Array.isArray(value) && value.length > 0 && value.every(validDungeonLayout) ? value : undefined
}

export function restoreLeagueEncounterTables(exploration: Exploration, packaged: unknown): Exploration {
  const saved = exploration.cycle?.layouts
  if (exploration.generatedEncounters || !exploration.cycle || saved?.length !== 1 || saved[0].generatedEncounters) return exploration
  const current = readDungeonLayouts(packaged)?.[0]
  if (!current?.generatedEncounters || saved[0].rooms.length !== 1 || saved[0].passages.length
    || saved[0].entry.room !== current.entry.room || saved[0].entry.door !== current.entry.door) return exploration
  const [before] = saved[0].rooms
  const [after] = current.rooms
  if (before.columns !== after.columns || before.rows !== after.rows || before.tokens.length !== after.tokens.length
    || !after.tokens.every((token) => before.tokens.some((marker) => marker.id === token.id && marker.x === token.x
      && marker.y === token.y && marker.symbol === token.symbol && marker.name === token.name && marker.door === token.door))) return exploration
  const tables = {
    generatedEncounters: current.generatedEncounters, generatedEvents: current.generatedEvents,
    generatedWares: current.generatedWares, generatedContainers: current.generatedContainers,
  }
  const proceduralRooms = Object.fromEntries(exploration.rooms.filter(({ id }) => id !== current.entry.room)
    .map(({ id }) => [id, exploration.visited.includes(id) ? 'ready' as const : 'new' as const]))
  return { ...exploration, ...tables, proceduralRooms, cycle: { ...exploration.cycle, layouts: [{ ...saved[0], ...tables }] } }
}

export function readExploration(value: unknown, heroes: PartyHero[]): Exploration | undefined {
  if (!record(value) || !integer(value.current, 1) || !integer(value.random, 1, 0xffff_ffff) || !integer(value.scenes, 0)
    || !Array.isArray(value.rooms) || value.rooms.length < 1 || value.rooms.length > gmLimits.encounters
    || !value.rooms.every(isGmEncounter) || value.rooms.some((room) => room.grid?.mode === 'hex')
    || new Set(value.rooms.map(({ id }) => id)).size !== value.rooms.length
    || !Array.isArray(value.visited) || value.outside === undefined && !value.visited.includes(value.current)
    || new Set(value.visited).size !== value.visited.length || !Array.isArray(value.passages)) return
  const rooms = value.rooms as GmEncounter[]
  if (value.generatedTrapEvents !== undefined && (value.generatedTrapEvents !== true || !Array.isArray(value.frontier))) return
  if (value.generatedEncounters !== undefined && (!Array.isArray(value.frontier) || !validRoomEncounterTable(value.generatedEncounters))) return
  if (value.generatedEvents !== undefined && (value.generatedEvents !== true || value.generatedEncounters === undefined)) return
  if (value.generatedWares !== undefined && (!value.generatedEvents || !validRoomWaresTable(value.generatedWares))) return
  if (value.generatedContainers !== undefined && (!value.generatedEvents || !validRoomContainerTable(value.generatedContainers))) return
  if (value.proceduralRooms !== undefined && (!value.generatedEncounters || !record(value.proceduralRooms)
    || !Object.entries(value.proceduralRooms).every(([id, stage]) => (stage === 'ready' || stage === 'new')
      && rooms.some((room) => String(room.id) === id)))) return
  if (value.floorTraps !== undefined && !validFloorTraps(value.floorTraps, rooms)) return
  if (value.merchants !== undefined && !validExplorationMerchants(value.merchants, rooms)) return
  if (value.searchables !== undefined) {
    if (!Array.isArray(value.searchables)) return
    const keys = new Set<string>()
    for (const secret of value.searchables) {
      if (!record(secret) || !integer(secret.room, 1) || !integer(secret.token, 1) || keys.has(`${secret.room}:${secret.token}`)
        || !rooms.find(({ id }) => id === secret.room)?.tokens.some(({ id, kind, publication }) =>
          id === secret.token && kind === 'object' && publication?.visible === false)) return
      keys.add(`${secret.room}:${secret.token}`)
    }
  }
  if (value.containers !== undefined && !validExplorationContainers(value.containers, rooms)) return
  if (value.fog !== undefined && (!record(value.fog) || !Object.entries(value.fog).every(([key, cells]) => {
    const room = rooms.find(({ id }) => String(id) === key)
    if (!room || !Array.isArray(cells) || cells.length > room.columns * room.rows) return false
    return new Set(cells).size === cells.length && cells.every((cell) => integer(cell, 0, room.columns * room.rows - 1))
  }))) return
  if (value.respiteRooms !== undefined && (!Array.isArray(value.respiteRooms) || value.respiteRooms.length > rooms.length
    || new Set(value.respiteRooms).size !== value.respiteRooms.length || !value.respiteRooms.every((id) => rooms.some((room) => room.id === id)))) return
  if (value.patrols !== undefined && (!Array.isArray(value.patrols) || value.patrols.length > rooms.length
    || !value.patrols.every((patrol) => validExplorationPatrol(patrol, rooms))
    || new Set(value.patrols.map(({ room }) => room)).size !== value.patrols.length)) return
  const current = rooms.find(({ id }) => id === value.current)
  if (!current || !value.visited.every((id) => rooms.some((room) => room.id === id))
    || value.outside === undefined && (!heroes.length || current.heroIds.length !== heroes.length || !heroes.every(({ id }) =>
      current.heroIds.includes(id) && linkedToken(current, { type: 'hero', id })))) return
  const finale = value.finale
  const finalRoom = record(finale) && rooms.find(({ id }) => id === finale.room)
  const opponent = finalRoom && record(finale) && finalRoom.enemies.find(({ id }) => id === finale.enemy)
  const marker = finalRoom && opponent && linkedToken(finalRoom, { type: 'creature', id: opponent.id })
  if (finale !== undefined && (!opponent || opponent.morale !== null || !marker || gmTokenSide(marker) !== 'opposition')) return
  if (value.conclusion !== undefined) {
    const result = value.conclusion
    if (!record(result) || !integer(result.completedAt, 0) || !finalRoom || !value.visited.includes(finalRoom.id)
      || !opponent || opponent.hp !== 0 || value.collapse !== undefined
      || !Array.isArray(result.heroes) || result.heroes.length < 1 || result.heroes.length > gmLimits.heroes
      || !result.heroes.every((hero) => record(hero) && typeof hero.name === 'string'
        && hero.name.length > 0 && hero.name.length <= gmLimits.name && typeof hero.fallen === 'boolean')) return
  }
  if (value.lastSearch !== undefined) {
    const { lastSearch } = value
    if (!record(lastSearch) || lastSearch.scene !== undefined && !integer(lastSearch.scene, 1, value.scenes)
      || !record(lastSearch.point) || !integer(lastSearch.point.x, 0, current.columns - 2)
      || !integer(lastSearch.point.y, 0, current.rows - 2) || !integer(lastSearch.traps, 0, current.tokens.length)
      || !integer(lastSearch.discoveries, 0, current.tokens.length)) return
  }
  const used = new Set<string>()
  let repairKnock = false
  for (const pair of value.passages) {
    if (!Array.isArray(pair) || pair.length !== 2) return
    const [a, b] = pair
    if (!record(a) || !record(b) || a.room === b.room) return
    const doors = [a, b].map((endpoint) => {
      if (!integer(endpoint.room, 1) || !integer(endpoint.door, 1)) return
      const key = `${endpoint.room}-${endpoint.door}`
      if (used.has(key)) return
      used.add(key)
      return rooms.find(({ id }) => id === endpoint.room)?.tokens.find(({ id, door }) => id === endpoint.door && door)
    })
    // Older Knock casts opened just the caster's side. Repair only a
    // matching successful receipt with an intact lock on the far side.
    const near = a.room === current.id ? doors[0] : b.room === current.id ? doors[1] : undefined
    const far = near === doors[0] ? doors[1] : doors[0]
    if (near?.door === 'open' && far?.door === 'locked' && record(value.lastDoor)
      && value.lastDoor.knock === true && value.lastDoor.result === 'opened' && value.lastDoor.door === near.id) {
      repairKnock = true
      continue
    }
    if (!doors[0] || !doors[1] || doors[0].door !== doors[1].door
      || doors[0].doorDurability?.hp !== doors[1].doorDurability?.hp
      || doors[0].doorDurability?.armor !== doors[1].doorDurability?.armor) return
  }
  if (value.entry !== undefined) {
    const entry = value.entry
    if (!record(entry) || !integer(entry.room, 1) || !integer(entry.door, 1) || used.has(`${entry.room}-${entry.door}`)
      || !rooms.find(({ id }) => id === entry.room)?.tokens.some(({ id, door, publication }) =>
        id === entry.door && door === 'open' && publication?.visible !== false)) return
    used.add(`${entry.room}-${entry.door}`)
  }
  if (value.frontier !== undefined) {
    if (!Array.isArray(value.frontier)) return
    for (const end of value.frontier) {
      if (!record(end) || !integer(end.room, 1) || !integer(end.door, 1)) return
      const key = `${end.room}-${end.door}`
      if (used.has(key) || !rooms.find(({ id }) => id === end.room)?.tokens.some(({ id, door }) => id === end.door && !!door)) return
      used.add(key)
    }
  }
  if (value.cycle !== undefined) {
    const cycle = value.cycle
    if (!value.entry || !record(cycle) || !integer(cycle.day, 1) || !Array.isArray(cycle.layouts)
      || !readDungeonLayouts(cycle.layouts)) return
  }
  if (value.progress !== undefined && !integer(value.progress, 0, explorationClockLimit)) return
  if (value.collapse !== undefined) {
    if (!record(value.collapse) || value.progress !== explorationClockLimit || !integer(value.collapse.dawn, 1)
      || (value.collapse.cause === undefined ? value.collapse.from !== undefined
        : typeof value.collapse.cause !== 'string' || !Object.hasOwn(collapseCauses, value.collapse.cause)
          || !integer(value.collapse.from, 0, explorationClockLimit - 1))
      || (value.collapse.returned !== undefined && value.collapse.returned !== true)
      || value.outside !== value.collapse.returned || value.check !== undefined) return
  } else if (value.progress === explorationClockLimit) return
  if (value.outside !== undefined && (value.outside !== true || value.check !== undefined)) return
  if (value.lastEncounterRoll !== undefined) {
    const roll = value.lastEncounterRoll
    if (!record(roll) || roll.room !== value.current || !Array.isArray(roll.faces) || roll.faces.length < 1 || roll.faces.length > 6
      || !roll.faces.every((face) => integer(face, 1, 6))) return
    const procedural = record(value.proceduralRooms) && value.proceduralRooms[String(roll.room)] === 'ready'
    const patrol = Array.isArray(value.patrols) && value.patrols.some(({ room }) => room === roll.room)
    const entrance = value.generatedEncounters && record(value.entry) && value.entry.room === roll.room
    if (roll.noise !== undefined && (roll.noise !== true || roll.tracked !== undefined || roll.distracted !== undefined
      || !value.generatedEncounters && !patrol)) return
    if (!procedural && !patrol && !entrance && !roll.noise) return
    if (roll.distracted !== undefined && (roll.distracted !== true || !value.generatedEvents || !procedural || roll.tracked !== undefined)
      || roll.tracked !== undefined && (roll.tracked !== true || !procedural && !patrol)) return
    const triggered = roll.distracted || roll.tracked || roll.faces.includes(1)
    const total = roll.faces.reduce((sum: number, face: number) => sum + face, 0)
    const roster = (procedural || entrance || roll.noise) && !patrol && Array.isArray(value.generatedEncounters)
      ? value.generatedEncounters.find(({ through }) => total <= through) : undefined
    const occupiedFinale = record(value.finale) && roster?.finale && !roster.enemies.length
    if (roll.result === 'quiet' ? triggered && !occupiedFinale
      : !triggered || roll.result !== 'encounter' && roll.result !== 'blocked') return
  }
  const saved = value as unknown as Exploration
  if (value.pickpocket !== undefined && !validPickpocket(value.pickpocket, saved, heroes)) return
  if (value.silences !== undefined && (!Array.isArray(value.silences)
    || !value.silences.every(s => record(s) && (s.continual === undefined || s.continual === true)
      && heroes.some(h => h.id === s.hero) && saved.rooms.some(r => r.id === s.room && r.tokens.some(t => t.id === s.door && t.door)))
    || new Set(value.silences.map(s => s.room + '/' + s.door)).size !== value.silences.length)) return
  if (value.knock !== undefined && !validExplorationKnock(value.knock, saved, heroes)) return
  if (value.tracks !== undefined && (value.outside || value.collapse
    || value.tracks !== 'found' && value.tracks !== 'missed' && (value.tracks !== 'arriving' || value.arrivalDoor === undefined))) return
  if (value.tracksRoom !== undefined && (value.tracks !== 'found' || !heroes.some((hero) => markedTrackingRoom(saved, hero) === value.tracksRoom))) return
  if (value.tracking !== undefined) {
    const tracking = value.tracking
    const tracker = record(tracking) && heroes.find(({ id }) => id === tracking.hero) || undefined
    if (!record(tracking) || value.outside || value.collapse || value.trap !== undefined || value.check !== undefined || value.tracks !== undefined
      || !trackingProfile(tracker) || !canFollowTracks(saved, tracker)
      || tracking.markedRoom !== undefined && (tracking.markedRoom !== markedTrackingRoom(saved, tracker)
        || !!tracking.check !== !!tracking.markedDice)
      || tracking.markedDice !== undefined && (tracking.markedRoom === undefined || !Array.isArray(tracking.markedDice)
        || tracking.markedDice.length !== 2 || !tracking.markedDice.every((die) => integer(die, 1, 20)))
      || tracking.check !== undefined && !checkRoll(tracking.check)) return
  }
  if (saved.floorTraps?.some((floor) => saved.containers?.some(({ room, token }) => room === floor.room && token === floor.token))) return
  if (value.arrivalDoor !== undefined && (!integer(value.arrivalDoor, 1) || !saved.trap?.floor
    || !current.tokens.some(({ id, door, publication }) => id === value.arrivalDoor && door === 'open' && publication?.visible !== false)
    || !(saved.entry?.room === current.id && saved.entry.door === value.arrivalDoor)
      && !saved.passages.some((pair) => pair.some(({ room, door }) => room === current.id && door === value.arrivalDoor)))) return
  if (value.trap !== undefined) {
    const trap = value.trap
    if (!record(trap) || value.outside || value.collapse || value.check !== undefined || !integer(trap.hero, 1)
      || !integer(trap.token, 1) || trap.fromDisarm !== undefined && trap.fromDisarm !== true
      || trap.floor !== undefined && (trap.floor !== true || trap.fromDisarm !== undefined)
      || trap.check !== undefined && !checkRoll(trap.check)) return
    const profile = explorationTrapProfile({ exploration: saved, heroes })
    const marker = current.tokens.find(({ id, publication }) => id === trap.token && publication?.visible !== false)
    if (!profile || !marker) return
    if (trap.floor) {
      const actor = linkedToken(current, { type: 'hero', id: trap.hero })
      if (!actor || !profile.floor || !gmFootprintsOverlap(actor, marker)) return
    } else if (!profile.container || profile.container.opened || (trap.fromDisarm
      ? !profile.container.searched || profile.hazard.disarm !== 'lockpick' : profile.container.locked)) return
  }
  if (value.lastTrap !== undefined) {
    const receipt = value.lastTrap
    if (!record(receipt) || !integer(receipt.hero, 1) || !integer(receipt.token, 1)
      || typeof receipt.passed !== 'boolean' || !integer(receipt.lost, 0, maxTrapDamage)
      || receipt.half !== undefined && (receipt.half !== true || receipt.passed !== true)
      || receipt.immune !== undefined && (receipt.immune !== true || receipt.lost !== 0)
      || receipt.sickened !== undefined && (receipt.sickened !== true || receipt.passed || receipt.immune || receipt.lost !== 0
        || receipt.damageType !== undefined)
      || receipt.depth !== undefined && (!integer(receipt.depth, 1, 6) || receipt.floor !== true || receipt.passed
        || receipt.immune || receipt.sickened || receipt.damageType !== undefined || receipt.lost > Math.floor(receipt.depth / 2) * 6)
      || receipt.gearLost !== undefined && (!record(receipt.gearLost) || receipt.passed || receipt.immune || receipt.sickened
        || receipt.depth !== undefined || receipt.damageType !== 'acid' || receipt.lost !== 0
        || typeof receipt.gearLost.id !== 'string' || !receipt.gearLost.id.length || receipt.gearLost.id.length > 120
        || typeof receipt.gearLost.name !== 'string' || !receipt.gearLost.name.trim() || receipt.gearLost.name.length > 160
        || receipt.gearLost.metal !== undefined && typeof receipt.gearLost.metal !== 'string')
      || receipt.passed && !receipt.half && receipt.lost !== 0
      || receipt.damageType !== undefined && !gmDruidDamageTypes.some((type) => type === receipt.damageType)
      || receipt.floor !== undefined && receipt.floor !== true) return
    if (receipt.floor ? !saved.floorTraps?.some(({ room, token, spent }) => room === saved.current && token === receipt.token && spent)
      : !saved.containers?.some(({ room, token, opened, sprung }) => room === saved.current && token === receipt.token && (opened || sprung))) return
    if (receipt.depth !== undefined && !saved.floorTraps?.some(({ room, token, hazard }) =>
      room === saved.current && token === receipt.token && hazard.pitfall)) return
  }
  if (value.check !== undefined) {
    if (!record(value.check) || value.check.kind !== 'door-check' || !integer(value.check.hero, 1) || !integer(value.check.door, 1)
      || value.check.container !== undefined && value.check.container !== true
      || value.check.disarm !== undefined && (value.check.disarm !== true || value.check.container !== true)
      || value.check.check !== undefined && !checkRoll(value.check.check)) return
    const board = explorationBoard(saved, heroes)
    const check = saved.check!
    const container = check.container && saved.containers?.find(({ room, token, locked, searched, trap }) =>
      room === saved.current && token === check.door && (check.disarm ? searched && trap?.disarm === 'lockpick' : locked))
    if (check.container && !container) return
    const profile = leagueDoorProfile(container ? containerLockBoard(board, container) : board, check.hero, check.door)
    if (profile?.door.door !== 'locked' || !profile.pick || !profile.handFree || profile.difficulty == null) return
    if (check.disarm && container?.trap && !trapCheckProfile(profile.hero, container.trap)) return
  }
  if (value.lastDoor !== undefined && (!record(value.lastDoor) || !integer(value.lastDoor.door, 1)
    || !current.tokens.some(({ id, door }) => id === (value.lastDoor as DoorReceipt).door && door)
    || !['opened', 'failed', 'damaged', 'broken'].includes(String(value.lastDoor.result))
    || value.lastDoor.hpLost !== undefined && (!integer(value.lastDoor.hpLost, 0)
      || value.lastDoor.result !== 'broken' && value.lastDoor.result !== 'damaged')
    || typeof value.lastDoor.noise !== 'boolean' || typeof value.lastDoor.brokenPick !== 'boolean'
    || value.lastDoor.quiet !== undefined && (value.lastDoor.quiet !== true || value.lastDoor.noise)
    || value.lastDoor.mute !== undefined && (value.lastDoor.mute !== true || value.lastDoor.noise || value.lastDoor.result !== 'failed')
    || value.lastDoor.knock !== undefined && (value.lastDoor.knock !== true || value.lastDoor.brokenPick
      || (value.lastDoor.noise || value.lastDoor.quiet ? value.lastDoor.result !== 'opened' : value.lastDoor.result !== 'failed')))) return
  return { ...(repairKnock ? updateExplorationEncounter(saved, current, heroes) : saved),
    containers: saved.containers?.map((container) => ({ ...container, ...restoreLeagueTreasure(container) })),
    merchants: saved.merchants?.map((merchant) => {
      const { items, unresolved } = restoreLeagueTreasure({ items: merchant.stock, unresolved: merchant.unresolved })
      return { ...merchant, stock: items, unresolved }
    }),
  }
}

export function explorationBoard(exploration: Exploration, heroes: PartyHero[]): LeagueBattle {
  return { encounter: exploration.rooms.find(({ id }) => id === exploration.current)!, phase: 'heroes', heroes,
    random: exploration.random, pending: exploration.check, effects: {}, skippedMoves: [], lastDoor: exploration.lastDoor }
}

export function explorationDoorAttacks(board: LeagueBattle, hero: number, door: number) {
  const profile = !board.pending && leagueDoorProfile(board, hero, door)
  if (!profile || !profile.door.doorDurability) return []
  const attacks = leagueCombatHero(profile.hero).combat?.attacks
  return profile.sheet.gear.attacks.flatMap((weapon, index) => {
    const skill = preferredAttackSkill(weapon.skills)
    if (!skill) return []
    const attack = beginLeagueWeaponAttack(board.encounter, profile.hero, {
      weapon: weapon.id, skill: skill.id, source: 'blunt', target: door, door: true,
    }, board.random)
    return attack ? [{ attack, id: weapon.id, names: attacks?.[index]?.names ?? [weapon.name, weapon.name], damage: weapon.damage }] : []
  })
}

export function leaguePassage(exploration: Exploration, door: number) {
  for (const [a, b] of exploration.passages) {
    if (a.room === exploration.current && a.door === door) return b
    if (b.room === exploration.current && b.door === door) return a
  }
}

export function isLeagueExteriorDoor(exploration: Exploration, door: number) {
  return exploration.entry?.room === exploration.current && exploration.entry.door === door
}

function updateExplorationEncounter(exploration: Exploration, encounter: GmEncounter, heroes: readonly PartyHero[]): Exploration {
  const changes = new Map<number, Map<number, GmToken>>()
  for (const token of encounter.tokens) {
    if (!token.door) continue
    const other = leaguePassage(exploration, token.id)
    if (!other) continue
    const door = exploration.rooms.find(({ id }) => id === other.room)?.tokens.find(({ id }) => id === other.door)
    if (!door || door.door === token.door && door.doorDurability?.hp === token.doorDurability?.hp) continue
    const targets = changes.get(other.room) ?? new Map<number, GmToken>()
    targets.set(door.id, { ...door, door: token.door, terrain: token.terrain, doorDurability: token.doorDurability,
      mapRole: token.door === 'open' ? 'opening' : door.mapRole })
    changes.set(other.room, targets)
  }
  const revealed = revealedExplorationCells(exploration, encounter, heroes)
  return {
    ...exploration,
    ...(revealed && { fog: { ...exploration.fog, [encounter.id]: [...revealed].sort((a, b) => a - b) } }),
    rooms: exploration.rooms.map((room) => {
      if (room.id === encounter.id) return { ...encounter, acted: undefined }
      const targets = changes.get(room.id)
      return targets ? { ...room, tokens: room.tokens.map((token) => targets.get(token.id) ?? token) } : room
    }),
  }
}

export function leagueExploreMoves(exploration: Exploration, party: PartyHero[], hero: number, route?: GmRouteRequest, avoidKnownTraps = false, mode: GmMovementMode = 'walk') {
  const encounter = projectPotionForms(explorationBoard(exploration, party).encounter, party, true)
  const token = linkedToken(encounter, { type: 'hero', id: hero })
  const heroes = party.map((member) => leagueCombatHero(member))
  const actor = heroes.find(({ id, hp }) => id === hero && !!hp)
  if (!token || !actor || exploration.check || exploration.trap) return []
  const stationary = { ...token, movement: undefined }
  if (!leagueParticipantMovement(encounter, stationary, actor).modes.includes(mode)) return []
  const rules = leagueParticipantMovement(encounter, { ...stationary, movementMode: mode }, actor)
  if (rules.movementMode !== mode) return []
  const revealed = revealedExplorationCells(exploration, encounter, party)
  // Block only discovered, live pressure plates during the alternate route
  // search. Real terrain and hidden trap resolution always use the source board.
  const known = avoidKnownTraps && exploration.floorTraps?.filter(trap => !trap.spent && trap.room === encounter.id)
  const board = known && known.length ? { ...encounter, tokens: encounter.tokens.map((t): GmToken => {
    if (t.publication?.visible === false || !known.some(trap => trap.token === t.id)
      || revealed && !gmFootprintCells(t).some(point => revealed.has(explorationCellIndex(encounter.columns, point)))) return t
    return { ...t, terrain: 'wall' }
  }) } : encounter
  const airborne = mode === 'fly' || mode === 'glide'
  const path = leagueGround(airborne ? encounter : board, { ...stationary, movementMode: mode }, actor).board
  const moves = gmMovementCells(path, stationary, { ...rules, remaining: (rules.remaining ?? 0) * 3 }, heroes, route)
    .filter(p => !airborne || !known || !firstFloorTrap(encounter, token, [p], known))
  return revealed ? moves.filter((point) => gmFootprintCells({ ...token, ...point })
    .every((cell) => revealed.has(explorationCellIndex(encounter.columns, cell)))) : moves
}

function arriveThrough(encounter: GmEncounter, threshold: GmToken, prior: GmEncounter | undefined, heroes: PartyHero[]) {
  let board = { ...encounter, heroIds: heroes.map(({ id }) => id), tokens: encounter.tokens.filter(({ heroId }) => heroId === undefined) }
  if (board.tokens.length + heroes.length > gmLimits.tokens) return
  const actors = heroes.map((hero) => leagueCombatHero(hero))
  // Enter through a perimeter opening onto reachable floor, keeping the exit clickable.
  const rim = threshold.x === 0 || threshold.y === 0 || threshold.x === board.columns - 1 || threshold.y === board.rows - 1
  let nextId = nextGmId(board.tokens)
  for (const hero of heroes) {
    const old = prior && linkedToken(prior, { type: 'hero', id: hero.id })
    while (board.tokens.some(({ id }) => id === nextId)) nextId++
    const token: GmToken = { ...gmHeroAppearance(hero.choices.heroClass, hero.choices.ancestry), ...old, heroId: hero.id,
      kind: 'hero', name: (hero.choices.name.trim() || `#${hero.id}`).slice(0, gmLimits.name),
      id: nextId++, x: threshold.x, y: threshold.y, movement: undefined }
    const movement = { ...gmParticipantMovement(token, actors.find(({ id }) => id === hero.id)), remaining: 15, movementMode: 'walk' as const }
    const open = gmFootprintCells(token).every(({ x, y }) => canPlaceToken(board, x, y))
      && !gmTerrainAt(board.tokens.filter(({ kind }) => kind === 'object'), token, token, movement).wall
      && !board.tokens.some((other) => other.kind !== 'object' && gmFootprintsOverlap(other, token))
    const options = open && !rim ? [] : gmMovementCells(board, token, movement, actors)
      .sort((a, b) => a.cost - b.cost || a.y - b.y || a.x - b.x)
    const floor = rim && options.filter(({x,y}) => {
      const spot = { ...token, x, y }
      return x > 0 && y > 0 && x + (token.width ?? 1) < board.columns && y + (token.height ?? 1) < board.rows
        && !board.tokens.some(other => (other.kind !== 'object' || other.door || other.terrain || other.scenery)
          && gmFootprintsOverlap(other, spot))
    })
    // Prefer a second column to stacking tall figures in adjacent rows.
    const spread = floor && floor.find(point => point.cost <= 10 && !board.tokens.some(other =>
      other.heroId !== undefined && other.x === point.x && Math.abs(other.y - point.y) === 1))
    // Fifteen feet is a placement preference, not a limit on party size.
    // In a narrow or difficult entrance the fourth hero can occupy the last
    // nearby square. Keep the same path and occupancy rules further inside.
    const nearby = spread || (floor && floor[0]) || (open ? token : options[0])
      || gmMovementCells(board, token, { ...movement, remaining: Number.MAX_SAFE_INTEGER }, actors)[0]
    if (!nearby) return
    board = { ...board, tokens: [...board.tokens, { ...token, x: nearby.x, y: nearby.y }] }
  }
  return board
}

function crossIntoRoom(party: PartySave, exploration: Exploration, prior: GmEncounter | undefined, room: GmEncounter, door: GmToken) {
  const revealed = revealSearchable(exploration, door, room.id)
  const arrived = arriveThrough({ ...room, tokens: room.tokens.map((token) => token.id === door.id ? revealed.marker : token) },
    revealed.marker, prior, party.heroes)
  if (!arrived) return
  const firstVisit = !exploration.visited.includes(room.id)
  const next: Exploration = { ...revealed.exploration, current: room.id, rooms: exploration.rooms.map((entry) => entry.id === room.id ? arrived : entry),
    visited: [...new Set([...exploration.visited, room.id])], scenes: exploration.scenes + 1, outside: undefined,
    tracks: exploration.tracks === 'found' ? exploration.tracksRoom !== undefined
      ? exploration.tracksRoom === room.id ? 'arriving' : undefined : firstVisit ? 'arriving' : 'found' : undefined,
    tracksRoom: undefined,
    lastDoor: undefined, lastEncounterRoll: undefined, lastTrap: undefined, lastSearch: undefined }
  const advanced = advanceExplorationScene({ ...party, exploration: next }, Number(firstVisit), 'crossing')
  return advanced.exploration?.collapse ? advanced : completeRoomArrival(advanced, door.id)
}

function completeRoomArrival(party: PartySave, door: number): PartySave {
  const exploration = party.exploration!
  const arrived = exploration.rooms.find(({ id }) => id === exploration.current)!
  const active = { ...exploration, arrivalDoor: undefined }
  const surprised = active.tracks === 'arriving'
  let completed = surprised ? { ...active, tracks: undefined } : active
  const actors = party.heroes.map((hero) => leagueCombatHero(hero)).filter(({ hp }) => !!hp)
  if (!actors.length) return { ...party, exploration: completed }
  const armed = active.floorTraps?.filter(({ room, spent }) => room === arrived.id && !spent) ?? []
  for (const actor of armed.length ? actors : []) {
    const marker = linkedToken(arrived, { type: 'hero', id: actor.id })
    const hit = marker && firstFloorTrap(arrived, marker, [marker], armed)
    if (!hit || !trapCheckProfile(party.heroes.find(({ id }) => id === actor.id)!, hit.trap.hazard, actor)) continue
    const revealed = revealSearchable(active, hit.marker, arrived.id)
    const room = { ...arrived, tokens: arrived.tokens.map((token) => token.id === hit.marker.id
      ? { ...token, publication: { ...token.publication, visible: true } } : token) }
    return { ...party, exploration: { ...updateExplorationEncounter(revealed.exploration, room, party.heroes),
      arrivalDoor: door, trap: { token: hit.marker.id, hero: actor.id, floor: true } } }
  }
  const patrol = active.patrols?.find((entry) => entry.room === arrived.id)
  const returningToEntrance = arrived.id === active.entry?.room && door !== active.entry.door
  const stage = active.proceduralRooms?.[arrived.id] ?? (returningToEntrance ? 'ready' : undefined)
  const table = stage && active.generatedEncounters
  const doorway = table && arrived.tokens.find(({ id }) => id === door)
  const opposition = hasLeagueOpposition(arrived)
  const roll = patrol && !opposition ? rollExplorationEncounter(arrived, patrol, party.heroes, active.progress ?? 0, active.random, surprised) : undefined
  const dice = leagueDice(roll?.random ?? active.random)
  const progress = active.progress ?? 0
  const newFinale = !active.finale
  let generated = table && doorway && !opposition && !roll
    ? rollLeagueRoomEncounter(arrived, doorway, table, progress, dice, newFinale, surprised ? 'tracked' : undefined) : undefined
  if (stage === 'new') completed = { ...completed, proceduralRooms: { ...active.proceduralRooms, [arrived.id]: 'ready' } }
  const total = stage === 'new' && !surprised && generated?.result.result === 'quiet' && (active.generatedTrapEvents || active.generatedEvents)
    ? rollLeagueRoomEvent(dice) : undefined
  if (active.generatedEvents && total !== undefined && total >= 5 && total <= 7 && table && doorway) {
    generated = rollLeagueRoomEncounter(arrived, doorway, table, progress, dice, newFinale, 'distracted')
  }
  if (active.generatedEvents && total === 10) completed = { ...completed, respiteRooms: [...completed.respiteRooms ?? [], arrived.id] }
  if (generated?.finale) completed = { ...completed, finale: generated.finale }
  const event = total !== undefined && total <= 4 && placeLeagueRoomTrap(arrived, dice)
  if (event) completed = { ...completed, floorTraps: [...completed.floorTraps ?? [], event.trap] }
  const wares = active.generatedWares && (total === 8 || total === 9 || total === 12)
    ? placeLeagueRoomWares(arrived, active.generatedWares, dice, total === 12) : undefined
  const contents = active.generatedContainers && total === 11
    ? placeLeagueRoomContainer(arrived, active.generatedContainers, dice) : undefined
  if (wares?.merchant) completed = { ...completed, merchants: [...completed.merchants ?? [], wares.merchant] }
  const room = contents?.encounter ?? wares?.encounter ?? (event ? event.room : generated?.encounter) ?? roll?.encounter ?? arrived
  const ruinedContainer = contents?.container ?? wares?.container
  const discoveries = active.rooms.filter(({ id }) => id !== active.entry?.room && active.visited.includes(id)).length
  const salvage = stage === 'new' && active.generatedContainers === 'league' && discoveries % 3 === 1
    && !ruinedContainer && !generated?.finale ? placeLeagueSalvage(room, leagueDice(dice.state ^ 0x6c6f6f74)) : undefined
  const container = ruinedContainer ?? salvage?.container
  if (container) completed = { ...completed, containers: [...completed.containers ?? [], container] }
  const encounter = salvage?.encounter ?? room
  const random = dice.state
  const started = hasLeagueOpposition(encounter) && beginLeagueBattle({ ...encounter, tokens: encounter.tokens.map((token) => ({ ...token,
    mapRole: token.id === door ? 'start' : token.mapRole === 'start' ? undefined : token.mapRole })) }, party.heroes, random, [],
  surprised || generated?.result.distracted === true)
  const marks = Object.fromEntries(party.heroes.flatMap((hero) => {
    const mark = leagueSavedMark(hero)
    return mark?.room === encounter.id && mark.day === (exploration.cycle?.day ?? 0)
      && encounter.enemies.some(({ id, hp }) => id === mark.enemy && hp > 0) ? [[hero.id, mark.enemy]] : []
  }))
  if (started) Object.assign(started, awayHexes(started.encounter, completed.rooms))
  const contact = started && generated?.result.result === 'encounter' && !generated.finale ? beginLeagueContact(started) : started
  const battle = contact && (Object.keys(marks).length ? { ...contact, hunterMarks: marks } : contact)
  return { ...party, exploration: { ...updateExplorationEncounter(completed, encounter, party.heroes), random: battle ? battle.random : random,
    lastEncounterRoll: generated?.result ?? roll?.result },
    ...(battle && { battle, heroes: battle.heroes }) }
}

export function dungeonWillReshape(party: PartySave) {
  const exploration = party.exploration
  return !!exploration?.outside && !exploration.conclusion && !!exploration.cycle && exploration.cycle.day < leagueDate(party.elapsedShifts).day
}

export function enterExploration(party: PartySave, startingLayouts?: DungeonLayout[], seed?: number): PartySave | undefined {
  if (party.battle || party.road?.pending || party.distanceFromTown !== ruinsDistance
    || !party.heroes.some((member) => !member.stoneCurse && !!leagueCombatHero(member).hp)) return
  let exploration = party.exploration
  if (!exploration && startingLayouts?.length) {
    const day = leagueDate(party.elapsedShifts).day
    const layouts = structuredClone(startingLayouts)
    const layout = structuredClone(layouts[(day - 1) % layouts.length])
    const random = (seed ?? crypto.getRandomValues(new Uint32Array(1))[0]) >>> 0
    exploration = startDungeonLayout(layout, random || 1)
    exploration.cycle = { day, layouts }
  }
  if (!exploration?.outside || !exploration.entry) return
  let entrance = exploration.entry
  const cycle = exploration.cycle
  if (cycle && dungeonWillReshape(party)) {
    const day = leagueDate(party.elapsedShifts).day
    const layout = structuredClone(cycle.layouts[(day - 1) % cycle.layouts.length])
    // Keep the new day's dungeon dice independent of road rolls.
    const random = leagueDice(exploration.random ^ (day >>> 0))
    random.roll([{ sides: 6, count: 1 }])
    exploration = { ...startDungeonLayout(layout, random.state), cycle: { ...cycle, day } }
    entrance = layout.entry
  }
  if (exploration.collapse) return
  const room = exploration.rooms.find(({ id }) => id === entrance.room)
  const door = room?.tokens.find(({ id, door, publication }) => id === entrance.door && door === 'open' && publication?.visible !== false)
  if (!room || !door) return
  const entered = crossIntoRoom(party, exploration, undefined, room, door)
  return entered && beginExpedition(entered, party.elapsedShifts)
}

function openContainerAmbush(party: PartySave, hero: number, container: ExplorationContainer, profile: string) {
  const exploration = party.exploration!
  if (container.locked || !containerRecipient(party, container.token, hero)) return
  const room = exploration.rooms.find(({ id }) => id === container.room)!
  const disguised = room.tokens.find(({ id }) => id === container.token)!
  const unmasked = placeLeagueEnemy({ ...room, tokens: room.tokens.filter((token) => token !== disguised) }, disguised, profile)
  if (!unmasked) return
  const battle = beginLeagueBattle({ ...unmasked.encounter, tokens: unmasked.encounter.tokens.map((token) =>
    token.door === 'open' && (isLeagueExteriorDoor(exploration, token.id) || leaguePassage(exploration, token.id))
      ? { ...token, mapRole: 'start' } : token) }, party.heroes, exploration.random)
  if (!battle) return
  Object.assign(battle, awayHexes(battle.encounter, exploration.rooms))
  const consumed = { ...exploration, lastEncounterRoll: undefined, containers: exploration.containers?.filter((entry) => entry !== container),
    searchables: exploration.searchables?.filter(({ room, token }) => room !== container.room || token !== container.token) }
  return { ...party, battle, heroes: battle.heroes, exploration: updateExplorationEncounter(consumed, unmasked.encounter, battle.heroes) }
}

export function advanceExploration(party: PartySave, command: ExplorationCommand): PartySave | undefined {
  const next = advanceExplorationCommand(party, command)
  const room = next?.exploration
  if (!next || !room?.silences?.length) return next
  const silences = room.silences.filter(s => s.continual || !next.battle && !room.outside && s.room === room.current
    && next.heroes.some(h => h.id === s.hero && !h.fallen && !h.stoneCurse)
    && room.rooms.find(r => r.id === s.room)?.tokens.some(t => t.id === s.door && t.door && t.door !== 'open'))
  return silences.length === room.silences.length ? next : { ...next, exploration: { ...room, silences } }
}

function advanceExplorationCommand(party: PartySave, command: ExplorationCommand): PartySave | undefined {
  if ('hero' in command && party.heroes.some(member => member.id === command.hero && member.stoneCurse)) return
  if (command.kind === 'mute-end' || command.kind === 'knock-start' || command.kind === 'knock-roll' || command.kind === 'knock-confirm' || command.kind === 'knock-cancel') {
    const result = advanceExplorationKnock(party, command)
    if (!result) return
    if (command.kind !== 'knock-confirm') return result.party
    const { exploration: room, heroes } = result.party
    const current = room?.rooms.find(r => r.id === room.current)
    const resolved = room && current && room.lastDoor?.result === 'opened'
      ? { ...result.party, exploration: updateExplorationEncounter(room, current, heroes) } : result.party
    const advanced = advanceExplorationScene(resolved, 1, party.exploration?.knock?.spell ?? 'knock')
    return result.noisy && result.anchor !== undefined ? resolveExplorationNoise(advanced, result.anchor) : advanced
  }
  if (party.exploration?.knock) return
  if (command.kind === 'pickpocket-start' || command.kind === 'pickpocket-roll' || command.kind === 'pickpocket-confirm'
    || command.kind === 'pickpocket-cancel') return advancePickpocket(party, command)
  if (party.exploration?.pickpocket) return
  if (command.kind === 'track-start' || command.kind === 'track-cancel' || command.kind === 'track-roll' || command.kind === 'track-confirm') {
    return advanceExplorationTracking(party, command)
  }
  if (party.exploration?.tracking) return
  if (command.kind === 'merchant-buy' || command.kind === 'merchant-sell') return advanceExplorationTrade(party, command)
  if (command.kind === 'search-area') return advanceExplorationSearch(party, command)
  if (command.kind === 'trap-roll' || command.kind === 'trap-resolve') {
    const resolved = advanceExplorationTrap(party, command)
    const arrival = resolved?.exploration?.arrivalDoor
    return resolved && arrival !== undefined && command.kind === 'trap-resolve' ? completeRoomArrival(resolved, arrival) : resolved
  }
  if (party.exploration?.trap) return
  if (command.kind === 'breather') return takeExplorationBreather(party, command.heroes)
  if (command.kind === 'container-open' || command.kind === 'container-search' || command.kind === 'container-coins' || command.kind === 'container-item') {
    const container = command.kind === 'container-open' && explorationContainer(party, command.token)
    if (container && container.ambush !== undefined) return openContainerAmbush(party, command.hero, container, container.ambush)
    return advanceExplorationContainer(party, command)
  }
  const exploration = party.exploration
  if (!exploration || exploration.outside || exploration.collapse || party.battle || party.road?.pending) return
  if (command.kind === 'end-stone') {
    const plan = planStoneRemedy(party, command)
    if (!plan) return
    const next = { ...party, heroes: plan.heroes }
    return command.method === 'needle' ? next
      : advanceExplorationScene({ ...next, exploration: { ...exploration, scenes: exploration.scenes + 1 } }, 1, 'enflesh')
  }
  if (command.kind === 'explore-cure') {
    if (exploration.check || exploration.trap || exploration.tracking || !Number.isSafeInteger(command.steps) || command.steps < 0
      || command.delivery !== 'touch' && command.delivery !== 'remote') return
    const hero = party.heroes.find(({ id }) => id === command.hero)
    if (!hero) return
    const sources = spellForCalculator(deriveCharacter(hero.choices), 'cure')?.casts ?? []
    const source = sources.findIndex(({ difficulty }) => difficulty !== null)
    const cast = beginLeagueSpellCast(explorationBoard(exploration, party.heroes).encounter, hero,
      { spell: 'cure', source, targets: [command.target], delivery: command.delivery, healingSteps: command.steps, damageSteps: 0, tap: 0 },
      exploration.random, undefined, party.heroes)
    const applied = cast && applyLeagueSpellCast(cast)
    if (!applied) return
    const heroes = party.heroes.map((entry) => entry === hero ? revealPotionUser(applied.hero) : applied.allies?.find(({ id }) => id === entry.id) ?? entry)
    return advanceExplorationScene({ ...party, heroes, exploration: { ...exploration, random: applied.random, scenes: exploration.scenes + 1 } }, 1, 'cure')
  }
  if (command.kind === 'imbue-prepare') {
    if (exploration.check || exploration.trap || exploration.tracking) return
    const hero = party.heroes.find(({ id }) => id === command.hero)
    const prepared = hero && prepareLeagueImbue(hero, command.weapon, command.spell, command.steps)
    if (!prepared) return
    const next = { ...party, heroes: party.heroes.map((entry) => entry === hero ? prepared.hero : entry) }
    return advanceExplorationScene({ ...next, exploration: { ...exploration, scenes: exploration.scenes + 1 } }, 1, 'imbue')
  }
  if (command.kind === 'turn') {
    if (exploration.check || exploration.trap || exploration.tracking) return
    const hero = party.heroes.find(({ id, fallen }) => id === command.hero && !fallen)
    const actor = hero && leagueCombatHero(hero)
    if (!actor?.hp || gmImmobile(actor.conditions)) return
    const turned = turnLeagueHero(explorationBoard(exploration, party.heroes).encounter, command.hero, command.direction)
    return turned && { ...party, exploration: updateExplorationEncounter(exploration, turned, party.heroes) }
  }
  if (command.kind === 'read-scroll') {
    const hero = party.heroes.find(({ id, fallen }) => id === command.hero && !fallen)
    const actor = hero && leagueCombatHero(hero)
    if (!hero || !actor?.hp || exploration.check || actor.conditions.includes('berserk') || gmImmobile(actor.conditions)
      || leagueHeroInAntimagic(explorationBoard(exploration, party.heroes).encounter, hero.id)) return
    const choices = readLeagueScroll(hero.choices, command.weapon)
    if (!choices) return
    const heroes = party.heroes.map(entry => entry === hero ? { ...hero, choices } : entry)
    return advanceExplorationScene({ ...party, heroes, exploration: { ...exploration, scenes: exploration.scenes + 1 } }, 1, 'scroll')
  }
  if (command.kind === 'armor-change') {
    if (exploration.check || exploration.trap) return
    const hero = party.heroes.find(({ id }) => id === command.hero)
    const updated = hero && changeLeagueArmor(hero, command.armor)
    if (!updated) return
    const heroes = party.heroes.map(entry => entry === hero ? updated : entry)
    return advanceExplorationScene({ ...party, heroes, exploration: { ...exploration, scenes: exploration.scenes + 1 } }, 1, 'armor')
  }
  if (command.kind === 'hand-change') {
    const hero = party.heroes.find(({ id }) => id === command.hero)
    if (!hero || exploration.check || !leagueCombatHero(hero).hp || hero.choices.tracking?.wildShape) return
    const updated = changeLeagueHand(hero, command.hand, command.item)
    return updated && { ...party, heroes: party.heroes.map((entry) => entry === hero ? updated : entry) }
  }
  const board = explorationBoard(exploration, party.heroes)
  const { encounter } = board
  if (command.kind === 'door-break') {
    const quiet = !!doorSilence(exploration, command.door)
    const option = explorationDoorAttacks(board, command.hero, command.door).find(({ id }) => id === command.weapon)
    const rolled = option && rollLeagueWeaponCheck(option.attack, 'roll')
    const applied = rolled && applyLeagueWeaponAttack(rolled)
    if (!applied?.receipt) return
    const heroes = party.heroes.map((hero) => hero.id === applied.hero.id ? revealPotionUser(applied.hero) : hero)
    const advanced = advanceExplorationScene({ ...party, heroes, exploration: {
      ...updateExplorationEncounter(exploration, applied.encounter, heroes), random: applied.random, scenes: exploration.scenes + 1,
      lastDoor: { door: command.door, result: applied.receipt.defeated ? 'broken' : 'damaged', noise: !quiet, ...(quiet && { quiet: true }), brokenPick: false,
        hpLost: applied.receipt.hpLost },
    } }, 1, 'force')
    return quiet ? advanced : resolveExplorationNoise(advanced, command.door)
  }
  if (command.kind === 'explore-stand') {
    const hero = party.heroes.find(({ id }) => id === command.hero)
    if (!hero || exploration.check) return
    const marker = linkedToken(encounter, { type: 'hero', id: hero.id })
    const movement = gmParticipantMovement(marker, leagueCombatHero(hero))
    if (!marker || !movement.prone || movement.unable || (movement.effective ?? 0) < movement.standCost) return
    return { ...party, heroes: party.heroes.map((entry) => entry === hero ? standLeagueHero(hero) : entry) }
  }
  if (command.kind === 'explore-move') {
    const floorTraps = exploration.floorTraps?.filter(({ room, spent }) => room === encounter.id && !spent) ?? []
    let route: GmPoint[] = []
    const routeRequest = { destination: command.point, report: (anchors: GmPoint[]) => { route = anchors } }
    if (!leagueExploreMoves(exploration, party.heroes, command.hero, routeRequest, command.avoidKnownTraps, command.mode).some(({ x, y }) => x === command.point.x && y === command.point.y)) return
    const actor = linkedToken(encounter, { type: 'hero', id: command.hero })!
    const step: GmPoint[] = []
    if (floorTraps.length && route.length) gmTraceMovement(actor, route.slice(0, -1), command.point, undefined, (point) => step.push(point))
    // An airborne scouting trip still lands at its destination. Do not
    // reveal any pressure plates passed over on the way.
    const airborne = command.mode === 'fly' || command.mode === 'glide'
    const hit = firstFloorTrap(encounter, actor, airborne ? [command.point] : step, floorTraps)
    const hero = party.heroes.find(({ id }) => id === command.hero)!
    const trigger = hit && trapCheckProfile(hero, hit.trap.hazard) ? hit : undefined
    const revealed = trigger && revealSearchable(exploration, trigger.marker, encounter.id)
    const arrived = { ...encounter, tokens: encounter.tokens.map((token) => {
      if (token.id === actor.id) {
        const moved = { ...gmMoveTo(token, trigger?.point ?? command.point), movement: undefined, movementMode: undefined }
        return recordLeagueTravel(token, moved, trigger && !airborne ? step.slice(0, step.indexOf(trigger.point) + 1) : route)
      }
      if (trigger && token.id === trigger.marker.id) return { ...token, publication: { ...token.publication, visible: true } }
      return token
    }) }
    return advanceExplorationScene({ ...party, exploration: {
      ...updateExplorationEncounter(revealed ? revealed.exploration : exploration, arrived, party.heroes),
      ...(trigger && { trap: { token: trigger.marker.id, hero: command.hero, floor: true as const } }),
      scenes: exploration.scenes + 1,
    } }, 1, 'move')
  }
  if (command.kind === 'travel-room') {
    if (exploration.check || !party.heroes.some((member) => member.id === command.hero && !!leagueCombatHero(member).hp)) return
    const from = encounter.tokens.find(({ id, door, publication }) => id === command.door && door === 'open' && publication?.visible !== false)
    const actor = linkedToken(encounter, { type: 'hero', id: command.hero })
    if (!from || !actor || !leagueDoorCanReach(encounter, actor, from)) return
    if (isLeagueExteriorDoor(exploration, command.door)) {
      const leaving = advanceExplorationScene({ ...party, exploration: { ...exploration, scenes: exploration.scenes + 1,
        lastDoor: undefined, tracks: undefined, tracksRoom: undefined } }, 0)
      return leaving.heroes.some((member) => !!leagueCombatHero(member).hp)
        ? { ...leaving, exploration: { ...leaving.exploration!, outside: true } } : leaving
    }
    const other = leaguePassage(exploration, command.door)
    if (!other) {
      const generated = discoverLeagueRoom(exploration, command.door)
      return generated && crossIntoRoom(party, generated.exploration, encounter, generated.room, generated.door)
    }
    const room = exploration.rooms.find(({ id }) => id === other.room)
    const door = room?.tokens.find(({ id, door }) => id === other.door && door === 'open')
    if (!room || !door) return
    return crossIntoRoom(party, exploration, encounter, room, door)
  }
  if (command.kind === 'container-pick' || exploration.check?.container) {
    const id = command.kind === 'container-pick' ? command.token : exploration.check?.door
    const disarm = command.kind === 'container-pick' ? command.disarm : exploration.check?.disarm
    const container = exploration.containers?.find(({ room, token, locked, searched, trap }) =>
      room === exploration.current && token === id && (disarm ? searched && trap?.disarm === 'lockpick' : locked))
    if (!container) return
    if (disarm && command.kind === 'container-pick' && container.trap) {
      const opener = party.heroes.find(({ id }) => id === command.hero)
      if (!opener || !trapCheckProfile(opener, container.trap)) return
    }
    const lockCommand = command.kind === 'container-pick' ? { kind: 'door-pick' as const, hero: command.hero, door: command.token } : command
    if (command.kind !== 'container-pick' && (command.kind === 'door-open' || command.kind === 'door-pick')) return
    const updated = advanceLeagueDoor(containerLockBoard(board, container), lockCommand)
    if (!updated) return
    const receipt = updated.lastDoor
    const cost = Number(command.kind === 'door-accept')
    const containers = receipt ? exploration.containers?.map((entry): ExplorationContainer => entry !== container ? entry
      : disarm ? receipt.result === 'opened' ? { ...entry, trap: undefined, disarmed: true } : entry
        : receipt.result === 'opened' ? { ...entry, locked: undefined, lastLock: undefined }
        : { ...entry, lastLock: receipt.brokenPick ? 'broken-pick' : 'failed' }) : exploration.containers
    const trap = disarm && receipt?.result === 'failed' && exploration.check
      ? { token: container.token, hero: exploration.check.hero, fromDisarm: true as const } : undefined
    const resolved = (updated.checkMarks ?? []).reduce<PartySave>(markExpedition, {
      ...party, heroes: updated.heroes,
      exploration: { ...exploration, containers, trap, scenes: exploration.scenes + cost, random: updated.random,
        check: updated.pending?.kind === 'door-check' ? { ...updated.pending, container: true, disarm } : undefined },
    })
    return cost ? advanceExplorationScene(resolved, cost, disarm ? 'disarm' : 'lock') : resolved
  }
  const updated = advanceLeagueDoor(board, command)
  if (!updated) return
  const lastDoor = updated.lastDoor?.noise && doorSilence(exploration, updated.lastDoor.door)
    ? { ...updated.lastDoor, noise: false, quiet: true as const } : updated.lastDoor
  const resolved = (updated.checkMarks ?? []).reduce<PartySave>(markExpedition, { ...party, heroes: updated.heroes,
    exploration: { ...updateExplorationEncounter(exploration, updated.encounter, updated.heroes), random: updated.random, lastDoor,
      scenes: exploration.scenes + Number(command.kind === 'door-accept'),
      check: updated.pending?.kind === 'door-check' ? updated.pending : undefined } })
  if (command.kind !== 'door-accept') return resolved
  const advanced = advanceExplorationScene(resolved, 1, 'lock')
  return lastDoor?.noise ? resolveExplorationNoise(advanced, lastDoor.door) : advanced
}

function resolveExplorationNoise(party: PartySave, anchor: number): PartySave {
  const { exploration, heroes } = party
  if (!exploration || exploration.collapse || exploration.conclusion || party.battle || !heroes.some(({ fallen }) => !fallen)) return party
  const room = exploration.rooms.find(({ id }) => id === exploration.current)
  const door = room?.tokens.find(({ id }) => id === anchor)
  if (!room || !door || hasLeagueOpposition(room)) return party
  const patrol = exploration.patrols?.find((entry) => entry.room === room.id)
  const dice = leagueDice(exploration.random)
  const progress = exploration.progress ?? 0
  const authored = patrol && rollExplorationEncounter(room, patrol, heroes, progress, dice.state)
  const generated = !authored && exploration.generatedEncounters
    ? rollLeagueRoomEncounter(room, door, exploration.generatedEncounters, progress, dice, !exploration.finale) : undefined
  const roll = authored ?? generated
  if (!roll) return party
  const random = authored?.random ?? dice.state
  const battle = roll.result.result === 'encounter' && beginLeagueBattle(roll.encounter, heroes, random)
  if (battle) Object.assign(battle, awayHexes(battle.encounter, exploration.rooms))
  return { ...party, ...(battle && { battle, heroes: battle.heroes }),
    exploration: { ...updateExplorationEncounter(exploration, roll.encounter, heroes), random,
      finale: generated?.finale ?? exploration.finale, lastEncounterRoll: { ...roll.result, noise: true } } }
}

function recordDungeonConclusion(party: PartySave, battle: LeagueBattle): PartySave {
  const { exploration } = party
  const finale = exploration?.finale
  if (!exploration || exploration.outside || exploration.collapse || exploration.conclusion || finale?.room !== battle.encounter.id) return party
  const defeated = battle.encounter.enemies.find(({ id, hp }) => id === finale.enemy && hp === 0)
  if (!defeated) return party
  const rooms = exploration.rooms.map((room) => room.id !== finale.room ? room : {
    ...room, enemies: room.enemies.map((enemy) => enemy.id === defeated.id ? defeated : enemy),
  })
  const heroes = party.heroes.map(({ id, choices, fallen }) => ({
    name: (choices.name.trim() || `#${id}`).slice(0, gmLimits.name), fallen: !!fallen,
  }))
  const completed = { ...party, exploration: { ...exploration, rooms, conclusion: { completedAt: party.elapsedShifts, heroes } } }
  return markExpedition(markExpedition(completed, 'boss'), 'quest')
}

export function saveExplorationBattle(party: PartySave, battle: LeagueBattle): PartySave {
  // A new Hex or the Witch's death releases their former target in another room.
  const prior = party.battle?.awayHexes
  if (party.exploration && prior?.length) {
    const ended = prior.flatMap(({ hero, spells }) => {
      const current = battle.awayHexes?.find(row => row.hero === hero)
      return spells.filter(entry => !current?.spells.some(e => e.spell === entry.spell)).map(entry => ({ hero, spell: entry.spell }))
    })
    if (ended.length) party = { ...party, exploration: { ...party.exploration,
      rooms: party.exploration.rooms.map(room => room.id === battle.encounter.id ? room :
        ended.reduce((board, entry) => endHex(board, entry.hero, entry.spell), room)) } }
  }
  const inside = party.exploration && !party.exploration.outside
  const heroes = battle.heroes.map((member) => {
    let hero = dateStudyGain(member, party.elapsedShifts)
    if (!inside) return hero
    const mark = battle.hunterMarks?.[hero.id]
    if (mark !== undefined) {
      const { choices } = hero
      hero = { ...hero, choices: { ...choices, tracking: { ...choices.tracking,
        details: { ...choices.tracking?.details, 'league-hunter-mark': `${party.exploration?.cycle?.day ?? 0}:${battle.encounter.id}:${mark}` },
      } } }
    }
    if (!hero.fallen || hero.dungeonDeathDawn !== undefined) return hero
    const wasStanding = party.heroes.some((member) => member.id === hero.id && !member.fallen)
    if (!wasStanding && battle.fallAfterTurn?.[hero.id] === undefined) return hero
    return { ...hero, dungeonDeathDawn: nextLeagueDawn(party.elapsedShifts) }
  })
  const next = recordDungeonConclusion({ ...party, battle: { ...battle, heroes }, heroes }, battle)
  const attempts = (battle.doorDamageAttempts ?? 0) - (party.battle?.doorDamageAttempts ?? 0)
  if (!party.exploration || attempts <= 0) return next
  const advanced = advanceExplorationClock(next, attempts, 'force')
  return advanced.exploration?.collapse
    ? { ...advanced, exploration: { ...updateExplorationEncounter(advanced.exploration, battle.encounter, advanced.heroes),
      lastDoor: battle.lastDoor && { ...battle.lastDoor, hpLost: battle.lastAttack?.hpLost } } } : advanced
}

export function returnFromDungeonDefeat(party: PartySave): PartySave | undefined {
  const { battle, exploration } = party
  // Legacy saves may contain a standalone ruins battle without a generated layout.
  if ((!exploration && (!battle || party.distanceFromTown !== ruinsDistance))
    || exploration?.outside || exploration?.collapse || exploration?.trap || exploration?.check
    || battle && (battle.phase !== 'defeat' || battle.pending) || !party.heroes.length
    || party.heroes.some(({ fallen }) => !fallen) || party.road?.pending) return
  const dawn = nextLeagueDawn(party.elapsedShifts)
  if (!battle) {
    if (!exploration || !party.heroes.some(({ dungeonDeathDawn }) => dungeonDeathDawn !== undefined)) return
    const elapsed = advanceTownTime(party, dawn - party.elapsedShifts)
    return elapsed && arriveFromExpedition({ ...elapsed, exploration: { ...exploration, outside: true, tracks: undefined, tracksRoom: undefined } }, 0)
  }
  // Early saves can still identify combat deaths from the recorded turns.
  const hasDeathRecord = party.heroes.some(({ id, dungeonDeathDawn }) =>
    dungeonDeathDawn !== undefined || battle.fallAfterTurn?.[id] !== undefined)
  const ended = expireLeagueCombatConditions({ ...battle, heroes: party.heroes })
  const heroes = ended.heroes.map((member) => {
    const hero = keepStoneCurse(member, ended.effects[member.id])
    return hero.dungeonDeathDawn === undefined && (!hasDeathRecord || battle.fallAfterTurn?.[hero.id] !== undefined)
      ? { ...hero, dungeonDeathDawn: dawn } : hero
  })
  const settled = settleExplorationBattle({ ...party, heroes, battle: undefined, lastEncounter: battle.encounter }, battle)
  if (!settled) return
  const elapsed = advanceTownTime(settled, dawn - party.elapsedShifts)
  if (!elapsed) return
  const credited = (battle.checkMarks ?? []).reduce(markExpedition, elapsed)
  if (!settled.exploration) return arriveFromExpedition(credited, 0)
  return arriveFromExpedition({ ...credited, exploration: { ...settled.exploration, outside: true, tracks: undefined, tracksRoom: undefined } }, 0)
}

export function settleExplorationBattle(party: PartySave, battle: LeagueBattle): PartySave | undefined {
  const { exploration } = party
  if (!exploration) return party
  const savedRoom = exploration.rooms.find(({ id }) => id === battle.encounter.id)
  const originalStarts = new Set(savedRoom?.tokens.filter(({ mapRole }) => mapRole === 'start').map(({ id }) => id))
  const encounter = { ...battle.encounter, tokens: battle.encounter.tokens.map((token): GmToken => {
    if (originalStarts.has(token.id)) return { ...token, mapRole: 'start' }
    return token.door === 'open' && token.mapRole === 'start' ? { ...token, mapRole: 'opening' } : token
  }) }
  let containers = exploration.containers
  if (battle.thrownWeapons?.length) {
    containers = [...containers ?? []]
    const markers = new Map(encounter.tokens.map((token) => [token.id, token]))
    for (const { x, y, item } of battle.thrownWeapons) {
      const existing = containers.find((container) => container.recovery && container.room === encounter.id
        && markers.get(container.token)?.x === x && markers.get(container.token)?.y === y)
      if (existing) {
        containers[containers.indexOf(existing)] = { ...existing, items: combineLeagueTreasure(existing, { items: [item] }).items }
      } else if (encounter.tokens.length < gmLimits.tokens) {
        const id = nextGmId(encounter.tokens)
        const marker: GmToken = { id, x, y, name: '', kind: 'object', symbol: 'sword', color: 'steel' }
        encounter.tokens.push(marker)
        markers.set(id, marker)
        containers.push({ room: encounter.id, token: id, items: [item], opened: true, recovery: true })
      }
    }
  }
  const updated = recordDungeonConclusion({ ...party, exploration: {
    ...updateExplorationEncounter(exploration, encounter, party.heroes), containers, random: battle.random, lastDoor: battle.lastDoor ?? exploration.lastDoor,
  } }, battle)
  if (battle.phase !== 'withdrawn') return updated
  const hero = party.heroes.find((member) => !!leagueCombatHero(member).hp)
  return hero && battle.withdrawal ? advanceExploration(updated, { kind: 'travel-room', hero: hero.id, door: battle.withdrawal.exit }) : undefined
}
