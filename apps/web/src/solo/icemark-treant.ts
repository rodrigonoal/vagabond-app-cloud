import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { planInventoryChange } from '@vagabond/domain/sheet-inventory'
import { treantMace } from '@vagabond/rulebook/gear'
import type { Text } from './catalog'
import type { SoloState } from './engine'
import { atRoadRequestSite } from './icemark-merchant-raid'
import { icemarkCampSite } from './icemark-world'
import { addLumberAxe, removeLumberAxes } from './woodcutting'

export const treantRequestName: Text = ['O pedido do Treant', 'The Treant’s request']
export const treantCampName: Text = ['Acampamento dos lenhadores', 'Woodcutters’ camp']

export type TreantRequest = {
  key: string; origin: string; camp: string; bandits: number; collected: number; cleared?: true; delivered?: true
}
export type AxeShare = { hero: string; amount: number }
export type TreantCommand =
  | { type: 'treantRequest'; action: 'accept'; key: string; distance: number; direction: number }
  | { type: 'treantRequest'; action: 'battle'; key: string }
  | { type: 'treantRequest'; action: 'collect'; key: string; hero: string; amount: number; collected: number }
  | { type: 'treantRequest'; action: 'deliver'; key: string; hero: string; shares: AxeShare[] }

export const treantCampSite = icemarkCampSite

export function treantDestination(state: SoloState) {
  const request = state.treantRequest
  if (request && !request.delivered) return request.collected < request.bandits ? request.camp : request.origin
}

export const atTreantSite = atRoadRequestSite

export function collectTreantAxes(choices: Decisions, command: Extract<TreantCommand, { action: 'collect' }>) {
  const receipt = command.key + '-axes-' + command.collected
  if (choices.tracking?.soloCombatReceipts?.includes(receipt)) return choices
  const updated = addLumberAxe(choices, command.amount)
  return updated && { ...updated, tracking: { ...updated.tracking,
    soloCombatReceipts: [...updated.tracking?.soloCombatReceipts ?? [], receipt].slice(-4096) } }
}

export function deliverTreantAxes(choices: Decisions, id: string, command: Extract<TreantCommand, { action: 'deliver' }>) {
  const receipt = command.key + '-mace'
  if (choices.tracking?.soloCombatReceipts?.includes(receipt)) return choices
  const amount = command.shares.find(share => share.hero === id)?.amount ?? 0
  let updated = amount ? removeLumberAxes(choices, amount) : choices
  if (!updated) return
  if (id === command.hero) {
    const sheet = deriveCharacter(updated)
    const stock = sheet.gear.lines.find(line => line.item.id === treantMace.id)
    const mace = planInventoryChange(updated, sheet, { id: treantMace.id,
      carried: (stock?.carried ?? 0) + 1, quantity: (stock?.quantity ?? 0) + 1 })
    if ('error' in mace) return
    updated = { ...updated, ...mace.patch }
  }
  return { ...updated, tracking: { ...updated.tracking,
    soloCombatReceipts: [...updated.tracking?.soloCombatReceipts ?? [], receipt].slice(-4096) } }
}
