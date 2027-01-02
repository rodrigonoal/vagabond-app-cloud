import { gmReflexCrit } from '@vagabond/domain/gm-hero-combat'
import { criticalLuck } from './combat-dice'
import { potionBody } from './potion-time'
import { gmDruidProfile } from '@vagabond/domain/gm-druid'
import { trackedStatistics } from '@vagabond/domain/tracked-statistics'
import { spendLeagueStudy } from './study'
import { deriveCharacter } from '@vagabond/domain/character'
import { coin } from '@vagabond/domain/choices'
import { gmStepCountdown } from '@vagabond/domain/gm-tactical-events'
import type { QuickDiceFace } from '@vagabond/domain/quick-roll'
import { planInventoryReceipt } from '@vagabond/domain/sheet-inventory'
import { currentResources, sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import { gmRuleTables } from '@vagabond/rulebook/gm-rule-tables'
import { arriveFromExpedition, beginExpedition, markExpedition } from './expedition-xp'
import { leagueDice } from './league-dice'
import type { PartyHero, PartySave } from './party-save'
import type { RoadCheck, RoadCheckKind, RoadFind, RoadPace, RoadState, RoadWeather } from './road-state'

const complicationTable = gmRuleTables.find(({ id }) => id === 'complicacoes')!
export const roadResult = (code: number) => complicationTable.rows.find(({ first, last }) => code >= first && code <= last)
export const paceMultiplier = { slow: .5, normal: 1, fast: 2 } satisfies Record<RoadPace, number>

function roadDice(seed: number) {
  const dice = leagueDice(seed)
  return {
    get state() { return dice.state },
    roll(sides: QuickDiceFace) {
      return dice.roll([{ sides, count: 1 }]).groups[0].dice[0]
    },
  }
}

export function roadWeatherAfterShift(road: RoadState): RoadState {
  const dice = roadDice(road.random)
  const weather: RoadState['weather'] = {}
  for (const [effect, die] of Object.entries(road.weather)) {
    const stepped = gmStepCountdown(die, dice.roll(die)[0])
    if (stepped === 4 || stepped === 6) weather[effect as RoadWeather] = stepped
  }
  return { ...road, random: dice.state, weather }
}

export function roadCheckData(hero: PartyHero, kind: RoadCheckKind) {
  const sheet = deriveCharacter(hero.choices)
  const tracking = hero.choices.tracking
  const form = gmDruidProfile(potionBody(hero))
  const conditions = sheetConditionEffects(sheet, tracking, form?.profile).active
  const skill = kind === 'survival' || kind === 'forage'
  const { saves, armor } = trackedStatistics(sheet, tracking)
  const difficulty = skill ? sheet.skillList.find(({ id }) => id === 'survival')?.difficulty
    : saves.find(({ id }) => id === kind)?.difficulty
  const favor = (kind === 'survival' || kind === 'endure') && sheet.features.some(({ id }) => id === 'survivalist')
  const hinder = skill && conditions.has('confused')
  const unable = kind === 'reflex' && conditions.has('incapacitated')
  const criticalAt = kind === 'reflex' ? gmReflexCrit(sheet) ?? 20 : 20
  return { sheet, criticalAt, armor: form?.profile.armor ?? armor, difficulty, favor, hinder, unable }
}

function roadCheck(hero: PartyHero, kind: RoadCheckKind, fog = false): RoadCheck {
  const { favor, hinder } = roadCheckData(hero, kind)
  return { hero: hero.id, kind, edge: (Number(favor) - Number(hinder || fog)) as RoadCheck['edge'] }
}

export function canForage(hero: PartyHero, pace?: RoadPace) {
  const { sheet, difficulty } = roadCheckData(hero, 'forage')
  return !hero.fallen && difficulty != null && (currentResources(sheet, hero.choices.tracking).hp ?? 0) > 0
    && !sheetConditionEffects(sheet, hero.choices.tracking).active.has('incapacitated')
    && (pace === undefined || pace === 'slow' || sheet.countPerk('scout') > 0
      || pace === 'normal' && sheet.features.some(({ id }) => id === 'survivalist'))
}

function exposureCheck(hero: PartyHero, weather: RoadState['weather']): RoadCheck | undefined {
  const exposure = weather.heat ? 'Fogo' : weather.cold ? 'Frio' : undefined
  if (!exposure) return
  const { sheet } = roadCheckData(hero, 'endure')
  if ((currentResources(sheet, hero.choices.tracking).hp ?? 0) > 0 && !sheet.damageImmunities.includes(exposure)) return roadCheck(hero, 'endure')
}

export function startRoadForaging(before: PartySave, advanced: PartySave, foragers: readonly number[], seed: number): PartySave | undefined {
  if (before.distanceFromTown <= 0 || before.road?.pending || !foragers.length) return
  const selected = advanced.heroes.filter((hero) => foragers.includes(hero.id) && canForage(hero))
  if (!selected.length) return advanced.lastSickness?.hits.some(({ hero, fallen }) => fallen && foragers.includes(hero)) ? advanced : undefined
  const prior = before.road ?? { random: seed || 1, weather: {} }
  const exposure = advanced.heroes.flatMap((hero) => exposureCheck(hero, prior.weather) ?? [])
  const checks = [...exposure, ...selected.map((hero) => roadCheck(hero, 'forage', !!prior.weather.fog))]
  return { ...advanced, road: { ...advanced.road ?? prior, last: undefined, receipts: undefined, pending: { destination: before.distanceFromTown, checks } } }
}

export function startRoadComplication(before: PartySave, advanced: PartySave, navigator: number, destination: number, seed: number,
  pace: RoadPace = 'normal', foragers: readonly number[] = []): PartySave {
  if (advanced.lastSickness?.hits.some(({ fallen }) => fallen)) return beginExpedition(advanced, before.elapsedShifts)
  const prior = before.road ?? { random: seed || 1, weather: {} }
  const dice = roadDice(advanced.road?.random ?? prior.random)
  const rolled = dice.roll(66)
  let discarded: number | undefined
  if (pace !== 'normal') {
    rolled.push(dice.roll(6)[0])
    const outlier = pace === 'slow' ? Math.min(...rolled) : Math.max(...rolled)
    discarded = rolled.splice(rolled.indexOf(outlier), 1)[0]
  }
  const [first, second] = rolled
  const code = first * 10 + second
  const weather = { ...advanced.road?.weather }
  const checks: RoadCheck[] = []
  // Exposure that was active during this Shift still calls for its Save if it clears at the end.
  for (const hero of advanced.heroes) {
    const { sheet } = roadCheckData(hero, 'endure')
    const hp = currentResources(sheet, hero.choices.tracking).hp ?? 0
    if (!hp) continue
    if (code === 12 && hero.id === navigator && !sheet.countPerk('scout')) checks.push(roadCheck(hero, 'survival', !!prior.weather.fog))
    if (code === 11) checks.push(roadCheck(hero, 'reflex', !!prior.weather.fog))
    const exposure = exposureCheck(hero, prior.weather)
    if (exposure) checks.push(exposure)
  }
  for (const hero of advanced.heroes) {
    if (foragers.includes(hero.id) && canForage(hero, pace)) checks.push(roadCheck(hero, 'forage', !!prior.weather.fog))
  }
  if (code === 13) weather.fog = 6
  if (code === 14 || code === 15) weather.storm = 6
  if (code === 16) {
    delete weather.heat
    delete weather.cold
    weather[dice.roll(6)[0] <= 3 ? 'cold' : 'heat'] = 6
  }
  const journey = { origin: before.distanceFromTown, destination, pace,
    navigator: before.heroes.find(({ id }) => id === navigator)?.choices.name.trim() ?? '' }
  const last = { journey, faces: [first, second] as [number, number], discarded, ...(code === 11 && { harm: dice.roll(6)[0] }) }
  const pending = checks.length ? { destination, checks } : undefined
  const traveled = beginExpedition({ ...advanced, road: { random: dice.state, weather, last, pending } }, before.elapsedShifts)
  return pending ? traveled : arriveFromExpedition(traveled, destination)
}

export function rollRoadCheck(party: PartySave, spend: 'study' | 'favor' | 'reroll' | 'edge' | 'none'): PartySave | undefined {
  const road = party.road
  const pending = road?.pending
  const check = pending?.checks[0]
  const hero = party.heroes.find(({ id }) => id === check?.hero)
  if (!road || !pending || pending.find || !check || !hero) return
  if (check.face === undefined ? spend === 'reroll' || spend === 'edge'
    : spend !== 'reroll' && !(spend === 'edge' && check.edgeFace !== undefined)) return
  const { sheet, unable } = roadCheckData(hero, check.kind)
  if (unable) return
  const luck = currentResources(sheet, hero.choices.tracking).luck ?? 0
  const favor = spend === 'favor' || spend === 'study'
  if (favor && check.edge === 1) return
  const paid = spend === 'none' ? hero : spend === 'study' ? spendLeagueStudy(hero) : luck < 1 ? undefined
    : { ...hero, choices: { ...hero.choices, tracking: { ...hero.choices.tracking, luck: luck - 1 } } }
  if (!paid) return
  const dice = roadDice(road.random)
  const edge = favor ? check.edge === -1 ? 0 : 1 : check.edge
  const face = spend === 'edge' ? check.face : dice.roll(20)[0]
  const edgeFace = edge ? spend === 'reroll' ? check.edgeFace : dice.roll(6)[0] : undefined
  const heroes = party.heroes.map((entry) => entry === hero ? paid : entry)
  return { ...party, heroes, road: { ...road, random: dice.state, pending: { ...pending, checks: [
    { ...check, face, edge, edgeFace }, ...pending.checks.slice(1),
  ] } } }
}

export function roadCheckPasses(check: RoadCheck, difficulty: number | null | undefined) {
  return check.face !== undefined && difficulty != null && check.face + check.edge * (check.edgeFace ?? 0) >= difficulty
}

export type RoadCritical = 'luck' | 'save' | 'forage'

export function roadCheckMark(check: RoadCheck, passed: boolean, critical?: RoadCritical) {
  if (check.face === undefined) return
  if (!passed) return critical === 'save' ? undefined : 'failed'
  if (check.edge === -1) return 'hindered'
}

export function resolveRoadCheck(party: PartySave, critical?: RoadCritical): PartySave | undefined {
  const road = party.road
  const pending = road?.pending
  const check = pending?.checks[0]
  const hero = party.heroes.find(({ id }) => id === check?.hero)
  if (!road || !pending || pending.find || !check || !hero) return
  const { sheet, armor, difficulty, unable, criticalAt } = roadCheckData(hero, check.kind)
  if (check.face === undefined && !unable) return
  const isCrit = !unable && (check.face ?? 0) >= criticalAt
  if (isCrit !== !!critical || critical === 'save' && (check.kind === 'survival' || check.kind === 'forage')
    || critical === 'forage' && check.kind !== 'forage') return
  const current = currentResources(sheet, hero.choices.tracking)
  const passedCheck = !unable && roadCheckPasses(check, difficulty)
  const passes = passedCheck || critical === 'save'
  const damage = !passes && check.kind === 'reflex' && !sheet.damageImmunities.includes('Contusão')
    ? Math.max(0, (road.last?.harm ?? 0) - (armor ?? 0)) : 0
  const fatigue = !passes && check.kind === 'endure' ? Math.min(5, current.fatigue + 1) : current.fatigue
  const hp = fatigue === 5 ? 0 : Math.max(0, (current.hp ?? 0) - damage)
  const luck = (current.luck ?? 0) + (isCrit ? criticalLuck(hero, critical === 'luck') : 0)
  const heroes = party.heroes.map((entry) => entry.id === hero.id ? {
    ...entry, ...(current.hp && hp === 0 && { fallen: true as const }),
    choices: { ...entry.choices, tracking: { ...entry.choices.tracking, fatigue, hp, luck } },
  } : entry)
  const destination = !passes && check.kind === 'survival' ? party.distanceFromTown : pending.destination
  const checks = pending.checks.slice(1).filter(({ hero: id }) => id !== hero.id || hp > 0)
  const dice = roadDice(road.random)
  const find = passes && check.kind === 'forage' ? { hero: hero.id, face: dice.roll(6)[0], doubled: critical === 'forage' } : undefined
  const updated = { ...party, heroes }
  const mark = !unable && roadCheckMark(check, passedCheck, critical)
  const resolved = mark ? markExpedition(updated, mark) : updated
  const effect = check.kind === 'reflex' ? { kind: 'hp' as const, amount: (current.hp ?? 0) - hp }
    : check.kind === 'endure' ? { kind: 'fatigue' as const, amount: fatigue - current.fatigue } : undefined
  const receipts = effect ? [...road.receipts ?? [], { name: hero.choices.name, ...effect }] : road.receipts
  return finishRoadStep(resolved, { ...road, random: dice.state, receipts }, { destination, checks, find })
}

function finishRoadStep(party: PartySave, road: RoadState, pending: NonNullable<RoadState['pending']>): PartySave {
  const waiting = pending.checks.length > 0 || pending.find !== undefined
  const updated = { ...party, road: { ...road, pending: waiting ? pending : undefined } }
  return waiting ? updated : arriveFromExpedition(updated, pending.destination)
}

export const roadFindYield = ({ face, doubled }: RoadFind) => face * (doubled ? 2 : 1)

export function claimRoadFind(party: PartySave, claim?: { hero: number; kind: 'rations' | 'materials'; quantity: number }): PartySave | undefined {
  const road = party.road
  const pending = road?.pending
  const find = pending?.find
  if (!road || !pending || !find) return
  if (!claim) return finishRoadStep(party, road, { ...pending, find: undefined })
  const recipient = party.heroes.find(({ id }) => id === claim.hero)
  if (!recipient || !canForage(recipient) || !Number.isSafeInteger(claim.quantity)
    || claim.quantity < 1 || claim.quantity > roadFindYield(find)) return
  const { choices } = recipient
  const receipt = planInventoryReceipt(choices, deriveCharacter(choices), claim.kind === 'rations'
    ? { id: 'rations', quantity: claim.quantity }
    : { id: 'materials', quantity: claim.quantity, materialValue: 5 * coin.silver })
  if ('error' in receipt) return
  return finishRoadStep({ ...party, heroes: party.heroes.map((hero) => hero.id === recipient.id
    ? { ...hero, choices: { ...choices, ...receipt.patch } } : hero) },
    { ...road, receipts: [...road.receipts ?? [], { name: choices.name, kind: claim.kind, amount: claim.quantity }] },
    { ...pending, find: undefined })
}
