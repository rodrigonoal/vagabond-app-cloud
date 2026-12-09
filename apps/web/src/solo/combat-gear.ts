import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions, Hand } from '@vagabond/domain/choices'
import { equipInHand, handChoices, handIds, handLoadout } from '@vagabond/domain/gear-actions'

export type HandChange = { hand: Hand; choice: string }
export type GearSwap = {
  type: 'gearSwap'; key: string; actor: number; actorName: string; round: number
  cost: 'action' | 'move'; changes: HandChange[]; releaseGrip?: true
}

export function isHandChange(value: unknown): value is HandChange {
  if (!value || typeof value !== 'object') return false
  const { hand, choice } = value as Partial<HandChange>
  return handIds.some(id => id === hand) && typeof choice === 'string' && choice.length <= 135
}

export function gearSwapDraft(choices: Decisions, changes: readonly HandChange[]) {
  let updated = choices
  for (const { hand, choice } of changes) {
    const { gear } = deriveCharacter(updated)
    const loadout = handLoadout(updated, gear)
    const next = choice ? handChoices(gear, loadout, hand).find(item => item.id === choice) : undefined
    if (choice && !next) return
    updated = { ...updated, ...equipInHand(loadout, hand, next) }
  }
  return updated
}

export function gearChanged(before: Decisions, after: Decisions) {
  const start = handLoadout(before, deriveCharacter(before).gear)
  const end = handLoadout(after, deriveCharacter(after).gear)
  return handIds.some(hand => start[hand]?.id !== end[hand]?.id)
}
