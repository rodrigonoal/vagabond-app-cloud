import { describe, expect, it } from 'vitest'
import { attackDicePool, edgedTotal, quickDiceExplosionLimit, rollQuickDice } from '@vagabond/domain/quick-roll'

describe('rolador de dados da ficha e da Mesa', () => {
  it('mantém cada face e suas explosões na ordem em que saíram', () => {
    const draws = [5, 6, 2, 1, 16]
    const result = rollQuickDice([
      { sides: 6, count: 2, explosion: { from: 5, to: 6 } },
      { sides: 20, count: 1 },
    ], () => draws.shift()!)
    expect(result).toEqual({
      groups: [{ sides: 6, dice: [[5, 6, 2], [1]] }, { sides: 20, dice: [[16]] }],
      capped: false,
    })
  })

  it('preserva as 36 combinações equiprováveis de dezenas e unidades do d66', () => {
    const combinations = new Set<string>()
    for (let tens = 1; tens <= 6; tens++) for (let units = 1; units <= 6; units++) {
      const faces = [tens, units]
      const result = rollQuickDice([{ sides: 66, count: 1 }], (sides) => {
        expect(sides).toBe(6)
        return faces.shift()!
      })
      expect(result.groups[0].dice).toEqual([[tens, units]])
      combinations.add(result.groups[0].dice[0].join(''))
    }
    expect(combinations.size).toBe(36)
  })

  it('termina com indicação de limite quando todas as faces explodem', () => {
    const result = rollQuickDice([{ sides: 4, count: 1, explosion: { from: 1, to: 4 } }], () => 1)
    expect(result.groups[0].dice[0]).toHaveLength(quickDiceExplosionLimit + 1)
    expect(result.capped).toBe(true)
  })

  it('prepara o ataque com d20 e os dados de dano, somando Vantagem e Ataque Furtivo', () => {
    expect(attackDicePool('d8')).toEqual([{ sides: 8, count: 1 }, { sides: 20, count: 1 }])
    expect(attackDicePool('1')).toEqual([{ sides: 20, count: 1 }])
    expect(attackDicePool('2d6!')).toEqual([{ sides: 6, count: 2, explosion: { from: 6, to: 6 } }, { sides: 20, count: 1 }])
    expect(attackDicePool('d4', { favor: true, extra: [{ sides: 4, count: 2 }] })).toEqual([
      { sides: 4, count: 3 }, { sides: 20, count: 1, edge: 'favor' },
    ])
  })

  it('soma ou subtrai o d6 de Vantagem ou Desvantagem de cada d20', () => {
    const draws = [11, 4, 9, 5]
    const favored = rollQuickDice([{ sides: 20, count: 1, edge: 'favor' }], () => draws.shift()!)
    expect(favored.groups[0]).toEqual({ sides: 20, dice: [[11]], edge: { kind: 'favor', faces: [4] } })
    expect(edgedTotal(favored.groups[0].dice[0], favored.groups[0].edge, 0)).toBe(15)
    const hindered = rollQuickDice([{ sides: 20, count: 1, edge: 'hinder' }], () => draws.shift()!)
    expect(edgedTotal(hindered.groups[0].dice[0], hindered.groups[0].edge, 0)).toBe(4)
    expect(rollQuickDice([{ sides: 6, count: 1, edge: 'favor' }], () => 3).groups[0]).not.toHaveProperty('edge')
  })
})
