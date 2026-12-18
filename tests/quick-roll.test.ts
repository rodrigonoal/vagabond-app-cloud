import { describe, expect, it } from 'vitest'
import { attackDicePool, contextualDamageTotal, edgedTotal, quickDiceExplosionLimit, rollQuickDice, spellDamageDicePool, structuredAttackPool } from '@vagabond/domain/quick-roll'
import { beastAttackDamage, parseBeastAttack } from '../apps/web/src/sheet/beast-display'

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

  it.each([6, 8])('Magia Explosiva só explode no 1 em cada d%i', (sides) => {
    const pool = spellDamageDicePool({ sides, count: 2, bonus: 2, explodesOnOne: true })
    const faces = [1, 1, sides, 2]
    const result = rollQuickDice(pool, () => faces.shift()!)
    expect(result.groups[0].dice).toEqual([[1, 1, sides], [2]])
    expect(contextualDamageTotal(result)).toBe(sides + 6)
    expect(spellDamageDicePool({ sides, explodesOnOne: false })[0].explosion).toBeUndefined()
  })

  it.each([[6, 5], [8, 7]])('respeita o intervalo de Campeão em d%i', (die, explosionFrom) => {
    const pool = structuredAttackPool({ base: die, die: true, explosionFrom, bonus: 2, bonusPerDie: 1 })
    const faces = [explosionFrom, die, 1, 18]
    const result = rollQuickDice(pool, () => faces.shift()!)
    expect(result.groups[0].dice).toEqual([[explosionFrom, die, 1]])
    expect(contextualDamageTotal(result)).toBe(explosionFrom + die + 1 + 3 + 2)
    expect(result.groups[1].dice).toEqual([[18]])
  })

  it('preserva modificadores e intervalos próprios para grupos de dano com o mesmo dado', () => {
    const pool = structuredAttackPool({ base: 6, die: true, explosionFrom: 5 }, {
      extra: [{ base: 6, die: true, count: 2, exploding: true, bonus: 1 }],
    })
    const faces = [5, 2, 5, 6, 3, 12]
    const result = rollQuickDice(pool, () => faces.shift()!)
    expect(result.groups.map(({ dice }) => dice)).toEqual([[[5, 2]], [[5], [6, 3]], [[12]]])
    expect(contextualDamageTotal(result)).toBe(22)
    expect(contextualDamageTotal(rollQuickDice(structuredAttackPool({ base: 3, die: false, bonus: 2 }, { check: false })))).toBe(5)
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

  it('rola só o dano principal de um ataque de fera, sem dados de efeitos adicionais', () => {
    const rule = 'Ataque corpo a corpo · 4 (d8). Faça uma Resistência de Fortitude contra Enjoado ou sofra mais 4 (d8) e fique Enjoado (Cd8, Paralisado).'
    expect(attackDicePool(beastAttackDamage(rule))).toEqual([{ sides: 8, count: 1 }, { sides: 20, count: 1 }])
    expect(beastAttackDamage('Melee Attack · 9 (2d8) and pass [Endure] or become Sickened (Cd6, damage every minute).')).toBe('2d8')
    expect(beastAttackDamage('Ataque corpo a corpo · 1 e Enjoado (Cd6 dias).')).toBe('')
    expect(attackDicePool(beastAttackDamage('Ataque corpo a corpo · 1 (d3)'))).toEqual([{ sides: 3, count: 1 }, { sides: 20, count: 1 }])
  })

  it('separa dano, qualificadores e efeito das ações de fera', () => {
    expect(parseBeastAttack('Ataque corpo a corpo · 1. Faça uma Resistência de Fortitude ou fique Enjoado (Cd6 dias).')).toEqual({
      ranged: false, qualifiers: [], damage: '1', effect: 'Faça uma Resistência de Fortitude ou fique Enjoado (Cd6 dias).' })
    expect(parseBeastAttack('Melee Attack, Near · 2 (d4) and pass [Endure] or become Sickened.')).toMatchObject({
      qualifiers: ['Near'], damage: 'd4', effect: 'Pass [Endure] or become Sickened.' })
    expect(parseBeastAttack('Ataque corpo a corpo · 7 (2d6)')).toMatchObject({ damage: '2d6', effect: '' })
    expect(parseBeastAttack('Ataque corpo a corpo · Faça uma Resistência de Fortitude.')).toMatchObject({ damage: undefined })
    expect(parseBeastAttack('Uiva e assusta.')).toBeNull()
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
