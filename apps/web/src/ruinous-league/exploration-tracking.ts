import { gmImmobile } from '@vagabond/domain/gm-movement'
import { edgedTotal } from '@vagabond/domain/quick-roll'
import type { QuickDiceResult } from '@vagabond/domain/quick-roll'
import { currentResources, sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import { changeCombatLuck, checkAccomplishment, rollCombatCheck } from './combat-dice'
import type { CombatRollChoice } from './combat-dice'
import { markExpedition } from './expedition-xp'
import { advanceExplorationScene } from './exploration-clock'
import type { Exploration } from './exploration'
import { leagueFrontier } from './exploration-rooms'
import type { PartyHero, PartySave } from './party-save'
import { roadCheckData } from './road-rules'

export type TrackingCheck = { hero: number; check?: QuickDiceResult }
export type TrackCommand = { kind: 'track-start'; hero: number } | { kind: 'track-cancel' }
  | { kind: 'track-roll'; choice: CombatRollChoice } | { kind: 'track-confirm'; takeLuck?: true }

export function canFollowTracks(exploration: Exploration) {
  const room = exploration.rooms.find(({ id }) => id === exploration.current)
  if (room?.tokens.some(({ id, publication }) => publication?.visible !== false && leagueFrontier(exploration, id))) return true
  return exploration.passages.some((pair) => {
    const here = pair.findIndex(({ room }) => room === exploration.current)
    return here !== -1 && !exploration.visited.includes(pair[1 - here].room)
      && room?.tokens.some(({ id, publication }) => id === pair[here].door && publication?.visible !== false)
  })
}

export function trackingProfile(hero: PartyHero | undefined) {
  if (!hero || hero.fallen) return
  const { sheet, difficulty, favor, hinder } = roadCheckData(hero, 'survival')
  const { hp, luck } = currentResources(sheet, hero.choices.tracking)
  const { active } = sheetConditionEffects(sheet, hero.choices.tracking)
  if (!hp || difficulty == null || gmImmobile([...active])) return
  return { difficulty, edge: Number(favor) - Number(hinder), luck: luck ?? 0 }
}

export function advanceExplorationTracking(party: PartySave, command: TrackCommand): PartySave | undefined {
  const { exploration } = party
  if (!exploration || exploration.outside || exploration.collapse || exploration.check || exploration.trap
    || party.battle || party.road?.pending || exploration.tracks === 'found' || !canFollowTracks(exploration)) return
  const pending = exploration.tracking
  const hero = party.heroes.find(({ id }) => id === (command.kind === 'track-start' ? command.hero : pending?.hero))
  const profile = trackingProfile(hero)
  if (!hero || !profile) return
  if (command.kind === 'track-start') {
    return !pending ? { ...party, exploration: { ...exploration, tracks: undefined, tracking: { hero: hero.id } } } : undefined
  }
  if (!pending) return
  if (command.kind === 'track-cancel') {
    return !pending.check ? { ...party, exploration: { ...exploration, tracking: undefined } } : undefined
  }
  if (command.kind === 'track-roll') {
    const rolled = rollCombatCheck(hero, exploration.random, pending.check, profile.edge, command.choice)
    return rolled && { ...party, heroes: party.heroes.map((entry) => entry === hero ? rolled.hero : entry),
      exploration: { ...exploration, random: rolled.random, tracking: { ...pending, check: rolled.check } } }
  }
  const group = pending.check?.groups[0]
  if (!group || command.takeLuck && group.dice[0][0] !== 20) return
  const updatedHero = command.takeLuck ? changeCombatLuck(hero, 1) : hero
  if (!updatedHero) return
  const passed = group.dice[0][0] === 20 || edgedTotal(group.dice[0], group.edge, 0) >= profile.difficulty
  const result = advanceExplorationScene({ ...party, heroes: party.heroes.map((entry) => entry === hero ? updatedHero : entry),
    exploration: { ...exploration, tracking: undefined, tracks: passed ? 'found' : 'missed', scenes: exploration.scenes + 1 } }, 1)
  const mark = checkAccomplishment(pending.check, passed)
  return mark ? markExpedition(result, mark) : result
}
