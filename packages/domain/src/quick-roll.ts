export const quickDiceFaces = [3, 4, 6, 8, 10, 12, 20, 66] as const
export type QuickDiceFace = typeof quickDiceFaces[number]
/** Favor adds a d6 to each d20 Check and Hinder subtracts one; only a d20 can carry it. */
export type QuickDiceEdge = 'favor' | 'hinder'
export type QuickDieConfig = {
  sides: QuickDiceFace; count: number; explosion?: { from: number; to: number }; edge?: QuickDiceEdge
}

export const quickDiceCountLimit = 20
export const quickDiceExplosionLimit = 20

export function rollQuickDice(pool: readonly QuickDieConfig[], readFace = (sides: number) => Math.floor(Math.random() * sides) + 1) {
  let capped = false
  const groups = pool.map(({ sides, count, explosion, edge }) => {
    const dice = Array.from({ length: count }, () => {
      if (sides === 66) return [readFace(6), readFace(6)]
      const chain = [readFace(sides)]
      while (explosion && chain[chain.length - 1] >= explosion.from && chain[chain.length - 1] <= explosion.to) {
        if (chain.length > quickDiceExplosionLimit) {
          capped = true
          break
        }
        chain.push(readFace(sides))
      }
      return chain
    })
    return sides === 20 && edge ? { sides, dice, edge: { kind: edge, faces: dice.map(() => readFace(6)) } } : { sides, dice }
  })
  return { groups, capped }
}

export type QuickDiceResult = {
  groups: { sides: QuickDiceFace; dice: number[][]; edge?: { kind: QuickDiceEdge; faces: number[] } }[]
  capped: boolean
}

/** A d20 Check total: the d20 (with any explosions) plus or minus its Favor/Hinder d6. */
export function edgedTotal(chain: readonly number[], edge: { kind: QuickDiceEdge; faces: readonly number[] } | undefined, index: number) {
  const base = chain.reduce((sum, face) => sum + face, 0)
  const face = edge?.faces[index]
  return face === undefined ? base : base + (edge!.kind === 'favor' ? face : -face)
}

/**
 * Prefills an attack: the d20 Check plus every damage die written in the damage text ("d8", "2d6!").
 * Favor is applied to the d20 itself; extra dice (for example Sneak Attack) join the damage.
 * The roller groups dice by face, so equal faces are summed into one group.
 */
export function attackDicePool(damage: string, { favor = false, extra = [] }: {
  favor?: boolean; extra?: readonly { sides: QuickDiceFace; count: number; explodes?: boolean }[]
} = {}): QuickDieConfig[] {
  const dice = new Map<QuickDiceFace, QuickDieConfig>([[20, { sides: 20, count: 1, ...(favor ? { edge: 'favor' as const } : {}) }]])
  const add = (sides: QuickDiceFace, count: number, explodes = false) => {
    const current = dice.get(sides)
    dice.set(sides, {
      sides, count: Math.min(quickDiceCountLimit, (current?.count ?? 0) + count),
      ...(explodes || current?.explosion ? { explosion: { from: sides, to: sides } } : {}),
    })
  }
  for (const [, count, sides, bang] of damage.matchAll(/(\d*)d(\d+)(!?)/g)) {
    const face = quickDiceFaces.find((face) => face === Number(sides) && face !== 66)
    if (face) add(face, Number(count || 1), bang === '!')
  }
  for (const { sides, count, explodes } of extra) add(sides, count, explodes)
  return quickDiceFaces.flatMap((face) => dice.get(face) ?? [])
}
