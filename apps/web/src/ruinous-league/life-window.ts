import type { PartyHero } from './party-save'

type FallWindow = { phase: string; encounter: { time: { round: number } }; fallAfterTurn?: Record<number, number> }

const lastCompletedHeroTurn = ({ phase, encounter }: FallWindow) => encounter.time.round - Number(phase !== 'enemies')

export function leagueRecentDeaths(state: FallWindow, heroes: readonly PartyHero[]) {
  const last = lastCompletedHeroTurn(state)
  return heroes.filter(({ id, fallen }) => fallen && (state.fallAfterTurn?.[id] ?? -1) >= last).map(({ id }) => id)
}

export function recordLeagueFalls(state: FallWindow, prior: readonly PartyHero[], heroes: readonly PartyHero[]) {
  const epoch = lastCompletedHeroTurn(state)
  const fell = new Set(prior.filter(({ fallen }) => fallen).map(({ id }) => id))
  const records = heroes.flatMap(({ id, fallen }) => {
    const timestamp = fell.has(id) ? state.fallAfterTurn?.[id] : epoch
    return fallen && timestamp !== undefined ? [[id, timestamp]] as const : []
  })
  return records.length ? Object.fromEntries(records) : undefined
}
