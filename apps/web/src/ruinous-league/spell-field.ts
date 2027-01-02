import { observers } from './spell-mirage'
import { gmFootprintCells, gmFootprintsOverlap, type GmPoint } from '@vagabond/domain/gm-grid'
import { gmRecipientImmune, gmResolutionRecipients } from '@vagabond/domain/gm-resolution'
import { syncShade } from './spell-radiance'
import { gmGasOccupants } from '@vagabond/domain/gm-spell-zones'
import { gmLimits, linkedToken, nextGmId, type GmEncounter, type GmHero, type GmEnemy, type GmSpellZone, type GmToken } from '@vagabond/domain/gm-table'
import { leagueCombatHero, recordLeagueCombatHero } from './combat-hero'
import type { LeagueBattle } from './combat-round'
import { leagueCombatTerrain, leagueEnemyInAntimagic, leagueHeroInAntimagic } from './enemy-antimagic'
import type { CastRequest } from './hero-spell'
import type { PartySave } from './party-save'
import { isAreaDelivery, leagueSpellArea } from './spell-area'

export type SpellField = 'mirage' | 'portal' | 'adhere' | 'sprout' | 'gas' | 'fog' | 'erupt' | 'goop'
export const isHazardousGround = (spell: unknown): spell is 'erupt' | 'goop' => spell === 'erupt' || spell === 'goop'
export const isSpellField = (spell: unknown): spell is SpellField => spell === 'mirage' || spell === 'portal' || spell === 'gas' || spell === 'fog' || spell === 'adhere' || spell === 'sprout' || isHazardousGround(spell)
export type FieldFocus = { spell: SpellField; zone: number; waiting?: true; source: number; paidThrough: number; targets: number[]; enemies: number[]; damage?: true }
export type FieldReceipt = { spell: SpellField; zone: number; cells: number; hour?: true; critical?: true }

export const inFog = (board: GmEncounter, ...tokens: (GmToken | undefined)[]) =>
  !!board.spellZones?.some(zone => zone.kind === 'fog') && !!leagueCombatTerrain(board).spellZones?.some(zone =>
    zone.kind === 'fog' && tokens.some(t => !!t && zone.cells.some(cell => gmFootprintsOverlap(t, cell))))

export function fogHindersCast(board: GmEncounter, hero: number, targets: readonly { kind: string; id: number }[]) {
  if (!board.spellZones?.some(zone => zone.kind === 'fog')) return false
  return inFog(board, linkedToken(board, { type: 'hero', id: hero })) || !!targets.length && targets.every(target =>
    inFog(board, target.kind === 'ice' ? board.tokens.find(t => t.id === target.id)
      : linkedToken(board, { type: target.kind === 'hero' ? 'hero' : 'creature', id: target.id })))
}

export function fieldFootprint(board: GmEncounter, caster: number, request: CastRequest) {
  if (request.spell === 'mirage') return request.aim ? [request.aim] : []
  if (isAreaDelivery(request.delivery) && request.delivery !== 'aura') return leagueSpellArea(board, caster, request)?.cells ?? []
  // Direct delivery covers a chosen creature. Areas use their actual footprint.
  return request.targets.flatMap(id => {
    const target = linkedToken(board, { type: 'creature', id })
    if (!target) return []
    return request.spell === 'erupt' || request.spell === 'sprout' || request.spell === 'adhere' ? gmFootprintCells(target) : [{ x: target.x, y: target.y }]
  })
}

export function castField(board: GmEncounter, caster: number, spell: SpellField, cells: GmPoint[], focus: boolean, benefit: boolean, source: number, level: number, mirage?: GmSpellZone['mirage']) {
  const hour = spell === 'gas' && benefit
  const critical = isHazardousGround(spell) && benefit
  const prior = board.spellZones ?? []
  const zone: GmSpellZone = { id: nextGmId(prior), kind: spell, caster, cells, ...(mirage && { mirage }), ...(critical && { critical: true }),
    ...(spell === 'adhere' && { adhesiveLevel: level * (benefit ? 2 : 1), ...(benefit && { critical: true as const }) }),
    ...(spell === 'sprout' && { vines: { source, escaped: [] } }),
    duration: hour ? 'hour' : focus ? 'focus' : 'round', ...(hour && { scenes: 6 }) }
  const receipt: FieldReceipt = { spell, zone: zone.id, cells: cells.length, ...(critical && { critical: true }), ...(hour && { hour: true }) }
  return { encounter: { ...board, spellZones: [...prior, zone] }, receipt }
}

export function disperseGas(board: GmEncounter, wind: GmPoint[]) {
  const spellZones = board.spellZones?.filter(zone => zone.kind !== 'gas' || !wind.some(p => zone.cells.some(cell => cell.x === p.x && cell.y === p.y)))
  return spellZones?.length === board.spellZones?.length ? board : { ...board, spellZones }
}

const grounded = (token: GmToken) => !token.levitating && token.movementMode !== 'fly' && token.movementMode !== 'glide'
const suppressedAt = (board: GmEncounter, token: GmToken) => token.heroId
  ? leagueHeroInAntimagic(board, token.heroId) : !!token.enemyId && leagueEnemyInAntimagic(board, token.enemyId)

export function halfCovered(token: GmToken, cells: readonly GmPoint[]) {
  const footprint = gmFootprintCells(token)
  return footprint.filter(p => cells.some(c => c.x === p.x && c.y === p.y)).length * 2 >= footprint.length
}

function catches(zone: GmSpellZone, token: GmToken) {
  return zone.kind === 'sprout' ? !zone.vines?.escaped.includes(token.id) && halfCovered(token, zone.cells)
    : (!isHazardousGround(zone.kind) || grounded(token)) && zone.cells.some(cell => gmFootprintsOverlap(token, cell))
}

export function escapePlants(board: GmEncounter, token: number, field: number): GmEncounter {
  return { ...board, spellZones: board.spellZones?.map(zone => !zone.vines || zone.id !== field ? zone
    : { ...zone, vines: { ...zone.vines, escaped: [...zone.vines.escaped, token] } }) }
}

export function sproutContest(board: GmEncounter, enemy: number): (FieldFocus & { caster: number }) | undefined {
  const entry = board.enemies.find(e => e.id === enemy && e.hp)
  const contact = entry?.effects?.find(e => e.name === 'sprout' && e.condition === 'restrained')?.fieldContact
  const zone = contact && board.spellZones?.find(z => z.id === contact.zone && z.caster === contact.caster)
  if (zone?.vines) return { spell: 'sprout', zone: zone.id, caster: zone.caster, source: zone.vines.source,
    enemies: [enemy], targets: [], paidThrough: board.time.round }
}

export function fieldOccupants(board: GmEncounter, zone: GmSpellZone, living: Set<number>, damage = false) {
  // Portal occupants are charged per passage, never for standing on an opening.
  if (zone.mirage) return { targets: [], enemies: observers(board, zone.cells[0], zone.mirage).map(t => t.enemyId!) }
  if (zone.kind === 'portal') return { targets: [], enemies: [] }
  // Partial overlap can still hurt a large target. Only the grapple needs half coverage.
  const inside = (token: GmToken) => damage && zone.kind === 'sprout'
    ? zone.cells.some(cell => gmFootprintsOverlap(token, cell)) : catches(zone, token)
  const occupants = board.tokens.filter(t => t.kind !== 'object' && inside(t) && !suppressedAt(board, t))
  return { targets: occupants.flatMap(t => t.heroId && living.has(t.heroId) ? [t.heroId] : []),
    enemies: occupants.flatMap(t => t.enemyId && board.enemies.some(e => e.id === t.enemyId && e.hp) ? [t.enemyId] : []) }
}

export function upgradeField(board: GmEncounter, zone: number) {
  return { ...board, spellZones: board.spellZones?.map(field => field.id !== zone ? field : field.kind === 'gas'
    ? { ...field, duration: 'hour' as const, scenes: 6 } : field.adhesiveLevel
      ? { ...field, adhesiveLevel: field.adhesiveLevel * 2, critical: true as const } : { ...field, critical: true as const }) }
}

export function expireRoundFields(board: GmEncounter) {
  return board.spellZones?.some(zone => isSpellField(zone.kind) && zone.duration === 'round')
    ? { ...board, spellZones: board.spellZones.filter(zone => !isSpellField(zone.kind) || zone.duration !== 'round') } : board
}

export function advanceFieldTime(party: PartySave, elapsed = 6): PartySave {
  const { exploration } = party
  if (!exploration?.rooms.some(room => room.spellZones?.some(zone => zone.scenes))) return party
  const rooms = exploration.rooms.map(room => !room.spellZones?.some(zone => zone.scenes) ? room : { ...room,
    spellZones: room.spellZones.flatMap(zone => !zone.scenes ? [zone] : zone.scenes <= elapsed ? [] : [{ ...zone, scenes: zone.scenes - elapsed }]) })
  return { ...party, exploration: { ...exploration, rooms } }
}

function surfaceContact(board: GmEncounter, party: GmHero[], zones: GmSpellZone[], suppressed: (t: GmToken) => boolean) {
  const fields = zones.filter(zone => isHazardousGround(zone.kind) || zone.kind === 'sprout')
  const prior = (actor: GmHero | GmEnemy) => actor.effects?.some(effect => effect.fieldContact)
  if (!fields.length && !party.some(prior) && !board.enemies.some(prior)) return { heroes: party, enemies: board.enemies }
  const recipients = gmResolutionRecipients(board, party, -1)
  const sync = <T extends GmHero | GmEnemy>(actor: T): T => {
    const target = recipients.find(r => r.type === ('heroClass' in actor ? 'hero' : 'creature') && r.id === actor.id)
    const token = target?.token
    const inside = target && token && actor.hp && !suppressed(token)
      ? fields.filter(zone => catches(zone, token)) : []
    if (!inside.length && !prior(actor)) return actor
    const effects = actor.effects?.filter(e => !e.fieldContact) ?? []
    const conditions = actor.conditions.filter(id => !actor.effects?.some(e => e.condition === id && e.fieldContact && e.endsCondition)
      || effects.some(e => e.condition === id))
    for (const zone of inside) {
      const add = (condition: 'burning' | 'restrained', die?: 6 | 8) => {
        if (!target || gmRecipientImmune(target, condition) || effects.length >= gmLimits.counters) return
        effects.push({ id: nextGmId(effects), condition, name: zone.kind, timing: 'manual',
          fieldContact: { zone: zone.id, caster: zone.caster, die },
          endsCondition: !conditions.includes(condition) || effects.some(e => e.condition === condition && e.endsCondition) })
        if (!conditions.includes(condition)) conditions.push(condition)
      }
      if (zone.kind === 'sprout') { add('restrained'); continue }
      add('burning', zone.kind === 'erupt' && zone.critical ? 8 : 6)
      if (zone.kind === 'goop' && zone.critical) add('restrained')
    }
    return { ...actor, effects, conditions }
  }
  return { heroes: party.map(sync), enemies: board.enemies.map(sync) }
}

export function syncSpellFields(state: LeagueBattle, previewEntry = false): LeagueBattle {
  state = syncShade(state)
  const { encounter, phase } = state
  const active = phase === 'heroes' || phase === 'enemies' || phase === 'surprise'
  const zones = encounter.spellZones
  if (!zones?.length && !encounter.enemies.some(e => e.effects?.some(f => f.gasCloud || f.fieldContact)) &&
    !Object.values(state.effects).some(list => list.some(f => f.gasCloud || f.fieldContact))) return state
  const spellZones = zones?.filter(zone => !isSpellField(zone.kind) || zone.duration === 'hour' ||
    active && (zone.duration !== 'focus' || state.focus?.[zone.caster]?.some(entry => 'zone' in entry && entry.zone === zone.id)))
  // A successful escape frees this token until it leaves the vines.
  const effective = spellZones?.some(z => z.vines?.escaped.length) ? spellZones.map(zone => {
    if (!zone.vines?.escaped.length) return zone
    const escaped = zone.vines.escaped.filter(id => encounter.tokens.some(t => t.id === id && halfCovered(t, zone.cells)))
    return { ...zone, vines: { ...zone.vines, escaped } }
  }) : spellZones
  const board = effective === spellZones && zones?.length === spellZones?.length ? encounter : { ...encounter, spellZones: effective }
  const actors = state.heroes.map(hero => leagueCombatHero(hero, state.effects[hero.id]))
  // While the first-entry decision is pending, the cloud is visible on the
  // floor but has yet to affect the entrant. Other clouds still apply.
  const exposed = active ? effective?.filter(zone => previewEntry || !state.focus?.[zone.caster]?.some(entry =>
    'zone' in entry && entry.zone === zone.id && entry.waiting && (entry.enemies.length || entry.targets.some(id => id !== zone.caster)))) ?? [] : []
  const suppressed = (token: GmToken) => suppressedAt(board, token)
  const gas = gmGasOccupants({ ...board, spellZones: exposed }, actors, suppressed)
  const contact = surfaceContact({ ...board, enemies: gas.enemies }, gas.heroes, exposed, suppressed)
  const effects = { ...state.effects }
  const heroes = state.heroes.map((hero, index) => {
    const actor = contact.heroes[index]
    if (actor === actors[index]) return hero
    effects[hero.id] = actor.effects ?? []
    return recordLeagueCombatHero(hero, actor, state.effects[hero.id])
  })
  const updated = { ...board, enemies: contact.enemies }
  const pending = state.pending
  return { ...state, encounter: updated, effects, heroes,
    pending: pending?.kind === 'defense' ? { ...pending, exchange: { ...pending.exchange, encounter: updated,
      heroes: pending.exchange.heroes.map(actor => {
        const index = actors.findIndex(source => source.id === actor.id)
        return index < 0 || actors[index] === contact.heroes[index] ? actor
          : { ...actor, effects: contact.heroes[index].effects, conditions: contact.heroes[index].conditions }
      }) } } : pending }
}
