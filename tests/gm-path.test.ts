import { describe, expect, it } from 'vitest'
import { gmCenterAnchor, gmDestinationCell, gmDragWaypoints, gmFootprintCenter, gmFootprintMovementDistance, gmFormatMovement, gmMovementFits, gmMovementOverlay,
  gmReachableMovement, gmTraceMovement } from '@vagabond/domain/gm-path'
import { gmTokenFacing, gmTurnToken } from '@vagabond/domain/gm-facing'
import { gmFootprintDistance } from '@vagabond/domain/gm-grid'
import type { GmToken } from '@vagabond/domain/gm-table'

describe('geometria compartilhada do deslocamento', () => {
  const start = { x: 2, y: 2 }
  const budget = 30 // 12 m na escala de Vagabond

  it('permite parar no contato sem usar o ponto como atalho num trajeto direto ou indireto', () => {
    const cells = gmReachableMovement(start, 8, 6, budget, p => ({ stop: p.x === 3 }))
    expect(cells).toContainEqual({ x: 3, y: 2, cost: 5 })
    expect(cells.some(p => p.x > 3)).toBe(false)
    expect(gmReachableMovement(start, 8, 6, budget, p => ({ stop: p.x === 3 && p.y === 2 }))
      .find(p => p.x === 4 && p.y === 2)?.cost).toBeGreaterThan(10)
  })

  it('rejeita pontos que não podem ser percorridos em passos inteiros', () => {
    for (const invalid of [{ x: 2.5, y: 3 }, { x: 2, y: Infinity }]) {
      expect(() => gmTraceMovement(start, [], invalid)).toThrow(RangeError)
    }
  })

  it('alcança seis quadrados retos ou quatro diagonais e inclui deslocamentos oblíquos euclidianos', () => {
    const cells = gmReachableMovement(start, 15, 15, budget, () => ({}))
    expect(cells).toContainEqual({ x: 8, y: 2, cost: 30 })
    expect(cells).toContainEqual({ x: 6, y: 6, cost: Math.hypot(4, 4) * 5 })
    expect(cells).toContainEqual({ x: 7, y: 5, cost: Math.hypot(5, 3) * 5 })
    expect(cells.some(({ x, y }) => x === 7 && y === 7)).toBe(false)
    expect(gmFootprintDistance(start, { x: 6, y: 6 }, false)).toBe(4)
  })

  it('cobra o caminho composto e conserva a precisão no saldo de movimentos repetidos', () => {
    const via = [{ x: 3, y: 3 }, { x: 4, y: 4 }, { x: 5, y: 5 }, { x: 6, y: 5 }]
    const mixed = gmTraceMovement(start, via, { x: 7, y: 5 })
    expect(mixed.cost).toBeCloseTo((3 * Math.SQRT2 + 2) * 5, 13)
    expect(gmMovementFits(mixed.cost, budget)).toBe(false)
    const partial = gmTraceMovement(start, via.slice(0, 3), { x: 6, y: 6 })
    expect(gmFormatMovement(partial.cost, false)).toBe('11,31 m')
    expect(gmReachableMovement({ x: 6, y: 6 }, 15, 15, budget - partial.cost, () => ({}))).toEqual([])
    expect(gmMovementFits(partial.cost + Math.SQRT2 * 5, budget)).toBe(false)
    expect(gmMovementFits(30, budget)).toBe(true)
  })

  it('reports the same reachable detour and its traversed cells when the direct route is blocked', () => {
    const destination = { x: 4, y: 2 }
    const inspect = ({ x, y }: typeof start) => ({ blocked: x === 3 && y === 2 })
    let route: (typeof start)[] = []
    const cells = gmReachableMovement(start, 15, 15, budget, inspect,
      { destination, report: (anchors) => { route = anchors } })
    expect(route.at(-1)).toEqual(destination)
    expect(route.length).toBeGreaterThan(1)
    const stepped: (typeof start)[] = []
    const trace = gmTraceMovement(start, route.slice(0, -1), destination, inspect, (point) => stepped.push(point))
    expect(trace.cost).toBe(cells.find(({ x, y }) => x === destination.x && y === destination.y)?.cost)
    expect(stepped).not.toContainEqual({ x: 3, y: 2 })
    expect(stepped.at(-1)).toEqual(destination)
  })

  it('distingue um trajeto arrastado em L de um arrasto oblíquo contínuo', () => {
    const traced = gmDragWaypoints([{ x: 2.5, y: 2.5 }, { x: 3.5, y: 2.5 }, { x: 4.5, y: 2.5 },
      { x: 4.5, y: 3.5 }, { x: 4.5, y: 4.5 }])
    expect(traced).toEqual([{ x: 4, y: 2 }])
    expect(gmTraceMovement(start, traced, { x: 4, y: 4 }).cost).toBe(20)
    expect(gmDragWaypoints([{ x: 2.5, y: 2.5 }, { x: 3.4, y: 2.95 }, { x: 4.5, y: 3.5 }])).toEqual([])
  })

  it('preenche o raio euclidiano a partir da casa ocupada mais próxima e limita o desenho ao mapa', () => {
    const starts = [{ x: 7, y: 7 }, { x: 7, y: 7, width: 4, height: 2 }, { x: 7, y: 7, width: 5, height: 5 }]
    for (const piece of starts) {
      const { width = 1, height = 1 } = piece
      const occupied = Array.from({ length: width * height }, (_, i) =>
        ({ x: piece.x + i % width, y: piece.y + Math.floor(i / width) }))
      const expected = Array.from({ length: 16 * 16 }, (_, i) => ({ x: i % 16, y: Math.floor(i / 16) }))
        .filter((point) => occupied.some(({ x, y }) => Math.hypot(point.x - x, point.y - y) * 5 <= 15))
      expect(gmMovementOverlay(piece, 16, 16, 15)).toEqual(expected)
    }
    const corner = { x: 0, y: 0, width: 4, height: 2 }
    expect(gmMovementOverlay(corner, 12, 12, 15)).toContainEqual({ x: 6, y: 1 })
    expect(gmMovementOverlay(corner, 12, 12, 15)).not.toContainEqual({ x: 6, y: 2 })
    expect(gmMovementOverlay({ ...corner, width: 2, height: 4 }, 12, 12, 15)).toContainEqual({ x: 1, y: 6 })
  })

  it('cobra o deslocamento rígido da peça mesmo quando a área pintada se estende além do destino', () => {
    const piece = { x: 5, y: 5, width: 2, height: 2 }
    const cells = gmReachableMovement(piece, 14, 14, 15, () => ({}))
    for (const [dx, dy] of [[3, 0], [-3, 0], [0, 3], [0, -3]] as const) {
      const end = { x: piece.x + dx, y: piece.y + dy }
      expect(cells).toContainEqual({ ...end, cost: 15 })
      expect(gmTraceMovement(piece, [], end).cost).toBe(15)
    }
    expect(cells.some(({ x, y }) => x === 9 && y === 5)).toBe(false)
    expect(gmMovementOverlay(piece, 14, 14, 15)).toContainEqual({ x: 9, y: 5 })
    expect(gmMovementFits(gmTraceMovement(piece, [], { x: 9, y: 5 }).cost, 15)).toBe(false)
  })

  it('preserva o centro de uma peça Enorme ao girar e mede sua translação pelo centro', () => {
    const board = { columns: 12, rows: 9 }
    const creature: GmToken = { id: 1, name: 'Crocodilo', kind: 'enemy', color: 'red', symbol: 'skull',
      x: 4, y: 3, width: 4, height: 2 }
    expect(gmFootprintCenter(creature)).toEqual({ x: 5.5, y: 3.5 })
    const tile = gmDestinationCell(gmFootprintCenter(creature))
    expect(tile).toEqual({ x: 6, y: 4 })
    expect(gmCenterAnchor(tile, creature, board)).toEqual({ x: creature.x, y: creature.y })
    const turned = gmTurnToken(board, creature, 1)
    expect(gmTokenFacing(turned)).toBe('south')
    expect(turned).toMatchObject({ width: 2, height: 4, x: 5, y: 2 })
    expect(gmFootprintCenter(turned)).toEqual(gmFootprintCenter(creature))
    const anchor = gmCenterAnchor({ x: 7, y: 6 }, turned, board)
    expect(gmFootprintCenter(anchor, turned)).toEqual({ x: 6.5, y: 5.5 })
    expect(gmFootprintMovementDistance(turned, anchor, turned)).toBe(Math.hypot(1, 2) * 5)
    expect(gmTurnToken(board, { ...creature, y: 7 }, 1)).toMatchObject({ width: 4, height: 2, y: 7 })
    let mixed = { ...creature, width: 3, height: 2 }
    for (let turn = 0; turn < 4; turn++) mixed = gmTurnToken(board, mixed, 1) as typeof mixed
    expect(mixed).toMatchObject({ x: 4, y: 3, width: 3, height: 2 })
  })
})
