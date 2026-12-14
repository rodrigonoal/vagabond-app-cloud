import type { Character } from '@vagabond/domain/character'
import type { Decisions, Purchase } from '@vagabond/domain/choices'
import { itemById } from '@vagabond/domain/gear'
import { gmTokenSide } from '@vagabond/domain/gm-size'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import { planInventoryPurchase } from '@vagabond/domain/sheet-inventory'
import { expeditionSaleOffers, planExpeditionSale } from './expedition-sale'
import { stockItemKey, validExpeditionStock, validUnresolvedTreasure } from './expedition-stock'
import { explorationActorAt } from './exploration-access'
import type { PartySave } from './party-save'

export type ExplorationMerchant = { room: number; token: number; stock: Purchase[]; unresolved?: string[] }
type Trade = { hero: number; token: number; item: string }
export type MerchantCommand = (Trade & { kind: 'merchant-buy' }) | (Trade & { kind: 'merchant-sell' })

export function validExplorationMerchants(value: unknown, rooms: readonly GmEncounter[]): value is ExplorationMerchant[] {
  if (!Array.isArray(value)) return false
  const keys = new Set<string>()
  return value.every((merchant) => {
    if (!merchant || typeof merchant !== 'object' || !validExpeditionStock(merchant.stock)
      || merchant.unresolved !== undefined && !validUnresolvedTreasure(merchant.unresolved)) return false
    const room = rooms.find(({ id }) => id === merchant.room)
    if (!room?.tokens.some((marker) => marker.id === merchant.token && marker.kind === 'npc'
      && marker.enemyId === undefined && marker.heroId === undefined && gmTokenSide(marker) === 'neutral')) return false
    const key = `${room.id}:${merchant.token}`
    if (keys.has(key)) return false
    keys.add(key)
    return true
  })
}

export function explorationMerchant(party: PartySave, token: number) {
  return party.exploration?.merchants?.find((vendor) => vendor.room === party.exploration?.current && vendor.token === token)
}

export function merchantSaleOffers(choices: Decisions, sheet: Character) {
  const { tracking } = choices
  return expeditionSaleOffers(choices, sheet).filter(({ line }) => {
    if (!itemById.has(line.item.id) || line.item.relic || tracking?.gearNotes?.[line.key]) return false
    const sold = ({ item, copy }: { item: string; copy: number }) => item === line.key && copy === line.carried
    return !tracking?.equipmentState?.some(sold) && !tracking?.weaponOils?.some(sold)
      && !(tracking?.oilRitual && sold(tracking.oilRitual))
      && !Object.values(tracking?.localSpellEffects ?? {}).some((effect) => effect
        && (effect.target !== 'self' && sold(effect.target) || effect.additionalItems?.some(sold)))
  })
}

export function advanceExplorationTrade(party: PartySave, command: MerchantCommand): PartySave | undefined {
  const exploration = party.exploration
  const merchant = explorationMerchant(party, command.token)
  const buyer = explorationActorAt(party, command.token, command.hero)
  if (!exploration || !merchant || !buyer) return
  const { hero, sheet } = buyer
  let patch: Partial<Decisions> | undefined
  let stock: Purchase[]
  if (command.kind === 'merchant-buy') {
    const item = merchant.stock.find((entry) => stockItemKey(entry) === command.item)
    if (!item) return
    const purchase = planInventoryPurchase(hero.choices, sheet, { ...item, quantity: 1 })
    if (!purchase.patch) return
    patch = purchase.patch
    stock = merchant.stock.flatMap((entry) => entry !== item ? [entry] : item.quantity > 1 ? [{ ...item, quantity: item.quantity - 1 }] : [])
  } else {
    const sale = merchantSaleOffers(hero.choices, sheet).find(({ line }) => line.key === command.item)
    if (!sale) return
    patch = planExpeditionSale(hero.choices, sheet, sale)
    if (!patch) return
    const item = { id: sale.line.item.id, metal: sale.line.metal?.id, quantity: 1 }
    const current = merchant.stock.find((entry) => stockItemKey(entry) === stockItemKey(item))
    if (current && !Number.isSafeInteger(current.quantity + 1)) return
    stock = current ? merchant.stock.map((entry) => entry === current ? { ...entry, quantity: entry.quantity + 1 } : entry)
      : [...merchant.stock, item]
  }
  const choices = { ...hero.choices, ...patch }
  return {
    ...party, heroes: party.heroes.map((entry) => entry.id === hero.id ? { ...hero, choices } : entry),
    exploration: { ...exploration, merchants: exploration.merchants?.map((vendor) => vendor === merchant ? { ...vendor, stock } : vendor) },
  }
}
