import { gmActionCellDistance } from '@vagabond/domain/gm-action-range'
import { rangeLimits } from '@vagabond/domain/gear'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmSquareVisibility } from '@vagabond/domain/gm-movement'
import { canPlaceToken, gmLimits, linkedToken, nextGmId } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import type { PartyHero } from './party-save'
import { isAreaDelivery, leagueSpellArea } from './spell-area'
import type { CastGeometry } from './spell-area'
import { isLeaguePushSpell } from './spell-push'
import { leagueCombatTerrain } from './enemy-antimagic'

export type WaterChange = { operation: NonNullable<CastGeometry['water']>; cells: number; temporary?: true }
export const leagueIceArmor = 1
export function damageLeagueIce(encounter: GmEncounter, hits: ReadonlyMap<number, number>): GmEncounter {
  if (!hits.size) return encounter
  const tokens = encounter.tokens.flatMap((token) => {
    const damage = hits.get(token.id)
    if (!token.spellIce || !damage) return [token]
    const hp = token.spellIce.hp - damage
    return hp > 0 ? [{ ...token, spellIce: { ...token.spellIce, hp } }] : []
  })
  return { ...encounter, tokens }
}
export function isLeagueWaterOperation(spell: unknown, operation: unknown) {
  return typeof spell === 'string' && (operation === 'freeze' ? spell === 'freeze'
    : isLeaguePushSpell(spell) && (operation === 'fill' || operation === 'drain'))
}

export function expireLeagueWater(encounter: GmEncounter, battleEnded = false): GmEncounter {
  const tokens = encounter.tokens.filter(({ waterUntilRound, spellIce }) => {
    const expires = waterUntilRound ?? spellIce?.untilRound
    return expires === undefined || !battleEnded && (expires > encounter.time.round || !!spellIce?.concentrated)
  })
  return tokens.length === encounter.tokens.length ? encounter : { ...encounter, tokens }
}

export function leagueWaterCells(encounter: GmEncounter, hero: number, geometry: CastGeometry) {
  if (isAreaDelivery(geometry.delivery)) return leagueSpellArea(encounter, hero, geometry)?.cells
  const { aim } = geometry
  const caster = linkedToken(encounter, { type: 'hero', id: hero })
  if (!caster || !aim || !canPlaceToken(encounter, aim.x, aim.y)) return
  const visible = gmSquareVisibility(leagueCombatTerrain(encounter))
  const reachable = gmFootprintCells(caster).some((cell) => visible(cell, aim)
    && (geometry.delivery === 'remote' || gmActionCellDistance([cell], aim) <= rangeLimits.close))
  return reachable ? [aim] : undefined
}

function waterRuns(points: GmPoint[]) {
  const runs: (GmPoint & { width: number })[] = []
  for (const point of [...points].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const last = runs.at(-1)
    if (last?.y === point.y && last.x + last.width === point.x) last.width++
    else runs.push({ ...point, width: 1 })
  }
  return runs
}

export function planLeagueWater(encounter: GmEncounter, hero: PartyHero, geometry: CastGeometry, party: readonly PartyHero[], temporary?: true) {
  const operation = geometry.water
  if (!operation || encounter.grid?.mode === 'hex') return
  const area = leagueWaterCells(encounter, hero.id, geometry)
  if (!area?.length) return
  const key = ({ x, y }: GmPoint) => y * encounter.columns + x
  const water = encounter.tokens.filter(({ kind, terrain }) => kind === 'object' && terrain === 'water')
  const wet = new Set(water.flatMap((token) => gmFootprintCells(token).map(key)))
  const walls = new Set(encounter.tokens.filter(({ kind, terrain, symbol }) => kind === 'object' && (terrain === 'wall' || !terrain && symbol === 'wall'))
    .flatMap((token) => gmFootprintCells(token).map(key)))
  const iceCells = new Set(encounter.tokens.filter(({ spellIce }) => spellIce).map(key))
  const occupiedCells = new Set(encounter.tokens.filter((token) => token.heroId !== undefined
    ? [hero, ...party].some((member) => member.id === token.heroId && !member.fallen)
    : token.enemyId !== undefined && encounter.enemies.some(({ id, hp }) => id === token.enemyId && hp > 0))
    .flatMap((token) => gmFootprintCells(token).map(key)))
  const cells = area.filter((point) => {
    const cell = key(point)
    if (operation === 'fill') return !wet.has(cell) && !walls.has(cell)
    if (operation === 'freeze') return wet.has(cell) && !walls.has(cell) && !iceCells.has(cell) && !occupiedCells.has(cell)
    return wet.has(cell) && !iceCells.has(cell)
  })
  if (!cells.length) return
  const changing = new Set(cells.map(key))
  const occupied = cells.some((point) => occupiedCells.has(key(point)))
  let nextId = nextGmId(encounter.tokens)
  if (operation === 'freeze') {
    if (encounter.tokens.length + cells.length > gmLimits.tokens) return
    const ice = cells.map((point): GmToken => ({ ...point, id: nextId++, name: 'Gelo', kind: 'object', color: 'blue',
      symbol: 'snowflake', terrain: 'wall', spellIce: { hp: 4, untilRound: encounter.time.round } }))
    return { tokens: [...encounter.tokens, ...ice], cells, occupied, change: { operation, cells: cells.length } satisfies WaterChange }
  }
  const tokens: GmToken[] = operation === 'fill' ? [...encounter.tokens, ...waterRuns(cells).map((run): GmToken => ({
    ...run, id: nextId++, name: 'Água', kind: 'object', color: 'blue', symbol: 'waves', terrain: 'water', shape: 'square',
    ...(temporary && { waterUntilRound: encounter.time.round }),
  }))] : encounter.tokens.flatMap((token) => {
    if (!water.includes(token)) return [token]
    const footprint = gmFootprintCells(token)
    const remaining = footprint.filter((point) => !changing.has(key(point)))
    if (remaining.length === footprint.length) return [token]
    return waterRuns(remaining).map((run, index) => ({ ...token, ...run, id: index === 0 ? token.id : nextId++, height: 1, footprint: undefined }))
  })
  if (tokens.length > gmLimits.tokens) return
  return { tokens, cells, occupied, change: { operation, cells: cells.length, ...(temporary && { temporary }) } satisfies WaterChange }
}
