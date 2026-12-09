import { coin } from '@vagabond/domain/choices'
import type { Decisions } from '@vagabond/domain/choices'
import type { Character } from '@vagabond/domain/character'
import { advanceCost, initialProgress, recordProgress } from '@vagabond/domain/progress'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { dragonTreasure } from './dragon-occupation'
import { locationFor, missionTitle } from './engine'
import type { SoloState } from './engine'
import type { Text } from './catalog'
import type { CampaignRecord } from './library'

export type RewardKind = 'xp' | 'silver'
export type RewardEntry = { key: string; title: Text; place?: Text; amount: number }
type RewardPool = RewardEntry & { kind: RewardKind; party: string[] }
export type RewardShare = RewardEntry & { kind: RewardKind; hero: string }

const rewardKinds: RewardKind[] = ['silver', 'xp']

function rewardPools(campaign: CampaignRecord, state: SoloState): RewardPool[] {
  const origin = campaign.origin ?? campaign.id
  const contracts = state.missions.flatMap<RewardPool>(mission => {
    const loot = mission.kind === 'dragon' ? (mission.loot ?? []).flatMap<RewardPool>((wave, index) => {
      if (wave.pickup && !wave.rewardId) return []
      const amount = dragonTreasure(wave.draws).silver
      const key = 'silver:' + (wave.rewardId ?? origin + ':' + mission.id + '-loot-' + (index + 1))
      return amount ? [{ key, amount, kind: 'silver', party: wave.party,
        title: ['Espólios dos dragões', 'Dragon spoils'], place: locationFor(state, wave.site)?.name }] : []
    }) : []
    const party = mission.rewardParty
    if (mission.status !== 'succeeded' || !party?.length) return loot
    const title = missionTitle(mission)
    const place = mission.rewardPlace ?? locationFor(state, mission.kind ? mission.issuer : state.geographicHome)?.name
    return [...loot, ...rewardKinds.flatMap(kind => {
      const amount = kind === 'xp' ? mission.rewardXp : mission.paidSilver
      return amount ? [{ key: kind + ':' + (mission.rewardId ?? origin + ':' + mission.id), kind, party, amount, title, place }] : []
    })]
  })
  const sessions = (state.sessionAwards ?? []).flatMap<RewardPool>(award => award.answers.length && award.party.length
    ? [{ key: 'xp:session-' + award.key, kind: 'xp', party: award.party, amount: award.answers.length,
      title: ['Sessão ' + award.session, 'Session ' + award.session], place: award.place }] : [])
  const journalRewards = state.journal.flatMap<RewardPool>(entry => entry.rewardSilver && entry.effectKey
    ? [{ key: 'silver:' + entry.effectKey, kind: 'silver', ...entry.rewardSilver, title: entry.title, place: entry.place }] : [])
  const refunds = state.journal.flatMap<RewardPool>(entry => {
    const recovered = entry.returnedSilver
    return recovered?.shares.map(({ hero, silver }, index) => ({
      key: 'silver:' + recovered.key + '-refund-' + index, kind: 'silver', amount: silver, party: [hero],
      title: ['Pratas recuperadas', 'Recovered silver'], place: entry.place,
    })) ?? []
  })
  return [...contracts, ...journalRewards, ...refunds, ...sessions]
}

export function outstandingRewards(campaign: CampaignRecord, state: SoloState, hero: string, kind: RewardKind,
  receipts: ReadonlySet<string>): RewardEntry[] {
  return rewardPools(campaign, state)
    .filter(pool => pool.kind === kind && pool.party.includes(hero) && !receipts.has(pool.key))
    .map(({ key, title, place, amount }) => ({ key, title, place, amount }))
}

export function automaticRewardShares(campaign: CampaignRecord, state: SoloState, receipts: ReadonlySet<string>): RewardShare[] {
  return rewardPools(campaign, state).flatMap(({ key, title, place, kind, party, amount }) => {
    if (!party.length || receipts.has(key)) return []
    const minimum = Math.floor(amount / party.length)
    const remainder = amount % party.length
    const order = party.map((_, index) => index)
    // Keep the draw tied to the award and party order across reloads and imported sheet IDs.
    let seed = 2166136261
    for (const char of key) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619)
    for (let index = 0; index < remainder; index++) {
      seed = (seed + 0x6d2b79f5) | 0
      let value = Math.imul(seed ^ (seed >>> 15), seed | 1)
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
      const random = ((value ^ (value >>> 14)) >>> 0) / 4294967296
      const swap = index + Math.floor(random * (order.length - index))
      const previous = order[index]!
      order[index] = order[swap]!
      order[swap] = previous
    }
    const bonuses = new Set(order.slice(0, remainder))
    return party.flatMap((hero, index) => {
      const share = minimum + Number(bonuses.has(index))
      return share ? [{ key: kind + '-share' + key.slice(kind.length), title, place, kind, hero, amount: share }] : []
    })
  })
}

export function applyRewardShares(choices: Decisions, sheet: Character, shares: RewardShare[]) {
  const receipts = new Set(choices.tracking?.soloReceipts)
  let updated = choices
  for (const kind of rewardKinds) {
    const pending = shares.filter(share => share.kind === kind && !receipts.has(share.key))
    if (!pending.length) continue
    const credited = creditRewards(updated, sheet, kind, pending, pending.map(share => share.key), false)
    if (!credited) return
    updated = credited
  }
  return updated
}

export function campaignProgress(choices: Decisions) {
  return { ...initialProgress, ...choices.progress, method: choices.progress?.method ?? 'normal' as const }
}

export function campaignAdvanceRequirement(choices: Decisions, level: number) {
  const progress = campaignProgress(choices)
  return { allowed: advanceCost(progress, level) !== null, required: advanceCost({ ...progress, xp: Number.MAX_SAFE_INTEGER }, level), progress }
}

export function creditRewards(choices: Decisions, sheet: Character, kind: RewardKind, entries: RewardEntry[],
  keys: string[], alreadyRecorded: boolean) {
  const claimed = new Set(keys)
  const rewards = entries.filter(entry => claimed.has(entry.key))
  if (!claimed.size || claimed.size !== keys.length || rewards.length !== keys.length) return
  const receipts = [...(choices.tracking?.soloReceipts ?? []), ...rewards.map(entry => entry.key)]
  if (receipts.length > 2048 || new Set(receipts).size !== receipts.length) return
  const tracking = { ...choices.tracking, soloReceipts: receipts }
  if (alreadyRecorded) return { ...choices, tracking }
  const amount = rewards.reduce((sum, entry) => sum + entry.amount, 0)
  if (kind === 'xp') {
    const progress = choices.progress ?? initialProgress
    const total = progress.xp + amount
    if (!Number.isSafeInteger(total)) return
    return { ...choices, tracking, progress: recordProgress(progress, { type: 'xp', total }) }
  }
  const currency = currentResources(sheet, choices.tracking).currency + amount * coin.silver
  if (Number.isSafeInteger(currency)) return { ...choices, tracking: { ...tracking, currency } }
}
