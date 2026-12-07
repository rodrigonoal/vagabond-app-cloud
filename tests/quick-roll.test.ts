import { describe, expect, it } from 'vitest'
import { quickDiceExplosionLimit, rollQuickDice } from '@vagabond/domain/quick-roll'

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
})
