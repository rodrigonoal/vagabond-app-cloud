import { deriveCharacter } from '@vagabond/domain/character'
import { coin, type Decisions, type Purchase } from '@vagabond/domain/choices'
import { leagueScrollId, outsideInventory, purchasePrice } from '@vagabond/domain/gear'
import { planInventoryChange, planInventoryReceipt, planInventoryPurchase } from '@vagabond/domain/sheet-inventory'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { explorationActorAt } from './exploration-access'
import { eligiblePartyHero, type PartySave } from './party-save'

// Work with specific copies. Never strip a bond, oil, ongoing spell or stored charges by handing over a stack.
export function shareableItems(state: Decisions) {
  const { tracking } = state
  const sheet = deriveCharacter(state)
  const worn = [state.armor, state.clothing, state.backpack, state.heldFocus, state.heldInstrument, ...Object.values(state.heldLights ?? {})]
  const reserved = [...state.weapons, state.ritualDagger, ...tracking?.boundRelics ?? [], ...tracking?.weaponOils ?? [],
    tracking?.oilRitual, ...tracking?.equipmentState ?? [], ...Object.values(tracking?.concentrationImbueTargets ?? {}),
    ...Object.values(tracking?.localSpellEffects ?? {}).flatMap(effect => [effect?.target, ...effect?.additionalItems ?? []])]
  return sheet.gear.lines.flatMap(line => {
    const { key, item } = line
    if (!line.carried || outsideInventory(item) || item.service || item.relic && item.id !== leagueScrollId) return []
    const used = new Set(reserved.flatMap(target => target && typeof target === 'object' && 'item' in target && target.item === key ? [target.copy] : []))
    const equipped = worn.filter(entry => entry === key).length
    const units = line.carriedMaterials === undefined ? line.carried : Math.floor(line.carriedMaterials / (line.materialValue ?? coin.gold))
    const available = units - equipped - [...used].filter(copy => copy > equipped && copy <= units).length
    return available > 0 ? [{ line, available, used, units }] : []
  })
}

export const denominations = new Map([['coin:gold', coin.gold], ['coin:silver', coin.silver], ['coin:copper', 1]])

export function wallet(choices: Decisions) {
  return currentResources(deriveCharacter(choices), choices.tracking).currency
}

export function planPartyTransfer(party: PartySave, sender: number, recipient: number, key: string, count: number) {
  const source = party.heroes.find(({ id }) => id === sender)
  const target = party.heroes.find(({ id }) => id === recipient)
  if (sender === recipient || !source || !target || source.fallen || target.fallen || party.battle || party.road?.pending
    || !Number.isSafeInteger(count) || count < 1) return
  const room = party.exploration
  if (room && !room.outside) {
    if (room.knock || room.tracking || room.pickpocket) return
    const marker = room.rooms.find(({ id }) => id === room.current)?.tokens.find(({ heroId }) => heroId === recipient)
    if (!marker || !explorationActorAt(party, marker.id, sender)) return { error: 'distance' as const }
  }
  const unit = denominations.get(key)
  if (unit) {
    const amount = unit * count
    const balances = [wallet(source.choices), wallet(target.choices)]
    const remaining = balances[0] - amount
    const received = balances[1] + amount
    if (remaining < 0 || !Number.isSafeInteger(received)) return { error: 'funds' as const }
    const heroes = party.heroes.map(hero => {
      if (hero !== source && hero !== target) return hero
      const currency = hero === source ? remaining : received
      return { ...hero, choices: { ...hero.choices, tracking: { ...hero.choices.tracking, currency } } }
    })
    return { party: { ...party, heroes }, balances: [remaining, received] }
  }
  const offer = shareableItems(source.choices).find(({ line }) => line.key === key)
  if (!offer || count > offer.available) return
  const { line, used, units } = offer
  const item = { id: line.item.id, metal: line.metal?.id, materialValue: line.materialValue }
  const receipt = planInventoryReceipt(target.choices, deriveCharacter(target.choices), { ...item, quantity: count })
  if (receipt.error) return { error: receipt.error }
  const received = { ...target.choices, ...receipt.patch }
  let given = source.choices
  // Plain stacks can be moved in one operation. For gear with reserved copies,
  // remove from the end so earlier copy numbers stay stable.
  let copy = units
  for (let index = 0; index < count;) {
    while (used.has(copy)) copy--
    index += used.size ? 1 : count
    const result = planInventoryChange(given, deriveCharacter(given), { ...item, quantity: line.quantity - index,
      carried: line.carried - index, removeCopy: used.size ? copy-- : undefined })
    if (!result.patch) return
    given = { ...given, ...result.patch }
  }
  const from = deriveCharacter(given)
  const to = deriveCharacter(received)
  if (!eligiblePartyHero(given, from) || !eligiblePartyHero(received, to)) return
  const heroes = party.heroes.map(hero => hero === source ? { ...hero, choices: given } : hero === target ? { ...hero, choices: received } : hero)
  return { party: { ...party, heroes }, from: from.gear, to: to.gear }
}

// A contribution is an ordinary transfer followed by a purchase in a single save.
// Never move coins if the recipient cannot carry the item.
export function planSharedPurchase(party: PartySave, buyer: number, donor: number, purchase: Purchase) {
  if (party.distanceFromTown || party.exploration || party.battle || party.road) return
  const recipient = party.heroes.find(hero => hero.id === buyer)
  if (!recipient) return
  const price = purchasePrice(purchase, recipient.choices.rulings)
  if (!price) return
  const shortfall = price * purchase.quantity - wallet(recipient.choices)
  const transfer = planPartyTransfer(party, donor, buyer, 'coin:copper', shortfall)
  if (!transfer?.party) return
  const funded = transfer.party.heroes.find(hero => hero.id === buyer)!
  const result = planInventoryPurchase(funded.choices, deriveCharacter(funded.choices), purchase)
  if (!result.patch) return { error: result.error }
  const choices = { ...funded.choices, ...result.patch }
  const sheet = deriveCharacter(choices)
  if (!eligiblePartyHero(choices, sheet)) return
  const heroes = transfer.party.heroes.map(hero => hero === funded ? { ...hero, choices } : hero)
  return { party: { ...party, heroes }, sheet, shortfall }
}
