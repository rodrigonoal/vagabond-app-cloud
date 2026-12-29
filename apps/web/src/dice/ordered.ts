import { contextualDamageTotal, edgedTotal, type QuickDiceResult } from '@vagabond/domain/quick-roll'

export type Die = Readonly<{ sides: number; value: number }>
export const capacity = 6

// Flatten a receipt without drawing a face or mutating the authoritative groups.
export function orderedDice(result: QuickDiceResult) {
  const values: { label: string; value: string }[] = []
  const dice: Die[] = []
  for (const group of result.groups) {
    group.dice.forEach((chain, i) => {
      const sides = group.sides
      const value = sides === 66 ? chain.join('') :
        chain.length > 1 && !group.damage && !group.edge ? chain.join(' + ') + ' = ' + edgedTotal(chain, undefined, i) :
          chain.join(' → ')
      values.push({ label: (group.countdown ? 'Cd' : 'd') + sides, value })
      for (const value of chain) dice.push({ sides: sides === 66 ? 6 : sides, value })
      if (group.edge) {
        values.push({ label: group.edge.kind === 'favor' ? '+d6' : '−d6', value: String(group.edge.faces[i]) })
        dice.push({ sides: 6, value: group.edge.faces[i] })
      }
    })
  }
  return { values, dice }
}

type Sum = { kind: 'check' | 'damage' | 'healing'; expression: string; total: number }

function expression(terms: number[]) {
  return terms.map((n, i) => (n < 0 ? '− ' : i ? '+ ' : '') + Math.abs(n)).join(' ')
}

// Keep the physical dice in receipt order. Only related dice share a total.
export function diceSums(result: QuickDiceResult) {
  const sums: Sum[] = []
  const damageTerms: number[] = []
  for (const { dice, edge, damage } of result.groups) {
    if (edge) dice.forEach((chain, index) => {
      const face = edge.faces[index]
      if (face === undefined) return
      sums.push({
        kind: 'check',
        expression: expression([...chain, edge.kind === 'favor' ? face : -face]),
        total: edgedTotal(chain, edge, index),
      })
    })
    if (damage) {
      const faces = dice.flat()
      damageTerms.push(...faces)
      if (damage.perDie && faces.length) damageTerms.push(damage.perDie * faces.length)
      if (damage.fixed) damageTerms.push(damage.fixed)
    }
  }
  if (damageTerms.length > 1) {
    sums.push({
      kind: result.groups.some(group => group.damage?.healing) ? 'healing' : 'damage',
      expression: expression(damageTerms),
      total: contextualDamageTotal(result)!,
    })
  }
  return sums
}
