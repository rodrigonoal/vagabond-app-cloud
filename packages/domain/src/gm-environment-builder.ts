import { gmSeededRandom } from './gm-generation-random'
import { gmScenery, sceneryDraft } from './gm-scenery'
import type { GmSceneryId } from './gm-scenery'
import type { GmSurface, GmToken } from './gm-table'
import { gmFootprintCells } from './gm-grid'
import type { GmEncounterHabitat } from './gm-enemy-composition'

type Pool = Partial<Record<GmSceneryId, number>>
export type Plan = ReturnType<typeof planEnvironment>
type Rect = { x: number; y: number; width: number; height: number }
type Tile = Pick<GmToken,'terrain'|'mapRole'>
export type Recipe = {
  name: readonly [string,string]
  version: number
  benchmark: number
  min: readonly [number,number]
  aspect: number
  habitat: GmEncounterHabitat
  ground: GmSurface
  water?: boolean
  profile?: 'Laurewind'
  sanctuary?: 'temple'|'shrine'
  required: readonly GmSceneryId[]
  // Anchors count from the near edge or, when negative, from the opposite edge.
  fixtures?: readonly {
    at: readonly [number,number]
    asset: GmSceneryId | Pool
    role?: 'solid'|'free'|'difficult'
    chance?: number
    mirrored?: boolean
  }[]
  compose?: (plan: ReturnType<typeof planEnvironment>) => void
}

// Construction state only. The persisted result consists of standard map objects.
// Every occupied cell is registered once, independent of the illustrated bounds.
export function planEnvironment(columns: number, rows: number, seed: number, props: number, passage: number, furnishing?: 'sparse'|'normal'|'dense') {
  const shape = gmSeededRandom(seed)
  const detail = gmSeededRandom(props)
  const density = furnishing === 'sparse' ? .4 : furnishing === 'dense' ? 1 : furnishing==='normal' ? .72 : .52+gmSeededRandom(seed^983)()*.45
  const condition = (['clean','occupied','abandoned','damaged'] as const)[Math.floor(gmSeededRandom(seed ^ 0x684ea)()*4)]
  const routes = new Set<number>()
  const tokens: GmToken[] = []
  const tiles = Array.from({length: columns*rows}, (): Tile => ({}))
  const occupied = new Set<number>()
  const inside = (x: number,y: number) => x>=0 && y>=0 && x<columns && y<rows
  const free = (x: number,y: number) => inside(x,y) && !occupied.has(y*columns+x)
  const fits = (rect: Rect) => gmFootprintCells(rect).every(({x,y})=>free(x,y))
  function protect(x:number,y:number,width=1,height=1) {
    for(let i=x;i<x+width;i++) for(let j=y;j<y+height;j++) if(inside(i,j)) routes.add(j*columns+i)
  }
  function wall(x:number,y:number,width:number,height=1) {
    return width>0 && height>0 && add({x,y,width,height,kind:'object',name:'',symbol:'wall',color:'steel',terrain:'wall'})
  }
  function door(x:number,y:number,width:number,height=1,gate=false) {
    if(!add({x,y,width,height,kind:'object',name:'',symbol:'door',color:'ink',doorway:gate?'gate':'arch',mapRole:'opening',door:'open'}))return false
    const vertical=height>width
    protect(x-Number(vertical),y-Number(!vertical),width+2*Number(vertical),height+2*Number(!vertical))
    return true
  }
  function add(token: Omit<GmToken,'id'> & Rect) {
    if (!fits(token)) return false
    tokens.push({ ...token, id:tokens.length+1 })
    for (const {x,y} of gmFootprintCells(token)) {
      const i = y*columns+x
      occupied.add(i)
      tiles[i] = {terrain:token.terrain,mapRole:token.mapRole}
    }
    return true
  }
  function pick(weights: Pool) {
    const ids = Object.keys(weights) as GmSceneryId[]
    let roll = detail()*ids.reduce((sum,id)=>sum+weights[id]!,0)
    return ids.find(id=>(roll-=weights[id]!)<0) ?? ids[0]
  }
  function place(id: GmSceneryId, x: number, y: number, role: 'solid'|'free'|'difficult' = gmScenery[id].terrain ?? 'solid',
    mirrored=false, size?: readonly [number,number]) {
    const [width,height] = size ?? gmScenery[id].footprint
    if(role==='solid' && routes.size && gmFootprintCells({x,y,width,height}).some(p=>routes.has(p.y*columns+p.x)))return false
    return add({...sceneryDraft(id), x,y,width,height,mirrored,
      ...(gmScenery[id].bed==='sea' ? {terrain:'water'} as const : role==='solid' ? {terrain:'wall',mapRole:'obstacle'} as const :
        role==='difficult' ? {terrain:'difficult'} as const : {terrain:undefined})})
  }
  function ground(surface: GmSurface, x: number,y: number,width: number,height: number, terrain?: 'water'|'difficult') {
    return add({kind:'object',name:'',symbol:terrain==='water'?'waves':'box',color:'blue',surface,terrain,x,y,width,height})
  }
  function row(ids: GmSceneryId[], x: number, y: number) {
    for (const id of ids) {
      place(id,x,y)
      x += gmScenery[id].footprint[0]
    }
  }
  // Paint exposed south faces first. Merge all remaining parallel runs.
  function region(contains: (x:number,y:number)=>boolean, surface:GmSurface, terrain:'water'|'difficult'|undefined,
    edge?: (x:number,y:number)=>GmSceneryId) {
    for(let y=0;y<rows;y++) for(let x=0;x<columns;) {
      if(!free(x,y) || !contains(x,y)) { x++; continue }
      const front = edge && y>0 && !contains(x,y-1)
      let end = x+1
      while (end<columns && free(end,y) && contains(end,y) && front===(edge && y>0 && !contains(end,y-1))) end++
      if(front && edge) {
        while(x<end) {
          const n = Math.min(2,end-x)
          place(edge(x,y),x,y,'free',false,[n,1])
          x+=n
        }
      } else {
        let bottom = y+1
        while(bottom<rows && Array.from({length:end-x},(_,i)=>free(x+i,bottom)&&contains(x+i,bottom)).every(Boolean)) bottom++
        ground(surface,x,y,end-x,bottom-y,terrain)
        x=end
      }
    }
  }
  return { condition,wall,door,density,protect,isRoute:(x:number,y:number)=>routes.has(y*columns+x),region,columns,rows,passage,shape,detail,pick,place,ground,row,free,fits,tokens,tiles }
}

export function composeEnvironment(recipe: Recipe, columns: number, rows: number, seed: number, props: number, passage: number, furnishing?: 'sparse'|'normal'|'dense') {
  const plan = planEnvironment(columns, rows, seed ^ recipe.version, props, passage, furnishing)
  recipe.compose?.(plan)
  for(const {at:[x,y],asset,chance,role,mirrored} of recipe.fixtures ?? []) {
    if(chance!==undefined && plan.detail()>=chance) continue
    const id = typeof asset==='string'?asset:plan.pick(asset)
    plan.place(id,x<0?columns+x:x,y<0?rows+y:y,role,mirrored)
  }
  connectFloor(plan,recipe.required)
  return { tokens:plan.tokens, tiles:plan.tiles }
}

// Preserve complete walls, doors, water and landmarks. Connect dry pockets by
// removing only the shortest run of optional dressing between two components.
export function connectFloor({tokens,tiles,columns:w,rows:h}:Pick<Plan,'tokens'|'tiles'|'columns'|'rows'>,
  required:readonly GmSceneryId[], optional:(t:GmToken)=>boolean=t=>!!t.scenery){
  const neighbours=(i:number)=>[i-w,i+w,i%w?i-1:-1,i%w<w-1?i+1:-1]
  const dry=(i:number)=>i>=0 && i<w*h && tiles[i].terrain!=='wall' && tiles[i].terrain!=='water'
  const owners=new Map<number,GmToken>()
  const landmarks=new Set(required.map(id=>tokens.find(t=>t.scenery===id)))
  for(const t of tokens)if(t.terrain==='wall'&&optional(t)&&!landmarks.has(t))
    for(const {x,y} of gmFootprintCells(t))owners.set(y*w+x,t)
  while(true){
    const labels=new Int32Array(w*h)
    const parts:number[][]=[]
    for(let i=0;i<w*h;i++)if(dry(i)&&!labels[i]){
      const group=[i]
      const label=parts.push(group)
      labels[i]=label
      for(const v of group)for(const j of neighbours(v))if(dry(j)&&!labels[j]){
        labels[j]=label
        group.push(j)
      }
    }
    if(parts.length<2)break
    const queue=parts.sort((a,b)=>a.length-b.length)[0]
    const prev=new Map<number,number>()
    let exit:number|undefined
    search:for(const i of queue)for(const j of neighbours(i)){
      if(labels[j]>0&&labels[j]!==labels[queue[0]]){exit=i;break search}
      if(!prev.has(j)&&owners.has(j)){prev.set(j,i);queue.push(j)}
    }
    if(exit===undefined)break
    while(prev.has(exit)){
      const owner=owners.get(exit)
      if(owner){
        tokens.splice(tokens.indexOf(owner),1)
        for(const {x,y} of gmFootprintCells(owner)){
          owners.delete(y*w+x)
          tiles[y*w+x]={}
        }
      }
      exit=prev.get(exit)!
    }
  }
  tokens.forEach((t,i)=>{t.id=i+1})
}
