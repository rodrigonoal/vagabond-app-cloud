import type { QuickDiceResult } from '@vagabond/domain/quick-roll'

export type Die = Readonly<{ sides: number; value: number }>
export const capacity = 6

// Flatten a receipt without drawing a face or mutating the authoritative groups.
export function orderedDice(result: QuickDiceResult) {
  const values: { label: string; value: string }[] = []
  const dice: Die[] = []
  for (const group of result.groups) {
    group.dice.forEach((chain, i) => {
      const sides = group.sides
      values.push({ label: (group.countdown ? 'Cd' : 'd') + sides, value: chain.join(sides === 66 ? '' : ' → ') })
      for (const value of chain) dice.push({ sides: sides === 66 ? 6 : sides, value })
      if (group.edge) {
        values.push({ label: group.edge.kind === 'favor' ? '+d6' : '−d6', value: String(group.edge.faces[i]) })
        dice.push({ sides: 6, value: group.edge.faces[i] })
      }
    })
  }
  return { values, dice }
}
