import { describe, expect, it } from 'vitest'
import { creatureEncounterHp, gmEncounterCreatureById } from '@vagabond/rulebook/gm-creatures'
import { gmCreatureThreatUnits, gmThreatUnits } from '@vagabond/rulebook/gm-threat'
import { gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'
import { buildGmGeometry, gmEnvironments, gmLayoutDimensions, judgeGmEnvironment } from '@vagabond/domain/gm-encounter-layout'
import { composeGmEnemies } from '@vagabond/domain/gm-enemy-composition'
import { gmRepresentativeHeroes } from '@vagabond/domain/gm-generation-party'
import { gmFootprintCells, gmFootprintHasCell } from '@vagabond/domain/gm-grid'
import { gmMovementCells, gmParticipantMovement } from '@vagabond/domain/gm-movement'
import { gmMapElementRules, gmMapSemantic } from '@vagabond/domain/gm-map-semantics'
import { initialGmPresentationSettings, projectGmScene } from '@vagabond/domain/gm-presentation'
import { newEncounter } from '@vagabond/domain/gm-table'
import type { GmToken } from '@vagabond/domain/gm-table'
import { generateGmTacticalDraft } from '@vagabond/domain/gm-tactical-draft'
import { restage, stageResidents } from '@vagabond/domain/gm-staging'
import type { GmTacticalDraftRequest } from '@vagabond/domain/gm-tactical-draft'
import { handleRequest } from '@vagabond/server/router'

const request: GmTacticalDraftRequest = {
  seed: 63, heroes: [], size: 'medium', distance: 'standard', mode: 'full', layout: { environment: 'room' },
  composition: { budgetTl: 3.6, pattern: 'auto' }, locale: 'pt',
}
const wall: GmToken = { id: 1, name: 'Privado', x: 2, y: 1, width: 1, height: 3, terrain: 'wall', mapRole: 'barrier',
  symbol: 'wall', color: 'ink', kind: 'object', publication: { visible: true } }

describe('preparação tática', () => {
  it('mantém a apresentação e o comércio sobre o tablado', () => {
    for (const entry of [
      {seed:1066,size:'large',layout:{environment:'tavern',ambient:'dark',activity:'opening',atmosphere:'lively',occasion:'performance'}},
      {seed:81,size:'medium',layout:{environment:'village',ambient:'lit',activity:'peak',atmosphere:'calm',occasion:'ordinary'}},
    ] as const) {
      const draft=generateGmTacticalDraft({...entry,heroes:gmRepresentativeHeroes(),mode:'full',distance:'standard',
        manual:['bandit','archer','thug'].map(profileId=>({profileId,copies:1,variant:0}))},gmAreaCoverage)
      expect(draft.status).toBe('ready')
      const board=draft.board!
      const anchors=entry.layout.environment==='village'?['stall','toolBench']:['harp']
      expect(board.tokens.some(token=>token.scenery && anchors.includes(token.scenery) && gmFootprintCells(token).every(point=>
        board.relief?.some(cell=>cell.x===point.x && cell.y===point.y && cell.trim==='rise')))).toBe(true)
    }
  })

  it('desloca mesa e cadeiras juntas sem atravessar limites nem levar clientes', () => {
    const layout={environment:'tavern'} as const
    const tokens:GmToken[]=['chair','table','chair'].map((scenery,index)=>({
      ...wall,name:'',id:index+1,scenery:scenery as GmToken['scenery'],x:[2,3,5][index],y:4,width:index===1?2:1,height:1,
    }))
    const patron:GmToken={id:4,kind:'npc',name:'Ana',symbol:'person',color:'green',x:3,y:5}
    const board={...newEncounter(1),columns:10,rows:9,tokens:[...tokens,patron]}
    const next=restage(board,layout,32,1,'dining',new Set())
    expect(next).not.toBe(board)
    expect(next.tokens.at(-1)).toBe(patron)
    const [first,table,last]=next.tokens
    expect([first.x+1,last.x-2,first.y,last.y]).toEqual([table.x,table.x,table.y,table.y])
    expect(restage(board,layout,32,1,'dining',new Set([1]))).toBe(board)
    expect(restage(board,layout,32,1,'dining',new Set(),{start:tokens[2],end:tokens[0]})).toBe(board)
  })

  it('não ocupa a única curva entre duas passagens', () => {
    const board={...newEncounter(1),columns:5,rows:5,tokens:[
      {...wall,x:0,y:1,width:2,height:4}, {...wall,id:2,x:3,y:0,width:2,height:5},
    ]}
    const corner={x:2,y:0}
    const staged=stageResidents(board,{environment:'tavern',activity:'closing'},32,0,{start:corner,end:corner})
    expect(staged.tokens).toEqual(board.tokens)
  })

  it('preserva funções, moradores fixados e limites ao regenerar a apresentação', () => {
    const layout = {environment:'tavern', activity:'peak', occasion:'performance', atmosphere:'calm'} as const
    const draft = generateGmTacticalDraft({...request,seed:32,layout},gmAreaCoverage)
    const board = draft.board!
    const original = structuredClone(board)
    const roles = (scene:typeof board) => scene.enemies.flatMap(enemy=>enemy.civilian ? [enemy.civilian.job] : []).sort()
    const residents = board.tokens.filter(token=>token.kind==='npc')
    expect(residents).toHaveLength(6)
    for (const pinned of residents) {
      const next=restage(board,layout,32,1,'residents',new Set([pinned.id]))
      expect(next).not.toBe(board)
      expect(roles(next)).toEqual(roles(board))
      expect(next.tokens).toContain(pinned)
      expect(next.enemies.find(enemy=>enemy.id===pinned.enemyId)).toBe(board.enemies.find(enemy=>enemy.id===pinned.enemyId))
    }
    const point=residents[2]
    const local=restage(board,layout,32,2,'residents',new Set(),{start:point,end:point})
    expect(local).not.toBe(board)
    for (const token of board.tokens) if (token!==point) expect(local.tokens).toContain(token)
    expect(local.tokens.at(-1)).toMatchObject({x:point.x,y:point.y})
    expect(restage(board,layout,32,3,'atmosphere',new Set()).tokens).toBe(board.tokens)
    expect(restage(board,layout,32,4,'residents',new Set(residents.map(token=>token.id)))).toBe(board)
    expect(board).toEqual(original)
  })

  it('reproduz a planta e usa o orçamento sem modificar os PVs impressos', () => {
    const draft = generateGmTacticalDraft(request, gmAreaCoverage)
    expect(draft).toEqual(generateGmTacticalDraft(request, gmAreaCoverage))
    expect(draft.status).toBe('ready')
    expect(draft.usedTl).toBeLessThanOrEqual(3.6)
    expect(gmThreatUnits(draft.usedTl)).toBe(draft.board?.enemies.reduce((sum, enemy) => sum + gmCreatureThreatUnits(enemy.profileId, enemy.variant)!, 0))
    for (const enemy of draft.board!.enemies) {
      expect(enemy.maxHp).toBe(creatureEncounterHp(gmEncounterCreatureById.get(enemy.profileId!)!, enemy.variant ?? 0))
    }
    expect(draft.metrics?.partyParticipation).toBeGreaterThanOrEqual(2 / 3)
  })

  it.each(['west', 'east', 'north', 'south'] as const)('mantém heróis a leste e monstros a oeste com chegada %s', (arrival) => {
    const draft = generateGmTacticalDraft({ ...request, layout: { ...request.layout, arrival } }, gmAreaCoverage)
    const heroes = draft.board!.tokens.filter(({ kind }) => kind === 'hero')
    const enemies = draft.board!.tokens.filter(({ kind }) => kind === 'enemy')
    expect(heroes.length).toBeGreaterThan(0)
    expect(enemies.length).toBeGreaterThan(0)
    for (const token of heroes) expect(token.facing).toBe('east')
    for (const token of enemies) expect(token.facing).toBe('west')
  })

  it('usa metadados de composição, limite máximo, criatura obrigatória e exclusões', () => {
    const result = composeGmEnemies({ budgetTl: 6, family: 'canids', habitat: 'outdoor', required: 'wolf',
      excluded: ['wolf-dire'], pattern: 'pack', min: 3, max: 6 }, 21, false)
    expect(result.status).toBe('ready')
    expect(result.orders).toEqual([{ profileId: 'wolf', variant: 0, copies: expect.any(Number) }])
    expect(result.orders?.[0].copies).toBeGreaterThanOrEqual(3)
    expect(result.orders?.[0].copies).toBeLessThanOrEqual(6)
    expect(result.usedTl).toBeLessThanOrEqual(6)
    expect(composeGmEnemies({ budgetTl: 2, pattern: 'solo', required: 'troll' }, 21, false).status).toBe('no-composition')
    expect(composeGmEnemies({ budgetTl: 6, pattern: 'auto', required: 'wolf', excluded: ['wolf'] }, 21, false).status).toBe('conflicting-constraints')
  })

  it('soma TL fracionário, distingue variantes e recusa um orçamento insuficiente', () => {
    expect(gmCreatureThreatUnits('dog', 0)).toBe(2)
    expect(gmCreatureThreatUnits('dog', 1)).toBe(5)
    expect(gmCreatureThreatUnits('grim-reaper')).toBeUndefined()
    expect(gmThreatUnits('0,0')).toBe(0)
    expect(gmThreatUnits('0,11')).toBeUndefined()
    const exact = (id: string, count: number, budgetTl: number) => composeGmEnemies({
      budgetTl, pattern: 'uniform', min: count, max: count, required: id,
    }, 63, false)
    expect(exact('badger', 5, 3)).toMatchObject({ status: 'ready', usedTl: 3, orders: [{ profileId: 'badger', copies: 5 }] })
    expect(exact('nymph', 3, .9)).toMatchObject({ status: 'ready', usedTl: .9, orders: [{ profileId: 'nymph', copies: 3 }] })
    expect(composeGmEnemies({ budgetTl: 2, pattern: 'solo', required: 'ogre' }, 63, false).status).toBe('no-composition')
    expect(composeGmEnemies({ budgetTl: .1, pattern: 'solo', required: 'centipede-giant' }, 63, false)).toMatchObject({
      status: 'ready', usedTl: .1,
    })
    expect(composeGmEnemies({ budgetTl: .2, pattern: 'solo', required: 'dog' }, 63, false)).toMatchObject({
      status: 'ready', usedTl: .2, orders: [{ profileId: 'dog', variant: 0 }],
    })
    expect(composeGmEnemies({ budgetTl: 100, pattern: 'solo', required: 'grim-reaper' }, 63, false).status).toBe('no-composition')
  })

  it('gera hordas e grupos mistos temáticos dentro do teto de TL', () => {
    const horde = composeGmEnemies({ budgetTl: 3, min: 8, max: 10, pattern: 'horde', family: 'bats', excluded: ['bat-giant'] }, 17, false)
    expect(horde).toMatchObject({ status: 'ready', usedTl: 2, orders: [{ profileId: 'bat', copies: 10 }] })
    const request = { budgetTl: 2.3, pattern: 'mixed', family: 'bats', required: 'bat-giant', min: 4, max: 5 } as const
    const mixed = composeGmEnemies(request, 63, false)
    expect(mixed.status).toBe('ready')
    expect(mixed.orders).toHaveLength(2)
    expect(mixed.usedTl).toBeLessThanOrEqual(2.3)
    expect(mixed).toEqual(composeGmEnemies(request, 63, false))
    expect(composeGmEnemies({ ...request, budgetTl: .5 }, 63, false).status).toBe('no-composition')
  })

  it('posiciona uma criatura aquática inteiramente na sua região de água', () => {
    const draft = generateGmTacticalDraft({ ...request, size: 'large', layout: { environment: 'bank' }, composition: undefined,
      manual: [{ profileId: 'shark-great-white', copies: 1, variant: 0 }] }, gmAreaCoverage)
    expect(draft.status).toBe('ready')
    const water = draft.board!.tokens.filter(({ terrain }) => terrain === 'water')
    const shark = draft.board!.tokens.find(({ kind }) => kind === 'enemy')!
    expect(gmFootprintCells(shark).every((point) => water.some((token) => gmFootprintHasCell(token, point)))).toBe(true)
    expect(draft.diagnostics?.waterRatio).toBeLessThan(1)
  })

  it('mede o alcance na planta inundada com o mesmo custo exibido pela sobreposição', () => {
    const heroes = gmRepresentativeHeroes()
    const draft = generateGmTacticalDraft({ ...request, heroes, seed: 67, layout: { environment: 'flooded' },
      composition: undefined, manual: [{ profileId: 'shark-great-white', copies: 1, variant: 0 }] }, gmAreaCoverage)
    const board = draft.board!
    const dry = { ...board, tokens: board.tokens.filter(({ terrain }) => terrain !== 'water') }
    const hero = heroes[0]
    const pawn = board.tokens.find(({ heroId }) => heroId === hero.id)!
    const reachable = gmMovementCells(board, pawn, gmParticipantMovement(pawn, hero), heroes)
    const dryReachable = gmMovementCells(dry, pawn, gmParticipantMovement(pawn, hero), heroes)
    expect(reachable.length).toBeGreaterThan(0)
    expect(reachable.length).toBeLessThan(dryReachable.length)
    expect(draft.metrics?.actors.find(({ tokenId }) => tokenId === pawn.id)?.reachable)
      .toEqual(reachable.map(({ x, y }) => ({ x, y })))

    const shark = board.tokens.find(({ kind }) => kind === 'enemy')!
    const movement = gmParticipantMovement(shark, undefined, board.enemies[0])
    expect(movement.movementMode).toBe('swim')
    expect(gmMovementCells(board, shark, movement, heroes)).toEqual(gmMovementCells(dry, shark, movement, heroes))
  })

  it('regenera a posição sem mudar os obstáculos nem os elementos preservados', () => {
    const draft = generateGmTacticalDraft(request, gmAreaCoverage)
    const board = draft.board!
    const keep = { ...board.tokens.find(({ kind }) => kind === 'hero')!, facing: 'north' as const }
    const source = { ...board, tokens: board.tokens.map((token) => token.id === keep.id ? keep : token) }
    const after = generateGmTacticalDraft({ ...request, regenerate: 'positions', source, locked: [keep.id], revision: 1 }, gmAreaCoverage)
    expect(after.board?.tokens.find(({ id }) => id === keep.id)).toEqual(keep)
    expect(after.board?.tokens.filter(({ kind }) => kind === 'object')).toEqual(board.tokens.filter(({ kind }) => kind === 'object'))
    expect(after.board?.enemies).toEqual(board.enemies)
    expect(board).toEqual(draft.board)
  })

  it('mantém o mapa de origem e gera só a lista de inimigos separadamente', () => {
    const source = { ...newEncounter(1), tokens: [wall], name: 'Original' }
    const result = generateGmTacticalDraft({ ...request, source, useExisting: true, mode: 'enemies' }, gmAreaCoverage)
    expect(result.board?.tokens).toEqual([wall])
    expect(result.board?.enemies.length).toBeGreaterThan(0)
    expect(source.enemies).toEqual([])
    expect(source.name).toBe('Original')
  })

  it('distingue as geometrias e mantém travessias molhadas e margens secas', () => {
    const signatures = new Set<string>()
    for (const environment of gmEnvironments) {
      const control = { environment }
      const size = gmLayoutDimensions(control, 15, 10, 7, 42)
      const map = buildGmGeometry(size, size.shape, control, 31, 32, 33, 2)
      const report = judgeGmEnvironment(size, map.tiles, environment)
      expect(report.floors).toBeGreaterThan(0)
      signatures.add(JSON.stringify([size.columns, size.rows, map.tokens]))
      if (environment === 'flooded') expect(report.waterRatio).toBe(1)
      if (['bank', 'crossing', 'partialFlood', 'islands'].includes(environment)) {
        expect(report.waterRatio).toBeGreaterThan(0)
        expect(report.waterRatio).toBeLessThan(1)
      }
    }
    expect(signatures.size).toBeGreaterThanOrEqual(20)
  })
})

describe('semântica e publicação', () => {
  it('respeita os mesmos custos de terreno e passagem que o motor', () => {
    const water: GmToken = { ...wall, terrain: 'water', mapRole: undefined, symbol: 'waves' }
    expect(gmMapElementRules(water, { movementMode: 'walk', treadsLightly: true }).difficult).toBe(true)
    expect(gmMapElementRules(water, { movementMode: 'swim', treadsLightly: false }).difficult).toBe(false)
    expect(gmMapElementRules(wall, { movementMode: 'phase', treadsLightly: false })).toMatchObject({ blocked: false, canEnd: false })
    expect(gmMapSemantic({ ...water, terrain: undefined, name: 'Posição inicial do grupo', symbol: 'flag' })).toBe('start')
  })

  it('publica somente a semântica concedida e nunca os marcadores ocultos', () => {
    const encounter = { ...newEncounter(1), tokens: [wall, { ...wall, id: 2, publication: { visible: false, showTerrain: true } },
      { ...wall, id: 3, publication: { visible: true, showTerrain: true } }] }
    const scene = projectGmScene({ encounter, heroes: [] }, initialGmPresentationSettings, 'pt')
    expect(scene.tokens.map(({ id }) => id)).toEqual([1, 3])
    expect(scene.tokens[0]).toMatchObject({ symbol: 'initials' })
    expect(scene.tokens[0].terrain).toBeUndefined()
    expect(scene.tokens[1]).toMatchObject({ terrain: 'wall', mapRole: 'barrier' })
    expect(scene.tokens.some((token) => token.name === 'Privado')).toBe(false)
  })

  it('executa o gerador no backend e valida as restrições de entrada', async () => {
    const call = (data: unknown) => handleRequest(new Request('http://localhost/api/v1/tactics/generate', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
    }))
    expect((await call({ ...request, seed: -1 })).status).toBe(422)
    const legacy = await call({ ...request, composition: { budget: 36, pattern: 'auto' } })
    expect(legacy.status).toBe(422)
    expect(await legacy.text()).toContain('Supply a new Threat Level budget')
    expect((await call({ ...request, composition: { budgetTl: .111, pattern: 'auto' } })).status).toBe(422)
    const response = await call(request)
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ status: 'ready', budgetTl: 3.6, diagnostics: { testedCandidates: 3 } })
  })
})
