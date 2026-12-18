import type { GmSurface } from '@vagabond/domain/gm-table'
import { gmSiteHistory } from '@vagabond/domain/gm-site-history'
import { gmScenery } from '@vagabond/domain/gm-scenery'
import type { masonryLayout } from './GmMasonry'

type Layout = ReturnType<typeof masonryLayout>
const timbers = /^(wood|planks)$/
const meadow = /^(grass|dirt)$/
const forest = /^(pine|oak|tree|stump|mangrove|windfall|fir|log|canopy)/
const ruins = /rubble|breach|fallen|broken|remnant|ruin|ivy|stump/i
const structure =
  /pillar|statue|stone|column|arch|altar|shrine|steps|tower|ring|lintel|cairn|seal|crypt|monolith|colossus|portal|rampart|wall|fort|spire|basalt|lode|rock|boulder|slab|butte|ridge|stalagmite/i
const hearth = /^(fire|fireplace|forge|mantle|kiln|boiler|campfire)$/
function grain(x: number, y: number) {
  let k = Math.imul(x + 113, 73856093) ^ Math.imul(y + 71, 19349663)
  k = Math.imul(k ^ (k >>> 15), 2246822519)
  return (k ^ (k >>> 13)) >>> 0
}

// Paint wear with the same registration as the object contact. All marks
// are derived from the current pane, including partial player disclosures.
export function weatherMarks({ layout, base, columns, rows }: { layout: Layout; base: GmSurface; columns: number; rows: number }) {
  const { contacts, materials, occupied, openings } = layout
  const history = gmSiteHistory(contacts)
  const distressed = ['weathered', 'abandoned', 'overgrown', 'collapsed'].includes(history)
  const at = (x: number, y: number) => materials.get(x + ',' + y) ?? base
  const adjacent = (x: number, y: number) => x < 0 || y < 0 || x >= columns || y >= rows ? undefined : at(x, y)
  const marks: {key:string;id:string;x:number;y:number;w:number;alpha:number;n:number}[] = []
  const visited = new Set<string>()
  const push = (id: string, x: number, y: number, width: number, alpha: number, n: number) => {
    const key = Math.floor(x * 1.35) + ',' + Math.floor(y * 1.35)
    if (visited.has(key) || marks.length >= 200) return
    visited.add(key)
    const w = width * (0.85 + (n % 29) / 100)
    marks.push({key,id,x,y,w,alpha,n})
  }
  for (const { scenery: id, x, y, width, height } of contacts) {
    const material = at(x + Math.floor((width - 1) / 2), y + height - 1)
    if (material === 'water' || material === 'sea' || gmScenery[id].layer === 'face') continue
    const n = grain(x, y)
    const cx = x + width / 2 + (((n >>> 5) % 7) - 3) * 0.035,
      cy = y + height - 0.21
    if (hearth.test(id)) push('cinders', cx, cy, 1.98, 0.71, n)
    else if (/snow|ice|frost/.test(material) && gmScenery[id].layer !== 'floor')
      push('snowSkirt', cx, cy, Math.min(width + 0.93, 3), 0.69, n)
    else if (timbers.test(material)) {
      if (!gmScenery[id].layer && n % 3 !== 0) push('wornBoards', cx, cy, 2.1, 0.38, n)
    } else if (forest.test(id) && meadow.test(material)) push('oldRoots', cx, cy, 1.96, 0.79, n)
    else if (ruins.test(id) || structure.test(id)) {
      const reclaimed = meadow.test(base) && distressed && (history === 'overgrown' || n % 3 !== 0)
      const plate = reclaimed ? 'ivyBed' : ruins.test(id) || n % 4 === 0 ? 'stoneChips' : 'crackedSetts'
      push(plate, cx, cy, Math.min(2.9, width + 1.02), reclaimed ? 0.83 : material === 'sand' ? 0.38 : 0.62, n)
    } else if (!gmScenery[id].layer && meadow.test(material) && n % 3 !== 1) push('trampled', cx, cy, 1.85, 0.59, n)
  }
  for (const key of [...openings, ...occupied]) {
    const [x, y] = key.split(',').map(Number)
    const n = grain(x, y),
      door = openings.has(key)
    if (!door && (occupied.has(x + ',' + (y + 1)) || n % (distressed ? 2 : 4))) continue
    const mat = at(x, y)
    if (mat === 'sea' || mat === 'water') continue
    const plate = timbers.test(mat)
      ? 'wornBoards'
      : /snow|ice|frost/.test(mat)
        ? 'snowSkirt'
        : door && meadow.test(mat)
          ? 'trampled'
          : distressed && meadow.test(base)
            ? n % 3
              ? 'ivyBed'
              : 'stoneChips'
            : 'crackedSetts'
    push(plate, x + 0.5, y + 1, door ? 2.36 : 1.75, door ? 0.67 : 0.51, n)
  }
  for (const [key, material] of materials) {
    if (material === 'sea') continue
    const [x, y] = key.split(',').map(Number),
      n = grain(x, y)
    if (material === 'water') {
      // Break up long banks with the same illustrated damp soil as the
      // shoreline props. Do not scatter over the bridge or into deep water.
      if ((base === 'dirt' || base === 'sand' || base === 'grass') && n % 3 !== 0) {
        const bank = [[0,-1], [1,0], [0,1], [-1,0]].find(([dx,dy]) => adjacent(x+dx,y+dy) === base)
        if (bank) {
          const [dx,dy] = bank
          const offset = (n % 11 - 5) * .046
          push(base === 'grass' && n % 4 === 1 ? 'trampled' : 'seepage',
            x+.5+dx*.61+dy*offset, y+.5+dy*.57+dx*offset, .85+(n%4)*.18, base === 'sand' ? .26 : .43, n)
        }
      }
      continue
    }
    // Accumulate at the shoulders, leaving the travelled middle quiet.
    if ((base==='frost'||base==='snow') && (material==='cobblestone'||material==='dirt'||material==='stone')) {
      const shoulders=[[0,-1],[0,1],[-1,0],[1,0]].filter(([dx,dy])=>/^(snow|frost)$/.test(adjacent(x+dx,y+dy) ?? ''))
      if (shoulders.length && n%5!==1) {
        const [dx,dy]=shoulders[n%shoulders.length]
        const off=((n>>>5)%7-3)*.06
        push(n%4?'snowSkirt':'drift',x+.5+dx*.47+dy*off,y+.5+dy*.49+dx*off,
          (dx?.84:1.28)+(n%3)*.11,.58+(n%4)*.08,n)
      } else if(!shoulders.length && n%7===0)push('crackedSetts',x+.5,y+.5,1.3,.24,n)
      continue
    }
    if (n % 4) continue
    if (/stone/.test(material) && meadow.test(base) && at(x, y + 1) === base)
      push(distressed ? 'ivyBed' : 'crackedSetts', x + 0.5, y + 1, 1.85, 0.49, n)
    else if (at(x, y - 1) === 'water' && !timbers.test(material)) push('seepage', x + 0.5, y + 0.2, 1.56, 0.54, n)
  }
  return {history,marks}
}
export function GmWeathering(props: Parameters<typeof weatherMarks>[0]){
  const {history,marks}=weatherMarks(props)
  return (
    <g className="gm-weathering" data-history={history}>
      {marks.map(({id,key,x,y,w,alpha,n})=>
        <image key={key} href={'/environment/'+id+'.png'} x={-w/2} y={-w*.28} width={w} height={w*.58}
          transform={'translate('+x+' '+y+') scale('+(n&1?1:-1)+' 1)'} opacity={alpha} preserveAspectRatio="none"/>
      )}
    </g>
  )
}
