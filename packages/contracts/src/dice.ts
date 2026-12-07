import type { QuickDiceResult, QuickDieConfig } from '@vagabond/domain/quick-roll'

export const diceRetentionMs = 24 * 60 * 60 * 1000

export type DiceRollRequest = { pool: QuickDieConfig[]; heroId?: string }
export type DiceRollReceipt = { result: QuickDiceResult; createdAt: string }
export type DiceRollCursor = { createdAt: string; id: string; userId: string }
export type DiceRollEntry = DiceRollReceipt & DiceRollCursor & {
  username: string
  heroId: string | null
  heroName: string | null
}
export type DiceRollFilterOption = { id: string; name: string }
export type DiceRollPage = {
  entries: DiceRollEntry[]
  players: DiceRollFilterOption[]
  heroes: DiceRollFilterOption[]
  asOf: string
  next: DiceRollCursor | null
}
