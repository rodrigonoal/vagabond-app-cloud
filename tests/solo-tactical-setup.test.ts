import { describe, expect, it } from 'vitest'
import { gmLimits, isGmEncounter, newEncounter, placeParticipant } from '@vagabond/domain/gm-table'
import type { GmEnemy } from '@vagabond/domain/gm-table'
import { placeStartingEnemies } from '../apps/web/src/solo/tactical-setup'
import { canSkipCombatMove, combatStep, combatTerrain, movementAllowance, movementSpentAction, reachableCombatCells, recordCombatExpenditure, tokenMovementRules } from '../apps/web/src/solo/combat-movement'
import type { CombatDestination, CombatMovement } from '../apps/web/src/solo/combat-movement'

const enemies = (count: number): GmEnemy[] => Array.from({ length: count }, (_, index) => ({
  id: index + 1, name: 'Creature ' + (index + 1), hp: 3, maxHp: 3,
  armor: null, morale: null, conditions: [], attacks: '',
}))

describe('starting a Solo tactical encounter', () => {
  it('draws distinct positions for the enemies while keeping the company available to place', () => {
    const initial = { ...newEncounter(1), enemies: enemies(3), heroIds: [1] }
    const draws = [.5, 0, .9]
    const board = placeStartingEnemies(initial, () => draws.shift()!)
    expect(board.tokens.map(({ enemyId, x, y }) => [enemyId, x, y])).toEqual([[1, 6, 4], [2, 0, 0], [3, 1, 8]])
    expect(board.tokens.every(token => token.heroId === undefined)).toBe(true)
    expect(initial.tokens).toHaveLength(0)
    expect(placeStartingEnemies(board, () => { throw new Error('Already placed') })).toBe(board)
  })

  it('fits a full encounter and leaves room for the company', () => {
    const initial = { ...newEncounter(1), columns: 4, rows: 4, enemies: enemies(gmLimits.enemies),
      heroIds: Array.from({ length: 12 }, (_, index) => index + 1) }
    const board = placeStartingEnemies(initial, () => .999)
    expect(board.tokens).toHaveLength(gmLimits.enemies)
    expect(new Set(board.tokens.map(({ x, y }) => x + ',' + y)).size).toBe(gmLimits.enemies)
    expect(board.columns * board.rows - board.tokens.length).toBeGreaterThanOrEqual(board.heroIds.length)
    expect(board.rows).toBeLessThanOrEqual(gmLimits.maxGrid)
    expect(isGmEncounter(board)).toBe(true)
  })
})

describe('movement in the protagonists’ turn', () => {
  const start = () => placeParticipant({ ...newEncounter(1), columns: 5, rows: 4, heroIds: [1, 2],
    time: { round: 1, scene: 0, shift: 0 }, enemies: [{ ...enemies(1)[0]!, profileId: 'spider-giant' }] },
    { type: 'hero', id: 1 }, 0, 1)
  const from = { x: 0, y: 1 }
  const rules = { speed: 20, size: 1, footing: 'steady', weary: false, passBeings: false } as const
  const step = { actor: 1, round: 1, from, rules }

  it('limita o Teletransporte à vista e ao alcance Próximo e troca o Movimento inteiro pela chegada', () => {
    const board = placeParticipant(start(), { type: 'creature', id: 1 }, 1, 1)
    const blink = { ...step, rules: { ...rules, blink: true as const }, mode: 'blink' as const }
    const end = { x: 2, y: 1 }
    expect(combatStep(board, undefined, { ...blink, to: { x: 1, y: 1 } })).toBeUndefined()
    const wall = combatTerrain(board, undefined, { x: 1, y: 1 }, 'wall')
    expect(combatStep(board, wall, { ...blink, to: end })).toBeUndefined()
    expect(combatStep(board, undefined, { ...blink, rules: { ...blink.rules, footing: 'dazed' }, to: end })).toBeUndefined()
    const moved = combatStep(board, undefined, { ...blink, to: end })!
    expect(moved.movement.spent[1]).toEqual({ used: 0, skippedMove: true })
    expect(moved.board.acted?.heroIds ?? []).toEqual([])
    expect(movementAllowance(moved.board, moved.movement, 1, blink.rules)).toMatchObject({ remaining: 0, blink: false })
    expect(combatStep(moved.board, moved.movement, { ...blink, from: end, to: { x: 3, y: 1 } })).toBeUndefined()
  })

  it('only exchanges an unused Move and preserves the Action and any extra Move from Rush', () => {
    const board = start()
    const walked = combatStep(board, undefined, { ...step, to: { x: 1, y: 1 }, mode: 'walk' })!
    expect(canSkipCombatMove(walked.board, walked.movement, 1)).toBe(false)
    const skipped = recordCombatExpenditure(board, undefined, 1, 'move')
    expect(canSkipCombatMove(board, skipped, 1)).toBe(false)
    expect(movementAllowance(board, skipped, 1, rules)).toMatchObject({ remaining: 0, walk: false, rush: true })
    expect(combatStep(board, skipped, { ...step, to: { x: 1, y: 1 }, mode: 'walk' })).toBeUndefined()
    const extra = combatStep(board, skipped, step)!
    expect(movementAllowance(extra.board, extra.movement, 1, rules)).toMatchObject({ remaining: 20, walk: true, rush: false })
    expect(movementSpentAction(extra.board, extra.movement, 1)).toBe(true)
    const exchanged = recordCombatExpenditure(board, undefined, 1, 'action')
    expect(movementAllowance(board, exchanged, 1, rules)).toMatchObject({ remaining: 20, walk: true, rush: false })
    expect(movementSpentAction(board, exchanged, 1)).toBe(true)
  })

  it('uses the 12-meter movement budget for each actual leg, with no rounding between destinations', () => {
    const origin = { x: 1, y: 1 }
    const board = placeParticipant({ ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } },
      { type: 'hero', id: 1 }, origin.x, origin.y)
    const motionRules = { ...rules, speed: 30 }
    const base = { actor: 1, round: 1, from: origin, mode: 'walk' as const, rules: motionRules }
    expect(combatStep(board, undefined, { ...base, to: { x: 7, y: 1 } })?.movement.spent[1].used).toBe(30)
    expect(combatStep(board, undefined, { ...base, to: { x: 6, y: 6 } })).toBeUndefined()
    expect(combatStep(board, undefined, { ...base, to: { x: 6, y: 4 },
      via: [{ x: 2, y: 2 }, { x: 3, y: 3 }, { x: 4, y: 4 }, { x: 5, y: 4 }] })).toBeUndefined()
    let result = { board, movement: undefined as CombatMovement | undefined }
    for (let distance = 1; distance <= 4; distance++) {
      result = combatStep(result.board, result.movement, { ...base, from: { x: distance, y: distance },
        to: { x: distance + 1, y: distance + 1 } })!
    }
    expect(result.movement?.spent[1].used).toBeCloseTo(20 * Math.SQRT2, 14)
    expect(reachableCombatCells(result.board, result.movement, 1, motionRules, 'walk')).toEqual([])
    expect(combatStep(result.board, result.movement, { ...base, from: { x: 5, y: 5 }, to: { x: 6, y: 6 } })).toBeUndefined()
    expect(combatStep(board, undefined, { ...base, to: { x: 6, y: 6 }, geometry: 'legacy' })?.movement.spent[1].used).toBe(25)
  })

  it('charges difficult terrain, respects walls, and lets the actor move before and after an action', () => {
    const board = start()
    let motion = combatTerrain(board, undefined, { x: 1, y: 1 }, 'difficult')
    for (let y = 0; y < board.rows; y++) motion = combatTerrain(board, motion, { x: 2, y }, 'wall')
    const cells = reachableCombatCells(board, motion, 1, rules, 'walk')
    expect(cells).toContainEqual({ x: 1, y: 1, cost: 10 })
    expect(cells.some(cell => cell.x >= 2)).toBe(false)
    const first = { ...step, to: { x: 1, y: 1 }, mode: 'walk' } as const satisfies CombatDestination
    const moved = combatStep(board, motion, first)!
    expect(combatStep(moved.board, moved.movement, first)).toBeUndefined()
    expect(movementAllowance(moved.board, moved.movement, 1, rules).remaining).toBe(10)
    const acted = { ...moved.board, acted: { heroIds: [1], enemyIds: [] } }
    const next = combatStep(acted, moved.movement, { ...first, from: first.to, to: { x: 0, y: 1 } })!
    expect(movementAllowance(next.board, next.movement, 1, rules).remaining).toBe(5)
    const round2 = { ...next.board, time: { ...next.board.time, round: 2 }, acted: undefined }
    expect(movementAllowance(round2, next.movement, 1, rules).remaining).toBe(20)
  })

  it('validates and charges complete NPC footprints independently of party movement', () => {
    const token = { id: 1, name: 'Summon', kind: 'npc', color: 'red', symbol: 'skull',
      movementSpeed: 15, x: 2, y: 4, width: 4, height: 2 } as const
    const board = { ...newEncounter(1), tokens: [token], heroIds: [1], time: { round: 1, scene: 0, shift: 0 } }
    const stats = tokenMovementRules(board, token)!
    const motion = combatTerrain(board, undefined, { x: 7, y: 4 }, 'wall')
    const legal = reachableCombatCells(board, motion, token.id, stats, 'walk', true)
    expect(legal).toContainEqual({ x: 2, y: 7, cost: 15 })
    expect(legal.some(({ x, y }) => x === 4 && y === 4)).toBe(false)
    const move = { actor: token.id, token: true, round: 1, from: token, rules: { ...stats, speed: 500 }, mode: 'walk' } as const
    expect(combatStep(board, motion, { ...move, to: { x: 4, y: 4 } })).toBeUndefined()
    expect(combatStep(board, motion, { ...move, to: { x: 6, y: 4 } })).toBeUndefined()
    expect(combatStep(board, motion, { ...move, to: { x: 2, y: 8 } })).toBeUndefined()
    const moved = combatStep(board, motion, { ...move, to: { x: 2, y: 7 } })!
    expect(moved.board.tokens[0]).toMatchObject({ x: 2, y: 7, width: 4, height: 2 })
    expect(moved.movement.spent).toEqual({})
    expect(moved.movement.tokenSpent?.[token.id]?.used).toBe(15)
    expect(reachableCombatCells(moved.board, moved.movement, token.id, stats, 'walk', true)).toEqual([])
  })

  it('allows crossing an ally or a foe through Skirmisher while honoring each occupied footprint', () => {
    let board = placeParticipant(start(), { type: 'hero', id: 2 }, 1, 1)
    board = placeParticipant(board, { type: 'creature', id: 1 }, 2, 1)
    board = { ...board, tokens: board.tokens.map(token => token.enemyId ? { ...token, width: 2 } : token) }
    let motion: CombatMovement | undefined
    for (const y of [0, 2]) for (let x = 0; x < board.columns; x++) motion = combatTerrain(board, motion, { x, y }, 'wall')
    expect(reachableCombatCells(board, motion, 1, rules, 'walk')).toEqual([])
    expect(reachableCombatCells(board, motion, 1, { ...rules, passBeings: true }, 'walk')).toEqual([{ x: 4, y: 1, cost: 20 }])
    expect(reachableCombatCells(board, motion, 1, { ...rules, size: 4 }, 'walk')).toEqual([{ x: 4, y: 1, cost: 20 }])
  })

  it('uses the action for Rush, Jump, or moving while Dazed and charges the prone crawl rate', () => {
    const board = start()
    const prone = { ...rules, footing: 'prone' } as const
    expect(reachableCombatCells(board, undefined, 1, prone, 'walk')).toContainEqual({ x: 1, y: 1, cost: 10 })
    expect(combatStep(board, undefined, { ...step, rules: prone })).toBeUndefined()
    expect(combatStep(board, undefined, { ...step, rules: { ...rules, weary: true } })).toBeUndefined()
    const rush = combatStep(board, undefined, step)!
    expect(rush.board.acted?.heroIds).toEqual([1])
    expect(movementAllowance(rush.board, rush.movement, 1, rules).remaining).toBe(40)
    expect(combatStep(rush.board, rush.movement, step)).toBeUndefined()
    const motion = combatTerrain(board, undefined, { x: 1, y: 1 }, 'difficult')
    const jump = combatStep(board, motion, { ...step, to: { x: 2, y: 1 }, mode: 'jump' })!
    expect(jump.board.acted?.heroIds).toEqual([1])
    expect(movementAllowance(jump.board, jump.movement, 1, rules).remaining).toBe(10)
    const wall = combatTerrain(board, motion, { x: 1, y: 1 }, 'wall')
    expect(combatStep(board, wall, { ...step, to: { x: 2, y: 1 }, mode: 'jump' })).toBeUndefined()
    const dazed = { ...rules, footing: 'dazed' } as const
    const moved = combatStep(board, undefined, { ...step, rules: dazed, to: { x: 1, y: 1 }, mode: 'walk' })!
    expect(moved.board.acted?.heroIds).toEqual([1])
    expect(movementAllowance(moved.board, moved.movement, 1, dazed)).toMatchObject({ remaining: 15, walk: true, actionToMove: false })
    expect(movementAllowance(moved.board, undefined, 1, dazed).walk).toBe(false)
  })
})
