import { gmImmobile } from '@vagabond/domain/gm-movement'
import { edgedTotal } from '@vagabond/domain/quick-roll'
import type { QuickDiceResult } from '@vagabond/domain/quick-roll'
import { currentResources, sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import { awardCritical, checkAccomplishment, rollCombatCheck } from './combat-dice'
import type { CombatRollChoice } from './combat-dice'
import { markExpedition } from './expedition-xp'
import { advanceExplorationScene } from './exploration-clock'
import type { Exploration } from './exploration'
import { leagueFrontier } from './exploration-rooms'
import type { PartyHero, PartySave } from './party-save'
import { roadCheckData } from './road-rules'
import { leagueDice } from './league-dice'
import { leagueSavedMark } from './hero-features'
import { linkedToken } from '@vagabond/domain/gm-table'
import { gmTokenSide } from '@vagabond/domain/gm-size'

export type TrackingCheck = { hero: number; check?: QuickDiceResult; markedRoom?: number; markedDice?: [number, number] }
export type TrackCommand = { kind: 'track-start'; hero: number } | { kind: 'track-cancel' }
  | { kind: 'track-roll'; choice: CombatRollChoice } | { kind: 'track-confirm'; takeLuck?: true }

export function markedTrackingRoom(exploration: Exploration, hero?: PartyHero) {
  const mark = hero && leagueSavedMark(hero)
  if (!mark || mark.day !== (exploration.cycle?.day ?? 0)) return
  const room = exploration.rooms.find(({ id }) => id === mark.room)
  const enemy = room?.enemies.find(({ id, hp }) => id === mark.enemy && hp > 0)
  const token = room && enemy && linkedToken(room, { type: 'creature', id: enemy.id })
  const current = exploration.rooms.find(({ id }) => id === exploration.current)
  if (!token || gmTokenSide(token) !== 'opposition' || !current) return
  return exploration.passages.some((pair) => pair.some(({ room }) => room === mark.room)
    && pair.some(({ room, door }) => room === current.id && current.tokens.some(({ id, publication }) => id === door && publication?.visible !== false)))
    ? mark.room : undefined
}

export function canFollowTracks(exploration: Exploration, hero?: PartyHero) {
  if (markedTrackingRoom(exploration, hero)) return true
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

export function trackingSuccess(check: QuickDiceResult, difficulty: number) {
  const group = check.groups[0]
  return group.dice[0][0] === 20 || edgedTotal(group.dice[0], group.edge, 0) >= difficulty
}

export function advanceExplorationTracking(party: PartySave, command: TrackCommand): PartySave | undefined {
  const { exploration } = party
  if (!exploration || exploration.outside || exploration.collapse || exploration.check || exploration.trap
    || party.battle || party.road?.pending || exploration.tracks === 'found') return
  const pending = exploration.tracking
  const hero = party.heroes.find(({ id }) => id === (command.kind === 'track-start' ? command.hero : pending?.hero))
  const profile = trackingProfile(hero)
  if (!hero || !profile || !canFollowTracks(exploration, hero)) return
  if (command.kind === 'track-start') {
    return !pending ? { ...party, exploration: { ...exploration, tracks: undefined,
      tracking: { hero: hero.id, markedRoom: markedTrackingRoom(exploration, hero) } } } : undefined
  }
  if (!pending) return
  if (command.kind === 'track-cancel') {
    return !pending.check ? { ...party, exploration: { ...exploration, tracking: undefined } } : undefined
  }
  if (command.kind === 'track-roll') {
    const rolled = rollCombatCheck(hero, exploration.random, pending.check, profile.edge, command.choice)
    if (!rolled) return
    let markedDice = pending.markedDice
    let random = rolled.random
    if (pending.markedRoom && command.choice !== 'reroll-d6') {
      const dice = leagueDice(random)
      const other = markedDice ? Math.min(...markedDice) : dice.roll([{ sides: 20, count: 1 }]).groups[0].dice[0][0]
      markedDice = [rolled.check.groups[0].dice[0][0], other]
      rolled.check.groups[0].dice[0] = [Math.max(...markedDice)]
      random = dice.state
    }
    return { ...party, heroes: party.heroes.map((entry) => entry === hero ? rolled.hero : entry),
      exploration: { ...exploration, random, tracking: { ...pending, check: rolled.check, markedDice } } }
  }
  const group = pending.check?.groups[0]
  if (!group || command.takeLuck && group.dice[0][0] !== 20) return
  const updatedHero = awardCritical(hero, group.dice[0][0] === 20, command.takeLuck)
  if (!updatedHero) return
  const passed = trackingSuccess(pending.check!, profile.difficulty)
  const result = advanceExplorationScene({ ...party, heroes: party.heroes.map((entry) => entry === hero ? updatedHero : entry),
    exploration: { ...exploration, tracking: undefined, tracks: passed ? 'found' : 'missed',
      tracksRoom: passed ? pending.markedRoom : undefined, scenes: exploration.scenes + 1 } }, 1, 'track')
  const mark = checkAccomplishment(pending.check, passed)
  return mark ? markExpedition(result, mark) : result
}
