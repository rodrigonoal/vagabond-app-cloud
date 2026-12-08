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
export type RewardSubmission = { hero: string; kind: RewardKind; keys: string[]; alreadyRecorded: boolean }

export function outstandingRewards(campaign: CampaignRecord, state: SoloState, hero: string, kind: RewardKind,
  receipts: ReadonlySet<string>): RewardEntry[] {
  const contracts = state.missions.flatMap(mission => {
    const loot: RewardEntry[] = mission.kind === 'dragon' && kind === 'silver' ? (mission.loot ?? []).flatMap((wave, index) => {
      if (wave.pickup) return []
      const amount = dragonTreasure(wave.draws).silver
      const key = 'silver:' + (campaign.origin ?? campaign.id) + ':' + mission.id + '-loot-' + (index + 1)
      return amount && wave.party.includes(hero) && !receipts.has(key)
        ? [{ key, amount, title: ['Espólios dos dragões', 'Dragon spoils'], place: locationFor(state, wave.site)?.name }] : []
    }) : []
    if (mission.status !== 'succeeded' || !mission.rewardParty?.includes(hero)) return loot
    const amount = kind === 'xp' ? mission.rewardXp : mission.paidSilver
    const key = kind + ':' + (mission.rewardId ?? (campaign.origin ?? campaign.id) + ':' + mission.id)
    if (!amount || receipts.has(key)) return loot
    return [...loot, { key, amount, title: missionTitle(mission), place: mission.rewardPlace ?? locationFor(state, mission.kind ? mission.issuer : state.geographicHome)?.name }]
  })
  if (kind === 'silver') return contracts
  const sessions = (state.sessionAwards ?? []).flatMap<RewardEntry>(award => {
    const key = 'xp:session-' + award.key
    return award.answers.length && award.party.includes(hero) && !receipts.has(key)
      ? [{ key, amount: award.answers.length, title: ['Sessão ' + award.session, 'Session ' + award.session], place: award.place }] : []
  })
  return [...contracts, ...sessions]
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
