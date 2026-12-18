
import { gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'
import { gmTraceMovement } from '@vagabond/domain/gm-path'
import { reliefTraversal, reliefVectors } from '@vagabond/domain/gm-relief'

export const columns = 16
export const rows = 14
export const bridge = (x, y) => x >= 10 && x <= 12 && y === 8
export const channel = (x, y) => x >= 10 && x <= 12 && !bridge(x, y)
export const dais = (x, y) => x >= 4 && x <= 8 && y >= 3 && y <= 5
export const pit = (x, y) => (x === 6 || x === 7) && (y === 6 || y === 7)

const point = ([x, y]) => ({ x, y })
export const routes = {
  torch: [[1,4],[2,4],[3,4],[4,4],[5,4],[6,4],[7,4],[8,4],[7,4],[6,4],[5,4],[4,4],[3,4],[2,4],[1,4],
    [1,5],[1,6],[1,7],[1,8],[2,8],[3,8],[4,8],[5,8],[6,8],[6,7],[6,6],[6,7],[6,8]].map(point),
  shield: [[8,8],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8]].map(point),
  swim: [[14,8],[14,9],[14,10],[13,10],[12,10],[11,10],[10,10],[9,10]].map(point),
  fly: [[9,10],[10,10],[11,10],[12,10],[13,10],[14,10]].map(point),
}
const stairs = (x, y) => y === 4 && x >= 2 && x <= 3
const reliefLevel = (x,y) => dais(x,y) ? 1 : pit(x,y) ? -1 : 0
export const relief = Array.from({ length: columns * rows }, (_, i) => {
  const x = i % columns, y = Math.floor(i / columns)
  const level = reliefLevel(x,y)
  const material = bridge(x,y) ? 'bridge' : level > 0 ? 'stone' : 'earth'
  if (!level && material === 'earth' && !stairs(x,y)) return
  const edges = {}
  for (const [direction, [dx,dy]] of reliefVectors.entries()) {
    if ((x === 4 && y === 4 && dx === -1) || (x === 6 && y === 7 && dy === 1)) {
      edges[['north','east','south','west'][direction]] = 'stairs'
    }
  }
  return {x,y,level,material,walkable:true,rim:'blocked',edges}
}).filter(Boolean)

export const props = [
  ['oak',1,1],['pine',3,1],['oak',14,2],['pine',15,4],['oak',1,11],
  ['pine',3,12],['boulder',3,9],['bush',2,10],['stump',14,12],
  ['pillar',8,5],['pillar',5,5],['broken',7,3],['curtainWall',6,2],
  ['altar',5,3],['barrel',13,7],['crate',13,9],['bridge',10,8],
]
const blocked = new Set(props.filter(([id]) => !['bridge','bush'].includes(id)).map(([,x,y])=>y*columns+x))
export function validateRoutes() {
  for (const [name, path] of Object.entries(routes)) {
    const mode = name === 'swim' ? 'swim' : name === 'fly' ? 'fly' : 'walk'
    const edge = reliefTraversal(relief, {}, mode)?.step
    const inspect = ({x,y}) => ({blocked: mode !== 'fly' && (blocked.has(y*columns+x) || mode==='walk' && channel(x,y))})
    const { cost } = gmTraceMovement(path[0], path.slice(1,-1), path.at(-1), inspect, undefined, edge)
    if (!Number.isFinite(cost)) throw Error('Invalid fixture route ' + name)
  }
}

export const heroPortraits = {
  torch: { ancestry:'dwarf', gender:'masculine', left:'torch', both:false,
    appearance:{trimColor:'indigo',skin:'bronze',hair:'tied',dye:'umber',eyes:'umber',beard:'braided',detail:'plain',outfit:'vest',fabric:'sun'} },
  shield: { ancestry:'human', gender:'feminine', right:'sword', left:'shield', both:false,
    appearance:{trimColor:'crimson',skin:'bronze',hair:'braids',dye:'sun',eyes:'azure',beard:'none',detail:'scar',outfit:'scarf',fabric:'azure'} },
}
const base = [
  { id:1, name:'Bran', role:'torch', x:1, y:4, portrait:heroPortraits.torch },
  { id:2, name:'Fia', role:'shield', x:8, y:8, portrait:heroPortraits.shield, imbue:'shock' },
  { id:3, name:'Harpy', role:'fly', x:9, y:10, profile:'harpy', flight:1.55 },
  { id:4, name:'Goblin', x:3, y:7, profile:'goblin' },
  { id:5, name:'Ogre', x:7, y:3, width:2, height:2, profile:'ogre' },
  { id:6, name:'Alligator', x:11, y:11, depth:.22, profile:'alligator-crocodile' },
]
export function roster(dense) {
  if (!dense) return base
  const cells = [[0,2],[1,2],[2,2],[3,2],[4,2],[9,2],[13,2],[15,2],[0,6],[2,6],[3,6],[4,6],[8,6],[9,6],[13,6],[15,6],
    [0,9],[4,9],[7,9],[8,9],[0,12],[4,12],[6,12],[8,12]]
  return [...base, ...cells.map(([x,y],i) => {
    const actor = base[i%4]
    return {...actor, x,y,id:7+i,role:undefined,name:actor.name+' '+(i+2)}
  })]
}

export function spellCells(origin, width=columns, height=rows) {
  const area = { tool:'sphere', origin, steps:2, widthSteps:1, heightSteps:1 }
  const contains = gmAreaCoverage(area)
  const cells = Array.from({length:width*height},(_,i)=>({x:i%width,y:Math.floor(i/width)}))
  return contains ? cells.filter(contains) : []
}
