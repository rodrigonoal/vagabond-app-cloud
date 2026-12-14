import { confirmAdvance } from '@vagabond/domain/advance'
import type { Decisions } from '@vagabond/domain/choices'
import { initialProgress, xpToAdvance } from '@vagabond/domain/progress'
import type { LevelChoices } from '@vagabond/domain/progress'

export const leagueMaxLevel = 4

export function withLeagueProgress(choices: Decisions): Decisions {
  if (choices.progress?.method === 'normal' && choices.progress.targetXp === undefined) return choices
  const { targetXp: _, ...progress } = choices.progress ?? initialProgress
  return { ...choices, progress: { ...progress, method: 'normal' } }
}

export function leagueAdvancement(choices: Decisions) {
  const progress = withLeagueProgress(choices).progress!
  const { xp } = progress
  const level = (progress.advances?.length ?? 0) + 2
  const cost = level <= leagueMaxLevel ? xpToAdvance('normal', level) : null
  return { xp, level, cost, available: cost !== null && xp >= cost }
}

export function advanceLeagueHero(choices: Decisions, selected: LevelChoices): Decisions {
  const advance = leagueAdvancement(choices)
  if (!advance.available) return choices
  const prepared = withLeagueProgress(choices)
  const updated = confirmAdvance(prepared, advance.level, selected)
  return updated === prepared ? choices : updated
}
