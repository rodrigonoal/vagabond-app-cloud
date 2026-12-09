import { coin } from '@vagabond/domain/choices'
import type { Decisions } from '@vagabond/domain/choices'
import { ancestries } from '@vagabond/rulebook/people'
import { deriveCharacter } from '@vagabond/domain/character'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { checkPassed } from './checks'
import { debtAmount } from './icemark-commerce'
import { nearestMappedCity, rollPercentile } from './icemark-missions'
import type { Text } from './catalog'
import type { SoloState } from './engine'

// Icemark v1.4, T12, pp. 444–447. These thresholds are the last result in each row.
const rows = [
  [14, 'quiet', ['Chegada tranquila', 'Quiet arrival'], ['A companhia pode seguir com seus planos.', 'The company can proceed with its plans.']],
  [17, 'minstrels', ['Menestréis viajantes', 'Drifting minstrels'], ['Por 5 pratas, a música recupera d10 PV e remove d6 de Fadiga de cada integrante.', 'For 5 silver, the performance restores d10 HP and removes d6 Fatigue from each member.']],
  [20, 'parade', ['Desfile do governante', 'The ruler’s parade'], ['Trombetas anunciam a passagem do governante e a multidão toma as ruas.', 'Trumpets announce the ruler and a celebrating crowd fills the streets.']],
  [23, 'offering', ['Oferenda ao templo', 'Temple offering'], ['Doe 5 pratas. Com 1–3 no d6, todos recuperam 5 PV. Com 4–6, todos removem a Fadiga.', 'Donate 5 silver. On 1–3 on a d6, everyone recovers 5 HP. On 4–6, everyone clears their Fatigue.']],
  [26, 'child', ['Criança perdida', 'Lost child'], ['A criança procura a mãe no mercado. A busca ocupa o restante do dia e rende 10 pratas se der certo.', 'A child is looking for their mother in the market. The search takes the rest of the day and pays 10 silver on success.']],
  [29, 'tax', ['Cobrança extraordinária', 'Extraordinary tax'], ['A entrada custa 10 pratas. Se a companhia sair sem pagar, perde 2 de Reputação e só pode voltar outro dia.', 'Entry costs 10 silver. Leaving without paying costs 2 Reputation and bars the company until another day.']],
  [32, 'friend', ['Velha amizade', 'An old friend'], ['Uma pessoa conhecida oferece comida e pouso para a companhia hoje.', 'An old friend offers the group food and a place to stay today.']],
  [35, 'fire', ['Incêndio no mercado', 'Fire in the market'], ['A companhia passa o restante do dia ajudando a apagar o fogo. Os comerciantes pagam 2d6 pratas.', 'The company spends the rest of the day putting out the fire. The merchants pay 2d6 silver.']],
  [38, 'tavernGame', ['Convite para jogar Xry', 'Invitation to play Xry'], ['Os frequentadores da taverna propõem uma partida que pode ser jogada sem gastar a Jornada.', 'Tavern patrons propose a game without spending a Shift.']],
  [41, 'blackMarket', ['Mercado clandestino', 'Black market'], ['Um vendedor oferece mercadoria da T20. Negocie ou recuse antes de se dispersar.', 'A trader offers goods from T20. Negotiate or decline before the offer disappears.']],
  [44, 'healer', ['Curandeiro itinerante', 'Wandering healer'], ['Escolha quem recupera todos os PV e se livra das condições.', 'Choose who recovers all HP and clears their conditions.']],
  [47, 'patrol', ['Patrulhar as ruas', 'City patrol'], ['Os guardas pedem ajuda até o anoitecer. Pagam 10 pratas e oferecem pouso e refeição à companhia.', 'The guards ask for help until nightfall. They pay 10 silver and offer the company a room and meal.']],
  [50, 'arrest', ['Prisão por engano', 'Mistaken arrest'], ['Os guardas confundiram alguém da companhia com um suspeito. A soltura custa 10 pratas.', 'The guards mistake a company member for a suspect. Release costs 10 silver.']],
  [53, 'work', ['Trabalho comunitário', 'Community work'], ['A companhia ajuda até o anoitecer e recebe comida e pouso.', 'The company helps until nightfall in exchange for food and lodging.']],
  [69, 'brawl', ['Briga de rua', 'Street brawl'], ['Bandidos atacam uma loja. Intervir põe um bandido por integrante no combate. A recompensa por vencer é de 20 pratas.', 'Bandits attack a shop. Intervening pits the company against one bandit per member. Victory earns 20 silver.']],
  [75, 'crowd', ['Multidão agitada', 'Restless crowd'], ['Acalmar a multidão ocupa o resto do dia. Use Influência. Em êxito, a companhia ganha 1 de Reputação e d10 pratas. A falha causa 2 Fadiga e um 1 natural provoca uma briga.', 'Calming the crowd takes the rest of the day. Use Influence. Success earns 1 Reputation and d10 silver. Failure costs 2 Fatigue and a natural 1 starts a fight.']],
  [81, 'thieves', ['Ladrões!', 'Thieves!'], ['A prata carregada foi roubada. O bando se esconde na câmara final dos esgotos da cidade ou da cidade mais próxima.', 'The silver carried by the company is stolen. The gang hides in the final room of this city’s sewers or those of the nearest city.']],
  [87, 'alchemist', ['Alquimista visitante', 'Visiting alchemist'], ['Use a T26 para sortear as poções à venda hoje.', 'Use T26 to determine today’s potions for sale.']],
  [93, 'cleanup', ['Limpar os esgotos', 'Sewer cleanup'], ['Se for uma cidade, chegar à câmara final e sair com vida rende 2 de Reputação, além dos despojos.', 'In a city, reaching the final sewer room and making it out alive earns 2 Reputation in addition to the spoils.']],
  [96, 'storm', ['Presos pela tempestade', 'Trapped by the storm'], ['A companhia pode agir em ambientes internos. A saída e as atividades ao ar livre ficam bloqueadas pelo restante do dia.', 'The company can act indoors. Departures and outdoor activity are blocked for the rest of the day.']],
  [99, 'siege', ['O assentamento está sob ataque', 'The settlement is under attack'], ['Seis Guardas do Gelo atacam a muralha. Se a companhia pertencer à Guarda, os atacantes são Gigantes. Três guerreiros locais ajudam. A vitória rende 2 de Reputação e d10 pratas.', 'Six Iceguards attack the wall. If the company belongs to the Iceguard, Giants attack instead. Three local warriors help. Victory earns 2 Reputation and d10 silver.']],
  [100, 'outbreak', ['Surto no assentamento', 'Settlement outbreak'], ['A companhia é expulsa. Os portões ficam fechados para ela por dois dias.', 'The company is expelled. The gates are closed to it for two days.']],
] as const satisfies readonly (readonly [number, string, Text, Text])[]

export type SettlementChoice = {
  type: 'settlementChoice'; accept?: true; hero?: string; faces?: number[]; note?: string; key?: string; splitSilver?: true; companySize?: number; stolen?: StolenSilver[]; siegeAncestry?: string
}
export type StolenSilver = { hero: string; silver: number }
export type SewerRobbery = { key: string; size: number; shares: StolenSilver[] }
export type SewerCleanup = { key: string; reached?: true; completed?: true }
export type SettlementSiege = { cause: 'siege'; family: 'iceguard' | 'giant'; ancestry: string; key: string }
export type SettlementSkirmish = SettlementSiege | { cause: 'brawl' | 'crowd' | 'collectors'; companySize: number; key: string }
export type SettlementDefender = { profileId: string; namedId: string; name: Text }

export function settlementDefenders(siege?: SettlementSkirmish): SettlementDefender[] {
  if (siege?.cause !== 'siege') return []
  const ancestry = ancestries.find(entry => entry.id === siege.ancestry)
  if (!ancestry) return []
  const profileId = siege.ancestry === 'goblin' || siege.ancestry === 'orc' ? siege.ancestry : 'guard'
  return [1, 2, 3].map(index => ({ profileId, namedId: 'wall-defender-' + index,
    name: ['Guerreiro da muralha ' + index + ' · ' + ancestry.name, 'Wall warrior ' + index + ' · ' + ancestry.original] }))
}
type SheetEffect = { silver?: number; hp?: number | 'full'; clearConditions?: true; sickened?: true; fatigue?: number | 'all'; criticalLuck?: true; involuntary?: true }
export const streetRewardSilver = 20
export const settlementDice = { minstrels: [10, 6], offering: [6], fire: [6, 6] } as const
export const settlementFee = { minstrels: 5, offering: 5, tax: 10 } as const
export const bailSilver = 10
export const settlementDayEnd = (minute: number) => (Math.floor(minute / 1440) + 1) * 1440

export function settlementEvent(faces?: readonly number[]) {
  if (faces?.length !== 2 || faces.some(face => !Number.isInteger(face) || face < 1 || face > 10)) return
  const result = rollPercentile(faces)
  const [, id, title, detail] = rows.find(([last]) => result <= last)!
  return { id, title: title as Text, detail: detail as Text, result }
}

export function settlementEventAt(state: SoloState) {
  const event = settlementEvent(state.pending?.faces)
  if (event?.id === 'blackMarket' && collectorsAtArrival(state)) {
    const title: Text = ['Cobradores do mercado clandestino', 'Black-market debt collectors']
    const detail: Text = ['O prazo venceu. Um bando intercepta a companhia para cobrar a dívida vencida.',
      'The deadline has passed. A bandit warband intercepts the company over the overdue debt.']
    return { ...event, title, detail }
  }
  if (event?.id === 'cleanup' && state.locations.find(place => place.id === state.current)?.settlementType === 'fortress') {
    const detail: Text = ['A fortaleza fica fora do chamado para limpar os esgotos.', 'The call to clear the sewers only applies in cities.']
    return { ...event, detail }
  }
  return event
}

export function robbedSilver(choices: Decisions, key: string) {
  // Retain the original debit if saving the linked sheet succeeded before the library write.
  const prefix = key + '-stolen-'
  const receipt = choices.tracking?.soloCombatReceipts?.find(entry => entry.startsWith(prefix))
  const recorded = Number(receipt?.slice(prefix.length))
  if (Number.isInteger(recorded) && recorded > 0 && recorded < coin.gold / coin.silver) return recorded
  const { currency } = currentResources(deriveCharacter(choices), choices.tracking)
  return Math.floor((currency % coin.gold) / coin.silver)
}

export const sewerRobberyAt = (state: SoloState) => state.current ? state.sewerRobberies?.[state.current] : undefined

export function sewerCleanupAt(state: SoloState) {
  const cleanup = state.current ? state.settlementVisits?.[state.current]?.cleanup : undefined
  return cleanup?.completed ? undefined : cleanup
}

export const collectorsAtArrival = (state: SoloState) => !!state.marketDebt && debtAmount(state.marketDebt, state.minute) === 30

export function settlementHospitality(state: SoloState) {
  return !state.inside && !state.travel && !!state.current && (state.settlementVisits?.[state.current]?.hospitalityUntil ?? 0) > state.minute
}

export function settlementEntryClosed(state: SoloState, site?: string) {
  return !!site && (state.settlementVisits?.[site]?.entryClosedUntil ?? 0) > state.minute
}

export function settlementStorm(state: SoloState) {
  return !!state.current && (state.settlementVisits?.[state.current]?.stormUntil ?? 0) > state.minute
}

type EventPlan = {
  effects?: Record<string, SheetEffect>; expel?: number; arrest?: string; hospitality?: true
  storm?: true; tavernGame?: true; afterDark?: true; reputation?: number; detail?: Text; rewardSilver?: number; skirmish?: SettlementSkirmish; merchant?: 'blackMarket' | 'alchemist'; visitAlchemist?: true; cleanup?: SewerCleanup; robbery?: { city: string; case: SewerRobbery }
}

export function planSettlementEvent(state: SoloState, choice: SettlementChoice): EventPlan | undefined {
  if (state.pending?.id !== 'settlementEvent' || state.current !== state.settlementArrival?.site) return
  const event = settlementEventAt(state)
  if (!event || choice.hero && !state.party.includes(choice.hero)) return
  const { id } = event
  if (choice.stolen !== undefined && id !== 'thieves' || choice.siegeAncestry !== undefined && id !== 'siege') return
  const cityCleanup = id === 'cleanup' && state.locations.find(place => place.id === state.current)?.settlementType === 'city'
  if (choice.splitSilver && (!choice.accept || !['child', 'fire', 'patrol'].includes(id))) return
  const check = state.pending.check
  const crowdCheck = check?.kind === 'settlementInfluence' ? check : undefined
  const crowdSuccess = id === 'crowd' && crowdCheck && crowdCheck.d20 !== 1 && checkPassed(crowdCheck)
  const collectors = id === 'blackMarket' && collectorsAtArrival(state)
  const skirmish = !!choice.accept && (id === 'brawl' || id === 'crowd' && crowdCheck?.d20 === 1 || collectors)
  if (skirmish ? !Number.isInteger(choice.companySize) || choice.companySize! < 1 || choice.companySize! > state.party.length
    : choice.companySize !== undefined) return
  const dice: readonly number[] = !choice.accept ? [] : crowdSuccess ? [10]
    : id in settlementDice ? settlementDice[id as keyof typeof settlementDice] : []
  if ((choice.faces?.length ?? 0) !== dice.length || choice.faces?.some((face, index) => !Number.isInteger(face) || face < 1 || face > dice[index]!)) return
  const previouslyGuided = (cityCleanup || id === 'thieves' || id === 'siege') && !choice.accept && !choice.hero && choice.stolen === undefined && !!choice.note?.trim()
  if (choice.note && !previouslyGuided) return
  if (id === 'siege') {
    if (!choice.accept) return !choice.hero && choice.siegeAncestry === undefined ? { detail: previouslyGuided ? undefined
      : ['A guarnição assumiu a defesa da muralha.', 'The garrison took over the defense of the wall.'] } : undefined
    if (!choice.key || !choice.hero || !choice.siegeAncestry || !ancestries.some(entry => entry.id === choice.siegeAncestry)) return
    const family = state.iceguards?.includes(choice.hero) ? 'giant' : 'iceguard'
    return { skirmish: { cause: 'siege', key: choice.key, family, ancestry: choice.siegeAncestry },
      detail: ['A companhia seguiu para a muralha com três guerreiros aliados.',
        'The company headed to the wall with three allied warriors.'] }
  }
  if (id === 'thieves') {
    if (previouslyGuided) return {}
    const { key, stolen } = choice
    if (!choice.accept || !key || !stolen || choice.hero || new Set(stolen.map(entry => entry.hero)).size !== stolen.length
      || stolen.some(({ hero, silver }) => !state.party.includes(hero) || !Number.isInteger(silver) || silver < 1 || silver >= coin.gold / coin.silver)) return
    if (!stolen.length) return { detail: ['Os ladrões revistaram a companhia. Ninguém carregava pratas.',
      'The thieves searched the company. Nobody was carrying silver coins.'] }
    const origin = state.locations.find(place => place.id === state.current)
    const city = origin?.settlementType === 'city' ? origin.id : nearestMappedCity(state.current)
    if (!city) return
    const existing = state.sewerRobberies?.[city]
    const totals = new Map((existing?.shares ?? []).map(({ hero, silver }) => [hero, silver]))
    for (const { hero, silver } of stolen) totals.set(hero, (totals.get(hero) ?? 0) + silver)
    const amount = stolen.reduce((sum, entry) => sum + entry.silver, 0)
    return { effects: Object.fromEntries(stolen.map(({ hero, silver }) => [hero, { silver: -silver, involuntary: true }])),
      robbery: { city, case: { key: existing?.key ?? key, size: existing?.size ?? state.party.length,
        shares: [...totals].map(([hero, silver]) => ({ hero, silver })) } },
      detail: [amount + ' pratas roubadas. Um informante apontou a câmara final dos esgotos.',
        amount + ' silver stolen. A witness pointed to the final chamber of the sewers.'] }
  }
  if (id === 'cleanup') {
    if (choice.hero) return
    if (!choice.accept) return {}
    if (!choice.key || !state.party.length || !cityCleanup) return
    return { cleanup: sewerCleanupAt(state) ?? { key: choice.key },
      detail: ['A companhia aceitou a limpeza. Chegue à câmara final e volte à superfície para receber +2 de Reputação.',
        'The company took on the cleanup. Reach the final chamber and return to the surface to gain +2 Reputation.'] }
  }
  if (collectors) return skirmish && choice.key && !choice.hero
    ? { skirmish: { cause: 'collectors', companySize: choice.companySize!, key: choice.key } } : undefined
  if (id === 'alchemist' || id === 'blackMarket') {
    if (choice.hero || choice.accept && !choice.key) return
    if (id === 'blackMarket') return choice.accept ? { merchant: 'blackMarket' }
      : { detail: ['A companhia seguiu sem negociar.', 'The company moved on without trading.'] }
    const previous = state.current ? state.settlementVisits?.[state.current]?.alchemist : undefined
    const sold = !!previous?.bought && previous.until > state.minute
    return { visitAlchemist: true, merchant: choice.accept && !sold ? 'alchemist' : undefined,
      detail: sold ? ['A oferta de hoje já foi vendida.', 'Today’s offer has already been sold.']
        : ['O alquimista negocia neste assentamento até o fim do dia.', 'The alchemist trades in this settlement until the end of the day.'] }
  }
  if (id === 'brawl' || id === 'crowd') {
    if (choice.hero || state.pending.luckReroll) return
    if (!choice.accept) return !check ? { detail: ['A companhia seguiu seu caminho.', 'The company moved on.'] } : undefined
    if (!choice.key || id === 'crowd' && (!crowdCheck?.actor || !state.party.includes(crowdCheck.actor))) return
    if (skirmish) return { afterDark: id === 'crowd' ? true : undefined,
      skirmish: { cause: id, companySize: choice.companySize!, key: choice.key },
      detail: id === 'brawl' ? ['A companhia interveio para defender a loja.', 'The company intervened to defend the shop.']
        : ['Um 1 natural provocou uma briga. Prepare o combate.', 'A natural 1 started a fight. Prepare for combat.'] }
    if (!crowdCheck?.actor) return
    if (!crowdSuccess) return { afterDark: true, effects: Object.fromEntries(state.party.map(hero => [hero, { fatigue: 2 }])),
      detail: ['A companhia não acalmou a multidão. Cada integrante ganha até 2 Fadiga.', 'The company failed to calm the crowd. Each member gains up to 2 Fatigue.'] }
    const silver = choice.faces![0]!
    return { afterDark: true, reputation: 1, rewardSilver: silver,
      effects: crowdCheck.d20 === 20 ? { [crowdCheck.actor]: { criticalLuck: true } } : undefined,
      detail: [`A companhia acalmou a multidão. +1 Reputação e ${silver} pratas.`, `The company calmed the crowd. +1 Reputation and ${silver} silver.`] }
  }
  if (id === 'child') {
    if (choice.hero || state.pending.luckReroll) return
    if (!choice.accept) return !check ? { detail: ['A companhia seguiu sem procurar.', 'The company moved on without searching.'] } : undefined
    if (check?.kind !== 'settlementSearch' || !check.actor || !choice.key) return
    const effects: Record<string, SheetEffect> = {
      [check.actor]: { ...(!choice.splitSilver && { silver: 10 }), ...(check.d20 === 20 && { criticalLuck: true }) },
    }
    return checkPassed(check) ? { afterDark: true, effects: choice.splitSilver && check.d20 !== 20 ? undefined : effects,
      ...(choice.splitSilver && { rewardSilver: 10 }),
      detail: ['A mãe foi encontrada. A busca rendeu 10 pratas.', 'The mother was found. The search earned 10 silver.'] }
      : { afterDark: true, detail: ['A busca terminou sem encontrar a mãe da criança.', 'The search ended without finding the child’s mother.'] }
  }
  if (!choice.accept) {
    if (choice.hero || !['quiet', 'parade', 'tax', 'minstrels', 'offering', 'tavernGame'].includes(id)) return
    return id === 'tax' ? { expel: settlementDayEnd(state.minute), reputation: -2,
      detail: ['A companhia saiu sem pagar e só pode retornar a partir do próximo dia.', 'The company left without paying and can return from the next day.'] }
      : id === 'minstrels' || id === 'offering' || id === 'tavernGame' ? { detail: ['A companhia recusou a oferta.', 'The company declined the offer.'] } : {}
  }
  const hero = choice.hero
  const paidWork = id === 'fire' || id === 'patrol'
  const requiresHero = ['tax', 'minstrels', 'offering', 'healer', 'arrest'].includes(id) || paidWork && !choice.splitSilver
  if (requiresHero !== !!hero || !choice.key) return
  if (id === 'arrest') return { arrest: hero }
  if (id === 'friend' || id === 'work') return { hospitality: true, ...(id === 'work' && { afterDark: true as const }),
    detail: ['Comida e pouso disponíveis hoje no Descanso.', 'Food and lodging are available when resting today.'] }
  if (id === 'storm') return { storm: true }
  if (id === 'tavernGame' && state.party.length) return { tavernGame: true }
  if (id === 'outbreak') return { expel: state.minute + 48 * 60 }
  if (paidWork) {
    const silver = id === 'patrol' ? 10 : choice.faces!.reduce((sum, face) => sum + face, 0)
    return { ...(choice.splitSilver ? { rewardSilver: silver } : { effects: { [hero!]: { silver } } }),
      afterDark: true, ...(id === 'patrol' && { hospitality: true as const }),
      detail: [silver + ' pratas recebidas. A companhia está livre ao anoitecer.', silver + ' silver received. The company is free at nightfall.'] }
  }
  if (!hero) return
  if (id === 'tax') return { effects: { [hero]: { silver: -10 } }, detail: ['A companhia pagou 10 pratas pela entrada.', 'The company paid 10 silver to enter.'] }
  if (id === 'healer') return { effects: { [hero]: { hp: 'full', clearConditions: true } } }
  if (id !== 'minstrels' && id !== 'offering') return
  const [first, second] = choice.faces!
  const blessing: SheetEffect = id === 'minstrels' ? { hp: first, fatigue: -second! } : first! <= 3 ? { hp: 5 } : { fatigue: 'all' }
  const effects = Object.fromEntries(state.party.map(member => [member, { ...blessing, ...(member === hero && { silver: -5 }) }]))
  const detail: Text = id === 'minstrels' ? [`A canção recupera ${first} PV e remove até ${second} Fadiga.`, `The song restores ${first} HP and removes up to ${second} Fatigue.`]
    : first! <= 3 ? ['A bênção recupera 5 PV por integrante.', 'The blessing restores 5 HP per member.'] : ['A bênção remove toda a Fadiga.', 'The blessing clears all Fatigue.']
  return { effects, detail }
}

export function applySettlementEffect(choices: Decisions, effect: SheetEffect, key: string) {
  const tracking = choices.tracking
  if (tracking?.soloCombatReceipts?.includes(key)) return choices
  const sheet = deriveCharacter(choices)
  const resources = currentResources(sheet, tracking)
  const currency = resources.currency + (effect.silver ?? 0) * coin.silver
  if (currency < 0 || effect.silver !== undefined && effect.silver < 0 && !effect.involuntary && !resources.hp) return
  const { hp, maxHp, fatigue } = resources
  const nextHp = hp !== null && maxHp !== null && hp > 0 && effect.hp !== undefined
    ? effect.hp === 'full' ? maxHp : Math.min(maxHp, Math.max(0, hp + effect.hp)) : undefined
  const nextFatigue = hp !== null && hp > 0 && effect.fatigue !== undefined ? effect.fatigue === 'all' ? 0 : Math.min(5, Math.max(0, fatigue + effect.fatigue)) : undefined
  const sickened = effect.sickened && !!hp && !sheet.immunities.some(id => id === 'sickened') && !tracking?.conditions?.some(condition => condition.id === 'sickened')
  return { ...choices, tracking: { ...tracking,
    ...(effect.silver !== undefined && { currency }),
    ...(nextHp !== undefined && { hp: nextHp }),
    ...(effect.criticalLuck && resources.luck !== null && { luck: resources.luck + 1 }),
    ...(nextFatigue !== undefined && { fatigue: nextFatigue, soloFatigue: true as const }),
    ...(hp && effect.clearConditions ? { conditions: [], concentration: [] }
      : sickened ? { conditions: [...(tracking?.conditions ?? []), { id: 'sickened' as const, note: '' }] } : {}),
    soloCombatReceipts: [...(tracking?.soloCombatReceipts ?? []), key].slice(-4096),
  } }
}
