import { readFileSync } from 'node:fs'
import { expeditionTable } from './fixtures/gm-expedition'
import { gmBackup,readGmBackup } from '@vagabond/domain/gm-table'
import { expect,test } from 'vitest'
import { recipeIds,recipeFor } from '@vagabond/domain/gm-environment-recipes'
import { buildGmGeometry,gmLayoutDimensions,judgeGmEnvironment } from '@vagabond/domain/gm-encounter-layout'
import { gmRepresentativeHeroes } from '@vagabond/domain/gm-generation-party'
import { gmFootprintCells,gmFootprintsOverlap } from '@vagabond/domain/gm-grid'
import { gmMovementCells,gmParticipantMovement,gmSquareVisibility } from '@vagabond/domain/gm-movement'
import { gmHeroActions,gmInGeometricRange } from '@vagabond/domain/gm-action-range'
import { gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'
import { gmLimits,isGmEncounter } from '@vagabond/domain/gm-table'
import { generateGmTacticalDraft } from '@vagabond/domain/gm-tactical-draft'

test('the four playable benchmark encounters round trip in the GM Desk archive',()=>{
  const text = readFileSync('docs/sprite-studies/production/environment/expedition/northern-route.json','utf8')
  const restored = readGmBackup(text)!
  expect(restored.sessions[0].encounters).toHaveLength(4)
  expect(JSON.parse(text)).toEqual(JSON.parse(gmBackup(expeditionTable())))
  expect(readGmBackup(gmBackup(restored))).toEqual(restored)
},30000)

for (const environment of recipeIds) {
  const recipe = recipeFor(environment)!
  const layout = {environment}
  test(environment+' geometry, conservation of dry routes and bounds',()=>{
    const signatures = new Set<string>()
    for(let seed=0;seed<160;seed++) {
      const size = gmLayoutDimensions(layout,8+seed%35,8,7,seed)
      const map = buildGmGeometry(size,size.shape,layout,seed,seed+7,seed,1+seed%3)
      const dry = map.tiles.map(t=>t.terrain==='water'?{terrain:'wall' as const}:t)
      const report = judgeGmEnvironment(size,dry,environment)
      const label = environment+' seed '+seed
      expect(report.connected,label).toBe(true)
      expect(report.floors,label).toBeGreaterThan(size.columns*size.rows*.23)
      expect(map.tokens.length,label).toBeLessThan(gmLimits.tokens-12)
      const occupied = new Set<number>()
      for (const token of map.tokens) for (const {x,y} of gmFootprintCells(token)) {
        const key = y*size.columns+x
        if(occupied.has(key)||x<0||x>=size.columns||y<0||y>=size.rows) throw Error(label+' '+JSON.stringify(token))
        occupied.add(key)
      }
      for(const id of recipe.required) expect(map.tokens.some(t=>t.scenery===id),label+' '+id).toBe(true)
      signatures.add(JSON.stringify(map.tokens))
    }
    expect(signatures.size).toBeGreaterThan(100)
  })
  test(environment+' supports every mode, directional arrival and position regeneration',()=>{
    const heroes=gmRepresentativeHeroes()
    const base={seed:19,size:'medium',distance:'standard',layout,heroes} as const
    const composition={budgetTl:3.6,pattern:'auto'} as const
    const enemies=generateGmTacticalDraft({...base,mode:'enemies',composition},gmAreaCoverage)
    expect(enemies.status).toBe('ready')
    expect(enemies.board!.enemies.length).toBeGreaterThan(0)
    expect(enemies.usedTl).toBeLessThanOrEqual(3.6)
    const empty=generateGmTacticalDraft({...base,mode:'geometry'},gmAreaCoverage)
    expect(empty.status).toBe('ready')
    expect(empty.board!.tokens.every(t=>t.kind==='object')).toBe(true)
    const manual=[{profileId:'bandit',copies:1}]
    for(const arrival of ['east','west','north','south'] as const){
      const request={...base,mode:'full',manual,layout:{environment,arrival}} as const
      const result=generateGmTacticalDraft(request,gmAreaCoverage)
      const board=result.board!
      expect(board,arrival).toBeDefined()
      const along=arrival==='north'||arrival==='south'?'y':'x'
      const enemy=board.tokens.find(t=>t.enemyId)!
      const team=board.tokens.filter(t=>t.heroId)
      const mean=team.reduce((total,t)=>total+t[along],0)/team.length
      expect((mean-enemy[along])*(arrival==='east'||arrival==='south'?1:-1),arrival).toBeGreaterThan(0)
      const revised=generateGmTacticalDraft({...request,source:board,regenerate:'positions',revision:2},gmAreaCoverage)
      expect(revised.board!.surface).toBe(recipe.ground)
      expect(revised.board!.tokens.filter(t=>t.kind==='object')).toEqual(board.tokens.filter(t=>t.kind==='object'))
    }
  },90000)
  test.each([7,19,49,81,106,recipe.benchmark])(environment+' replay, movement, collision, targeting and delivery %i',seed=>{
    const heroes = gmRepresentativeHeroes()
    const request = {seed,heroes,size:'medium',distance:'standard',mode:'full',layout,
      manual:['bandit','archer',seed===106?'dragon-young':'thug'].map(profileId=>({profileId,copies:1}))} as const
    const result = generateGmTacticalDraft(request,gmAreaCoverage)
    expect(result.status).toBe('ready')
    expect(generateGmTacticalDraft(request,gmAreaCoverage)).toEqual(result)
    const board = result.board!
    expect(isGmEncounter(JSON.parse(JSON.stringify(board)))).toBe(true)
    const walls = board.tokens.filter(t=>t.terrain==='wall')
    const water = board.tokens.filter(t=>t.terrain==='water')
    const actors = board.tokens.filter(t=>t.kind!=='object')
    expect(actors).toHaveLength(6)
    if(seed===106) expect(actors.some(t=>gmFootprintCells(t).length===4)).toBe(true)
    for(const actor of actors){
      expect([...walls,...water,...actors].some(t=>t!==actor&&gmFootprintsOverlap(t,actor))).toBe(false)
      const movement = gmParticipantMovement(actor,heroes.find(h=>h.id===actor.heroId),board.enemies.find(e=>e.id===actor.enemyId))
      const moves = gmMovementCells(board,actor,movement,heroes)
      expect(moves.length,actor.name).toBeGreaterThan(0)
      expect(moves.some(p=>walls.some(t=>gmFootprintsOverlap({...actor,x:p.x,y:p.y},t)))).toBe(false)
    }
    const see = gmSquareVisibility(board)
    const caster = actors.find(t=>t.heroId===heroes[1].id)!
    expect(see(caster,walls[0])).toBe(false)
    // Probe unobstructed endpoints on opposite sides of real cover.
    const clear = gmSquareVisibility({...board,tokens:actors})
    const open = board.tokens.filter(t=>t.terrain==='wall').some(t=>{
      const a={x:t.x-1,y:t.y},b={x:t.x+(t.width??1),y:t.y}
      return a.x>=0 && b.x<board.columns && !walls.some(w=>gmFootprintsOverlap(a,w)||gmFootprintsOverlap(b,w)) &&
        clear(a,b) && !see(a,b)
    })
    expect(open).toBe(true)
    const target = actors.find(t=>t.enemyId && see(caster,t)) ?? actors.find(t=>t!==caster && see(caster,t))
    expect(target).toBeDefined()
    const range = gmHeroActions(heroes[1],'sphere').find(a=>a.kind==='cast')!.range!
    expect(range.area).toBe('sphere')
    expect(gmInGeometricRange(caster,target!,range)).toBe(true)
    const hit = gmAreaCoverage({tool:range.area!,origin:target!,sizeFeet:range.size,steps:0,widthSteps:0,heightSteps:0})!
    expect(gmFootprintCells(target!).some(hit)).toBe(true)
    expect(hit({x:board.columns*2,y:board.rows*2})).toBe(false)
  },45000)
}
