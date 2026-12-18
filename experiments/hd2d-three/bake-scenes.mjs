
import { mkdir, writeFile } from 'node:fs/promises'
import { generateGmTacticalDraft } from '@vagabond/domain/gm-tactical-draft'
import { gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'
import { initialGmPresentationSettings, projectGmScene } from '@vagabond/domain/gm-presentation'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { gmTravelRoute } from '@vagabond/domain/gm-movement'
import { sceneryDraft } from '@vagabond/domain/gm-scenery'
import { sceneryLights } from '@vagabond/domain/gm-lights'
import { party } from '../../tests/fixtures/gm-expedition.ts'
import { masonryLayout, wallWindows } from '../../apps/web/src/sheet/GmMasonry.tsx'
import { furnishing } from '../../apps/web/src/sheet/gm-furnishing.ts'
import { emissionFor } from '../../apps/web/src/sheet/gm-emission.ts'
import { windowLights } from '../../apps/web/src/sheet/gm-light-film.ts'

const seeds = {iceCave:32,tavern:32,crossing:32,sailingShip:32}
const generated = new URL('./src/generated/', import.meta.url)
await mkdir(generated,{recursive:true})

function walkingRoutes(board, heroes, many) {
  const occupied = board.tokens.filter(t=>t.kind!=='object').flatMap(gmFootprintCells)
  const chosen = new Set(occupied.map(p=>p.x+p.y*board.columns))
  const allowed = point => point.x>=0 && point.x<board.columns && point.y>=0 && point.y<board.rows
  const dirs=[[1,0],[0,1],[-1,0],[0,-1]]
  const routes = {}
  for(const token of board.tokens.filter(t=>t.kind==='hero'||many && t.kind!=='object').slice(0,many?10:4)) {
    const cells=[{x:token.x,y:token.y}]
    for(let i=0;i<5;i++){
      const from=cells.at(-1)
      const candidates=dirs.map(([x,y])=>({x:x+from.x,y:y+from.y}))
        .sort((a,b)=>a.y-b.y || (token.id%2?a.x-b.x:b.x-a.x))
      const next=candidates.find(p=>allowed(p)&&!chosen.has(p.x+p.y*board.columns)
        && gmTravelRoute(board,{...token,...from},heroes,[],p))
      if(!next)break
      cells.push(next)
      chosen.add(next.x+next.y*board.columns)
    }
    if(cells.length>1) routes[token.id]=[...cells,...cells.slice(0,-1).reverse()]
  }
  return routes
}

for (const [environment,seed] of Object.entries(seeds)) {
  const heroes=party()
  const draft=generateGmTacticalDraft({
    seed, heroes, size:'medium', distance:'standard', mode:'full',
    layout:{environment,ambient:'dim'},
    manual:['bandit','archer','thug'].map(profileId=>({profileId,copies:1})),
  },gmAreaCoverage)
  if(!draft.board) throw Error(environment+' generation failed: '+draft.status)
  const board=draft.board
  const bearer=board.tokens.find(t=>t.heroId===1)
  heroes[0].combat.sprite={...heroes[0].combat.sprite,left:'torch',both:false}
  heroes[0].combat.heldLights=[{id:'torch-basic',slot:'left'}]
  bearer.lights=[{id:'torch-basic',on:true,slot:'left'}]
  const crystal=board.tokens.find(t=>t.scenery==='crystal')
  if(crystal&&environment==='iceCave') crystal.lights=[{id:'fixture',band:'near',on:true,color:'#88caff'}]
  const settings={...initialGmPresentationSettings,names:false,heroHealth:false,healthBars:false}
  const camera={diorama:true,east:new Set()}
  const project=encounter=>projectGmScene({encounter,heroes,view:camera},settings,'en')
  if(environment==='crossing'){
    board.surface='grass'
    const occupied=new Set(board.tokens.flatMap(t=>gmFootprintCells(t)).map(p=>p.x+p.y*board.columns))
    for (const [scenery,x,y] of [['oak',10,7],['oak',2,1],['pine',12,7],['pine',1,8]]) {
      if(!occupied.has(x+y*board.columns)) {
        board.tokens.push({...sceneryDraft(scenery),kind:'object',id:Math.max(...board.tokens.map(t=>t.id))+1,x,y,terrain:'wall'})
      }
    }
    for (const [x,y,width] of [[0,5,4],[8,5,1],[10,5,4],[10,4,3],[11,3,2]]) {
      board.tokens.push({kind:'object',id:Math.max(...board.tokens.map(t=>t.id))+1,x,y,width,height:1,
        surface:'dirt',symbol:'initials',color:'ink',name:''})
    }
  }
  // Resolve implicit sources once so both renderers receive identical switches.
  for(const token of board.tokens.filter(t=>t.kind==='object')){
    const lights=sceneryLights(token)
    if(lights.length) token.lights=lights
  }
  const normal=project(board)
  const taken=new Set(board.tokens.flatMap(t=>gmFootprintCells(t)).map(({x,y})=>x+y*board.columns))
  const sample=board.tokens.filter(t=>t.kind==='enemy' && (t.width??1)===1 && (t.height??1)===1)
  const slots=Array.from({length:board.columns*board.rows},(_,i)=>i)
    .filter(i=>!taken.has(i)&&i%4===0).slice(0,24)
  const denseBoard={...board,tokens:[...board.tokens,...slots.map((cell,i)=>({...sample[i%sample.length],id:1000+i,
    x:cell%board.columns,y:Math.floor(cell/board.columns)}))]}
  const dense=project(denseBoard)
  const routes=walkingRoutes(board,heroes,false)
  const denseRoutes=walkingRoutes(denseBoard,heroes,true)
  if(environment==='crossing'){
    const walker=board.tokens.find(t=>t.heroId===2)
    const path=[{x:walker.x,y:walker.y},{x:10,y:walker.y},{x:10,y:6}]
    if(!gmTravelRoute(board,walker,heroes,path.slice(1,-1),path.at(-1)))throw Error('Tree passage is blocked')
    routes[walker.id]=[...path,...path.slice(0,-1).reverse()]
  }
  const fixtures=normal.tokens.filter(t=>t.kind==='object')
  const structure=masonryLayout(normal.tokens,undefined,false,!!normal.surface)
  const furniture=fixtures.filter(t=>t.scenery)
  const bar=environment==='tavern'?furniture.find(t=>t.scenery==='counter'):undefined
  const bays=wallWindows(structure,normal.tokens,bar)
  for(const item of furniture)if(furnishing(item,furniture,structure.occupied)?.clutter)
    bays.push({id:item.id,x:item.x+(item.width??1)*.65,y:item.y+(item.height??1)-.35,fixture:'lantern'})
  const decorative=Object.fromEntries(['lit','dim','dark'].map(ambient=>{
    const lighting={...normal.lighting,ambient}
    const emission=new Map(fixtures.map(t=>[t.id,emissionFor(t,lighting,!!t.lights?.some(source=>source.on))]))
    return [ambient,windowLights(normal.grid.columns,normal.grid.rows,fixtures,bays,emission)]
  }))
  await writeFile(new URL(environment+'.json',generated),JSON.stringify({normal,dense,routes,denseRoutes,decorative}))
  console.log(environment, normal.grid, normal.tokens.length, dense.tokens.length, Object.keys(routes), Object.keys(denseRoutes))
}
