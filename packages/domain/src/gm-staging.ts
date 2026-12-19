import type { GmEncounter, GmToken } from './gm-table'
import type { GmLayoutControls } from './gm-encounter-layout'
import { gmFootprintCells, gmFootprintsOverlap, type GmPoint } from './gm-grid'
import { gmLayerSeed, gmSeededRandom } from './gm-generation-random'
import { canReserveFloor, citizens, populate, type Citizen } from './gm-population'
import { arrangements, sceneryRole, type Activity } from './gm-scenery-roles'
import { clearAtmosphere, type Atmosphere } from './gm-atmosphere'
import type { GmSceneryId } from './gm-scenery'

function distance(point: GmPoint, token: GmToken) {
  return Math.max(0, token.x-point.x, point.x-token.x-(token.width??1)+1) +
    Math.max(0, token.y-point.y, point.y-token.y-(token.height??1)+1)
}

export function furnishingScore(board: GmEncounter) {
  const pieces = board.tokens.filter(token=>token.scenery)
  const uses = new Set<Activity>()
  let pairs = 0, isolated = 0
  for (const anchor of pieces) {
    for (const group of sceneryRole(anchor.scenery!).groups) {
      const {anchors,companions} = arrangements[group]
      if (!anchors.some(id=>id===anchor.scenery)) continue
      const linked = pieces.some(other=>other!==anchor && distance(other,anchor)<=2 && companions.some(id=>id===other.scenery))
      if (linked) { uses.add(group); pairs++ }
      else isolated++
    }
  }
  return { groups:[...uses], pairs, isolated, value:Math.min(4,uses.size)*.055+Math.min(6,pairs)*.015-Math.min(6,isolated)*.02 }
}

export function sceneAtmosphere(layout: GmLayoutControls, seed: number, revision = 0): Atmosphere | undefined {
  if (!layout.atmosphere || layout.atmosphere==='still') return
  const {environment,ambient}=layout
  const climate: Atmosphere['climate'] = environment==='tavern' ? 'tavern' : environment==='sailingShip' ? 'ship'
    : environment==='iceCave' || environment==='cave' ? 'cavern' : environment==='snowyLight' ? 'sugarfall'
    : environment==='woodlandCamp' && layout.variant==='snow' || ['frozenDocks','snowStreet','frozenCoast'].includes(environment) ? 'snow'
    : ['village','forest','woodlandCamp','woods','crossing'].includes(environment) ? 'forest' : 'dust'
  const roll=gmSeededRandom(gmLayerSeed(seed,revision,12))
  return {...clearAtmosphere,climate,sky:ambient==='dark'?'moon':environment==='tavern'?'candle':'clear',
    intensity:(layout.atmosphere==='calm'?22:49)+Math.floor(roll()*10),wind:Math.round(roll()*36-18)}
}

type StagingArea = Parameters<typeof populate>[2]

export function furnishingGroup(board:GmEncounter, selected:GmToken) {
  const members=new Set([selected.id])
  if (!selected.scenery) return members
  if (selected.scenery==='chair' || selected.scenery==='bench') {
    const table=board.tokens.find(token=>token.scenery==='table' && distance(selected,token)===1)
    if (table) return furnishingGroup(board,table)
  }
  for (const group of sceneryRole(selected.scenery).groups) {
    const {anchors,companions}=arrangements[group]
    if (!anchors.some(id=>id===selected.scenery)) continue
    for (const token of board.tokens) {
      if (token.kind!=='object' || !token.scenery || !companions.some(id=>id===token.scenery)) continue
      if (distance(token,selected)===1 || distance(selected,token)===1) members.add(token.id)
    }
  }
  return members
}

export function stageResidents(board: GmEncounter, layout: GmLayoutControls, seed: number, revision = 0, area?: StagingArea) {
  const {activity,environment,occasion}=layout
  if (!activity || activity==='empty') return board
  const tavern=environment==='tavern', village=environment==='village', archive=environment==='university'
  const performance=tavern && occasion==='performance'
  type Job = Citizen['civilian']['job']
  const jobs: Job[] = tavern ? ['host','resident','merchant','sailor',performance?'guard':'resident','explorer']
    : village ? ['merchant','artisan','farmer','guard','resident'] : archive ? ['resident','artisan','explorer','resident'] : ['resident','explorer','resident']
  const count = activity==='peak' ? jobs.length : activity==='opening' ? 2 : 1
  const slots=jobs.slice(0,count)
  const retained=new Map<number,GmToken>()
  for (const token of board.tokens) {
    if (token.kind!=='npc') continue
    const job=board.enemies.find(enemy=>enemy.id===token.enemyId)?.civilian?.job
    const slot=slots.findIndex((role,index)=>role===job && !retained.has(index))
    if (slot>=0) retained.set(slot,token)
  }
  const people: Citizen[]=[]
  const assignments=new Map<Citizen,number>()
  for (const [slot,job] of slots.entries()) {
    if (retained.has(slot)) continue
    const [person]=citizens(board,{job,count:1,seed:gmLayerSeed(seed,revision,20+slot)},people.map(other=>other.name))
    assignments.set(person,slot)
    people.push(person)
  }
  const props=board.tokens.filter(token=>token.scenery)
  const harp=props.find(token=>token.scenery==='harp')
  const standing=board.relief?.filter(cell=>cell.trim==='rise' && !cell.edges && cell.walkable) ?? []
  const focus=harp ?? standing[0]
  const looks=new Map<number,GmPoint>()
  const roll=gmSeededRandom(gmLayerSeed(seed,revision,11))
  let speaker:GmPoint|undefined=retained.get(1)
  let leadIndex=-1
  const staged=populate(board,people,area,(person,cells,placed,preservesRoutes)=>{
    const job=person.civilian.job
    const slot=assignments.get(person)!
    const speaking=performance && slot===1
    const audience=performance && slot>1 && job!=='guard' ? speaker : undefined
    const group: Activity = job==='host' ? 'service' : tavern ? 'meal' : village ? job==='merchant' ? 'trade' : job==='farmer' ? 'garden' : job==='guard' ? 'crossing' : 'craft' : archive ? job==='artisan' ? 'craft' : 'study' : 'warmth'
    const anchors=props.filter(token=>arrangements[group].anchors.some(id=>id===token.scenery))
    const exit=performance && job==='guard' ? board.tokens.find(token=>token.mapRole==='opening') : undefined
    let best: GmPoint | undefined, facing: GmPoint | undefined, cost=Infinity
    for (const cell of cells) {
      if (placed.some(other=>other.x===cell.x && Math.abs(other.y-cell.y)<=1)) continue
      const nearest=anchors.reduce<GmToken|undefined>((current,token)=>!current || distance(cell,token)<distance(cell,current)?token:current,undefined)
      const target=exit || audience || (speaking && focus) || nearest
      const gap=target ? Math.abs(cell.x-target.x)+Math.abs(cell.y-target.y) : 0
      let score=roll()*.7
      if (exit) score+=Math.abs(gap-3)+Number(cell.x===exit.x)*3
      else if (audience) score+=Math.abs(gap-3)+Number(cell.y<=audience.y)*4+Number(cell.x===audience.x)*2
      else if (speaking && focus) {
        score+=gap+Number(!!harp && cell.y!==harp.y)*2
        if (standing.length && !standing.some(tile=>tile.x===cell.x && tile.y===cell.y)) score+=3
      }
      else if (nearest) {
        score+=distance(cell,nearest)
        if (group==='meal' || group==='craft') score+=Number(cell.y<nearest.y)*2
        if (job==='host'||group==='trade') score+=Number(cell.y!==nearest.y-1)*5
        if (group==='study') score+=Number(cell.y<=nearest.y)*3
      }
      if (score<cost && preservesRoutes(cell)) { cost=score;best=cell;facing=target }
    }
    if (best && facing) looks.set(placed.length,facing)
    if (best && speaking) { speaker=best;leadIndex=placed.length }
    return best
  })
  const added=staged.tokens.slice(board.tokens.length)
  const listener=retained.get(2) ?? added[leadIndex+1]
  if (leadIndex>=0 && listener) looks.set(leadIndex,listener)
  added.forEach((token,index)=>{
    const target=looks.get(index)
    if (target) token.facing=target.x===token.x ? target.y<token.y?'north':'south' : target.x<token.x?'west':'east'
  })
  return staged
}

export function interruption(board: GmEncounter, seed: number, required:readonly GmSceneryId[]=[]) {
  const eligible = board.tokens.filter(token=>!token.lights && !token.name && (token.width??1)===1 && (token.height??1)===1 &&
    token.scenery && !required.includes(token.scenery) && !board.discoveries?.some(entry=>entry.host===token.id) &&
    (token.scenery==='crate'||token.scenery==='sacks'||token.scenery==='reagents'||token.scenery==='cabinet'))
  const target = eligible[Math.floor(gmSeededRandom(gmLayerSeed(seed,0,13))()*eligible.length)]
  if (!target) return board
  return {...board,tokens:board.tokens.map(token=>token===target ? {...token,scenery:'openTrunk' as const} : token)}
}

function moveDiningGroup(board:GmEncounter, editable:(token:GmToken)=>boolean, seed:number) {
  if (board.grid?.mode==='hex' || board.underlay) return board
  const tables=board.tokens.filter(token=>token.scenery==='table')
  const roll=gmSeededRandom(seed)
  const start=Math.floor(roll()*tables.length)
  const directions=[[0,1],[1,0],[0,-1],[-1,0]]
  const first=Math.floor(roll()*directions.length)
  for (let offset=0;offset<tables.length;offset++) {
    const table=tables[(start+offset)%tables.length]
    const ids=furnishingGroup(board,table)
    const group=board.tokens.filter(token=>ids.has(token.id))
    const fixed=board.tokens.filter(token=>!ids.has(token.id))
    if (group.length<2 || group.some(token=>!editable(token) || token.name || board.discoveries?.some(entry=>entry.host===token.id) ||
      board.relief?.some(cell=>gmFootprintsOverlap(token,cell)))) continue
    if (fixed.some(token=>token.scenery==='table' && group.some(seat=>seat!==table && distance(seat,token)===1))) continue
    for (let step=0;step<directions.length;step++) {
      const [dx,dy]=directions[(first+step)%directions.length]
      const moved=group.map(token=>({...token,x:token.x+dx,y:token.y+dy}))
      if (moved.some(token=>!editable(token) || token.x<1 || token.y<1 || token.x+(token.width??1)>=board.columns || token.y+(token.height??1)>=board.rows ||
        fixed.some(other=>gmFootprintsOverlap(token,other)) || board.relief?.some(cell=>gmFootprintsOverlap(token,cell)))) continue
      const cells=moved.flatMap(token=>gmFootprintCells(token)).filter(cell=>!group.some(token=>gmFootprintsOverlap(token,cell)))
      if (!canReserveFloor(board,cells)) continue
      const replacements=new Map(moved.map(token=>[token.id,token]))
      return {...board,tokens:board.tokens.map(token=>replacements.get(token.id)??token)}
    }
  }
  return board
}

export type RestageLayer = 'residents'|'atmosphere'|'furnishings'|'dining'
export function restage(board:GmEncounter, layout:GmLayoutControls, seed:number, revision:number, layer:RestageLayer, locked:ReadonlySet<number>, area?:StagingArea) {
  if (layer==='atmosphere') return {...board,atmosphere:sceneAtmosphere(layout,seed,revision)}
  const editable=(token:GmToken)=>!locked.has(token.id) && !token.lights && (!area || (
    token.x>=Math.min(area.start.x,area.end.x) && token.x+(token.width??1)-1<=Math.max(area.start.x,area.end.x) &&
    token.y>=Math.min(area.start.y,area.end.y) && token.y+(token.height??1)-1<=Math.max(area.start.y,area.end.y)))
  if (layer==='dining') return moveDiningGroup(board,editable,gmLayerSeed(seed,revision,15))
  if (layer==='residents') {
    const removable = board.tokens.filter(token=>token.kind==='npc' && editable(token) &&
      board.enemies.some(enemy=>enemy.id===token.enemyId && enemy.civilian && !enemy.civilian.named))
    if (!removable.length) return board
    const tokens=board.tokens.filter(token=>!removable.includes(token))
    const enemies=board.enemies.filter(enemy=>!removable.some(token=>token.enemyId===enemy.id))
    const next=stageResidents({...board,tokens,enemies},layout,seed,revision,area)
    return next.tokens.length===board.tokens.length ? next : board
  }
  const stock: GmSceneryId[]=['crate','barrel','sacks']
  const roll=gmSeededRandom(gmLayerSeed(seed,revision,14))
  const tokens=board.tokens.map(token=>{
    if (!token.scenery || !stock.includes(token.scenery) || token.name || !editable(token) ||
        board.discoveries?.some(entry=>entry.host===token.id) || (token.width??1)!==1 || (token.height??1)!==1) return token
    const options=stock.filter(id=>id!==token.scenery)
    return {...token,scenery:options[Math.floor(roll()*options.length)]}
  })
  return tokens.some((token,index)=>token!==board.tokens[index]) ? {...board,tokens} : board
}