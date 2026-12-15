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
