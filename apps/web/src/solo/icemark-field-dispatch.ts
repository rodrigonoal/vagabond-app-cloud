import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { planCustomInventoryChange } from '@vagabond/domain/sheet-inventory'
import { applyMerchantPayment } from './icemark-commerce'
import type { Text } from './catalog'
import type { SoloState } from './engine'
import { dwarvenCapital } from './icemark-missions'
import { icemarkOrigins } from './icemark-world'
import { dayMinutes } from './livestock'

// Icemark p. 281, T16 #30. The currently selectable campaign origins are all Dwarven (p. 67).
export const fieldDispatchName: Text = ['Bilhete ensanguentado', 'Bloodstained dispatch']
export const fieldDispatchReward = { silver: 20, reputation: 2 } as const
export const fieldDispatchDuration = 5 * dayMinutes

export type FieldDispatch = {
  key: string
  destination: string
  deadline: number
  arrivedAt?: number
  deliveredAt?: number
}

export type FieldDispatchCommand = { type: 'fieldDispatch'; action: 'take' | 'arrive' | 'deliver'; hero: string; key: string }

export function fieldDispatchCapital(home?: string) {
  return icemarkOrigins.some(origin => origin.id === home) ? dwarvenCapital : undefined
}

export function fieldDispatchAtCapital(state: SoloState, dispatch: FieldDispatch) {
  return state.current === dispatch.destination && !state.inside && !state.tunnel && !state.insideFountain && !state.tower?.inside
    && !state.travel && !state.travelCheck && !state.eventDue
}

export const fieldDispatchExpired = (dispatch: FieldDispatch, minute: number) =>
  dispatch.arrivedAt === undefined && dispatch.deliveredAt === undefined && minute > dispatch.deadline

const dispatchTag = (key: string) => 'Icemark T16 #30 · ' + key

export function carriesFieldDispatch(choices: Decisions | undefined, key: string) {
  return !!choices?.tracking?.customInventory?.some(item => item.carried > 0 && item.note === dispatchTag(key))
}

export function applyFieldDispatch(choices: Decisions, key: string, take: boolean, english: boolean) {
  const sheet = deriveCharacter(choices)
  const existing = sheet.gear.customItems.find(item => item.note === dispatchTag(key))
  if (take ? !!existing : !existing?.carried) return
  const updated = applyMerchantPayment(choices, { silver: take ? 0 : fieldDispatchReward.silver }, english)
  if (!updated) return
  const change = take ? { name: fieldDispatchName[english ? 1 : 0], note: dispatchTag(key), quantity: 1, carried: 1, slots: 0 }
    : { ...existing!, quantity: existing!.quantity - 1, carried: existing!.carried - 1 }
  const plan = planCustomInventoryChange(updated, sheet, change)
  if (!plan.error) return { ...updated, ...plan.patch }
}
