import { describe, expect, it } from 'vitest'
import { gmAreaCoverage } from '../apps/web/src/sheet/gm-map-geometry'
import { generateGmEncounter } from '@vagabond/domain/gm-encounter-generation'
import { addProfileEnemies } from '@vagabond/domain/gm-enemy-factory'
import { gmRepresentativeHeroes, gmRepresentativeSheets } from '@vagabond/domain/gm-generation-party'
import { gmFootprintsOverlap } from '@vagabond/domain/gm-grid'
import { gmMovementCells, gmParticipantMovement } from '@vagabond/domain/gm-movement'
import { judgeGmMovementEconomy } from '@vagabond/domain/gm-movement-judge'
import { gmCreatureFootprint } from '@vagabond/domain/gm-size'
import { newEncounter } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmToken } from '@vagabond/domain/gm-table'

const enemyAt = (x: number, y: number): GmToken =>
  ({ id: 2, enemyId: 1, name: '', kind: 'enemy', color: 'red', symbol: 'skull', x, y })
const wallAt = (x: number, y: number, height: number): GmToken =>
  ({ id: 3, name: '', kind: 'object', color: 'ink', symbol: 'wall', terrain: 'wall', x, y, height })

function duel(distance: number) {
  const [hero] = gmRepresentativeHeroes()
  hero.combat!.attacks = [{ names: ['Espada', 'Sword'], range: 5, damage: 'd6' }]
  const board: GmEncounter = { ...newEncounter(1), columns: 16, rows: 5, heroIds: [hero.id],
    tokens: [{ id: 1, heroId: hero.id, name: hero.name, kind: 'hero', color: 'blue', symbol: 'sword', x: 0, y: 2 },
      enemyAt(distance, 2)] }
  return { hero, board: addProfileEnemies(board, 'bear', 'Bear', 1) }
}

describe('economia de movimento da geração tática', () => {
  it('deriva especialistas legais da criação de ficha e usa suas velocidades efetivas', () => {
    const sheets = gmRepresentativeSheets()
    expect(sheets.map(({ issues }) => issues)).toEqual([[], [], []])
    expect(sheets.map(({ speed }) => speed)).toEqual([25, 30, 45])
    const [melee, caster, ranged] = gmRepresentativeHeroes()
    expect(melee.combat?.attacks[0].ranged).toBe(false)
    expect(caster.combat?.spellCasting?.find(({ id }) => id === 'burn')?.checks[0].difficulty).toBeTypeOf('number')
    expect(ranged.combat?.attacks.some((attack) => attack.ranged)).toBe(true)
  })

  it('reserva a Ação de Correr e distingue a primeira abertura da rota sem Correr', () => {
    const { board, hero } = duel(13)
    const original = structuredClone(board)
    const analyze = () => judgeGmMovementEconomy(board, [hero], gmAreaCoverage, { rounds: 3 }).actors[0]
    expect(analyze().approach).toMatchObject({
      fastest: { round: 2, cost: 60, rushes: 1 },
      withoutRush: { round: 3, cost: 60, rushes: 0 },
      minimumCost: 60,
    })
    expect(board).toEqual(original)
    hero.combat!.rushBlockedByLoad = true
    expect(analyze().approach.fastest).toMatchObject({ round: 3, rushes: 0 })
  })

  it('marca o custo da Ação ao mover Atordoado e respeita os destinos do motor', () => {
    const { board, hero } = duel(4)
    hero.conditions = ['dazed']
    const result = judgeGmMovementEconomy(board, [hero], gmAreaCoverage)
    const actor = result.actors[0]
    expect(actor.approach.fastest).toMatchObject({ round: 2, rushes: 0, movementActions: 1, cost: 15 })
    const token = board.tokens[0]
    const native = gmMovementCells(board, token, gmParticipantMovement(token, hero), [hero])
    expect(actor.reachable).toEqual(native.map(({ x, y }) => ({ x, y })))
  })

  it('considera parede e cobertura de visão ao medir o acesso a um ataque Distante', () => {
    const { board, hero } = duel(10)
    hero.combat!.attacks[0] = { names: ['Arco', 'Bow'], range: null, ranged: true, damage: 'd6' }
    board.tokens.push(wallAt(5, 0, 5))
    const [closed] = judgeGmMovementEconomy(board, [hero], gmAreaCoverage).actors
    expect(closed.sight.fastest).toBeNull()
    expect(closed.approach.fastest).toBeNull()
    expect(closed.terrain).toMatchObject({ deniesOpening: true, openCost: 0 })
    board.tokens[2] = wallAt(5, 1, 4)
    const [withPassage] = judgeGmMovementEconomy(board, [hero], gmAreaCoverage).actors
    expect(withPassage.ranged.fastest?.cost).toBeGreaterThan(0)
    expect(withPassage.terrain.extraCost).toBeGreaterThan(0)
  })

  it('mede a passagem do corpo de uma criatura Grande e a economia de terreno ao Voar', () => {
    const { board, hero } = duel(9)
    board.enemies = []
    const withTroll = addProfileEnemies(board, 'troll', 'Troll', 1)
    const large = gmCreatureFootprint(withTroll.enemies[0])!
    withTroll.tokens = [board.tokens[0], { ...enemyAt(9, 2), ...large }, wallAt(7, 1, 4)]
    const troll = judgeGmMovementEconomy(withTroll, [hero], gmAreaCoverage).actors[1]
    expect(troll.size).toBeGreaterThanOrEqual(2)
    expect(troll.reachable.length).toBeGreaterThan(0)
    expect(troll.approach.fastest).toBeNull()
    expect(troll.terrain.deniesOpening).toBe(true)

    const bat = addProfileEnemies({ ...board, enemies: [], tokens: [board.tokens[0], enemyAt(9, 2),
      { ...wallAt(4, 0, 5), width: 3, symbol: 'mountain', terrain: 'difficult' }] }, 'bat-giant', 'Bat', 1)
    const flying = judgeGmMovementEconomy(bat, [hero], gmAreaCoverage).actors[1]
    expect(flying.midlineSplit).toBe(true)
    expect(flying.terrain.extraCost).toBe(0)
    expect(flying.approach.fastest?.round).toBe(1)
  })
})

describe('hillclimb de encontros', () => {
  it.each([
    { seed: 11, size: 'small', terrain: 'open', distant: false, ids: ['wolf', 'wolf', 'wolf'] },
    { seed: 63, size: 'medium', terrain: 'varied', distant: false, ids: ['bear', 'archer'] },
    { seed: 67, size: 'veryLarge', terrain: 'choke', distant: true, ids: ['troll', 'bat-giant', 'archer'] },
  ] as const)('gera uma composição $terrain em tamanho $size', ({ seed, size, terrain, distant, ids }) => {
    const result = generateGmEncounter({ seed, size, terrain, distant, heroes: [],
      enemies: ids.map((profileId) => ({ profileId, name: profileId, copies: 1 })) }, gmAreaCoverage)
    expect(result.status).toBe('ready')
    if (!result.board) throw new Error('Expected generated board')
    expect(result.judged).toBeGreaterThan(1)
    expect(result.metrics.actors.filter((actor) => actor.hero)).toHaveLength(3)
    if (!distant) expect(result.metrics.partyParticipation).toBeGreaterThanOrEqual(2 / 3)
    const tokens = result.board.tokens
    expect(tokens.every((token, i) => tokens.slice(i + 1).every((other) => !gmFootprintsOverlap(token, other)))).toBe(true)
    const walls = tokens.filter(({ terrain }) => terrain === 'wall')
    if (terrain === 'open') expect(walls).toHaveLength(0)
    if (terrain === 'choke') expect(walls).toHaveLength(2)
  }, 20_000)

  it('reproduz a planta com a mesma semente e usa os protagonistas fornecidos', () => {
    const hero = { ...gmRepresentativeHeroes()[0], id: 24 }
    const request = { seed: 900, heroes: [hero], enemies: [{ profileId: 'bear', name: 'Bear', copies: 1 }],
      size: 'medium', terrain: 'varied' } as const
    const result = generateGmEncounter(request, gmAreaCoverage)
    expect(result).toEqual(generateGmEncounter(request, gmAreaCoverage))
    expect(result.board?.heroIds).toEqual([24])
    expect(result.representative).toBe(false)
  })
})

it('reserva terreno alagado para deslocamento exclusivamente aquático', () => {
  const request = { seed: 67, size: 'medium', heroes: [], enemies: [
    { profileId: 'shark-great-white', name: 'Tubarão', copies: 1 },
  ] } as const
  expect(generateGmEncounter({ ...request, terrain: 'open' }, gmAreaCoverage).status).toBe('needs-water')
  const result = generateGmEncounter({ ...request, terrain: 'flooded' }, gmAreaCoverage)
  expect(result.status).toBe('ready')
  expect(result.board?.tokens.some(({ terrain }) => terrain === 'water')).toBe(true)
  expect(result.metrics?.actors.find((actor) => !actor.hero)).toMatchObject({ speed: 60, approach: { fastest: { round: 1 } } })
}, 20_000)
