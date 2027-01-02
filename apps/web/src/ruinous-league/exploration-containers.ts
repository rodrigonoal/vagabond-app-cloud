import type { Purchase } from '@vagabond/domain/choices'
import { gmEncounterCreatureById } from '@vagabond/rulebook/gm-creatures'
import { purchasePrice } from '@vagabond/domain/gear'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import { recoverCopies, validRecoveredCopies, type RecoveredCopy } from './recovered-gear'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { advanceExplorationScene } from './exploration-clock'
import type { LeagueBattle } from './combat-round'
import { recordExpeditionTreasure } from './expedition-xp'
import type { PartySave } from './party-save'
import { trapCheckProfile, validExplorationHazard } from './exploration-traps'
import type { ExplorationHazard } from './exploration-traps'
import { explorationActorAt } from './exploration-access'
import { stockItemKey, validExpeditionStock, validUnresolvedTreasure } from './expedition-stock'

export type ExplorationContainer = { room: number; token: number; opened?: true; locked?: true; lastLock?: 'failed' | 'broken-pick';
  coins?: number; items: Purchase[]; unresolved?: string[]; trap?: ExplorationHazard; ambush?: string; searched?: true; disarmed?: true; sprung?: true; recovery?: true; shed?: true; preserved?: RecoveredCopy[] }
export type ContainerCommand = { kind: 'container-open'; hero: number; token: number }
  | { kind: 'container-search'; hero: number; token: number }
  | { kind: 'container-coins'; hero: number; token: number }
  | { kind: 'container-item'; hero: number; token: number; item: string; quantity: number; index?: number }

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const integer = (value: unknown, min: number): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= min
export function validContainerContents(value: unknown): value is Pick<ExplorationContainer, 'coins' | 'items' | 'trap' | 'ambush' | 'unresolved'> {
  if (!isRecord(value) || !validExpeditionStock(value.items)
    || value.coins !== undefined && !integer(value.coins, 0)
    || value.trap !== undefined && !validExplorationHazard(value.trap)
    || value.unresolved !== undefined && !validUnresolvedTreasure(value.unresolved)) return false
  if (value.ambush === undefined) return true
  const enemy = typeof value.ambush === 'string' && gmEncounterCreatureById.get(value.ambush)
  return !!enemy && enemy.hp !== null && !value.items.length && value.coins === undefined && value.trap === undefined && value.unresolved === undefined
}

export function validExplorationContainers(value: unknown, rooms: readonly GmEncounter[]): value is ExplorationContainer[] {
  if (!Array.isArray(value)) return false
  const unique = new Set<string>()
  return value.every((container) => {
    if (!isRecord(container) || !integer(container.room, 1) || !integer(container.token, 1)
      || container.opened !== undefined && container.opened !== true
      || container.shed !== undefined && (container.shed !== true || !container.recovery)
      || container.recovery !== undefined && (container.recovery !== true || container.opened !== true || container.coins !== undefined)
      || container.searched !== undefined && container.searched !== true
      || container.disarmed !== undefined && (container.disarmed !== true || container.searched !== true || container.trap !== undefined)
      || container.sprung !== undefined && (container.sprung !== true || container.searched !== true
        || container.trap !== undefined || container.disarmed === true)
      || container.locked !== undefined && (container.locked !== true || container.opened === true)
      || container.lastLock !== undefined && (container.locked !== true || container.lastLock !== 'failed' && container.lastLock !== 'broken-pick')
      || (container.trap !== undefined || container.ambush !== undefined) && container.opened === true) return false
    const { room: roomId, token: tokenId } = container
    const { shed, preserved } = container
    if (!validContainerContents(container) || preserved !== undefined && (!shed || !validRecoveredCopies(preserved, container.items))) return false
    const key = `${roomId}:${tokenId}`
    if (unique.has(key)) return false
    unique.add(key)
    return rooms.some((room) => room.id === roomId && room.tokens.some(({ id, kind, door }) =>
      id === tokenId && kind === 'object' && !door))
  })
}

export function explorationContainer(party: PartySave, token: number) {
  return party.exploration?.containers?.find(({ room, token: id }) => room === party.exploration?.current && id === token)
}

export function containerLockBoard(board: LeagueBattle, container: ExplorationContainer): LeagueBattle {
  const encounter = { ...board.encounter, tokens: board.encounter.tokens.map((marker) =>
    marker.id === container.token ? { ...marker, door: 'locked' as const } : marker) }
  return { ...board, encounter, lastDoor: undefined }
}

export function containerRecipient(party: PartySave, token: number, id: number) {
  const examiner = explorationActorAt(party, token, id)
  if (examiner && examiner.sheet.gear.hands < 2 && !examiner.hero.choices.tracking?.wildShape) return examiner
}

export function advanceExplorationContainer(party: PartySave, command: ContainerCommand): PartySave | undefined {
  const exploration = party.exploration
  const container = explorationContainer(party, command.token)
  if (!exploration || !container) return
  if (command.kind === 'container-search') {
    if (container.opened || container.searched || !explorationActorAt(party, command.token, command.hero)) return
    const containers = exploration.containers?.map((entry) => entry === container ? { ...entry, searched: true as const } : entry)
    return advanceExplorationScene({ ...party, exploration: { ...exploration, containers, scenes: exploration.scenes + 1 } }, 1, 'container')
  }
  const recipient = containerRecipient(party, command.token, command.hero)
  if (!recipient || container.locked) return
  const { hero, sheet } = recipient
  let choices = hero.choices
  let value = 0
  let updated: ExplorationContainer
  if (command.kind === 'container-open') {
    if (container.opened || container.ambush) return
    if (container.trap) {
      if (!trapCheckProfile(hero, container.trap)) return
      return { ...party, exploration: { ...exploration, trap: { token: container.token, hero: hero.id } } }
    }
    updated = { ...container, opened: true }
  } else {
    if (!container.opened) return
    if (command.kind === 'container-coins') {
      if (!container.coins) return
      value = container.coins
      const currency = currentResources(sheet, choices.tracking).currency + value
      if (!Number.isSafeInteger(currency)) return
      choices = { ...choices, tracking: { ...choices.tracking, currency } }
      updated = { ...container, coins: 0 }
    } else {
      const item = container.items.find((entry) => stockItemKey(entry) === command.item)
      if (!item || !integer(command.quantity, 1) || command.quantity > item.quantity) return
      if (command.index !== undefined) {
        const tracked = container.preserved?.filter(c => c.item === command.item).length ?? 0
        if (!tracked || !integer(command.index, -1) || command.index >= tracked ||
          command.quantity > (command.index < 0 ? item.quantity - tracked : 1)) return
      }
      const receipt = recoverCopies(choices, sheet, { ...item, quantity: command.quantity }, container.preserved, command.index)
      if (receipt.error) return
      value = (purchasePrice(item, choices.rulings) ?? 0) * command.quantity
      choices = { ...choices, ...receipt.patch }
      const left = item.quantity - command.quantity
      updated = { ...container, preserved: 'remaining' in receipt ? receipt.remaining : undefined, items: container.items.flatMap((entry) => entry !== item ? [entry] : left > 0 ? [{ ...item, quantity: left }] : []) }
    }
  }
  const heroes = choices === hero.choices ? party.heroes : party.heroes.map((entry) => entry.id === hero.id ? { ...hero, choices } : entry)
  return recordExpeditionTreasure({
    ...party, heroes,
    exploration: { ...exploration, containers: exploration.containers!.map((entry) => entry === container ? updated : entry) },
  }, container.recovery ? 0 : value)
}
