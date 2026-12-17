// Node 24 reads the type-only imports in gm-scenery.ts directly.
// Generate the searchable inventory from the actual pack and shared editor registry.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { gmScenery } from '../../packages/domain/src/gm-scenery.ts'
import { root } from './archive.mjs'

const dir = join(root,'apps/web/public/environment')
const manifest = JSON.parse(readFileSync(join(dir,'manifest.json')))
const sets = {
  ground: 'surfaces meadow masonry northgrounds bedrock fractures underprints fieldwork',
  tavern: 'taproom sills inn',
}
const groups = {
  'temple shrine': 'riverOne goldHare starOwl whiteWolf',
  'sanctuary temple': 'greyStag riverFont grainHearth orrery',
  'ruins shrine': 'trailCairn stormShard fiveLintel sevenRing',
  'shrine mosaic': 'riverSeal grainSeal starSeal trailSeal',
  'entrance castle dungeon': 'archNorth cutSouth sideLeaf ironGate',
  'cemetery dungeon': 'cellBars ironFence headstone crypt',
  'village castle ruins': 'cottage garden pennant ivyArch',
  'swamp desert mountain': 'mangrove cactus butte ridge',
  'station railway': 'engine station tracks canopy',
  'carriage industrial': 'luggage carWindow plushSeat gearbox',
  'workshop university': 'toolBench chalkboard lectern retort',
  'university district magical': 'reagents townhouse monolith colossus',
  'caravan circus': 'vardo horseLine bigTop bleachers',
  'circus stage': 'trapeze hoops stage harp',
  'market tavern': 'shelter fruitCart unicorn hibiscus',
  'road circus': 'ruts breach circusRing windfall',
  'factory boiler workshop': 'pipes valve gauge toyHeap',
  'dormitory tavern christmas': 'cookies letters openTrunk',
  'coast ship dock': 'flotsam pierLamp',
  'home dormitory tavern': 'screen coatStand washstand linen ledger',
  'warehouse workshop pantry': 'flour toyBench trolley',
  'coast ship dock fishing': 'reel coil fishTub trolley',
  'camp woodland': 'bedroll firewood cookpot',
  'wet difficult terrain': 'puddle slush',
  'coast lighthouse castle': 'lighthouse beacon rampart lancet portal stoneSteps winch belfry tether',
  'christmas market workshop tavern': 'yule firGifts candySack confection kettle pantry garland fountain mantle yuleGoat',
  'coast cave shore dock': 'crag strand snowRock eddy creel',
  'factory workshop tower': 'grate boiler bunks winch tether',
  'woodland campsite': 'grass tent fire oak pine stump log boulder bush crate barrel sacks',
  'winter cave glacier': 'glacier grotto serac crystal stalagmite amethyst ledge scree tarn bedrock iceEdge',
  'cave karst': 'basalt overhang lode rockLip fault spires dripstone talus',
  'shore woodland': 'mossSlab',
  'keep ruins wall': 'watchtower breachTower towerRuin curtainWall breachWall footing',
  'ruins temple shrine': 'snappedPillar fallenPillar bluePillar starApse courtSteps starPost compassDial brokenDial moonDial',
  'ship dock': 'yardarm cabin casks',
  'ship vessel': 'mainmast foremast helm hatch stairs gunwale hull prow stern fallenSail',
  'dock fishing winter': 'catch bollard wharf ropeway floes ice-shelf',
  'dock ship cargo': 'gangway cargo skiff',
  'tavern warehouse marketplace dock ship': 'barrel crate sacks chest',
  'marketplace street village dock': 'cart stall snow-stall streetlamp bakery lodge warehouse snow-wall well',
  'bridge dock ship crossing': 'deck bridge footbridge palisade fence',
  'cave woodland ruins': 'boulder rubble broken log stump',
  'winter street cave dock': 'snow-pine drift setts snow frost ice',
  'coast ship dock': 'sea water planks',
  'tavern inn home': 'table chair bed bench counter bookshelf cabinet fireplace wood',
}
const variants = [
  ['rampart','lancet','portal'],['boulder','snowRock','mossSlab'],['basalt','overhang','lode'],
  ['stall','snow-stall'],['pine','snow-pine'],['cobblestone','frost'],
  ['chair','seat-side','seat-back'],['table','table-end','feast','feast-end'],['counter','bar-end','counter-back'],
  ['bench','bench-end'],['bed','bed-end'],['tent','tent-back','tent-side'],
  ...['bookshelf','cabinet','plushSeat'].map(id=>[id,id+'-back',id+'-side']),
  ['stairs','stairs-side'],['stoneSteps','stoneSteps-side'],
  ['door','oak-door','door-side','arch'],['bridge','footbridge','deck'],['fence','palisade'],
  ['wall','cap','oak-bay','oak-window','oak-post','oak-sill','oak-side','snow-wall'],
]
const directional = {
  ...Object.fromEntries(['bookshelf','cabinet','plushSeat','tent','counter'].flatMap(id=>[
    [id,'south'],[id+'-back','north'],[id+'-side','east west']
  ])),
  'table-end':'north south','bench-end':'north south','bed-end':'north south',
  'stairs-side':'east west','stoneSteps-side':'east west',
  'seat-side':'east west','seat-back':'north', chair:'south', 'bar-end':'north south',
  'feast-end':'north south', feast:'west east', 'door-side':'side', 'oak-door':'front',
  'oak-side':'north south', 'oak-sill':'foreground', 'oak-bay':'rear', 'oak-window':'rear',
  'oak-post':'junction', wall:'front', cap:'top', arch:'open', door:'closed',
}
const axes = {
  'east west': 'cutRock cutSand cutEarth cutTimber cutIce cutStone',
  'west east':'bridge fence oak-window oak-sill oak-bay counter feast',
  'north south':'footbridge palisade oak-side bar-end feast-end door-side',
  'north east south west':'cap wall arch door oak-door deck oak-post',
}
const matches = (table,id)=>Object.entries(table).filter(([,list])=>list.split(' ').includes(id)).map(([k])=>k)
const result = []
for(const [source,{plates}] of Object.entries(manifest)) for(const [id,p] of Object.entries(plates)){
  const prop = gmScenery[id]
  const set = matches(sets,source)[0]
  const group = variants.find(list=>list.includes(id)) ?? []
  const parent = prop ?? gmScenery[group[0]]
  const ground = set==='ground' || prop?.layer==='floor' || id.startsWith('rug-')
  const category = prop?.category ?? (ground?'ground':set??'architecture')
  const environments = matches(groups,id).join(' ') || matches(groups,group[0]).join(' ') ||
    ({tavern:'tavern',interior:'interior tavern',wilderness:'forest wilderness',ruins:'dungeon ruins',
      camp:'village camp',architecture:'dungeon settlement',ground:'any'})[category] || prop?.tags || category
  const connections = prop?.connects || matches(axes,id)[0] || ''
  const native = [p.width,p.height]
  if(prop && (source!==prop.source || String(native)!==String(prop.native))) throw Error('Mismatch '+id)
  const vertical = ['bar-end','feast-end','table-end','bench-end','bed-end','stairs-side'].includes(id)
  const footprint = vertical ? [...parent.footprint].reverse() : parent?.footprint ?? (ground?[1,1]:'host')
  const alternate = group.filter(other=>other!==id)
  const seasonal = Object.fromEntries(alternate.filter(key=>gmScenery[key]?.season || key==='frost')
    .map(key=>[gmScenery[key]?.season ?? 'winter',key]))
  const seam = prop?.layer==='span'||prop?.layer==='face'
  const occlusion = ground ? 'underfoot' : seam ? 'cutaway' : prop ? 'depth and focus fade' : 'host'
  const collision = prop?.bed==='sea' ? 'water in preset' : prop ?
    'decorative by default, recipe or editor sets terrain' : ground ? 'surface terrain' : 'host'
  result.push({id,source,category,tags:[...new Set([id,...prop?.name??[],...prop?.tags?.split(' ')??[]])],
    environments:[...new Set(environments.split(' '))],season:prop?.season??(['frost','snow','ice'].includes(id)?'winter':'any'),
    variants:alternate,seasonal,directions:prop?.direction??directional[id]??(prop?'original mirror':'fixed'),
    anchor:ground||seam?[.5,.5]:parent?.anchor??[.5,1],native,visual:prop?[prop.width,prop.height]:ground?'tile':'host',
    layer:source==='fractures'?'face':prop?.layer??(ground?'floor':prop?'upright':'host'),bed:prop?.bed,
    footprint,collision,occlusion,
    connections:connections?connections.split(' '):[]})
}
for(const id of [...Object.keys(gmScenery),...readdirSync(dir).filter(s=>s.endsWith('.png')).map(s=>s.slice(0,-4))]){
  if(result.filter(a=>a.id===id).length!==1) throw Error('Unregistered or duplicate '+id)
}
for(const asset of result){
  for(const key of asset.variants) if(!result.some(a=>a.id===key)) throw Error('Missing variant '+key)
}
const query = process.argv.slice(2).filter(s=>!s.startsWith('--')).map(s=>s.toLowerCase())
const selected = result.filter(asset=>query.every(s=>JSON.stringify(Object.values(asset)).toLowerCase().includes(s)))
if(!selected.length) throw Error('No matching plate')
if(process.argv.includes('--json')) console.log(JSON.stringify(selected,null,2))
else if(process.argv.includes('--check')) console.log(result.length+' registered plates')
else for(const item of selected) console.log(item.id,item.category,item.environments.join(' '),item.native.join('×'),item.footprint)
