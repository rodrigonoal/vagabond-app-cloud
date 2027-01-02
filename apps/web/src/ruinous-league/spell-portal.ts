import { deriveCharacter } from '@vagabond/domain/character'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { portalGround, portalPassage } from '@vagabond/domain/gm-spell-zones'
import type { GmEncounter, GmHero, GmToken } from '@vagabond/domain/gm-table'
import { spellForCalculator } from '@vagabond/domain/spell-calculator'
import type { QuickDiceResult } from '@vagabond/domain/quick-roll'
import { leagueCombatHero } from './combat-hero'
import { criticalCast, checkAccomplishment, awardCritical } from './combat-dice'
import { leagueLeylineFavor } from './combat-leyline'
import type { LeagueBattle } from './combat-round'
import { displacedTarget, rollTargetCheck, targetTotal, type TargetRoll } from './displacement'
import { leagueAntimagicCoverage, leagueHeroInAntimagic } from './enemy-antimagic'
import type { CastRequest } from './hero-spell'
import type { PartyHero } from './party-save'
import { isAreaDelivery, leagueSpellArea } from './spell-area'
import { fogHindersCast } from './spell-field'

export const portalLabel = (point?: GmPoint) => point ? (point.x + 1) + ', ' + (point.y + 1) : '—'

export type PortalAim = { first: GmPoint; exit: GmPoint; side: number }

export function portalPlan(board: GmEncounter, hero: PartyHero, request: CastRequest) {
  const aim = request.portal
  if (!aim?.first || !aim.exit || [aim.first, aim.exit].some(point => !Number.isInteger(point.x) || !Number.isInteger(point.y))
    || request.targets.length || !Number.isInteger(aim.side) || aim.side < 1 || aim.side > 6 ||
    leagueHeroInAntimagic(board, hero.id)) return
  const area = isAreaDelivery(request.delivery) ? leagueSpellArea(board, hero.id, request)?.cells : undefined
  if (isAreaDelivery(request.delivery) ? !area?.length : request.aim || request.areaSteps || request.lineHeightSteps || request.lineWidthSteps) return
  const suppressed = leagueAntimagicCoverage(board)
  if (suppressed && [aim.first, aim.exit].some(point =>
    gmFootprintCells({ ...point, width: aim.side, height: aim.side }).some(suppressed))) return
  const placed = portalGround(board, [leagueCombatHero(hero)], {
    actor: { type: 'hero', id: hero.id }, targets: [], delivery: request.delivery,
    aim: aim.first, portalExit: aim.exit, portalSide: aim.side, concentrate: request.focus, area,
  })
  const zone = placed?.spellZones.at(-1)
  if (!placed || !zone) return
  return { encounter: { ...placed, spellZones: placed.spellZones.map(z => z !== zone ? z : { ...z, portalSource: request.source }) },
    receipt: { spell: 'portal' as const, zone: zone.id, cells: aim.side ** 2 * 2 } }
}

export type PortalTrip = { zone: number; token: number; point: GmPoint }
export type PortalCheck = PortalTrip & { kind: 'portal-check'; check: QuickDiceResult; displacement?: number }
export type PortalCommand = (PortalTrip & { kind: 'portal-cross'; choice?: TargetRoll })
  | { kind: 'portal-reroll'; choice: TargetRoll } | { kind: 'portal-accept'; takeLuck?: true }

// A concealed floor trigger is part of the ground, not an occupied landing.
// Never expose it as a hole in the teleport preview or as a traveler.
export function teleportTerrain(board: GmEncounter) {
  const tokens = board.tokens.filter(t => !(t.kind === 'object' && t.symbol === 'zap' && !t.terrain && !t.door))
  return tokens.length === board.tokens.length ? board : { ...board, tokens }
}

export function passagePlan(board: GmEncounter, party: readonly GmHero[], zoneId: number, token: GmToken) {
  const zone = board.spellZones?.find(z => z.kind === 'portal' && z.id === zoneId)
  if (!zone || token.publication?.visible === false || token.leyline || token.scenery || token.spiderWeb || token.spellIce ||
    token.heroId && !party.some(h => h.id === token.heroId && h.hp) ||
    token.enemyId && !board.enemies.some(e => e.id === token.enemyId && e.hp)) return
  const suppressed = leagueAntimagicCoverage(board)
  if (suppressed && (zone.cells.some(point => gmFootprintCells({ ...point, width: zone.side, height: zone.side }).some(suppressed))
    || gmFootprintCells(token).some(suppressed) || leagueHeroInAntimagic(board, zone.caster))) return
  // The League keeps Focus on the battle, the Desk keeps it on the caster.
  const projected = zone.duration === 'focus' ? { ...board, tokens: board.tokens.map(t => t.heroId === zone.caster
    ? { ...t, spellFocus: [{ spell: 'portal', mode: 'effect' as const }] } : t) } : board
  const passage = portalPassage(teleportTerrain(projected), party, zone.id, token.id)
  if (!passage) return
  return { ...passage, zone, accepts: (p: GmPoint) => passage.accepts(p) &&
    !(suppressed && gmFootprintCells({ ...token, x: p.x, y: p.y }).some(suppressed)) }
}

export function travelDetails(board: GmEncounter, party: readonly GmHero[], members: readonly PartyHero[], trip: PortalTrip) {
  const token = board.tokens.find(t => t.id === trip.token)
  const plan = token && passagePlan(board, party, trip.zone, token)
  if (!plan || !trip.point || !plan.accepts(trip.point)) return
  const { caster, cost, zone } = plan
  const hero = members.find(h => h.id === caster.id && !h.fallen)
  if (!hero) return
  const difficulty = spellForCalculator(deriveCharacter(hero.choices), 'portal')?.casts[zone.portalSource ?? 0]?.difficulty
  if (difficulty == null) return
  const enemy = plan.token.enemyId
  const unwilling = !!cost && !plan.token.heroId
  const edge = leagueLeylineFavor(board, caster.id) - Number(caster.conditions.includes('confused'))
    - Number(caster.conditions.includes('blinded')) - Number(enemy && fogHindersCast(board, caster.id, [{ kind: 'enemy', id: enemy }]) || false)
  return { hero, caster, cost, unwilling, edge, difficulty, displaced: !!enemy && displacedTarget(board, enemy) }
}

export function crossLeaguePortal(state: LeagueBattle, party: GmHero[], command: PortalCommand): LeagueBattle | undefined {
  const pending = state.pending?.kind === 'portal-check' ? state.pending : undefined
  if (state.phase !== 'heroes' || (command.kind === 'portal-cross' ? state.pending : !pending)) return
  const trip = command.kind === 'portal-cross' ? command : pending!
  const info = travelDetails(state.encounter, party, state.heroes, trip)
  if (!info) return
  const { hero, caster, cost, unwilling, edge, difficulty, displaced } = info
  const mana = caster.mana ?? 0
  if (!pending && cost > mana) return
  const replace = (next: PartyHero) => state.heroes.map(h => h.id === hero.id ? next : h)
  const pay = (h: PartyHero) => cost ? { ...h, choices: { ...h.choices, tracking: { ...h.choices.tracking, mana: mana - cost } } } : h
  if (unwilling && command.kind !== 'portal-accept') {
    const rolled = rollTargetCheck({ hero, random: state.random, check: pending?.check, displacement: pending?.displacement },
      edge, command.choice ?? 'roll', displaced)
    if (!rolled) return
    return { ...state, random: rolled.random, heroes: replace(pending ? rolled.hero : pay(rolled.hero)),
      pending: { kind: 'portal-check', token: trip.token, zone: trip.zone, point: trip.point, check: rolled.check,
        displacement: 'displacement' in rolled ? rolled.displacement : undefined } }
  }
  if (!unwilling && (command.kind !== 'portal-cross' || command.choice)) return
  const success = !pending || targetTotal(pending) >= difficulty
  const takeLuck = command.kind === 'portal-accept' && command.takeLuck
  const critical = criticalCast(hero, pending?.check.groups[0].dice[0][0])
  if (takeLuck && !critical) return
  const mark = checkAccomplishment(pending?.check, success)
  const updated = !pending ? pay(hero) : awardCritical(hero, critical, takeLuck)
  return { ...state, heroes: replace(updated), pending: undefined,
    ...(mark && { checkMarks: [...new Set([...state.checkMarks ?? [], mark])] }),
    encounter: !success ? state.encounter : { ...state.encounter, tokens: state.encounter.tokens.map(t =>
      t.id !== trip.token ? t : { ...t, x: trip.point.x, y: trip.point.y }) } }
}
