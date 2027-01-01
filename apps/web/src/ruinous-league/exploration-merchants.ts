import { potionInvisible } from './potion-time'
import type { Character } from '@vagabond/domain/character'
import type { Decisions, Purchase } from '@vagabond/domain/choices'
import { itemById, leagueScrollId, stackSlots } from '@vagabond/domain/gear'
import { gmTokenSide } from '@vagabond/domain/gm-size'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import { edgedTotal } from '@vagabond/domain/quick-roll'
import type { QuickDiceResult } from '@vagabond/domain/quick-roll'
import { planInventoryPurchase, planInventoryReceipt } from '@vagabond/domain/sheet-inventory'
import { currentResources, sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import { awardCritical, checkAccomplishment, rollCombatCheck } from './combat-dice'
import type { CombatRollChoice } from './combat-dice'
import { checkRoll } from './combat-save'
import { expeditionSaleOffers, planExpeditionSale } from './expedition-sale'
import { stockItemKey, validExpeditionStock, validUnresolvedTreasure } from './expedition-stock'
import { markExpedition } from './expedition-xp'
import { explorationActorAt } from './exploration-access'
import { advanceExplorationScene } from './exploration-clock'
import type { Exploration } from './exploration'
import type { PartyHero, PartySave } from './party-save'

export type ExplorationMerchant = { portraitSeed?: number; room: number; token: number; stock: Purchase[]; unresolved?: string[]; theft?: 'stolen' | 'caught' }
type Trade = { hero: number; token: number; item: string }
export type PickpocketCheck = Trade & { check?: QuickDiceResult }
export type PickpocketCommand = (Trade & { kind: 'pickpocket-start' }) | { kind: 'pickpocket-cancel' }
  | { kind: 'pickpocket-roll'; choice: CombatRollChoice } | { kind: 'pickpocket-confirm'; takeLuck?: true }
type TradeCommand = (Trade & { kind: 'merchant-buy' }) | (Trade & { kind: 'merchant-sell' })
export type MerchantCommand = TradeCommand | PickpocketCommand

export function validExplorationMerchants(value: unknown, rooms: readonly GmEncounter[]): value is ExplorationMerchant[] {
  if (!Array.isArray(value)) return false
  const keys = new Set<string>()
  return value.every((merchant) => {
    if (!merchant || typeof merchant !== 'object' || !validExpeditionStock(merchant.stock)
      || merchant.portraitSeed !== undefined && (!Number.isSafeInteger(merchant.portraitSeed) || merchant.portraitSeed < 0 || merchant.portraitSeed > 0xffffffff)
      || merchant.theft !== undefined && merchant.theft !== 'stolen' && merchant.theft !== 'caught'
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

type TradeParty = Pick<PartySave, 'heroes' | 'exploration' | 'battle' | 'road'>

export function pickpocketProfile(party: TradeParty, attempt: Trade) {
  const result = pickpocketOptions(party, attempt)
  return typeof result === 'string' ? undefined : result
}

export function pickpocketOptions(party: TradeParty, { hero: id, token, item }: Trade) {
  const merchant = party.exploration?.merchants?.find((entry) => entry.room === party.exploration?.current && entry.token === token)
  const actor = explorationActorAt(party, token, id)
  const stock = merchant?.stock.find((entry) => stockItemKey(entry) === item)
  const gear = stock && itemById.get(stock.id)
  if (!merchant || merchant.theft === 'caught' || !actor || !stock) return
  if (gear?.slots == null || stackSlots(gear.slots, 1) > 1) return 'size'
  if (actor.hero.choices.tracking?.wildShape) return 'shape'
  if (actor.sheet.gear.hands >= 2) return 'hands'
  const { hero, sheet } = actor
  const difficulty = sheet.skillList.find((skill) => skill.id === 'finesse')?.difficulty
  if (difficulty == null) return
  const receipt = planInventoryReceipt(hero.choices, sheet, { ...stock, quantity: 1 })
  if (!receipt.patch) return receipt.error === 'capacity' ? 'capacity' : 'unavailable'
  const conditions = sheetConditionEffects(sheet, hero.choices.tracking).active
  // Merchants watch visible Heroes within arm’s reach. A caught attempt ends trade until the ruin shifts.
  const edge = (conditions.has('invisible') || potionInvisible(hero) ? 0 : -1) - Number(conditions.has('confused'))
  const luck = currentResources(sheet, hero.choices.tracking).luck ?? 0
  return { hero, merchant, stock, patch: receipt.patch, difficulty, edge, luck }
}

export function validPickpocket(value: unknown, exploration: Exploration, heroes: PartyHero[]): value is PickpocketCheck {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const pending = value as PickpocketCheck
  return typeof pending.item === 'string' && !exploration.tracking && (pending.check === undefined || checkRoll(pending.check))
    && !!pickpocketProfile({ exploration, heroes }, pending)
}

const removeStockUnit = (stock: Purchase[], item: Purchase) =>
  stock.flatMap((entry) => entry !== item ? [entry] : item.quantity > 1 ? [{ ...item, quantity: item.quantity - 1 }] : [])

export function advancePickpocket(party: PartySave, command: PickpocketCommand): PartySave | undefined {
  const { exploration } = party
  if (!exploration || exploration.tracking) return
  const pending = exploration.pickpocket
  const attempt = command.kind === 'pickpocket-start' ? !pending && command : pending
  const profile = attempt && pickpocketProfile(party, attempt)
  if (!profile || !attempt) return
  const { hero, merchant, stock } = profile
  if (command.kind === 'pickpocket-start') {
    const { hero, token, item } = command
    return { ...party, exploration: { ...exploration, pickpocket: { hero, token, item } } }
  }
  const check = pending?.check
  if (command.kind === 'pickpocket-cancel') return !check ? { ...party, exploration: { ...exploration, pickpocket: undefined } } : undefined
  if (command.kind === 'pickpocket-roll') {
    const rolled = rollCombatCheck(hero, exploration.random, check, profile.edge, command.choice)
    if (!rolled || !pending) return
    return { ...party, heroes: party.heroes.map((entry) => entry === hero ? rolled.hero : entry),
      exploration: { ...exploration, random: rolled.random, pickpocket: { ...pending, check: rolled.check } } }
  }
  const group = check?.groups[0]
  if (!group || command.takeLuck && group.dice[0][0] !== 20) return
  const passed = group.dice[0][0] === 20 || edgedTotal(group.dice[0], group.edge, 0) >= profile.difficulty
  const transferred = passed ? { ...hero, choices: { ...hero.choices, ...profile.patch } } : hero
  const updatedHero = awardCritical(transferred, group.dice[0][0] === 20, command.takeLuck)
  if (!updatedHero) return
  const updatedMerchant: ExplorationMerchant = passed
    ? { ...merchant, stock: removeStockUnit(merchant.stock, stock), theft: 'stolen' } : { ...merchant, theft: 'caught' }
  const result = advanceExplorationScene({ ...party, heroes: party.heroes.map((entry) => entry === hero ? updatedHero : entry),
    exploration: { ...exploration, pickpocket: undefined, scenes: exploration.scenes + 1,
      merchants: exploration.merchants?.map((entry) => entry === merchant ? updatedMerchant : entry) } }, 1, 'steal')
  const mark = checkAccomplishment(check, passed)
  return mark ? markExpedition(result, mark) : result
}

export function merchantSaleOffers(choices: Decisions, sheet: Character) {
  const { tracking } = choices
  return expeditionSaleOffers(choices, sheet).filter(({ line }) => {
    if (!itemById.has(line.item.id) || line.item.relic && line.item.id !== leagueScrollId || tracking?.gearNotes?.[line.key]) return false
    const sold = ({ item, copy }: { item: string; copy: number }) => item === line.key && copy === line.carried
    return !tracking?.equipmentState?.some(sold) && !tracking?.weaponOils?.some(sold)
      && !(tracking?.oilRitual && sold(tracking.oilRitual))
      && !Object.values(tracking?.localSpellEffects ?? {}).some((effect) => effect
        && (effect.target !== 'self' && sold(effect.target) || effect.additionalItems?.some(sold)))
  })
}

export function advanceExplorationTrade(party: PartySave, command: TradeCommand): PartySave | undefined {
  const exploration = party.exploration
  const merchant = explorationMerchant(party, command.token)
  const buyer = explorationActorAt(party, command.token, command.hero)
  if (!exploration || exploration.pickpocket || !merchant || merchant.theft === 'caught' || !buyer) return
  const { hero, sheet } = buyer
  let patch: Partial<Decisions> | undefined
  let stock: Purchase[]
  if (command.kind === 'merchant-buy') {
    const item = merchant.stock.find((entry) => stockItemKey(entry) === command.item)
    if (!item) return
    const purchase = planInventoryPurchase(hero.choices, sheet, { ...item, quantity: 1 })
    if (!purchase.patch) return
    patch = purchase.patch
    stock = removeStockUnit(merchant.stock, item)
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
