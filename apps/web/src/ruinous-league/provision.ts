import { canBackUpCharacter } from '@vagabond/domain/backup'
import { deriveCharacter } from '@vagabond/domain/character'
import { coin } from '@vagabond/domain/choices'
import { itemCatalog, outsideInventory, purchasePrice } from '@vagabond/domain/gear'
import { namedRelicById } from '@vagabond/domain/relic-equipment'
import { planInventoryReceipt, planMerchantTransmutation, transmutationValue } from '@vagabond/domain/sheet-inventory'
import { currentResources, sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import { equippedCopies } from './gaseous-form'
import type { PartyHero, PartySave } from './party-save'
import { gaseous } from './potion-time'

export type Deposit = { key: string; quantity: number }
export type Provision = { hero: number; item: string } & (
  { kind: 'resourceful' } | { kind: 'gold-sink'; deposits: Deposit[] }
)
export const recallLimit = 50 * coin.silver
const fabled = (id: string) => namedRelicById.get(id)?.traits.includes('fabled')
const catalog = itemCatalog.filter(item => !outsideInventory(item) && !fabled(item.id) && item.slots !== null)

export function supplyOptions(hero: PartyHero, limit: number) {
  return catalog.flatMap(item => {
    const price = purchasePrice({ id: item.id, quantity: 1 }, hero.choices.rulings)
    return price !== null && price > 0 && price <= limit ? [{ item, price }] : []
  })
}

// Gold Sink consumes copies from the end of the stack. Do not remove worn
// items, temporary creations or the target of an outstanding spell or bond.
export function depositOptions({ choices }: PartyHero) {
  const { tracking } = choices
  const keep = new Map<string, number>()
  function reserve(entry?: { item: string; copy: number }) {
    if (entry) keep.set(entry.item, Math.max(entry.copy, keep.get(entry.item) ?? 0))
  }
  for (const { line, copy } of equippedCopies(choices)) reserve({ item: line.key, copy })
  for (const entry of tracking?.equipmentState ?? []) if (entry.forged) reserve(entry)
  for (const entry of tracking?.boundRelics ?? []) reserve(entry)
  reserve(tracking?.oilRitual)
  for (const effect of Object.values(tracking?.localSpellEffects ?? {})) {
    if (effect?.target && effect.target !== 'self') {
      reserve(effect.target)
      effect.additionalItems?.forEach(reserve)
    }
  }
  return deriveCharacter(choices).gear.inventoryLines.flatMap(line => {
    const { item } = line
    if (!line.carried || outsideInventory(item) || fabled(item.id) || !transmutationValue(line, 1, choices.rulings)) return []
    const max = choices.ritualDagger?.item === line.key ? 0 : Math.max(0, line.carried - (keep.get(line.key) ?? 0))
    return [{ line, max }]
  })
}

export function provisionPlan(member: PartyHero, command: Provision):
  { hero: PartyHero } | { error: 'invalid' | 'price' | 'value' | 'luck' | 'capacity' | 'unknown-load' } {
  const { choices } = member
  const sheet = deriveCharacter(choices)
  const { active } = sheetConditionEffects(sheet, choices.tracking)
  const { hp, luck } = currentResources(sheet, choices.tracking)
  const invalid = { error: 'invalid' } as const
  if (member.id !== command.hero || member.fallen || !hp || gaseous(member) || choices.tracking?.wildShape ||
    active.has('berserk') || active.has('incapacitated')) return invalid
  if (!catalog.some(item => item.id === command.item)) return invalid
  const item = { id: command.item, quantity: 1 }
  const price = purchasePrice(item, choices.rulings)
  if (!price) return invalid
  const recall = command.kind === 'resourceful'
  if (recall) {
    if (!sheet.countPerk('resourceful') || price > recallLimit) return invalid
    if (!luck) return { error: 'luck' } as const
  } else {
    const options = depositOptions(member)
    if (!command.deposits.every(d => options.some(o => o.line.key === d.key && d.quantity <= o.max))) return invalid
  }
  const plan = recall ? planInventoryReceipt(choices, sheet, item)
    : planMerchantTransmutation(choices, sheet, command.deposits, command.item)
  if (plan.error) return { error: plan.error } as const
  const updated = { ...choices, ...plan.patch }
  if (recall) updated.tracking = { ...updated.tracking, luck: luck! - 1 }
  if (!canBackUpCharacter(deriveCharacter(updated), updated)) return invalid
  return { hero: { ...member, choices: updated } } as const
}

export function provisionParty(party: PartySave, request: Provision) {
  const room = party.exploration
  if (party.battle || party.road?.pending || room && !room.outside &&
    (room.check || room.trap || room.tracking || room.knock || room.pickpocket || room.collapse)) return
  const member = party.heroes.find(h => h.id === request.hero)
  const plan = member && provisionPlan(member, request)
  if (plan && 'hero' in plan) return { ...party, heroes: party.heroes.map(h => h === member ? plan.hero : h) }
}
