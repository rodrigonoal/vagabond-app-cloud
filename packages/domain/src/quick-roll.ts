export const quickDiceFaces = [4, 6, 8, 10, 12, 20, 66] as const
export type QuickDiceFace = typeof quickDiceFaces[number]
export type QuickDieConfig = { sides: QuickDiceFace; count: number; explosion?: { from: number; to: number } }

export const quickDiceCountLimit = 20
export const quickDiceExplosionLimit = 20

export function rollQuickDice(pool: readonly QuickDieConfig[], readFace = (sides: number) => Math.floor(Math.random() * sides) + 1) {
  let capped = false
  const groups = pool.map(({ sides, count, explosion }) => {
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
    return { sides, dice }
  })
  return { groups, capped }
}

export type QuickDiceResult = ReturnType<typeof rollQuickDice>
