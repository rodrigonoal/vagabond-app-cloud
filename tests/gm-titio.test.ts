import { gmTitioProfiles } from '@vagabond/rulebook/gm-reference-profiles'
import { gmEncounterCreatureById } from '@vagabond/rulebook/gm-creatures'
import { gmCreatureThreatUnits } from '@vagabond/rulebook/gm-threat'
import { gmCreatureActions } from '@vagabond/domain/gm-action-range'
import { gmCreatureSpeeds } from '@vagabond/domain/gm-speed'
import { addProfileEnemies } from '@vagabond/domain/gm-enemy-factory'
import { newEncounter } from '@vagabond/domain/gm-table'
import fits from '../apps/web/src/art/titio-fit.json'
import { readFileSync } from 'node:fs'
import { test,expect } from 'vitest'
import { gmBackup,readGmBackup,isGmEncounter } from '@vagabond/domain/gm-table'
import type { GmEncounter,GmToken } from '@vagabond/domain/gm-table'
import { gmFootprintCells,gmFootprintsOverlap,gmFootprintHasCell } from '@vagabond/domain/gm-grid'
import { gmMovementCells,gmMovementGuide,gmParticipantMovement,gmTerrainAt } from '@vagabond/domain/gm-movement'
import { judgeGmEnvironment } from '@vagabond/domain/gm-encounter-layout'
import { composeEnvironment } from '@vagabond/domain/gm-environment-builder'
import { environmentRecipes } from '@vagabond/domain/gm-environment-recipes'
import { winterTable } from './fixtures/gm-titio'
import { addWinterAdventure, openWinterBay, setWorkshopWater, workshopWater } from '../apps/web/src/sheet/gm-winter-adventure'
import { winterProtection } from '@vagabond/domain/gm-winter'
import { reliefIndex, reliefNeighbours } from '@vagabond/domain/gm-relief'
import { initialGmPresentationSettings, projectGmScene } from '@vagabond/domain/gm-presentation'

const raw=readFileSync('docs/sprite-studies/production/environment/titio/titio-do-doce.json','utf8')
const table=readGmBackup(raw)!
const [adventure,extras]=table.sessions
const boards=adventure.encounters

test('the v4 search sites stay on their props and out of the public map',()=>{
  const all=table.sessions.flatMap(s=>s.encounters)
  expect(all.flatMap(b=>b.discoveries??[])).toHaveLength(21)
  for(const encounter of all) {
    const projection=projectGmScene({encounter,heroes:table.heroes},initialGmPresentationSettings,'pt')
    expect(projection.discoveries).toBeUndefined()
    expect(projection.lighting?.ambient).toBeDefined()
    expect(projection.relief).toEqual(encounter.relief)
    for (const d of encounter.discoveries??[]) {
      expect(d.state).toBe('hidden')
      expect(encounter.tokens.find(t=>t.id===d.host)).toMatchObject({kind:'object',x:d.x,y:d.y})
      expect(JSON.stringify(projection)).not.toContain(d.title)
    }
  }
  expect(boards[16].lighting?.ambient).toBe('dark')
  expect(boards[16].tokens.flatMap(t=>t.lights??[]).some(l=>l.on)).toBe(false)
})

test('tower locks, elevated landings and the spiral follow the printed plan',()=>{
  for(const b of [boards[4],boards[5]]) expect(b.tokens.find(t=>t.door==='locked')).toMatchObject({terrain:'wall',y:0})
  const hangar=boards[14], spiral=boards[16]
  const at=reliefIndex(hangar.relief)
  for(const x of [9,14]){
    expect(at(x,6)?.level).toBe(3)
    expect(reliefNeighbours(at,{x,y:6},hangar.columns,hangar.rows)).toContainEqual({x,y:7,dir:'south',level:0,via:'ladder'})
    for(const y of [6,7])expect(hangar.tokens.some(t=>t.terrain==='wall'&&gmFootprintHasCell(t,{x,y}))).toBe(false)
  }
  const steps=reliefIndex(spiral.relief)
  for(const [x,y,level] of [[7,2,3],[4,3,2],[4,9,1],[13,12,0],[15,9,-1]]){
    expect(steps(x,y)?.level).toBe(level)
    expect(reliefNeighbours(steps,{x,y},spiral.columns,spiral.rows)).toContainEqual(
      expect.objectContaining({via:'ramp',level:level-1}))
  }
  const c=table.sessions[2].encounters[2]
  expect(c.tokens.find(t=>t.scenery==='tether')!.x).toBeGreaterThan(c.tokens.find(t=>t.scenery==='winch')!.x)
})

test('the portable GM archive matches the authored layouts, with no external maps',()=>{
  expect(JSON.parse(raw)).toEqual(JSON.parse(gmBackup(winterTable())))
  expect(readGmBackup(gmBackup(table))).toEqual(table)
  expect(boards.map(b=>b.enemies.length)).toEqual([1,0,4,0,0,7,5,0,0,0,4,5,0,0,12,0,6,19,20])
  expect(extras.encounters).toHaveLength(9)
  expect(table.sessions[2].encounters.map(b=>b.name.slice(0,3))).toEqual(['17A','17B','17C','17D'])
  for(const board of table.sessions.flatMap(s=>s.encounters)){
    expect(isGmEncounter(board),board.name).toBe(true)
    expect(board.underlay).toBeUndefined()
    expect(new Set(board.tokens.map(t=>t.id)).size).toBe(board.tokens.length)
  }
})

test('characters have clear deployments and real movement on all populated layouts',()=>{
  for(const b of [...boards,...extras.encounters.slice(6),...table.sessions[2].encounters]){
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
  for(const b of [boards[0],boards.at(-1)!,openWinterBay(boards.at(-2)!)]){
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

test('the 2024 bestiary has ten standalone illustrated enemies without Alpha 4 threat estimates',()=>{
  const printed=[
    ['titio-rodolpho',13,58,3,11],['titio-homem-de-ferro',3,13,2,11],['titio-saco',1,4,0,8],
    ['titio-duende',3,13,2,8],['titio-quebra-nozes',2,9,0,12],['titio-bengala',1,4,0,3],
    ['titio-geleia',2,9,0,12],['titio-embrulhadora',8,36,1,7],['titio-doce',3,13,2,2],['titio-boneco',2,9,1,4],
  ]
  expect(gmTitioProfiles.map(p=>[p.id,p.hd,p.hp,p.numbers.armor[0],p.numbers.morale[0]])).toEqual(printed)
  expect(Object.keys(fits).sort()).toEqual(gmTitioProfiles.map(p=>p.id).sort())
  for(const p of gmTitioProfiles){
    const row=p.adventure!
    const fit=fits[p.id as keyof typeof fits]
    const file=readFileSync('apps/web/public/miniatures/'+fit.key+'.webp')
    expect(file.subarray(8,12).toString()).toBe('WEBP')
    expect(gmCreatureThreatUnits(p.id,0)).toBeUndefined()
    const c=gmEncounterCreatureById.get(p.id)!
    const [enemy]=addProfileEnemies(newEncounter(1),p.id,p.name,1).enemies
    expect(enemy).toMatchObject({name:p.name,armor:c.armor,morale:row.morale,hp:p.hp,maxHp:p.hp})
    const actions=gmCreatureActions(enemy).slice(0,-1)
    expect(actions.map(a=>a.detail?.[0])).toEqual(row.actions)
    expect(c.referenceText?.pt).toEqual([...row.actions,...row.abilities])
    if(row.key==='bengala')expect(actions[0]).toMatchObject({save:'fortitude',range:{area:'aura',feet:5}})
    if(row.key==='doce')expect(actions.map(a=>a.kind)).toEqual(['cast','cast','melee','cast'])
    if(row.key==='rodolpho')expect(gmCreatureSpeeds(p.stats.Speed)).toEqual({swim:60})
    if(row.key==='geleia')expect(gmCreatureSpeeds(p.stats.Speed)).toEqual({walk:0})
  }
  const foes=boards.flatMap(b=>b.enemies)
  expect(new Set(foes.map(e=>e.profileId))).toEqual(new Set(gmTitioProfiles.filter(p=>p.id!=='titio-geleia').map(p=>p.id)))
  for(const e of foes){
    const c=gmEncounterCreatureById.get(e.profileId!)!
    expect(e).toMatchObject({armor:c.armor,hp:c.hp,morale:c.morale})
    for(const line of c.referenceText!.pt)expect(e.notes).toContain(line)
  }
})

test('the wreck has four navigable plans with the west breach, central hatches and submerged treasure',()=>{
  const [a,b,c,d]=table.sessions[2].encounters
  expect(a.tokens.filter(t=>t.scenery==='stairs')).toHaveLength(2)
  expect(b.tokens.filter(t=>t.scenery==='hatch')).toHaveLength(2)
  expect(c.tokens.filter(t=>t.scenery==='stairs')).toHaveLength(2)
  for(const board of [b,c,d]){
    expect(wet(board.tokens,4,4)).toBe(true)
    expect(wet(board.tokens,8,4)).toBe(board===d)
    expect(board.tokens.some(t=>t.surface==='sea'&&gmFootprintHasCell(t,{x:4,y:4}))).toBe(true)
    expect(board.tokens.some(t=>t.surface==='sea'&&gmFootprintHasCell(t,{x:8,y:4}))).toBe(false)
  }
  for(const hero of d.tokens.filter(t=>t.heroId))expect(wet(d.tokens,hero.x,hero.y)).toBe(true)
  expect(d.tokens.filter(t=>t.scenery==='chest')).toHaveLength(4)
})

test('wet patches slow walkers without blocking movement or becoming swimming lanes', () => {
  const seen = new Set<string>()
  for (const board of table.sessions.flatMap(s=>s.encounters)) {
    const actors = board.tokens.filter(t=>t.kind!=='object')
    for (const patch of board.tokens.filter(t=>t.scenery==='puddle'||t.scenery==='slush')) {
      seen.add(patch.scenery!)
      expect(patch).toMatchObject({ width: 2, height: 1, terrain: 'difficult' })
      expect(actors.some(t=>gmFootprintsOverlap(t,patch)),board.name).toBe(false)
      const walker = { ...patch, id: -1, width: 1 }
      for (const at of gmFootprintCells(patch)) {
        expect(wet(board.tokens,at.x,at.y),board.name).toBe(false)
        expect(gmTerrainAt(board.tokens,walker,at,{ movementMode:'walk', treadsLightly:false })).toEqual({wall:false,difficult:true})
        expect(gmTerrainAt(board.tokens,walker,at,{ movementMode:'fly', treadsLightly:false }).difficult).toBe(false)
      }
    }
  }
  expect(seen).toEqual(new Set(['puddle','slush']))
})

test('furnishings leave every non-wall cell connected on all 32 boards', () => {
  for (const board of table.sessions.flatMap(session => session.encounters)) {
    const blocked = new Set(board.tokens.filter(t=>t.terrain==='wall')
      .flatMap(token => gmFootprintCells(token).map(({ x,y }) => y*board.columns+x)))
    const tiles = Array.from({ length:board.rows*board.columns }, (_,i) =>
      blocked.has(i) ? {terrain:'wall' as const} : {})
    expect(judgeGmEnvironment(board,tiles,'lightRoom').connected,board.name).toBe(true)
  }
})

test('the pump only drains the four workshop floors and preserves ongoing combat and the elevated bunks', () => {
  expect(workshopWater(adventure)).toBe(true)
  const dry=setWorkshopWater(adventure,false)
  expect(workshopWater(dry)).toBe(false)
  for(const b of dry.encounters) {
    const original=boards[b.id-1]
    if(b.id<11||b.id>14) expect(b).toEqual(original)
    else {
      expect(b.enemies).toEqual(original.enemies)
      expect(b.tokens.some(t=>t.terrain==='water')).toBe(false)
      expect(b.tokens.filter(t=>t.surface==='planks')).toEqual(original.tokens.filter(t=>t.surface==='planks'))
      expect(b.tokens.filter(t=>t.kind!=='object')).toEqual(original.tokens.filter(t=>t.kind!=='object'))
    }
  }
  for(const elf of boards[11].tokens.filter(t=>t.enemyId)) expect(wet(boards[11].tokens,elf.x,elf.y)).toBe(false)
  const saved=readGmBackup(gmBackup({...table,sessions:[dry]}))!.sessions[0]
  expect(setWorkshopWater(saved,true)).toEqual(adventure)
})

test('occupied winter constructs, private clocks, and shelter persist in both versions of the final hall', () => {
  expect(adventure.clocks).toHaveLength(4)
  expect(adventure.clocks.every(c=>c.segments===6&&!c.public)).toBe(true)
  expect(boards[14].enemies.filter(e=>e.winter?.occupied).map(e=>e.profileId)).toEqual(['titio-homem-de-ferro','titio-homem-de-ferro'])
  expect(boards[16].enemies.filter(e=>e.winter?.occupied)).toHaveLength(1)
  for(const b of boards.slice(-2)) {
    expect(b.weather?.publicShelter).toBe(true)
    const show=(encounter:GmEncounter)=>projectGmScene({encounter,heroes:table.heroes},initialGmPresentationSettings,'pt')
    expect(show(b).weather?.sheltered).toEqual(b.weather?.sheltered)
    expect(show({...b,weather:{...b.weather,publicShelter:false}}).weather?.sheltered).toBeUndefined()
    const host=b.enemies.find(e=>e.profileId==='titio-doce')!
    expect(winterProtection(b,host)).toBe(true)
    for(const [x,y,shelter] of [[10,3,true],[24,4,true],[23,14,true],[12,14,false],[20,8,false]] as const) {
      const tokens=b.tokens.map(t=>t.enemyId===host.id?{...t,x,y}:t)
      expect(winterProtection({...b,tokens},host)).toBe(!shelter)
    }
  }
})

test('adding a campaign retains active player identities, session data and existing maps', () => {
  const group={...table,heroes:table.heroes.map((h,i)=>({...h,name:'Alias '+i,archived:i===1}))}
  const merged=addWinterAdventure(group,table,2,7)
  expect(merged.sessions.slice(0,3)).toEqual(group.sessions)
  expect(merged.heroes).toEqual(group.heroes)
  const start=merged.sessions.find(s=>s.id===merged.activeSession)!
  expect(start.activeEncounter).toBe(7)
  expect(start.encounters[6].tokens.filter(t=>t.heroId).map(t=>t.name)).toEqual(['Alias 0','Alias 2'])
  expect(readGmBackup(gmBackup(merged))).toEqual(merged)
})

test('opening the bay preserves wounds and positions and never duplicates Rodolpho', () => {
  const hall=boards.at(-2)!
  const damaged={...hall,enemies:hall.enemies.map(enemy=>({...enemy,hp:1}))}
  const opened=openWinterBay(damaged)
  expect(opened.enemies.slice(0,-1)).toEqual(damaged.enemies)
  expect(opened.tokens.filter(t=>t.enemyId&&t.enemyId!==opened.enemies.at(-1)!.id)).toEqual(hall.tokens.filter(t=>t.enemyId))
  expect(opened.tokens.at(-1)).toMatchObject({name:'Rodolpho',width:3,height:3,movementMode:'swim'})
  expect(openWinterBay(opened)).toBe(opened)
  const summoned=addProfileEnemies(damaged,'titio-rodolpho','Rodolpho',1)
  expect(openWinterBay(summoned).enemies).toEqual(summoned.enemies)
  expect(readGmBackup(gmBackup({...table,sessions:[{...adventure,activeEncounter:opened.id,encounters:[opened]}]}))).toBeDefined()
})
