import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { feetPerSquare, metersPerSquare } from '@vagabond/domain/distance'
import { tempoChange } from './spell-tempo'
import { leaguePerceived } from './enemy-perception'
import { gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'
import { gmFacings, gmTokenFacing } from '@vagabond/domain/gm-facing'
import type { GmFacing } from '@vagabond/domain/gm-facing'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { rangeLimits } from '@vagabond/domain/gear'
import { gmDifficultFooting, gmImmobile, gmParticipantMovement, gmSquareVisibility } from '@vagabond/domain/gm-movement'
import { gmProfileSize, gmTokenSide } from '@vagabond/domain/gm-size'
import { linkedToken } from '@vagabond/domain/gm-table'
import type { GmDruidForm, GmEncounter, GmEnemy, GmHero, GmToken } from '@vagabond/domain/gm-table'

const direction: Record<GmFacing, GmPoint> = {
  north: { x: 0, y: -1 }, east: { x: 1, y: 0 }, south: { x: 0, y: 1 }, west: { x: -1, y: 0 },
}

function antimagicEmitters(board: GmEncounter, enemyId?: number) {
  if (board.grid?.mode === 'hex') return []
  return board.enemies.flatMap((enemy) => {
    if (enemy.profileId !== 'floating-eye' || enemy.hp <= 0 || enemyId !== undefined && enemy.id !== enemyId
      || enemy.conditions.includes('blinded') || gmImmobile(enemy.conditions)) return []
    const token = linkedToken(board, { type: 'creature', id: enemy.id })
    return token && token.publication?.visible !== false && gmTokenSide(token) === 'opposition' ? [token] : []
  })
}

function cone(token: GmToken, facing: GmFacing, visible: ReturnType<typeof gmSquareVisibility>) {
  const { x, y } = token
  const offset = direction[facing]
  const origin = { x, y }
  const covers = gmAreaCoverage({ tool: 'cone', origin, end: { x: x + offset.x, y: y + offset.y },
    steps: 0, widthSteps: 0, heightSteps: 0, sizeFeet: rangeLimits.near })!
  return (cell: GmPoint) => (cell.x !== x || cell.y !== y) && covers(cell) && visible(origin, cell)
}

function antimagicVisibility(board: GmEncounter) {
  // The cone suppresses ice it reaches, so ice cannot shield tiles farther down the cone.
  return gmSquareVisibility({ ...board, tokens: board.tokens.filter(({ spellIce }) => !spellIce) })
}

export function aimLeagueAntimagic(board: GmEncounter, heroes: readonly GmHero[], enemyId?: number) {
  const emitters = antimagicEmitters(board, enemyId)
  if (!emitters.length) return board
  const visible = antimagicVisibility(board)
  const facings = new Map(emitters.map((token) => {
    const enemy = board.enemies.find(({ id }) => id === token.enemyId)!
    const targets = board.tokens.flatMap((target) => {
      const hero = heroes.find(({ id }) => id === target.heroId)
      return hero?.hp && leaguePerceived(enemy, token, target, hero.conditions) ? [gmFootprintCells(target)] : []
    })
    const prior = gmTokenFacing(token)
    const scored = [prior, ...gmFacings.filter((facing) => facing !== prior)].map((facing) => {
      const covers = cone(token, facing, visible)
      return { facing, targets: targets.filter((cells) => cells.some(covers)).length }
    }).sort((a, b) => b.targets - a.targets)
    return [token.id, scored[0].facing] as const
  }))
  if (emitters.every((token) => token.facing === facings.get(token.id))) return board
  return { ...board, tokens: board.tokens.map((token) => facings.has(token.id) ? { ...token, facing: facings.get(token.id) } : token) }
}

export function leagueAntimagicCoverage(board: GmEncounter, exceptToken?: number) {
  const emitters = antimagicEmitters(board).filter(({ id }) => id !== exceptToken)
  if (!emitters.length) return
  const visible = antimagicVisibility(board)
  const cones = emitters.map((token) => cone(token, gmTokenFacing(token), visible))
  return (cell: GmPoint) => cones.some((covers) => covers(cell))
}

export function leagueCombatTerrain(board: GmEncounter): GmEncounter {
  if (!board.tokens.some(({ spellIce }) => spellIce) && !board.spellZones?.length) return board
  const covers = leagueAntimagicCoverage(board)
  if (!covers) return board
  const tokens = board.tokens.filter((token) => !token.spellIce || !covers(token))
  const spellZones = board.spellZones?.map(zone => ({ ...zone, cells: zone.cells.filter(p => !covers(p)) }))
  return tokens.length === board.tokens.length && !spellZones ? board : { ...board, tokens, spellZones }
}

function tokenInAntimagic(board: GmEncounter, token: GmToken) {
  const covers = leagueAntimagicCoverage(board, token.id)
  return !!covers && gmFootprintCells(token).some(covers)
}

export function leagueHeroInAntimagic(board: GmEncounter, heroId: number) {
  const token = linkedToken(board, { type: 'hero', id: heroId })
  return !!token && tokenInAntimagic(board, token)
}

export function leagueEnemyInAntimagic(board: GmEncounter, enemyId: number) {
  const token = linkedToken(board, { type: 'creature', id: enemyId })
  return !!token && tokenInAntimagic(board, token)
}

export function leagueParticipantMovement(board: GmEncounter, token?: GmToken, hero?: GmHero & { potionFlight?: number }, enemy?: GmEnemy, form?: GmDruidForm) {
  if (!form && hero && !leagueHeroInAntimagic(board, hero.id)) form = board.druidForms?.find(f => f.heroId === hero.id)
  const actor = hero ?? enemy
  const cold = actor?.effects?.some(e => e.name.startsWith('hex-freeze:') || e.name.startsWith('hex-frostburn:') && e.name.endsWith(':4'))
  const tempo = tempoChange(actor?.effects) - (cold && !actor?.effects?.some(e => e.speedPenalty) ? 10 : 0)
  const suppressed = token && (tempo || actor?.effects?.some(({ name }) => name === 'freeze' || name === 'freeze-focus' || name === 'frostburn-slow'))
    && tokenInAntimagic(board, token)
  const effects = suppressed ? actor?.effects?.filter(({ name }) => name !== 'freeze' && name !== 'freeze-focus' && name !== 'frostburn-slow') : actor?.effects
  // The potion provides a separate speed. Keep token overrides and the
  // original walk budget intact, including after the last round expires.
  const flying = hero?.potionFlight && token
    ? { ...token, speeds: { ...token.speeds, fly: Math.max(token.speeds?.fly ?? 0, hero.potionFlight) } } : token
  // The GM phase solver traverses cracks but forbids landing in walls.
  // Use ordinary walking speed, including map overrides and penalties.
  const projected = hero?.gaseous && flying && hero.speed != null ? { ...flying, speeds: {
    ...flying.speeds, phase: flying.speeds?.walk ?? hero.speed * feetPerSquare / metersPerSquare,
  } } : flying
  const movement = gmParticipantMovement(projected, hero && { ...hero, effects }, enemy && { ...enemy, effects }, form, suppressed ? 0 : tempo)
  if (!effects?.some(e => e.name === 'frigid-azote') || !movement.effective) return movement
  const effective = Math.floor(movement.effective / 2)
  return { ...movement, effective, remaining: (movement.remaining ?? 0) - movement.effective + effective }
}

// Large may occupy one square. Larger bodies squeezed down to the
// travel marker use the normal Difficult Terrain rule (Alpha p. 13).
export function squeezing(board: GmEncounter, token: GmToken) {
  if (!token.heroId || token.shrunk || !board.druidForms?.length || gmFootprintCells(token).length !== 1) return false
  const size = gmProfileSize(board.druidForms.find(f => f.heroId === token.heroId))
  return size === 'huge' || size === 'giant' || size === 'colossal'
}

// Resolve ground hazards for this actor before querying the shared path solver.
// A route can end on fresh contact but cannot hide an Action inside a longer move.
export function leagueGround(terrain: GmEncounter, token: GmToken, hero?: GmHero, paid: boolean = !!token.movement?.adhesiveAction) {
  // Only the moving actor's route solver sees this cost. Do not write
  // a room surface, show a hidden blocker, or change other actors' paths.
  if (squeezing(terrain, token)) terrain = { ...terrain, tokens: [...terrain.tokens, {
    id: -1, kind: 'object', symbol: 'box', color: 'ink', name: '', x: 0, y: 0,
    width: terrain.columns, height: terrain.rows, terrain: 'difficult',
  }] }
  const zones = terrain.spellZones
  if (!zones?.some(z => z.kind === 'adhere' || z.kind === 'sprout' || z.kind === 'goop' && z.critical))
    return { board: terrain, stuck: false }
  const grounded = !token.levitating && token.movementMode !== 'fly' && token.movementMode !== 'glide'
  const enemy = terrain.enemies.find(e => e.id === token.enemyId)
  const hd = gmReferenceProfileById.get(enemy?.profileId ?? '')?.hd ?? hero?.level ?? 1
  const affected = zones.filter(z => !z.adhesiveLevel || grounded && hd <= z.adhesiveLevel)
  const board = affected.length === zones.length ? terrain : { ...terrain, spellZones: affected }
  const slime = affected.filter(z => z.kind === 'adhere' && !paid)
  const bindings = affected.filter(z => z.kind === 'sprout' && !z.vines?.escaped.includes(token.id)
    || grounded && z.kind === 'goop' && z.critical)
  const contact = (cells: GmPoint[]) => slime.some(zone => cells.some(p => zone.cells.some(c => c.x === p.x && c.y === p.y)))
  const stuck = !!slime.length && contact(gmFootprintCells(token))
  const stopAt = slime.length || bindings.length ? (point: GmPoint) => {
    const cells = gmFootprintCells({ ...token, x: point.x, y: point.y })
    return contact(cells) || bindings.some(zone => cells.filter(p => zone.cells.some(c => c.x === p.x && c.y === p.y)).length
      >= (zone.kind === 'sprout' ? cells.length / 2 : 1))
  } : undefined
  return { board, stuck, stopAt }
}

export function leagueDifficultFooting(terrain: GmEncounter, token: GmToken | undefined, hero?: GmHero) {
  if (!token || token.kind === 'object') return false
  const enemy = terrain.enemies.find(e => e.id === token.enemyId)
  const movement = leagueParticipantMovement(terrain, token, hero, enemy)
  return gmDifficultFooting(leagueGround(terrain, token, hero).board, token, movement.movementMode)
}
