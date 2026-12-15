// Node 24 reads the type-only imports in gm-scenery.ts directly.
// Generate the searchable inventory from the actual pack and shared editor registry.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { gmScenery } from '../../packages/domain/src/gm-scenery.ts'
import { root } from './archive.mjs'

const dir = join(root,'apps/web/public/environment')
const manifest = JSON.parse(readFileSync(join(dir,'manifest.json')))
const sets = {
  ground: 'surfaces meadow masonry northgrounds',
  tavern: 'taproom sills inn',
}
const groups = {
  'winter cave glacier': 'glacier grotto serac crystal stalagmite amethyst ledge scree tarn',
  'ship vessel': 'mainmast foremast helm hatch stairs gunwale hull prow stern',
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
  ['stall','snow-stall'],['pine','snow-pine'],['cobblestone','frost'],
  ['chair','seat-side','seat-back'],['table','feast','feast-end'],['counter','bar-end'],
  ['door','oak-door','door-side','arch'],['bridge','footbridge','deck'],['fence','palisade'],
  ['wall','cap','oak-bay','oak-window','oak-post','oak-sill','oak-side','snow-wall'],
]
const axes = {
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
  const vertical = ['bar-end','feast-end'].includes(id)
  const footprint = vertical ? [...parent.footprint].reverse() : parent?.footprint ?? (ground?[1,1]:'host')
  result.push({id,source,category,tags:[...new Set([id,...prop?.name??[],...prop?.tags?.split(' ')??[]])],
    environments:environments.split(' '),season:prop?.season??(['frost','snow','ice'].includes(id)?'winter':'any'),
    variants:group.filter(other=>other!==id),directions:prop?.direction??(prop?'original mirror':id),
    anchor:ground?[.5,.5]:parent?.anchor??[.5,1],native,visual:prop?[prop.width,prop.height]:ground?'tile':'host',
    footprint,collision:prop?.bed==='sea'?'water in preset':prop?'decorative by default, recipe or editor sets terrain':ground?'surface terrain':'host',
    occlusion:ground?'underfoot':prop?'depth and focus fade':'host',
    connections:connections?connections.split(' '):[]})
}
for(const id of [...Object.keys(gmScenery),...readdirSync(dir).filter(s=>s.endsWith('.png')).map(s=>s.slice(0,-4))]){
  if(result.filter(a=>a.id===id).length!==1) throw Error('Unregistered or duplicate '+id)
}
const query = process.argv.slice(2).filter(s=>!s.startsWith('--')).map(s=>s.toLowerCase())
const selected = result.filter(asset=>query.every(s=>JSON.stringify(Object.values(asset)).toLowerCase().includes(s)))
if(!selected.length) throw Error('No matching plate')
if(process.argv.includes('--json')) console.log(JSON.stringify(selected,null,2))
else if(process.argv.includes('--check')) console.log(result.length+' registered plates')
else for(const item of selected) console.log(item.id,item.category,item.environments.join(' '),item.native.join('×'),item.footprint)
