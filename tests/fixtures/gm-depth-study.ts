import { initialGmTable, placeParticipant, type GmTable, type GmSurface } from '../../packages/domain/src/gm-table'
import type { GmReliefCell } from '../../packages/domain/src/gm-relief'
import { party } from './gm-expedition'
import { planEnvironment } from '../../packages/domain/src/gm-environment-builder'

// Fixed geometry for comparing the same approach, landing and recess under
// different materials. Seeds vary the surrounding grade.
export function depthStudy(seed: number): GmTable {
  const table = initialGmTable()
  table.heroes = party()
  const session = table.sessions[0]
  session.name = 'Estudo de relevo'
  const surfaces: GmSurface[] = ['snow', 'grass', 'dirt', 'stone', 'sand', 'ice', 'wood', 'cobblestone']
  const surface = surfaces[Math.abs(seed) % surfaces.length]
  const relief: GmReliefCell[] = []
  type Material = GmReliefCell['material']
  const tile = (material: Material, level: number, x: number, y: number, edges?: GmReliefCell['edges']) =>
    relief.push({ material, level, x, y, walkable: material !== 'gap', rim: 'climb', ...(edges && { edges }) })
  const block = (
    material: Material,
    level: number,
    x: number,
    y: number,
    width: number,
    height: number,
    entries: Record<string, GmReliefCell['edges']> = {},
  ) => {
    for (let j = y; j < y + height; j++)
      for (let i = x; i < x + width; i++) tile(material, level, i, j, entries[i + ',' + j])
  }
  block('timber', 1, 1, 2, 4, 3, { '2,4': { south: 'stairs' }, '4,3': { east: 'stairs' } })
  block('stone', 3, 7, 2, 3, 3, { '8,4': { south: 'stairs' }, '9,3': { east: 'stairs' } })
  block('stone', 2, 10, 2, 2, 3, { '10,4': { south: 'stairs' } })
  block('rock', 1, 12, 3, 1, 2)
  block('ice', 2, 15, 2, 3, 2, { '15,3': { west: 'stairs' } })
  block('ice', 2, 16, 4, 2, 1, { '16,4': { south: 'ramp' } })
  block('earth', 1, 1, 8, 2, 3, { '1,8': { north: 'stairs' } })
  block('earth', 1, 3, 9, 2, 2, { '4,9': { east: 'ramp' } })
  tile('earth', 1, 2, 11)
  block('gap', -2, 7, 7, 4, 2)
  block('bridge', 1, 6, 9, 6, 1, { '6,9': { west: 'stairs' }, '11,9': { east: 'stairs' } })
  block('gap', -2, 7, 10, 4, 2)
  block('sand', -1, 14, 8, 4, 3, { '15,8': { north: 'stairs' }, '17,9': { east: 'ramp' } })
  block('rock', -2, 15, 11, 2, 1)
  for (const [i, material] of (['timber', 'stone', 'earth', 'rock', 'ice', 'sand'] as const).entries()) {
    tile(material, 1 + (i % 3), 2 + i * 3, 14)
  }
  const board = {
    ...session.encounters[0],
    columns: 19,
    rows: 16,
    name: 'Desníveis · ' + seed,
    heroIds: table.heroes.map((h) => h.id),
    relief,
    surface,
  }
  for (const [i, [x, y]] of [
    [7, 3],
    [9, 6],
    [13, 9],
  ].entries()) {
    board.tokens = placeParticipant(board, { type: 'hero', id: table.heroes[i].id }, x, y).tokens
  }
  session.encounters[0] = board
  return table
}

export function depthMaterials() {
  const table = depthStudy(32)
  const session = table.sessions[0]
  const main = session.encounters[0]
  const choices: [GmSurface, GmReliefCell['material']][] = [
    ['planks', 'timber'],
    ['cobblestone', 'stone'],
    ['stone', 'rock'],
    ['dirt', 'earth'],
    ['grass', 'earth'],
    ['snow', 'ice'],
    ['ice', 'ice'],
    ['sand', 'sand'],
    ['wood', 'bridge'],
  ]
  for (const [surface, material] of choices) {
    session.encounters.push({
      ...main,
      id: session.nextEncounterId++,
      name: surface + ' · ' + material,
      surface,
      relief: main.relief!.map((cell) =>
        cell.material === 'gap' || cell.material === 'bridge' ? cell : { ...cell, material },
      ),
    })
  }
  const twins: GmReliefCell[] = []
  for (const [i, level] of [1, -1, 2, -2].entries()) {
    const x = 2 + (i % 2) * 8,
      y = 3 + Math.floor(i / 2) * 7
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 5; k++) {
        const edges: GmReliefCell['edges'] = {}
        if (j === 3 && k === 2) edges.south = 'stairs'
        if (j === 0 && k === 2) edges.north = 'stairs'
        if (j === 1 && k === 0) edges.west = 'stairs'
        if (j === 1 && k === 4) edges.east = 'stairs'
        twins.push({ x: x + k, y: y + j, level, material: 'stone', rim: 'climb', walkable: true, edges })
      }
  }
  session.encounters.push({
    ...main,
    id: session.nextEncounterId++,
    name: 'Pátios e escavações',
    surface: 'dirt',
    relief: twins,
    tokens: main.tokens.map((t, i) => ({ ...t, x: [3, 11, 8][i], y: [5, 5, 7][i] })),
  })

  const dock = planEnvironment(19, 16, 32, 39, 3)
  dock.place('warehouse', 1, 1)
  dock.place('cargo', 4, 2)
  dock.place('warehouse', 14, 1)
  dock.place('pierLamp', 1, 4)
  dock.place('bollard', 6, 5)
  dock.place('ropeway', 3, 5)
  dock.place('skiff', 14, 7, 'free')
  dock.place('barrel', 15, 11)
  dock.place('catch', 16, 12)
  dock.place('creel', 2, 14)
  dock.place('pierLamp', 6, 14)
  dock.place('pierLamp', 12, 14)
  dock.ground('sea', 4, 6, 1, 1, 'water')
  dock.region(
    (x, y) => (y >= 6 && y < 11) || (x >= 7 && x <= 11),
    'sea',
    'water',
    () => 'wharf',
  )
  const crossings: GmReliefCell[] = []
  for (let i = 0; i < 5; i++) {
    crossings.push({
      x: i + 7,
      y: 13,
      level: 1,
      walkable: true,
      material: 'bridge',
      rim: 'blocked',
      edges: i === 0 ? { west: 'stairs' } : i === 4 ? { east: 'stairs' } : undefined,
    })
    crossings.push({
      x: 4,
      y: i + 6,
      level: 0,
      trim: 'rise',
      walkable: true,
      material: 'bridge',
      rim: 'blocked',
      edges: i === 0 ? { north: 'ramp' } : i === 4 ? { south: 'ramp' } : undefined,
    })
  }
  session.encounters.push({
    ...main,
    id: session.nextEncounterId++,
    name: 'Cais e pontes',
    surface: 'planks',
    relief: crossings,
    tokens: [
      ...dock.tokens.map((t) => ({ ...t, publication: { visible: true } })),
      ...main.tokens.map((t, i) => ({ ...t, id: dock.tokens.length + 1 + i, x: [4, 9, 13][i], y: [8, 13, 12][i] })),
    ],
  })
  return table
}
