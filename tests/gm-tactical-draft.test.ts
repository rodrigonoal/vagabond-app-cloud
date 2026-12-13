import { describe, expect, it } from 'vitest'
import { gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'
import { buildGmGeometry, gmEnvironments, gmLayoutDimensions, judgeGmEnvironment } from '@vagabond/domain/gm-encounter-layout'
import { composeGmEnemies } from '@vagabond/domain/gm-enemy-composition'
import { gmFootprintCells, gmFootprintHasCell } from '@vagabond/domain/gm-grid'
import { gmMapElementRules, gmMapSemantic } from '@vagabond/domain/gm-map-semantics'
import { initialGmPresentationSettings, projectGmScene } from '@vagabond/domain/gm-presentation'
import { newEncounter } from '@vagabond/domain/gm-table'
import type { GmToken } from '@vagabond/domain/gm-table'
import { generateGmTacticalDraft } from '@vagabond/domain/gm-tactical-draft'
import type { GmTacticalDraftRequest } from '@vagabond/domain/gm-tactical-draft'
import { handleRequest } from '@vagabond/server/router'

const request: GmTacticalDraftRequest = {
  seed: 63, heroes: [], size: 'medium', distance: 'standard', mode: 'full', layout: { environment: 'room' },
  composition: { budget: 36, pattern: 'auto' }, locale: 'pt',
}
const wall: GmToken = { id: 1, name: 'Privado', x: 2, y: 1, width: 1, height: 3, terrain: 'wall', mapRole: 'barrier',
  symbol: 'wall', color: 'ink', kind: 'object', publication: { visible: true } }

describe('preparação tática', () => {
  it('reproduz a planta e usa o orçamento sem modificar os PVs impressos', () => {
    const draft = generateGmTacticalDraft(request, gmAreaCoverage)
    expect(draft).toEqual(generateGmTacticalDraft(request, gmAreaCoverage))
    expect(draft.status).toBe('ready')
    expect(draft.used).toBeLessThanOrEqual(36)
    expect(draft.used).toBe(draft.board?.enemies.reduce((sum, enemy) => sum + enemy.maxHp, 0))
    expect(draft.metrics?.partyParticipation).toBeGreaterThanOrEqual(2 / 3)
  })

  it('usa metadados de composição, limite máximo, criatura obrigatória e exclusões', () => {
    const result = composeGmEnemies({ budget: 60, family: 'canids', habitat: 'outdoor', required: 'wolf',
      excluded: ['wolf-dire'], pattern: 'pack', min: 3, max: 6 }, 21, false)
    expect(result.status).toBe('ready')
    expect(result.orders).toEqual([{ profileId: 'wolf', variant: 0, copies: expect.any(Number) }])
    expect(result.orders?.[0].copies).toBeGreaterThanOrEqual(3)
    expect(result.orders?.[0].copies).toBeLessThanOrEqual(6)
    expect(result.used).toBeLessThanOrEqual(60)
    expect(composeGmEnemies({ budget: 2, pattern: 'solo', required: 'troll' }, 21, false).status).toBe('no-composition')
    expect(composeGmEnemies({ budget: 60, pattern: 'auto', required: 'wolf', excluded: ['wolf'] }, 21, false).status).toBe('conflicting-constraints')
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

  it('regenera a posição sem mudar os obstáculos nem os elementos preservados', () => {
    const draft = generateGmTacticalDraft(request, gmAreaCoverage)
    const board = draft.board!
    const keep = board.tokens.find(({ kind }) => kind === 'hero')!
    const after = generateGmTacticalDraft({ ...request, regenerate: 'positions', source: board, locked: [keep.id], revision: 1 }, gmAreaCoverage)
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
    const response = await call(request)
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ status: 'ready', used: 36, diagnostics: { testedCandidates: 3 } })
  })
})
