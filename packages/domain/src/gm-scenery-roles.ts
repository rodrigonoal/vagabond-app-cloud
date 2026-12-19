import { gmScenery, type GmSceneryId } from './gm-scenery'

export const activities = {
  meal: ['Refeição', 'Meal'], service: ['Atendimento', 'Service'], warmth: ['Fogueira e abrigo', 'Hearth and shelter'],
  trade: ['Comércio', 'Trade'], craft: ['Oficina', 'Workshop'], garden: ['Horta', 'Garden'],
  landing: ['Embarque', 'Landing'], study: ['Arquivo', 'Archive'], gathering: ['Apresentação', 'Performance'],
  crossing: ['Travessia', 'Crossing'], ruins: ['Ruínas', 'Ruins'], storage: ['Armazenamento', 'Storage'],
} as const
export type Activity = keyof typeof activities
export const arrangements = {
  meal: { anchors: ['table'], companions: ['chair','bench','cookpot','kettle','cookies'] },
  service: { anchors: ['counter'], companions: ['barrel','cabinet','pantry','flour','sacks','cookpot','chair'] },
  warmth: { anchors: ['fireplace','fire','tent','shelter'], companions: ['firewood','bedroll','bench','bed','cookpot','log'] },
  trade: { anchors: ['stall','snow-stall','fruitCart'], companions: ['cart','crate','barrel','sacks','ledger'] },
  craft: { anchors: ['toolBench','toyBench','boiler','retort'], companions: ['gearbox','reagents','firewood','crate','pipes','gauge'] },
  garden: { anchors: ['garden','well'], companions: ['fence','bush','cottage','hibiscus'] },
  landing: { anchors: ['wharf','gangway','skiff'], companions: ['bollard','reel','coil','creel','fishTub','cargo','casks','pierLamp'] },
  study: { anchors: ['bookshelf','lectern','chalkboard'], companions: ['table','chair','ledger','cabinet','letters','screen'] },
  gathering: { anchors: ['stage','harp'], companions: ['bench','chair','bleachers','pennant'] },
  crossing: { anchors: ['bridge','footbridge','stoneSteps','stairs'], companions: ['reeds','boulder','oak','bush','streetlamp','log'] },
  ruins: { anchors: ['altar','archNorth','towerRuin','statue','crypt'], companions: ['rubble','broken','snappedPillar','fallenPillar','pillar'] },
  storage: { anchors: ['warehouse','cabinet','pantry'], companions: ['crate','sacks','barrel','chest','openTrunk','casks'] },
} satisfies Record<Activity, { anchors: GmSceneryId[]; companions: GmSceneryId[] }>

export const placements = {
  floor: ['Piso', 'Floor'], upright: ['Em pé', 'Upright'], span: ['Passarela', 'Span'],
  face: ['Fachada', 'Face'], wall: ['Junto à parede', 'Against wall'],
} as const
const wallSide = new Set<GmSceneryId>(['fireplace','cabinet','bookshelf','chalkboard','pantry','coatStand','washstand'])
export const sceneryCatalogRevision = 2
const aliases: Partial<Record<GmSceneryId,string>> = {
  table:'jantar mesa posta jantar supper dining drinks', counter:'balcao bar tavern pub atendimento',
  ledger:'escrivaninha estudo writing desk records', stall:'feira mercado market vendor',
  footbridge:'ponte rio travessia river crossing', harp:'musica palco music instrument',
  fireplace:'lareira fogo cozinha hearth fire kitchen', toolBench:'bancada ferramentas tools workbench',
  bookshelf:'livros biblioteca books library', garden:'plantacao horta crops kitchen garden',
}
const materials = {
  wood:['table','counter','chair','bench','footbridge','bridge','bookshelf','ledger','crate','barrel','toolBench'],
  stone:['well','fireplace','stoneSteps','pillar','statue'], metal:['boiler','gearbox','pipes','gauge'],
  cloth:['tent','pennant','sacks','bedroll'], glass:['lancet','carWindow','reagents'],
} satisfies Record<string,GmSceneryId[]>
const materialById = new Map<GmSceneryId,string>()
for (const [material,ids] of Object.entries(materials)) for (const id of ids) materialById.set(id,material)
export const tableSupport = { width:1.76, top:.65, detailWidth:.62, detailOffset:.48 } as const
const roles = new Map<GmSceneryId, Activity[]>()
for (const activity of Object.keys(arrangements) as Activity[]) {
  const { anchors, companions } = arrangements[activity]
  for (const id of [...anchors, ...companions]) roles.set(id, [...(roles.get(id) ?? []), activity])
}

export function sceneryRole(id: GmSceneryId) {
  const groups = roles.get(id) ?? []
  const placement = gmScenery[id].layer ?? (wallSide.has(id) ? 'wall' : id==='footbridge'||id==='bridge' ? 'span' : 'upright')
  return { groups, placement, aliases:aliases[id],material:materialById.get(id),support:id==='table'?tableSupport:undefined,
    confidence: groups.length ? 'tagged' : 'unclassified' } as const
}