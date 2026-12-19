import { gmSeededRandom } from './gm-generation-random'
import { gmFootprintCells } from './gm-grid'
import { gmLimits, nextGmId } from './gm-table'
import type { GmEncounter, GmToken } from './gm-table'
import { reliefIndex, reliefNeighbours } from './gm-relief'
import type { GmRelief, GmReliefCell, GmLighting } from './gm-relief'
import type { GmLayoutControls } from './gm-encounter-layout'
type Plan = {
  profile: GmLighting['profile']
  material: GmReliefCell['material']
  anchors: string[]
  prioritizeAnchors?: boolean
  natural?: boolean
  low?: boolean
  flat?: boolean
  long?: boolean
}
function setting({ environment: id, variant }: GmLayoutControls): Plan {
  if (id === 'temple' || /Temple$|Shrine$/.test(id)) {
    return {
      profile: 'temple',
      material: id.startsWith('hearth') ? 'timber' : 'stone',
      anchors: [
        'altar',
        'riverOne',
        'goldHare',
        'starOwl',
        'whiteWolf',
        'greyStag',
        'fiveLintel',
        'sevenRing',
        'riverFont',
        'grainHearth',
        'orrery',
        'lectern',
      ],
      low: id.endsWith('Shrine'),
    }
  }
  switch (id) {
    case 'tavern':
      return { profile: 'tavern', material: 'timber', anchors: ['chair', 'table'] }
    case 'cave':
    case 'iceCave':
    case 'tunnel':
    case 'choke':
    case 'connectedCaves':
    case 'naturalChamber':
    case 'seaCave':
    case 'partialFlood':
      return {
        profile: 'cavern',
        material: id === 'iceCave' ? 'ice' : 'rock',
        anchors: ['amethyst', 'crystal', 'stalagmite','dripstone','spires'],
        natural: true,
      }
    case 'snowStreet':
    case 'frozenDocks':
      return {
        profile: 'snow',
        material: 'timber',
        anchors: ['pierLamp', 'cargo', 'streetlamp', 'crate'],
        long: true,
        low: true,
      }
    case 'snowyLight':
    case 'frozenCoast':
      return { profile: 'snow', material: 'ice', anchors: ['ice', 'snow-pine'], natural: true }
    case 'desert':
      return { profile: 'desert', material: 'sand', anchors: ['butte', 'cactus', 'palm'], natural: true }
    case 'swamp':
    case 'bank':
    case 'crossing':
    case 'islands':
    case 'flooded':
      return {
        profile: id === 'swamp' ? 'swamp' : 'forest',
        material: id === 'swamp' ? 'earth' : 'sand',
        anchors: ['mangrove', 'reeds'],
        natural: true,
        low: true,
        flat: id === 'flooded',
      }
    case 'rocky':
    case 'mountainPass':
    case 'continentalRuins':
    case 'ruinedKeep':
      return { profile: 'dungeon', material: 'rock', anchors: ['boulder', 'rubble', 'ivyArch'], natural: true }
    case 'ruins':
      return { profile: 'dungeon', material: 'stone', anchors: ['statue','snappedPillar','pillar'], natural: true }
    case 'stormRoad':
      return { profile: 'dungeon', material: 'earth', anchors: ['oak','windfall','boulder'], natural:true }
    case 'woods':
    case 'woodlandCamp':
    case 'forest':
    case 'road':
    case 'field':
    case 'clearing':
    case 'unicornSpring':
    case 'caravan':
    case 'cemetery':
      return {
        profile: variant === 'snow' ? 'snow' : 'forest',
        material: variant === 'snow' ? 'ice' : 'earth',
        anchors: ['boulder', 'oak', 'pine', 'tent', 'snow-pine'],
        natural: true,
        flat: id === 'field',
      }
    case 'railStation':
    case 'industrialWorks':
    case 'railCarriage':
    case 'warehouseHall':
      return {
        profile: 'station',
        material: 'timber',
        anchors: ['luggage', 'bench', 'canopy', 'cargo', 'crate', 'trolley'],
        long: true,
        flat: id === 'railCarriage',
      }
    case 'sailingShip':
      return {
        profile: 'station',
        material: 'timber',
        anchors: ['helm', 'stern', 'stairs'],
        low: variant === 'fishing',
      }
    case 'circus':
    case 'emberMarket':
    case 'shopWorkshop':
    case 'village':
      return {
        profile: 'tavern',
        material: 'timber',
        anchors: id==='village' ? ['stall','toolBench'] : ['trapeze', 'hoops', 'bench', 'luggage', 'barrel', 'stall', 'table'],
        prioritizeAnchors: id==='village',
        long: id === 'circus',
        low: id !== 'circus',
      }
    case 'lightRoom':
    case 'sweetWorkshop':
    case 'university':
    case 'alchemyLab':
    case 'magicalRuins':
      return {
        profile: 'laboratory',
        material: id === 'sweetWorkshop' ? 'timber' : 'stone',
        anchors: ['lectern', 'retort', 'reagents', 'orrery', 'ivyArch', 'workbench'],
        low: true,
      }
    default:
      return {
        profile: 'dungeon',
        material: 'stone',
        anchors: ['statue', 'pennant', 'stairs', 'column', 'altar'],
        long: id === 'castleHall',
        flat: id === 'corridor' || id === 'room',
      }
  }
}
// A default for new previews. Manual choices and saved boards take precedence.
export function naturalLight(layout: GmLayoutControls): NonNullable<GmLighting['ambient']> {
  if (layout.ambient) return layout.ambient
  const id = layout.environment
  if (id.endsWith('Shrine')) return 'lit'
  return ['tavern', 'cavern', 'temple', 'laboratory'].includes(setting(layout).profile) ||
    [
      'room',
      'hall',
      'corridor',
      'irregularRoom',
      'connectedRooms',
      'columns',
      'dungeon',
      'castleHall',
      'warehouseHall',
      'railCarriage',
      'industrialWorks',
      'woodlandCamp',
    ].includes(id)
    ? 'dim'
    : 'lit'
}
const key = (x: number, y: number) => 64 * y + x
const footprint = (t: GmToken) => gmFootprintCells(t).map(({ x, y }) => key(x, y))
const wall = (t: GmToken) => t.kind === 'object' && (t.terrain === 'wall' || (t.symbol === 'wall' && !t.terrain))
// Compare the dry components with and without relief. A wet channel may
// already separate two shores. The new surface may never split either one.
export function connectedLevels(board: GmEncounter, cells: GmRelief, ignoreClimb = false) {
  const { columns, rows, tokens } = board
  const solid = new Set(tokens.filter((t) => wall(t) || t.terrain === 'water').flatMap(footprint))
  const at = reliefIndex(cells)
  const seen = new Set<number>()
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < columns; x++) {
      if (solid.has(key(x, y)) || seen.has(key(x, y))) continue
      const queue = [{ x, y }],
        component = new Set([key(x, y)]),
        border = new Set<number>()
      for (const p of queue) {
        for (const q of reliefNeighbours(at, p, columns, rows)) {
          const i = key(q.x, q.y)
          if (component.has(i) || solid.has(i)) continue
          if (q.via === 'blocked' || q.via === 'jump' || (ignoreClimb && (q.via === 'climb' || q.via === 'ladder'))) {
            border.add(i)
            continue
          }
          component.add(i)
          queue.push(q)
        }
      }
      for (const i of border) if (!component.has(i)) return false
      for (const i of component) seen.add(i)
    }
  return true
}

// A single walking surface replaces the exposed channel only across this span.
// Keep the original water geometry intact for editing or clearing the deck.
function bridge(board: GmEncounter, rand: () => number): GmRelief {
  const wet = new Set(board.tokens.filter((t) => t.terrain === 'water').flatMap(footprint))
  const solid = new Set(board.tokens.filter((t) => wall(t) || t.scenery || t.door).flatMap(footprint))
  // Two short landings in a meander can belong to the same bank. Choose
  // the transverse axis before comparing lengths and approach clearances.
  const bankX = Array.from({length:board.columns},(_,x)=>x)
  const bankY = Array.from({length:board.rows},(_,y)=>y)
  const northSouth=bankX.some(x=>wet.has(key(x,0)))&&bankX.some(x=>wet.has(key(x,board.rows-1)))
  const eastWest=bankY.some(y=>wet.has(key(0,y)))&&bankY.some(y=>wet.has(key(board.columns-1,y)))
  const sites: { score: number; cells: GmRelief }[] = []
  for (const vertical of [false, true]) {
    if(northSouth!==eastWest && vertical!==eastWest)continue
    const w = vertical ? board.rows : board.columns,
      h = vertical ? board.columns : board.rows
    for (let j = 1; j < h - 1; j++) {
      const point = (i: number) => (vertical ? { x: j, y: i } : { x: i, y: j })
      const line = Array.from({ length: w }, (_, i) => key(point(i).x, point(i).y))
      const start = line.findIndex((i) => wet.has(i))
      const end = line.findLastIndex((i) => wet.has(i))
      if (
        start < 1 ||
        end >= w - 1 ||
        end - start < 1 ||
        line.slice(start - 1, end + 2).some((k) => solid.has(k)) ||
        line.slice(start, end + 1).some((k) => !wet.has(k))
      )
        continue
      const cells = line.slice(start, end + 1).map((_, i): GmReliefCell => ({
        ...point(start + i),
        level: 0,
        trim: 'rise',
        material: 'bridge',
        walkable: true,
        rim: 'blocked',
      }))
      cells[0].edges = vertical ? { north: 'ramp' } : { west: 'ramp' }
      cells[cells.length - 1].edges = vertical ? { south: 'ramp' } : { east: 'ramp' }
      sites.push({ cells, score: rand() * h * 0.4 - Math.abs(j - h / 2) - cells.length * 0.18 })
    }
  }
  return sites.sort((a, b) => b.score - a.score)[0]?.cells ?? []
}

function platform(board: GmEncounter, plan: Plan, rand: () => number, seedHollow: boolean, compact = false) {
  const { columns: w, rows: h, tokens } = board
  const { material, natural } = plan
  const solid = new Set(tokens.filter(wall).flatMap(footprint))
  const avoid = new Set(
    tokens
      .filter(
        (t) =>
          t.door ||
          t.mapRole === 'opening' ||
          t.mapRole === 'start' ||
          t.terrain === 'water' ||
          t.scenery === 'tarn' ||
          t.scenery === 'fire' ||
          t.scenery === 'tracks' ||
          t.scenery === 'engine' ||
          t.scenery === 'gangway',
      )
      .flatMap(footprint),
  )
  const recital = plan.profile==='tavern' && tokens.some(token=>token.scenery==='harp')
  const feature = tokens.filter((t) => recital ? t.scenery==='harp' : t.scenery && plan.anchors.includes(t.scenery))
  const preferred = new Set(feature.flatMap(footprint))
  const occupied = new Set(tokens.filter((t) => t.scenery).flatMap(footprint))
  const props = tokens
    .filter((t) => t.scenery && (!t.mapRole || t.mapRole === 'obstacle') && ((t.width ?? 1) > 1 || (t.height ?? 1) > 1))
    .map(footprint)
  const corner = rand() > 0.5
  const width = compact
    ? 3
    : Math.min(w - 2, Math.max(3, Math.floor(w * (plan.long ? 0.38 : natural ? 0.31 : 0.24)) + Math.floor(rand() * 2)))
  const height = compact
    ? 2
    : Math.min(h - 2, Math.max(natural ? 3 : 2, Math.floor(h * (natural ? 0.29 : 0.22)) + Math.floor(rand() * 2)))
  const hollow = natural && ['desert', 'swamp', 'forest', 'cavern'].includes(plan.profile) && seedHollow
  const tall = !hollow && !plan.low && plan.profile === 'cavern' && rand() < 0.18
  const level = hollow ? -1 : plan.low ? 0 : tall ? 2 : 1
  const sites: { score: number; cells: GmRelief }[] = []
  for (let y = 1; y < h - height; y++)
    for (let x = 1; x < w - width; x++) {
      const inset = natural && width >= 3 && height > 2 ? 1 : 0
      const cells: GmRelief = []
      let free = 0,
        anchors = 0,
        conflict = false
      const landings: number[] = []
      for (let j = 0; j < height; j++)
        for (let i = 0; i < width; i++) {
          if (
            inset &&
            ((i === 0 && j === 0) ||
              (i === width - 1 && j === height - 1) ||
              (width >= 5 && (corner ? i === 0 && j === height - 1 : i === width - 1 && j === 0)))
          )
            continue
          const cx = x + i,
            cy = y + j,
            k = key(cx, cy)
          if (avoid.has(k)) {
            conflict = true
            break
          }
          if (!solid.has(k)) free++
          if (preferred.has(k) && j < height - 1) anchors++
          if (plan.profile==='cavern' && material==='rock' && !hollow && !j && solid.has(k-64)) anchors++
          const south = hollow ? j === 0 : j === height - 1
          const outlet = k + (hollow ? -64 : 64)
          if (
            south &&
            !solid.has(k) &&
            !occupied.has(k) &&
            !solid.has(outlet) &&
            !avoid.has(outlet) &&
            !occupied.has(outlet)
          )
            landings.push(cells.length)
          cells.push({
            x: cx,
            y: cy,
            level,
            ...(level === 0 && { trim: 'rise' as const }),
            walkable: true,
            material,
            rim: natural ? 'climb' : 'blocked',
          })
        }
      if (conflict || free < Math.max(4, cells.length * 0.62) || !landings.length) continue
      const set = new Set(cells.map((p) => key(p.x, p.y)))
      if (
        material === 'timber' &&
        tokens.some((t) => t.scenery === 'chair' && !set.has(key(t.x, t.y)) && set.has(key(t.x, t.y - 1)))
      )
        continue
      if (props.some((group) => group.some((k) => set.has(k)) && !group.every((k) => set.has(k)))) continue
      const front = landings[Math.floor(rand() * landings.length)]
      const stairs = natural || (plan.profile === 'station' && !plan.anchors.includes('helm')) ? 'ramp' : 'stairs'
      cells[front].edges = hollow ? { north: stairs } : { south: stairs }
      if (!natural && landings.includes(front + 1)) cells[front + 1].edges = { south: stairs }
      else if (!natural && landings.includes(front - 1)) cells[front - 1].edges = { south: stairs }
      const side = (corner ? x : w - x - width) / w
      // Leave the central approach and most of the dining rug clear.
      const aisle = cells.filter((c) => Math.abs(c.x - w / 2) < 2 && Math.abs(c.y - h / 2) < 2).length
      const focal = plan.profile === 'temple' || plan.profile === 'station' || plan.long
      const score =
        side * 6 -
        (y / h) * 5 +
        Math.min(anchors, 3) * (recital || plan.prioritizeAnchors ? 14 : focal ? 5 : 1.6) -
        aisle * 0.9 +
        (free / cells.length) * 3 +
        rand() * 2.2
      sites.push({ cells, score })
    }
  for (const site of sites.sort((a, b) => b.score - a.score).slice(0, 20)) {
    if (connectedLevels(board, site.cells, true)) return site.cells
  }
  return []
}
// Build the landing around its actual support, before general site search.
// The exposed front has a clear stair, including after a terrain reroll.
function landmarkRise(board:GmEncounter,id:GmLayoutControls['environment']): GmRelief {
  const ship=id==='sailingShip'
  const marker=ship?'stern':id==='ruinedKeep'?'ivyArch':id==='seerShrine'||id==='seerTemple'?'starOwl':
    id==='sevenShrine'||id==='sevenTemple'||id==='continentalRuins'?'sevenRing':undefined
  if(!marker)return []
  const anchor=board.tokens.find(t=>t.scenery===marker)
  if(!anchor)return []
  const cx=anchor.x+1, cy=anchor.y
  const rim=ship?'blocked':'climb'
  const avoid=new Set(board.tokens.filter(t=>t.terrain==='water'||t.door).flatMap(footprint))
  const walls=new Set(board.tokens.filter(wall).flatMap(footprint))
  const rise:GmRelief=[]
  const back=id==='ruinedKeep'?0:1
  const right=ship?2:3
  const bottom=ship?3:2
  for(let j=-back;j<=bottom;j++)for(let i=ship?-1:-3;i<=right;i++){
    const x=cx+i,y=cy+j
    if(x<0||y<0||x>=board.columns||y>=board.rows||avoid.has(key(x,y)))continue
    if(!ship&&Math.abs(i)===3&&(j===bottom||j===-back))continue
    const access=j===bottom&&(ship?i===2||i===1:i===0||i===-1)
    if(access&&[y,y+1].some(v=>walls.has(key(x,v))||avoid.has(key(x,v))))return []
    rise.push({x,y,level:1,material:ship?'timber':'stone',walkable:true,rim,
      ...(access?{edges:{south:'stairs' as const}}:{})})
  }
  if(!rise.some(c=>c.edges))return []
  return rise
}

export function generateTerrain(board: GmEncounter, layout: GmLayoutControls, seed: number) {
  const plan = setting(layout)
  delete board.relief
  const id = layout.environment
  if (
    [
      'tavern',
      'circus',
      'railStation',
      'temple',
      'hall',
      'irregularRoom',
      'connectedRooms',
      'columns',
      'road',
      'clearing',
      'woodlandCamp',
      'village',
    ].includes(id) ||
    id.endsWith('Temple')
  )
    plan.low = true
  if (layout.terrainType === 'climb') Object.assign(plan, { natural: true, material: 'rock', flat: false, low: false })
  const rand = gmSeededRandom(seed)
  board.lighting = { profile: plan.profile, level: 'atmospheric', ambient: naturalLight(layout) }
  if (layout.terrainDensity === 'none' || (plan.flat && (!layout.terrainDensity || layout.terrainDensity === 'auto')))
    return
  const hollow = layout.terrainType !== 'climb' && seed % 5 === 1
  const crossing = layout.environment === 'crossing' && layout.terrainType !== 'climb'
  let cells = crossing ? bridge(board, rand) : layout.terrainType==='climb'?[]:landmarkRise(board,id)
  if (!cells.length) cells = platform(board, plan, rand, hollow)
  if (!cells.length) cells = platform(board, plan, rand, hollow, true)
  if (!cells.length) return
  // Use the inn's boards for the raised stage while retaining the
  // generated footprint, rim and approaches. Explicit crags stay rocky.
  if (id === 'unicornSpring' && layout.terrainType !== 'climb') for (const cell of cells) cell.material = 'timber'
  if (['castleHall', 'ruinedKeep', 'mountainPass'].includes(id) && seed % 5 === 2) for (const c of cells) c.level = 2
  // A second way up, away from the mandatory stair or ramp.
  if (cells[0].level >= 2) {
    const landing = cells.find(
      (c) =>
        !c.edges &&
        !cells.some((q) => q.x === c.x && q.y === c.y + 1) &&
        ![c.y, c.y + 1].some((y) =>
          board.tokens.some(
            (t) => (t.scenery || t.door || wall(t) || t.mapRole === 'opening') && footprint(t).includes(key(c.x, y)),
          ),
        ),
    )
    if (landing) landing.edges = { south: 'ladder' }
  }
  board.relief = cells
  const accent = ['cave', 'naturalChamber', 'connectedCaves', 'iceCave'].includes(layout.environment)
    ? 'crystal'
    : ['woods', 'woodlandCamp'].includes(layout.environment)
      ? 'boulder'
      : undefined
  if (accent && board.tokens.length < gmLimits.tokens - 12 && !board.tokens.some((t) => t.scenery === accent)) {
    const occupied = new Set(board.tokens.flatMap(footprint))
    const site = cells.find((c) => !c.edges && !occupied.has(key(c.x, c.y)))
    if (site)
      board.tokens.push({
        kind: 'object',
        id: nextGmId(board.tokens),
        x: site.x,
        y: site.y,
        color: 'ink',
        symbol: 'box',
        name: '',
        scenery: accent,
      })
  }
}
