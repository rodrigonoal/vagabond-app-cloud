import { coin } from '@vagabond/domain/choices'
import type { Decisions } from '@vagabond/domain/choices'
import { deriveCharacter } from '@vagabond/domain/character'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { planCustomInventoryChange, planInventoryChange } from '@vagabond/domain/sheet-inventory'
import type { Text } from './catalog'
import type { SoloState } from './engine'
import { addBandages } from './icemark-urban'
import { addLumberAxe, lumberAxe } from './woodcutting'

export type MerchantStock = { kind: 'blackMarket' | 'alchemist' | 'dustDealers'; face?: number; dust?: number }
export type AlchemistVisit = { until: number; face?: number; bought?: true }
export type MarketDebt = { site: string; due: number; defaulted?: true; roadside?: true }
export type MerchantDeal = { type: 'merchantDeal'; action: 'buy' | 'borrow' | 'repay' | 'leave'; hero?: string; key?: string }
export type RoadMarketQuote = { hero: string; item: string; name: Text; origin: keyof typeof roadMarketSaleSides; face?: number }
export const roadMarketSaleSides = { used: 6, crafted: 10, gathered: 0 } as const
export const roadMarketSaleSilver = (quote: RoadMarketQuote) => quote.origin === 'gathered' ? 3 : quote.face ?? 0

export type MerchantLot = {
  key: string; name: Text; description: Text; silver: number
  items?: readonly { id: string; quantity: number }[]
  quantity?: number
  supply?: 'bandage' | 'lumber-axe'
}

// Icemark T26, pp. 467–468. Use Vagabond terms where the books use different test or condition systems.
const potions = [
  [['Poção de Cura', 'Potion of Healing'], ['Recupere d6 PV.', 'Recover d6 HP.'], 8],
  [['Poção de Cura Maior', 'Greater Potion of Healing'], ['Recupere d10 PV.', 'Recover d10 HP.'], 10],
  [['Poção de Agilidade', 'Agility Potion'], ['Vantagem em testes de acrobacia e movimento até o fim do dia.', 'Favor on acrobatics and movement Checks until the end of the day.'], 10],
  [['Poção de Força', 'Potion of Strength'], ['Vantagem em testes que dependem de Força até o fim do dia.', 'Favor on Checks that rely on Might until the end of the day.'], 8],
  [['Elixir de Visão Noturna', 'Elixir of Night Sight'], ['Veja na escuridão durante um dia.', 'See in darkness for one day.'], 5],
  [['Poção de Invulnerabilidade', 'Potion of Invulnerability'], ['Ignore o dano sofrido no seu próximo turno de combate.', 'Ignore damage taken during your next combat Turn.'], 15],
  [['Veneno Sombrio', 'Dark Venom'], ['Aplique a uma arma ou projétil em combate. O alvo fica Enjoado por veneno se o ataque causar dano.', 'Apply to a weapon or projectile in combat. If the attack deals damage, the target becomes Sickened by poison.'], 12],
  [['Poção de Velocidade', 'Potion of Speed'], ['Ande até dois quadrados a mais no próximo turno de combate.', 'Move up to two extra squares on your next combat Turn.'], 10],
  [['Poção de Cura Suprema', 'Supreme Potion of Healing'], ['Recupere todos os PV.', 'Recover all HP.'], 20],
  [['Frasco de Antídoto', 'Vial of Antidote'], ['Encerre uma condição causada por veneno.', 'End a condition caused by poison.'], 5],
] as const satisfies readonly (readonly [Text, Text, number])[]

const runeDustDescription: Text = ['Componente para fabricar uma runa em um templo.', 'A component used to craft a rune in a temple.']

// Icemark T20, pp. 460–461. A matching item enters the native inventory at this vendor’s listed price.
const blackMarket = [
  [10, ['Pé de cabra', 'Crowbar'], ['Ajuda a forçar portas, baús e tampas pesadas.', 'Helps force open doors, chests and heavy lids.'], 12, [{ id: 'crowbar', quantity: 1 }]],
  [20, ['Armadilha de caça', 'Hunter’s Trap'], ['Armadilha de uso único. Pode ajudar em Sobrevivência durante uma caçada.', 'Single-use trap. It can help a Survival Check when hunting.'], 5, [{ id: 'hunting-trap', quantity: 1 }]],
  [30, ['Gazuas × 5', 'Lockpicks × 5'], ['Abra fechaduras com Acuidade. Uma falha pode quebrar a gazua.', 'Open locks with Finesse. A failure may break the lockpick.'], 3, [{ id: 'lockpick', quantity: 5 }]],
  [40, ['Corda com gancho', 'Rope and hook'], ['Ajuda a escalar e a atravessar vãos.', 'Helps with climbing and crossing gaps.'], 4, [{ id: 'rope', quantity: 1 }, { id: 'grappling-hook', quantity: 1 }]],
  [50, ['Ferramentas de ladrão', 'Thieves’ Tools'], ['Vantagem em Acuidade ao abrir fechaduras.', 'Favor on Finesse Checks to pick locks.'], 20],
  [60, ['Kit para desarmar armadilhas', 'Trap Disarming Kit'], ['Vantagem em Acuidade ao desarmar armadilhas.', 'Favor on Finesse Checks to disarm traps.'], 24],
  [65, ['Manto de ladrão', 'Thief’s Cloak'], ['Vantagem em Furtividade ao tentar passar despercebido.', 'Favor on Sneak Checks when trying to go unnoticed.'], 15],
  [75, ['Pó rúnico', 'Rune dust'], runeDustDescription, 10],
  [85, ['Gazua avançada', 'Advanced Lockpick'], ['Vantagem em Acuidade ao abrir a fechadura. Perca a gazua se falhar.', 'Favor on Finesse Checks to pick the lock. Lose the lockpick on a failure.'], 6],
  [90, ['Luvas de ladrão', 'Thief’s Gloves'], ['Vantagem em Acuidade ao furtar bolsos.', 'Favor on Finesse Checks for pickpocketing.'], 20],
  [99, ['Dados viciados', 'Loaded Dice'], ['Em jogo, você pode trocar a ordem dos dados. Role d6 depois de usá-los. Com 1 ou 2, perca os dados e a aposta e sofra d10 de dano.', 'You may swap the order of the dice when gambling. Roll d6 after use. On 1 or 2, lose the dice and stake and take d10 damage.'], 20],
] as const satisfies readonly (readonly [number, Text, Text, number, (readonly { id: string; quantity: number }[])?])[]

// Icemark T28, p. 469.
const dusts = [
  [6, 'Vínculo', 'Binding'], [12, 'Vontade', 'Will'], [18, 'Pavor', 'Dread'], [24, 'Intuição', 'Insight'],
  [30, 'Destino', 'Fate'], [33, 'Restauração', 'Restoration'], [36, 'Lentidão', 'Slowness'], [42, 'Agilidade', 'Swiftness'],
  [48, 'Espinhos', 'Thorns'], [54, 'Vitalidade', 'Vitality'], [60, 'Proteção ao Frio', 'Frostward'],
  [66, 'Precisão', 'Precision'], [72, 'Égide', 'Aegis'], [79, 'Fúria', 'Fury'], [86, 'Perfuração', 'Piercing'],
  [93, 'Permanência', 'Permanence'], [100, 'Impulso', 'Momentum'],
] as const

export const isRoadsideBlackMarket = (state: SoloState) => state.pending?.id === 'event'
  && state.pending.target === 'wilderness' && state.pending.merchantStock?.kind === 'blackMarket'

export const isDustDealerEncounter = (state: SoloState) => state.pending?.id === 'event'
  && state.pending.target === 'wilderness' && state.pending.merchantStock?.kind === 'dustDealers'

export const isRoadsideMerchant = (state: SoloState) => isRoadsideBlackMarket(state) || isDustDealerEncounter(state)

const isDust = (face?: number) => face !== undefined && face >= 66 && face <= 75
export function merchantDice(stock?: MerchantStock) {
  if (!stock) return
  if (stock.kind === 'dustDealers') return stock.dust === undefined ? { count: 2, table: 'T28' } as const : undefined
  if (stock.face === undefined) return { count: stock.kind === 'alchemist' ? 1 : 2, table: stock.kind === 'alchemist' ? 'T26' : 'T20' } as const
  if (stock.kind === 'blackMarket' && isDust(stock.face) && stock.dust === undefined) return { count: 2, table: 'T28' } as const
}

function runeDustLot(face: number | undefined, silver: number, description: Text): MerchantLot | undefined {
  if (face === undefined || !Number.isInteger(face) || face < 1 || face > 100) return
  const dust = dusts.find(([last]) => face <= last)
  if (dust) return { key: 'T28-' + dust[0], name: ['Pó de ' + dust[1], 'Dust of ' + dust[2]], description, silver }
}

export function merchantLot(stock?: MerchantStock): MerchantLot | undefined {
  if (stock?.kind === 'dustDealers') return runeDustLot(stock.dust, 5, runeDustDescription)
  if (!stock?.face) return
  const { face } = stock
  if (stock.kind === 'alchemist') {
    const potion = potions[face - 1]
    return potion && { key: 'T26-' + face, name: potion[0], description: potion[1], silver: potion[2] }
  }
  const row = blackMarket.find(entry => face <= entry[0])
  if (!row) return
  if (isDust(face)) return runeDustLot(stock.dust, row[3], row[2])
  return { key: 'T20-' + row[0], name: row[1], description: row[2], silver: row[3], items: row[4] }
}

export const dwarvenHospitalityFatigue = 3

function dwarvenGear(id: string, name: Text, silver: number, quantity = 1): MerchantLot {
  return { key: 'T16-56-' + id, name, description: name, silver, quantity, items: [{ id, quantity }] }
}

// Icemark T16 #56, p. 291. Vagabond abstracts arrows and sling stones.
export const dwarvenRoadLots: readonly MerchantLot[] = [
  { key: 'T16-56-bandages', name: ['Bandagens', 'Bandages'], description: ['Insumo para Medicina.', 'A supply for Medicine.'],
    silver: 2, quantity: 5, supply: 'bandage' },
  { key: 'T16-56-camping-kit', name: ['Kit de acampamento', 'Camping kit'],
    description: ['Inclui uma barraca individual, um saco de dormir e pederneira e aço.',
      'Includes a one-person tent, a bedroll, and flint and steel.'], silver: 22,
    items: [{ id: 'one-person-tent', quantity: 1 }, { id: 'bedroll', quantity: 1 }, { id: 'flint-and-steel', quantity: 1 }] },
  dwarvenGear('compass', ['Bússola', 'Compass'], 16),
  dwarvenGear('crowbar', ['Pé de cabra', 'Crowbar'], 10),
  dwarvenGear('lockpick', ['Gazuas', 'Lockpicks'], 2, 5),
  { key: 'T16-56-lumber-axe', name: lumberAxe, description: ['Ferramenta para cortar madeira.', 'A tool for woodcutting.'],
    silver: 18, supply: 'lumber-axe' },
  dwarvenGear('pickaxe', ['Picareta', 'Pickaxe'], 16),
  dwarvenGear('rations', ['Rações', 'Rations'], 4, 5),
  dwarvenGear('torch-basic', ['Tochas', 'Torches'], 2, 5),
  { ...dwarvenGear('antitoxin', ['Antitoxina', 'Antitoxin'], 5),
    description: ['Remove Enjoado ao beber.', 'Removes Sickened when consumed.'] },
  merchantLot({ kind: 'alchemist', face: 2 })!,
]

const weekMinutes = 7 * 1440
export const blackMarketAdvance = 20
export const secondPaymentDay = (minute: number) => (Math.floor(minute / weekMinutes) + 2) * weekMinutes
export const debtAmount = (debt: MarketDebt, minute: number) => debt.defaulted || minute >= debt.due ? 30 : 25
export const alchemistHere = (state: SoloState) => {
  const visit = state.current ? state.settlementVisits?.[state.current]?.alchemist : undefined
  if (!state.inside && !state.travel && visit && visit.until > state.minute && !visit.bought) return visit
}

export function merchantPayment(state: SoloState, deal: MerchantDeal) {
  if (state.pending?.id === 'repayMarketDebt' && deal.action === 'repay' && state.marketDebt?.site === state.current && state.marketDebt)
    return { silver: -debtAmount(state.marketDebt, state.minute) }
  if (state.pending?.id !== 'settlementMerchant' && !isRoadsideMerchant(state)) return
  const stock = state.pending?.merchantStock
  if (!stock || merchantDice(stock)) return
  if (stock.kind === 'alchemist' && !alchemistHere(state)) return
  if (stock.kind === 'blackMarket' && stock.face === 100) {
    if (deal.action === 'borrow' && !state.marketDebt && !state.marketLoanBarred) return { silver: blackMarketAdvance }
    return
  }
  const lot = merchantLot(stock)
  if (deal.action === 'buy' && lot) return { silver: -lot.silver, lot }
}

export function ownsRoadMarketMule(choices?: Decisions) {
  if (!choices) return false
  const { gear } = deriveCharacter(choices)
  return gear.lines.some(line => line.item.id === 'mule' && line.quantity > 0)
    || gear.customItems.some(item => item.quantity > 0 && item.note.startsWith('Icemark T19-mule · '))
}

export function roadMarketInventory(choices?: Decisions) {
  if (!choices) return []
  const { gear } = deriveCharacter(choices)
  return [
    ...gear.lines.filter(line => line.carried > 0 && !line.item.service).map(line => ({ key: line.key,
      name: [line.item.name + (line.metal ? ' · ' + line.metal.name : ''),
        (line.item.original || line.item.name) + (line.metal ? ' · ' + line.metal.original : '')] as Text, carried: line.carried })),
    ...gear.customItems.filter(line => line.carried > 0).map(line => ({ key: 'custom:' + line.id,
      name: [line.name, line.name] as Text, carried: line.carried })),
  ]
}

export const dragonScalePrice = 20

export function isDragonScale(name: string) {
  return ['escama de dragão', 'escama de dragão negro', 'dragon scale', 'black dragon scale'].includes(name.trim().toLowerCase())
}

export function dragonScaleInventory(choices?: Decisions) {
  return roadMarketInventory(choices).filter(item => item.key.startsWith('custom:') && isDragonScale(item.name[0]))
}

export function applyRoadMarketSale(choices: Decisions, quote: RoadMarketQuote) {
  return applyInventorySale(choices, quote.item, roadMarketSaleSilver(quote), 1)
}

export function applyDragonScaleSale(choices: Decisions, item: string, quantity: number) {
  if (!Number.isInteger(quantity) || quantity < 1 || !dragonScaleInventory(choices).some(scale => scale.key === item && scale.carried >= quantity)) return
  return applyInventorySale(choices, item, dragonScalePrice * quantity, quantity)
}

function applyInventorySale(choices: Decisions, item: string, silver: number, quantity: number) {
  const sheet = deriveCharacter(choices)
  const paid = applyMerchantPayment(choices, { silver }, false)
  if (!paid) return
  const gear = sheet.gear.lines.find(line => line.key === item && line.carried >= quantity && !line.item.service)
  const custom = sheet.gear.customItems.find(line => 'custom:' + line.id === item && line.carried >= quantity)
  const plan = gear ? planInventoryChange(paid, sheet, { id: gear.item.id, metal: gear.metal?.id,
    materialValue: gear.materialValue, quantity: gear.quantity - quantity, carried: gear.carried - quantity })
    : custom ? planCustomInventoryChange(paid, sheet, { ...custom, quantity: custom.quantity - quantity, carried: custom.carried - quantity })
      : undefined
  if (plan && !plan.error) return { ...paid, ...plan.patch }
}

export function applyMerchantPayment(choices: Decisions, payment: NonNullable<ReturnType<typeof merchantPayment>>, english: boolean) {
  const sheet = deriveCharacter(choices)
  const { hp, currency } = currentResources(sheet, choices.tracking)
  const balance = currency + payment.silver * coin.silver
  if (!hp || balance < 0) return
  let updated = choices
  const lot = payment.lot
  if (lot?.supply) {
    const supplied = lot.supply === 'bandage' ? addBandages(updated, lot.quantity ?? 1, english)
      : addLumberAxe(updated, lot.quantity ?? 1)
    if (!supplied) return
    updated = supplied
  } else if (lot?.items) {
    for (const { id, quantity } of lot.items) {
      const current = deriveCharacter(updated)
      const line = current.gear.lines.find(entry => entry.key === id)
      const result = planInventoryChange(updated, current, {
        id, quantity: (line?.quantity ?? 0) + quantity, carried: (line?.carried ?? 0) + quantity,
      })
      if (result.error) return
      updated = { ...updated, ...result.patch }
    }
  } else if (lot) {
    const language = english ? 1 : 0
    const marker = 'Icemark ' + lot.key + ' · '
    const line = sheet.gear.customItems.find(entry => entry.note.startsWith(marker))
    const result = planCustomInventoryChange(updated, sheet, {
      id: line?.id, name: lot.name[language], note: marker + lot.description[language],
      quantity: (line?.quantity ?? 0) + (lot.quantity ?? 1), carried: (line?.carried ?? 0) + (lot.quantity ?? 1), slots: 1,
    })
    if (result.error) return
    updated = { ...updated, ...result.patch }
  }
  return { ...updated, tracking: { ...updated.tracking, currency: balance } }
}
