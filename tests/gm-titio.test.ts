import { readFileSync } from 'node:fs'
import { test,expect } from 'vitest'
import { gmBackup,readGmBackup,isGmEncounter } from '@vagabond/domain/gm-table'
import type { GmEncounter,GmToken } from '@vagabond/domain/gm-table'
import { gmFootprintCells,gmFootprintsOverlap,gmFootprintHasCell } from '@vagabond/domain/gm-grid'
import { gmMovementCells,gmMovementGuide,gmParticipantMovement,gmTerrainAt } from '@vagabond/domain/gm-movement'
import { composeEnvironment } from '@vagabond/domain/gm-environment-builder'
import { environmentRecipes } from '@vagabond/domain/gm-environment-recipes'
import { winterTable } from './fixtures/gm-titio'

const raw=readFileSync('docs/sprite-studies/production/environment/titio/titio-do-doce.json','utf8')
const table=readGmBackup(raw)!
const [adventure,extras]=table.sessions
const boards=adventure.encounters

test('the portable GM archive matches the authored layouts, with no external maps',()=>{
  expect(JSON.parse(raw)).toEqual(JSON.parse(gmBackup(winterTable())))
  expect(readGmBackup(gmBackup(table))).toEqual(table)
  expect(boards.map(b=>b.enemies.length)).toEqual([1,0,4,0,0,7,5,0,0,0,4,5,0,0,12,0,6,19,20])
  expect(extras.encounters).toHaveLength(5)
  for(const board of [...boards,...extras.encounters]){
    expect(isGmEncounter(board),board.name).toBe(true)
    expect(board.underlay).toBeUndefined()
    expect(new Set(board.tokens.map(t=>t.id)).size).toBe(board.tokens.length)
  }
})

test('characters have clear deployments and real movement on all populated layouts',()=>{
  for(const b of boards){
    const walls=b.tokens.filter(t=>t.terrain==='wall')
    const actors=b.tokens.filter(t=>t.kind!=='object')
    expect(actors.length).toBe(3+b.enemies.length)
    for(const t of actors) {
      expect([...actors,...walls].some(w=>w!==t&&gmFootprintsOverlap(t,w)),b.name+' '+t.name).toBe(false)
      const moves=gmMovementCells(b,t,rules(b,t),table.heroes)
      expect(moves.length,b.name+' '+t.name).toBeGreaterThan(0)
    }
  }
},30000)

function rules(b:GmEncounter,t:GmToken){
  return gmParticipantMovement(t,table.heroes.find(h=>h.id===t.heroId),b.enemies.find(e=>e.id===t.enemyId))
}
function wet(tiles:GmToken[],x:number,y:number) {
  return tiles.some(t=>t.terrain==='water'&&gmFootprintHasCell(t,{x,y}))
}

test('the factory water reaches under the beds and slows walkers, and the four trap figures start hidden',()=>{
  for(const b of boards.slice(10,14)) {
    const hero=b.tokens.find(t=>t.heroId)!
    expect(gmTerrainAt(b.tokens,hero,hero,rules(b,hero)).difficult).toBe(true)
  }
  expect(boards[10].tokens.filter(t=>t.enemyId&&t.publication?.visible===false)).toHaveLength(4)
  const beds=boards[11].tokens.filter(t=>t.scenery==='bunks')
  expect(beds).toHaveLength(5)
  for(const bed of beds) expect(wet(boards[11].tokens,bed.x,bed.y)).toBe(true)
  expect(boards[14].tokens.find(t=>t.name==='Embrulhadora')).toMatchObject({width:2,height:2})
})

test('the west wall seals the pool until the opening, with no initial Rodolpho inside',()=>{
  const [closed,open]=boards.slice(-2)
  expect(closed.enemies.filter(e=>e.name.startsWith('Quebra-Nozes'))).toHaveLength(10)
  expect(closed.enemies.filter(e=>e.name.startsWith('Duende'))).toHaveLength(8)
  expect(closed.enemies.some(e=>e.name==='Rodolpho')).toBe(false)
  expect(open.enemies.filter(e=>e.name==='Rodolpho')).toHaveLength(1)
  for(let y=8;y<closed.rows;y++){
    expect(closed.tokens.some(t=>t.terrain==='wall'&&gmFootprintHasCell(t,{x:0,y}))).toBe(true)
    expect(wet(open.tokens,0,y)).toBe(true)
  }
  const crew=closed.tokens.find(t=>t.name==='Quebra-Nozes')!
  const ship=closed.tokens.find(t=>t.scenery==='stern')!
  expect(ship.x-crew.x).toBe(18)
})

test('Rodolpho can traverse the water across marker seams without taking a single square on land',()=>{
  for(const b of [boards[0],boards.at(-1)!]){
    const monster=b.tokens.find(t=>t.name==='Rodolpho')!
    expect(gmFootprintCells(monster)).toHaveLength(9)
    const movement=rules(b,monster)
    expect(movement.movementMode).toBe('swim')
    expect(movement.speeds.walk).toBe(0)
    const guide=gmMovementGuide(b,monster,movement,table.heroes)
    const origins=gmMovementCells(b,monster,movement,table.heroes)
    const union=[monster,...origins].flatMap(({x,y})=>gmFootprintCells({...monster,x,y}))
    const keys=(points:{x:number,y:number}[])=>new Set(points.map(p=>p.y*b.columns+p.x))
    expect(keys(guide)).toEqual(keys(union))
    expect(guide.every(cell=>wet(b.tokens,cell.x,cell.y))).toBe(true)
    const moves=gmMovementCells(b,monster,{...movement,remaining:300},table.heroes)
    expect(moves.some(p=>p.x===0)).toBe(true)
    expect(moves.some(p=>p.x>=17)).toBe(true)
    expect(moves.some(p=>!wet(b.tokens,p.x,p.y-1))).toBe(true)
    for(const p of moves) for(const {x,y} of gmFootprintCells({...monster,...p}))
      expect(wet(b.tokens,x,y),b.name).toBe(true)
  }
})

test('coast and sea cave preserve a continuous deep channel for a huge base',()=>{
  for(const recipe of [environmentRecipes.frozenCoast,environmentRecipes.seaCave]){
    const [w,h]=recipe.min
    for(let i=0;i<160;i++) {
      const {tiles}=composeEnvironment(recipe,w,h,i,i+1,3)
      expect(tiles.slice(-w*4).every(t=>t.terrain==='water')).toBe(true)
    }
  }
})
