import { coin } from '@vagabond/domain/choices'
import { newEncounter } from '@vagabond/domain/gm-table'
import { beginLeagueBattle } from '../../apps/web/src/ruinous-league/combat-round'
import type { PartySave } from '../../apps/web/src/ruinous-league/party-save'
import { advancedPlayClass } from './class-play'

export function savedExploration(exterior = false): PartySave {
  const hero = { id: 1, choices: { ...advancedPlayClass('vanguard', 1), name: 'Lia', purchases: [{ id: 'lockpick', quantity: 1 }] } }
  const west = newEncounter(1, 'Galeria baixa')
  west.heroIds = [1]
  west.tokens = [
    { id: 1, name: 'Lia', heroId: 1, x: 1, y: 1, kind: 'hero', color: 'green', symbol: 'initials' },
    { id: 2, name: 'Porta de ferro', x: 2, y: 1, kind: 'object', color: 'ink', symbol: 'door', door: 'locked', terrain: 'wall' },
  ]
  const east = newEncounter(2, 'Câmara do pátio')
  east.tokens = [
    { id: 4, name: 'Porta de ferro', x: 1, y: 2, kind: 'object', color: 'ink', symbol: 'door', door: 'locked', terrain: 'wall' },
    { id: 8, name: 'Fonte', x: 3, y: 2, kind: 'object', color: 'blue', symbol: 'waves', terrain: 'water' },
  ]
  if (exterior) west.tokens.push({ id: 3, name: 'Entrada das ruínas', x: 1, y: 1, kind: 'object', color: 'ink',
    symbol: 'door', door: 'open', mapRole: 'opening' })
  return { version: 1, heroes: [hero], elapsedShifts: 2, distanceFromTown: 8,
    exploration: { current: 1, visited: exterior ? [] : [1], rooms: [west, east], passages: [[{ room: 1, door: 2 }, { room: 2, door: 4 }]],
      random: 15500, scenes: 0, ...(exterior && { outside: true as const, entry: { room: 1, door: 3 } }) } }
}

export function savedFrontierExploration(seed = 5377): PartySave {
  const party = savedExploration()
  const exploration = party.exploration!
  const [room] = exploration.rooms
  room.tokens = room.tokens.map((token) => token.door ? { ...token, door: 'open', terrain: undefined } : token)
  exploration.rooms = [room]
  exploration.passages = []
  exploration.frontier = [{ room: room.id, door: 2 }]
  exploration.random = seed
  return party
}

export function savedProceduralTrapExploration(seed = 5401): PartySave {
  const party = savedFrontierExploration(seed)
  party.exploration!.generatedTrapEvents = true
  return party
}

export function savedProceduralEncounterExploration(seed = 5381): PartySave {
  const party = savedProceduralTrapExploration(seed)
  party.exploration!.generatedEncounters = [
    { through: 4, enemies: [{ profile: 'archer', count: 1 }] },
    { through: 36, enemies: [{ profile: 'bat-giant', count: { die: 2 } }] },
  ]
  return party
}

export function savedProceduralEventExploration(seed: number): PartySave {
  const party = savedProceduralEncounterExploration(seed)
  party.exploration!.generatedEvents = true
  return party
}

export function savedProceduralWaresExploration(seed: number): PartySave {
  const party = savedProceduralEventExploration(seed)
  party.heroes[0].choices.tracking = { ...party.heroes[0].choices.tracking, currency: 2 * coin.silver }
  party.exploration!.generatedWares = [
    { through: 6, stock: [{ id: 'rations', quantity: 1 }] },
    { through: 12, stock: [{ id: 'rations', quantity: 1 }, { id: 'potion-healing-i', quantity: 1 }] },
  ]
  return party
}

export function savedProceduralContainerExploration(seed: number): PartySave {
  const party = savedProceduralEventExploration(seed)
  party.exploration!.generatedContainers = [
    { through: 4, contents: { items: [], ambush: 'mimic' } },
    { through: 7, contents: { items: [], trap: { save: 'fortitude', gas: true, disarm: 'lockpick' } } },
    { through: 12, contents: { items: [{ id: 'rations', quantity: 2 }], coins: 3 * coin.silver } },
  ]
  return party
}

export function savedMimicBattle(size: 'small' | 'medium' = 'small'): PartySave {
  const choices = { ...advancedPlayClass('vanguard', 4), name: 'Lia', tracking: { luck: 3 } }
  const encounter = newEncounter(1, 'Depósito')
  encounter.heroIds = [1]
  encounter.enemies = [{ id: 8, name: 'Mímico', profileId: 'mimic', hp: 22, maxHp: 22, armor: 1, morale: null, attacks: '', conditions: [] }]
  encounter.tokens = [
    { id: 1, name: 'Lia', heroId: 1, x: 1, y: 1, kind: 'hero', color: 'green', symbol: 'initials', size },
    { id: 2, name: 'Mímico', enemyId: 8, x: 2, y: 1, kind: 'enemy', color: 'purple', symbol: 'box' },
  ]
  const battle = beginLeagueBattle(encounter, [{ id: 1, choices }], 85)!
  return { version: 1, heroes: battle.heroes, elapsedShifts: 2, distanceFromTown: 8, battle }
}

export function savedProceduralFinaleExploration(): PartySave {
  const party = savedProceduralEncounterExploration(73067)
  party.heroes[0].choices = { ...advancedPlayClass('wizard', 1), name: 'Lia' }
  party.expedition = { startedAt: 1, marks: [] }
  party.exploration!.progress = 17
  party.exploration!.generatedEncounters = [
    { through: 17, enemies: [{ profile: 'archer', count: 1 }] },
    { through: 36, enemies: [{ profile: 'archer', count: 1 }],
      finale: { profile: 'bat-giant', leyline: true, reinforcements: Array<string>(6).fill('archer') } },
  ]
  return party
}

export function savedPatrolExploration(seed = 45): PartySave {
  const party = savedExploration()
  const exploration = party.exploration!
  exploration.random = seed
  for (const room of exploration.rooms) room.tokens = room.tokens.map((token) => token.door
    ? { ...token, door: 'open', terrain: undefined } : token)
  exploration.patrols = [{
    room: 2,
    enemies: [{ id: 8, name: 'Vigia', profileId: 'archer', hp: 1, maxHp: 1, armor: 0, morale: null, attacks: '', conditions: [] }],
    tokens: [{ id: 9, name: 'Vigia', enemyId: 8, x: 2, y: 2, kind: 'enemy', color: 'red', symbol: 'skull' }],
  }]
  party.heroes[0].choices.purchases?.push({ id: 'longsword', quantity: 1 })
  party.heroes[0].choices.weapons = [{ item: 'longsword', copy: 1, hand: 'left', grip: '1h' }]
  return party
}

export function savedFogExploration(): PartySave {
  const party = savedExploration(true)
  const exploration = party.exploration!
  const [west, east] = exploration.rooms
  for (const room of [west, east]) room.tokens = room.tokens.map((token) => token.door === 'locked' ? { ...token, door: 'closed' } : token)
  west.tokens.push(
    { id: 8, name: 'Parede norte', x: 2, y: 0, kind: 'object', color: 'ink', symbol: 'wall', terrain: 'wall' },
    { id: 9, name: 'Parede sul', x: 2, y: 2, height: west.rows - 2, kind: 'object', color: 'ink', symbol: 'wall', terrain: 'wall' },
    { id: 10, name: 'Marco no fundo', x: 4, y: 1, kind: 'object', color: 'blue', symbol: 'flag' },
  )
  exploration.fog = {}
  return party
}

export function savedContainerExploration(locked = false): PartySave {
  const party = savedExploration(true)
  party.road = { random: 10492, weather: {} }
  const exploration = party.exploration!
  exploration.rooms[0].tokens.push({ id: 11, name: 'Baú de cobre', x: 1, y: 2, kind: 'object', color: 'copper', symbol: 'box' })
  exploration.containers = [{ room: 1, token: 11, coins: 49 * coin.gold, ...(locked && { locked: true as const }),
    items: [{ id: 'potion-healing-i', quantity: 2 }, { id: 'longsword', quantity: 12 }] }]
  return party
}

export function savedDailyExploration(): PartySave {
  const party = savedContainerExploration()
  party.elapsedShifts = 3
  party.heroes[0].choices.purchases?.push({ id: 'rations', quantity: 1 })
  const exploration = party.exploration!
  const { entry, rooms, passages, containers } = exploration
  const first = {
    entry: entry!, passages, containers,
    rooms: rooms.map((room) => ({ ...room, heroIds: [], tokens: room.tokens.filter(({ heroId }) => heroId === undefined) })),
  }
  const second = structuredClone(first)
  second.rooms[0] = { ...second.rooms[0], name: 'Galeria do poço', columns: 8,
    tokens: second.rooms[0].tokens.map((token) => token.id === 11
      ? { ...token, name: 'Baú do poço', x: 2, y: 1 }
      : token.id === 2 ? { ...token, x: 2, y: 2 } : token) }
  second.containers = [{ room: 1, token: 11, coins: 3 * coin.silver, items: [] }]
  exploration.cycle = { day: 1, layouts: [first, second] }
  return party
}

export function savedFinaleExploration(): PartySave {
  const party = savedDailyExploration()
  const exploration = party.exploration!
  const patrol = savedPatrolExploration().exploration!.patrols![0]
  for (const layout of [exploration, ...exploration.cycle!.layouts]) {
    layout.rooms = structuredClone(layout.rooms)
    for (const room of layout.rooms) {
      room.tokens = room.tokens.map((token) => token.door === 'locked' ? { ...token, door: 'open', terrain: undefined } : token)
    }
    const chamber = layout.rooms[1]
    chamber.enemies = patrol.enemies.map((enemy) => ({ ...enemy, name: 'Sentinela da cisterna' }))
    chamber.tokens.push(...patrol.tokens.map((marker) => ({ ...marker, name: 'Sentinela da cisterna' })))
    layout.finale = { room: chamber.id, enemy: chamber.enemies[0].id }
  }
  exploration.random = 13860
  const hero = party.heroes[0]
  hero.choices.purchases?.push({ id: 'longsword', quantity: 1 })
  hero.choices.weapons = [{ item: 'longsword', copy: 1, hand: 'left', grip: '1h' }]
  return party
}

export function savedTrappedContainerExploration(canDisarm = false): PartySave {
  const party = savedContainerExploration()
  party.exploration!.containers![0].trap = { save: 'reflex', die: 6, ...(canDisarm && { disarm: 'lockpick' }) }
  return party
}

export function savedSearchExploration(): PartySave {
  const party = savedTrappedContainerExploration()
  const exploration = party.exploration!
  for (const room of exploration.rooms) room.tokens = room.tokens.map((token) => token.door === 'locked'
    ? { ...token, name: 'Passagem secreta', door: 'closed', publication: { visible: false } } : token)
  exploration.searchables = [{ room: 1, token: 2 }, { room: 2, token: 4 }]
  return party
}

export function savedMerchantExploration(): PartySave {
  const party = savedExploration(true)
  const hero = party.heroes[0]
  hero.choices.tracking = { ...hero.choices.tracking, currency: 2 * coin.silver }
  const exploration = party.exploration!
  exploration.rooms[0].tokens.push({ id: 11, name: 'Mercadora da galeria', x: 1, y: 2, kind: 'npc', color: 'teal', symbol: 'person' })
  exploration.merchants = [{ room: 1, token: 11, stock: [{ id: 'rations', quantity: 1 }, { id: 'potion-healing-i', quantity: 1 }] }]
  return party
}

export function savedFloorTrapExploration(): PartySave {
  const party = savedExploration(true)
  const exploration = party.exploration!
  exploration.rooms[0].tokens.push({ id: 11, name: 'Armadilha no piso', x: 1, y: 2, kind: 'object',
    color: 'amber', symbol: 'zap', publication: { visible: false } })
  exploration.floorTraps = [{ room: 1, token: 11, hazard: { save: 'reflex', die: 6 } }]
  return party
}

export function savedGasTrapExploration(seed = 1): PartySave {
  const party = savedFloorTrapExploration()
  party.heroes[0].choices.purchases?.push({ id: 'antitoxin', quantity: 1 })
  party.exploration!.random = seed
  party.exploration!.floorTraps![0].hazard = { save: 'fortitude', gas: true }
  return party
}

export function savedPitfallExploration(seed = 35): PartySave {
  const party = savedFloorTrapExploration()
  party.exploration!.random = seed
  party.exploration!.floorTraps![0].hazard = { pitfall: true }
  return party
}

export function savedAcidTrapExploration(): PartySave {
  const party = savedFloorTrapExploration()
  const { choices } = party.heroes[0]
  choices.purchases?.push({ id: 'longsword', quantity: 2 })
  choices.weapons = [{ item: 'longsword', copy: 2, hand: 'left', grip: '1h' }]
  party.exploration!.random = 53
  party.exploration!.floorTraps![0].hazard = { save: 'reflex', die: 6, damageType: 'acid', gearLoss: true }
  return party
}

export function savedArrivalTrapExploration(): PartySave {
  const party = savedPatrolExploration(15408)
  const exploration = party.exploration!
  const room = exploration.rooms[1]
  room.tokens.push({ id: 11, name: 'Armadilha da passagem', x: 1, y: 2, kind: 'object',
    color: 'amber', symbol: 'zap', publication: { visible: false } })
  exploration.floorTraps = [{ room: room.id, token: 11, hazard: { save: 'reflex', die: 6 } }]
  return party
}
