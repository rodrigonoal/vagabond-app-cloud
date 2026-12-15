import { expect, test } from 'vitest'
import { gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'
import { buildGmGeometry, gmLayoutDimensions, judgeGmEnvironment } from '@vagabond/domain/gm-encounter-layout'
import { gmRepresentativeHeroes } from '@vagabond/domain/gm-generation-party'
import { gmFootprintCells, gmFootprintsOverlap } from '@vagabond/domain/gm-grid'
import { gmMovementCells, gmParticipantMovement } from '@vagabond/domain/gm-movement'
import { isGmEncounter } from '@vagabond/domain/gm-table'
import { generateGmTacticalDraft } from '@vagabond/domain/gm-tactical-draft'

test('entrance, service and dining zones retain circulation across sizes and sides', () => {
  const layouts = new Set<string>()
  const groups = ['counter','table','chair','fireplace','barrel','crate']
  const variations = groups.map(() => new Set<string>())
  const floors = new Set<number>()
  for (let seed=0; seed<500; seed++) {
    const arrival = (['auto','west','east','north','south'] as const)[seed%5]
    const layout = { environment:'tavern' as const, arrival }
    const size = gmLayoutDimensions(layout, 7+seed%18, 8, 7, seed)
    const { tokens, tiles } = buildGmGeometry(size,size.shape,layout,seed,seed+7,seed,2)
    const door = tokens.find(t => t.door)!
    const report = judgeGmEnvironment(size,tiles,'tavern')
    layouts.add([size.columns,size.rows,door.x,door.y].join('/'))
    expect(report.connected, 'seed '+seed).toBe(true)
    expect(report.floors).toBeGreaterThan(size.columns*size.rows*.5)
    expect(door.door).toBe('open')
    const entrySide = door.x === 0 ? 'west' : door.x === size.columns-1 ? 'east' : door.y === 0 ? 'north' : 'south'
    if (arrival !== 'auto') expect(entrySide).toBe(arrival)
    for (const {x,y} of gmFootprintCells(door)) {
      const dx = x===0 ? 1 : x===size.columns-1 ? -1 : 0
      const dy = y===0 ? 1 : y===size.rows-1 ? -1 : 0
      expect(tiles[(y+dy)*size.columns+x+dx].terrain).toBeUndefined()
    }
    groups.forEach((id,i)=>variations[i].add(JSON.stringify(tokens.filter(t=>t.scenery===id)
      .map(t=>[t.x,t.y,t.width,t.height]))))
    floors.add(report.floors)
    for (const id of ['table','chair','counter','fireplace','barrel','bookshelf']) {
      expect(tokens.some(t=>t.scenery===id),id+' seed '+seed).toBe(true)
    }
    for (const [i,t] of tokens.entries()) {
      expect(tokens.slice(i+1).some(other=>gmFootprintsOverlap(t,other))).toBe(false)
    }
  }
  expect(layouts.size).toBeGreaterThan(30)
  expect(floors.size).toBeGreaterThan(10)
  variations.forEach((choices,i)=>expect(choices.size,groups[i]).toBeGreaterThan(5))
})

test.each([7,19,32,49,81])('tavern %i deploys two teams with reproducible movement', seed => {
  const heroes = gmRepresentativeHeroes()
  const request = { seed, heroes, size:'medium', distance:'standard', mode:'full', layout:{ environment:'tavern' },
    manual: ['bandit','archer','thug'].map(profileId=>({ profileId, copies:1 })) } as const
  const draft = generateGmTacticalDraft(request,gmAreaCoverage)
  expect(draft.status).toBe('ready')
  expect(generateGmTacticalDraft(request,gmAreaCoverage)).toEqual(draft)
  const board = draft.board!
  expect(isGmEncounter(board)).toBe(true)
  expect(board.surface).toBe('wood')
  expect(board.tokens.filter(t=>t.kind!=='object')).toHaveLength(6)
  const opening = board.tokens.find(t=>t.door==='open')!
  const visitor = board.tokens.find(t=>t.heroId===heroes[0].id)!
  const free = {...board,tokens:board.tokens.filter(t=>t.kind==='object' || t.id===visitor.id)}
  const accessible = gmMovementCells(free,visitor,{ ...gmParticipantMovement(visitor,heroes[0]),remaining:200 },heroes)
  expect(accessible.some(p=>gmFootprintsOverlap(opening,p))).toBe(true)
  for (const token of board.tokens.filter(t=>t.kind!=='object')) {
    expect(board.tokens.some(t=>t!==token && gmFootprintsOverlap(t,token))).toBe(false)
    const movement = gmParticipantMovement(token,heroes.find(h=>h.id===token.heroId),board.enemies.find(e=>e.id===token.enemyId))
    expect(gmMovementCells(board,token,movement,heroes).length).toBeGreaterThan(0)
  }
}, 30000)
