import { gmFootprintCells, gmFootprintsOverlap, type GmPoint } from '@vagabond/domain/gm-grid'
import { gmGasOccupants } from '@vagabond/domain/gm-spell-zones'
import { gmLimits, linkedToken, nextGmId, type GmEncounter, type GmSpellZone, type GmToken } from '@vagabond/domain/gm-table'
import { leagueCombatHero, recordLeagueCombatHero } from './combat-hero'
import type { LeagueBattle } from './combat-round'
import { leagueEnemyInAntimagic, leagueHeroInAntimagic } from './enemy-antimagic'
import type { CastRequest } from './hero-spell'
import type { PartySave } from './party-save'
import { isAreaDelivery, leagueSpellArea } from './spell-area'

export type Cloud = 'gas' | 'fog'
export const isCloud = (spell: unknown): spell is Cloud => spell === 'gas' || spell === 'fog'
export type CloudFocus = { spell: Cloud; zone: number; waiting?: true; source: number; paidThrough: number; targets: number[]; enemies: number[]; damage?: true }
export type CloudReceipt = { spell: Cloud; zone: number; cells: number; hour?: true }

export const inFog = (board: GmEncounter, ...tokens: (GmToken | undefined)[]) =>
  !!board.spellZones?.some(zone => zone.kind === 'fog' && tokens.some(t => !!t && zone.cells.some(cell => gmFootprintsOverlap(t, cell))))

export function fogHindersCast(board: GmEncounter, hero: number, targets: readonly { kind: string; id: number }[]) {
  if (!board.spellZones?.some(zone => zone.kind === 'fog')) return false
  return inFog(board, linkedToken(board, { type: 'hero', id: hero })) || !!targets.length && targets.every(target =>
    inFog(board, target.kind === 'ice' ? board.tokens.find(t => t.id === target.id)
      : linkedToken(board, { type: target.kind === 'hero' ? 'hero' : 'creature', id: target.id })))
}

export function cloudFootprint(board: GmEncounter, caster: number, request: CastRequest) {
  if (isAreaDelivery(request.delivery) && request.delivery !== 'aura') return leagueSpellArea(board, caster, request)?.cells ?? []
  // Touch and Remote cover a square per target. An Aura is selective.
  return request.targets.flatMap(id => {
    const target = linkedToken(board, { type: 'creature', id })
    return target ? [{ x: target.x, y: target.y }] : []
  })
}

export function castCloud(board: GmEncounter, caster: number, spell: Cloud, cells: GmPoint[], focus: boolean, hour: boolean) {
  const prior = board.spellZones ?? []
  const zone: GmSpellZone = { id: nextGmId(prior), kind: spell, caster, cells,
    duration: hour ? 'hour' : focus ? 'focus' : 'round', ...(hour && { scenes: 6 }) }
  const receipt: CloudReceipt = { spell, zone: zone.id, cells: cells.length, ...(hour && { hour: true }) }
  return { encounter: { ...board, spellZones: [...prior, zone] }, receipt }
}

export function disperseGas(board: GmEncounter, wind: GmPoint[]) {
  const spellZones = board.spellZones?.filter(zone => zone.kind !== 'gas' || !wind.some(p => zone.cells.some(cell => cell.x === p.x && cell.y === p.y)))
  return spellZones?.length === board.spellZones?.length ? board : { ...board, spellZones }
}

export function cloudOccupants(board: GmEncounter, zone: GmSpellZone, living: Set<number>) {
  const cells = new Set(zone.cells.map(p => p.x + p.y * gmLimits.maxGrid))
  const occupants = board.tokens.filter(t => t.kind !== 'object' && gmFootprintCells(t).some(p => cells.has(p.x + p.y * gmLimits.maxGrid)))
  return { targets: occupants.flatMap(t => t.heroId && living.has(t.heroId) ? [t.heroId] : []),
    enemies: occupants.flatMap(t => t.enemyId && board.enemies.some(e => e.id === t.enemyId && e.hp) ? [t.enemyId] : []) }
}

export function extendGas(board: GmEncounter, zone: number) {
  return { ...board, spellZones: board.spellZones?.map(field => field.id === zone && field.kind === 'gas'
    ? { ...field, duration: 'hour' as const, scenes: 6 } : field) }
}

export function expireRoundClouds(board: GmEncounter) {
  return board.spellZones?.some(zone => isCloud(zone.kind) && zone.duration === 'round')
    ? { ...board, spellZones: board.spellZones.filter(zone => !isCloud(zone.kind) || zone.duration !== 'round') } : board
}

export function advanceCloudTime(party: PartySave, elapsed = 6): PartySave {
  const { exploration } = party
  if (!exploration?.rooms.some(room => room.spellZones?.some(zone => zone.scenes))) return party
  const rooms = exploration.rooms.map(room => !room.spellZones?.some(zone => zone.scenes) ? room : { ...room,
    spellZones: room.spellZones.flatMap(zone => !zone.scenes ? [zone] : zone.scenes <= elapsed ? [] : [{ ...zone, scenes: zone.scenes - elapsed }]) })
  return { ...party, exploration: { ...exploration, rooms } }
}

export function syncClouds(state: LeagueBattle): LeagueBattle {
  const { encounter, phase } = state
  const active = phase === 'heroes' || phase === 'enemies' || phase === 'surprise'
  const zones = encounter.spellZones
  if (!zones?.length && !encounter.enemies.some(e => e.effects?.some(f => f.gasCloud)) &&
    !Object.values(state.effects).some(list => list.some(f => f.gasCloud))) return state
  const spellZones = zones?.filter(zone => !isCloud(zone.kind) || zone.duration === 'hour' ||
    active && (zone.duration !== 'focus' || state.focus?.[zone.caster]?.some(entry => 'zone' in entry && entry.zone === zone.id)))
  const board = zones?.length === spellZones?.length ? encounter : { ...encounter, spellZones }
  const actors = state.heroes.map(hero => leagueCombatHero(hero, state.effects[hero.id]))
  // While the first-entry decision is pending, the cloud is visible on the
  // floor but has yet to affect the entrant. Other clouds still apply.
  const exposed = active ? spellZones?.filter(zone => zone.kind === 'gas' && !state.focus?.[zone.caster]?.some(entry =>
    'zone' in entry && entry.zone === zone.id && entry.waiting && (entry.enemies.length || entry.targets.some(id => id !== zone.caster)))) : []
  const gas = gmGasOccupants({ ...board, spellZones: exposed }, actors, token => token.heroId
    ? leagueHeroInAntimagic(board, token.heroId) : !!token.enemyId && leagueEnemyInAntimagic(board, token.enemyId))
  const effects = { ...state.effects }
  const heroes = state.heroes.map((hero, index) => {
    const actor = gas.heroes[index]
    if (actor === actors[index]) return hero
    effects[hero.id] = actor.effects ?? []
    return recordLeagueCombatHero(hero, actor, state.effects[hero.id])
  })
  const updated = { ...board, enemies: gas.enemies }
  const pending = state.pending
  return { ...state, encounter: updated, effects, heroes,
    pending: pending?.kind === 'defense' ? { ...pending, exchange: { ...pending.exchange, encounter: updated,
      heroes: pending.exchange.heroes.map(actor => {
        const index = actors.findIndex(source => source.id === actor.id)
        return index < 0 || actors[index] === gas.heroes[index] ? actor
          : { ...actor, effects: gas.heroes[index].effects, conditions: gas.heroes[index].conditions }
      }) } } : pending }
}
