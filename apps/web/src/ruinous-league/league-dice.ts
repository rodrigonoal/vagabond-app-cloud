import { rollQuickDice } from '@vagabond/domain/quick-roll'
import type { QuickDieConfig } from '@vagabond/domain/quick-roll'

export function leagueDice(seed: number) {
  let state = (seed >>> 0) || 1
  return {
    get state() { return state },
    roll(pool: readonly QuickDieConfig[]) {
      return rollQuickDice(pool, (size) => {
        const limit = 0xffff_ffff - 0xffff_ffff % size
        do {
          state ^= state << 13
          state ^= state >>> 17
          state = (state ^ state << 5) >>> 0
        } while (state > limit)
        return Math.floor((state - 1) / (limit / size)) + 1
      })
    },
  }
}
