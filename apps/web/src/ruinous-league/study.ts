import { spendStudiedDie } from '@vagabond/domain/sheet-tracking'
import type { PartyHero } from './party-save'

// The sheet owns the total. League additionally tracks expiration in acquisition order.
// Imported counters may not have timed batches until the next Shift.
export function spendLeagueStudy(hero: PartyHero): PartyHero | undefined {
  const tracking = spendStudiedDie(hero.choices.tracking)
  if (!tracking) return
  const [first, ...later] = hero.studied ?? []
  if (hero.studied && !first) return
  const studied = first && (first.count === 1 ? later : [{ ...first, count: first.count - 1 }, ...later])
  return { ...hero, studied, choices: { ...hero.choices, tracking } }
}
