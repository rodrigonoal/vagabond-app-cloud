import type { GmEncounter, GmSpellDuration, GmToken } from '@vagabond/domain/gm-table'
import { canPlaceToken, linkedToken } from '@vagabond/domain/gm-table'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { gmAreaCoverage } from '../sheet/gm-map-geometry'
import { attackHits, attackLineClear } from './hero-attack'
import type { AttackCheck } from './hero-attack'
import { aquaAreaCells, castAppliesEffect, castArea, castConditionDuration, castKeepsFocus, castUsesChoice } from './spell-cast'
import type { TacticalCast } from './spell-cast'
import { holdCriticalDuration, outsideSpellArea, spellConditionActive } from './spell-effects'
import type { TempoDirection } from './spell-effects'
import type { CombatMovement } from './combat-movement'
import { terrainBeforeIce } from './combat-movement'
import { focusTargets } from './spell-focus'
import type { FocusSpell } from './spell-focus'

export type SpellSpeed = {
  token: number
  spell: 'tempo' | 'freeze'
  feet: number
  duration: GmSpellDuration
  continual?: true
  outsideArea?: true
}
export type FrozenWater = { cells: string[]; duration: GmSpellDuration; continual?: true }
export type SludgePatch = { cells: string[]; duration: GmSpellDuration; caster: number; caustic?: true }
export type AquaPool = { cells: string[]; duration: GmSpellDuration }

export function applyAquaWater(board: GmEncounter, cast: TacticalCast, movement: CombatMovement | undefined, pools?: AquaPool[]) {
  if (!cast.plan.aqua || cast.plan.upkeep || !castAppliesEffect(cast)) return { movement, pools }
  const cells = aquaAreaCells(board, cast.plan, movement)
  if (!cells.length) return { movement, pools }
  if (cast.plan.aqua === 'fill') return { movement, pools: [...pools ?? [], { cells, duration: castConditionDuration(board, cast) }] }
  if (cast.plan.aqua === 'fill-lasting') return { pools, movement: {
    round: board.time.round, spent: {}, terrain: {}, ...movement, aquaPermanent: [...new Set([...movement?.aquaPermanent ?? [], ...cells])],
  } }
  const drained = new Set(cells)
  const terrain = { ...movement?.terrain }
  for (const cell of drained) if (terrain[cell] === 'water') delete terrain[cell]
  const remaining = pools?.map(pool => ({ ...pool, cells: pool.cells.filter(cell => !drained.has(cell)) })).filter(pool => pool.cells.length)
  const permanent = movement?.aquaPermanent?.filter(cell => !drained.has(cell))
  return { movement: movement && { ...movement, terrain, aquaPermanent: permanent?.length ? permanent : undefined },
    pools: remaining?.length ? remaining : undefined }
}

export function activeAquaPools(pools: AquaPool[] | undefined, board: GmEncounter, focus?: readonly FocusSpell[]) {
  const active = pools?.filter(pool => spellConditionActive(pool.duration, board.time.round, focus))
  return active?.length === pools?.length ? pools : active?.length ? active : undefined
}

export function applyAquaTerrain(board: GmEncounter, movement: CombatMovement | undefined, pools?: AquaPool[]) {
  const aquaWater = [...new Set([...movement?.aquaPermanent ?? [], ...pools?.flatMap(pool => pool.cells) ?? []])]
  if (aquaWater.length === (movement?.aquaWater?.length ?? 0)
    && aquaWater.every(cell => movement?.aquaWater?.includes(cell))) return movement
  return { round: board.time.round, spent: {}, terrain: {}, ...movement, aquaWater: aquaWater.length ? aquaWater : undefined }
}

export function recordSludge(board: GmEncounter, cast: TacticalCast, movement: CombatMovement | undefined, prior?: SludgePatch[]) {
  if (!cast.plan.tracksSludge || !castAppliesEffect(cast) || cast.plan.upkeep) return prior
  const area = castArea(board, cast.plan)
  const coverage = area && !castUsesChoice(cast.plan.delivery) && gmAreaCoverage(area)
  const cells = new Set<string>()
  const addSurface = (x: number, y: number) => {
    const key = `${x},${y}`
    if (canPlaceToken(board, x, y) && movement?.terrain[key] !== 'wall') cells.add(key)
  }
  if (area && coverage) {
    for (let y = 0; y < board.rows; y++) for (let x = 0; x < board.columns; x++) {
      const point = { x, y }
      if (coverage(point) && attackLineClear(board, movement, area.origin, point)) addSurface(x, y)
    }
  } else {
    const targets = new Set(cast.plan.targets.map(target => target.token))
    for (const token of board.tokens) {
      if (!targets.has(token.id)) continue
      for (const cell of gmFootprintCells(token, board.grid?.mode === 'hex')) addSurface(cell.x, cell.y)
    }
  }
  if (!cells.size) return prior
  return [...prior ?? [], { cells: [...cells], duration: castConditionDuration(board, cast), caster: cast.plan.actor,
    ...(cast.plan.dice && { caustic: true as const }) }]
}

export function activeSludge(patches: SludgePatch[] | undefined, board: GmEncounter, focus?: readonly FocusSpell[]) {
  const active = patches?.filter(patch => spellConditionActive(patch.duration, board.time.round, focus))
  return active?.length === patches?.length ? patches : active?.length ? active : undefined
}

export function applySludgeTerrain(board: GmEncounter, movement: CombatMovement | undefined, patches: SludgePatch[] | undefined) {
  if (movement?.sludge === patches) return movement
  return { round: board.time.round, spent: {}, terrain: {}, ...movement, sludge: patches }
}

export function freezeWater(board: GmEncounter, cast: TacticalCast, movement: CombatMovement | undefined, previous?: FrozenWater[]): FrozenWater[] | undefined {
  if (!cast.plan.tracksFreeze || !castAppliesEffect(cast) || !movement) return previous
  const { upkeep, targets } = cast.plan
  const key = upkeep?.source ?? cast.key
  const critical = cast.rolled?.benefit === 'spell'
  if (!critical && previous?.some(effect => effect.duration.key === key)) return previous
  const area = castArea(board, cast.plan)
  const covered = area && gmAreaCoverage(area)
  const targetCells = new Set(board.tokens.filter(token => targets.some(target => target.token === token.id))
    .flatMap(token => gmFootprintCells(token, board.grid?.mode === 'hex')).map(point => point.x + ',' + point.y))
  const cells = [...new Set([...Object.keys(movement.terrain), ...movement.aquaWater ?? []])].filter(cell => {
    if (terrainBeforeIce(movement, cell) !== 'water') return false
    if (!area || !covered) return targetCells.has(cell)
    const [x, y] = cell.split(',').map(Number)
    const point = { x: x!, y: y! }
    return covered(point) && attackLineClear(board, movement, area.origin, point)
  })
  if (!cells.length) return previous
  const ice: FrozenWater = {
    cells, duration: { key, round: board.time.round, focus: castKeepsFocus(cast) ? key : undefined },
    continual: critical ? true : undefined,
  }
  return [...previous?.filter(effect => effect.duration.key !== key) ?? [], ice]
}

export function activeFrozenWater(effects: FrozenWater[] | undefined, board: GmEncounter, focus?: readonly FocusSpell[]) {
  const active = effects?.filter(effect => effect.continual || spellConditionActive(effect.duration, board.time.round, focus))
  return active?.length === effects?.length ? effects : active?.length ? active : undefined
}

export function applyFrozenTerrain(movement: CombatMovement | undefined, effects: FrozenWater[] | undefined) {
  if (!movement || !effects?.length && !movement.frozenWater) return movement
  const frozenWater = [...new Set(effects?.flatMap(effect => effect.cells))].filter(cell => terrainBeforeIce(movement, cell) === 'water')
  if (frozenWater.length === (movement.frozenWater?.length ?? 0)
    && frozenWater.every(cell => movement.frozenWater?.includes(cell))) return movement
  return { ...movement, frozenWater: frozenWater.length ? frozenWater : undefined }
}

export function spellSpeed(effects: readonly SpellSpeed[] | undefined, token?: number) {
  if (!effects || token === undefined) return 0
  const active = effects.filter(effect => effect.token === token && !effect.outsideArea)
  return (active.findLast(effect => effect.spell === 'tempo')?.feet ?? 0)
    + (active.findLast(effect => effect.spell === 'freeze')?.feet ?? 0)
}

export function updateSpellSpeeds(effects: SpellSpeed[] | undefined, board: GmEncounter,
  focus: readonly FocusSpell[] | undefined, areas: ReadonlyMap<string, ReadonlySet<number>>) {
  if (!effects?.length) return effects
  const tokens = new Set(board.tokens.map(token => token.id))
  const active = effects.filter(effect => tokens.has(effect.token)
    && (effect.continual || spellConditionActive(effect.duration, board.time.round, focus))).map(effect => {
    const outside = outsideSpellArea(effect.duration, effect.token, areas)
    return outside === !!effect.outsideArea ? effect : { ...effect, outsideArea: outside ? true as const : undefined }
  })
  if (active.length === effects.length && active.every((effect, index) => effect === effects[index])) return effects
  return active.length ? active : undefined
}

function recordSpeed(board: GmEncounter, prior: SpellSpeed[] | undefined, targets: readonly GmToken[], key: string,
  tempo: TempoDirection | undefined, freeze: true | undefined, amplification: number, critical: boolean, focused: boolean) {
  if (!tempo && !freeze) return prior
  const spell = tempo ? 'tempo' : 'freeze'
  const feet = tempo ? (tempo === 'faster' ? 1 : -1) * 5 * (1 + amplification) : -10
  const duration: GmSpellDuration = critical && tempo ? holdCriticalDuration(board, key)
    : { key, round: board.time.round, focus: focused ? key : undefined }
  const added: SpellSpeed[] = targets.filter(token => token.kind !== 'object'
    && !board.enemies.some(enemy => enemy.id === token.enemyId && !enemy.hp)
    && (critical || !prior?.some(effect => effect.duration.key === key && effect.token === token.id)))
    .map(token => ({ token: token.id, spell, feet, duration, ...(critical && freeze && { continual: true }) }))
  if (!added.length) return prior
  const retained = critical ? prior?.filter(effect => effect.duration.key !== key || !added.some(entry => entry.token === effect.token)) : prior
  return [...retained ?? [], ...added]
}

export function speedAreaTargets(board: GmEncounter, focus: FocusSpell, movement?: CombatMovement) {
  return focusTargets(board, focus, movement).filter(token => focus.seen.includes(token.id)
    || !focus.plan.unwilling && (token.heroId !== undefined || board.enemies.some(enemy => enemy.id === token.enemyId && enemy.kind === 'npc')))
}

export function syncSpeedAreas(board: GmEncounter, effects: SpellSpeed[] | undefined, focus: readonly FocusSpell[] | undefined,
  areas: ReadonlyMap<string, ReadonlySet<number>>) {
  return (focus ?? []).reduce((value, spell) => {
    const area = areas.get(spell.key)
    if (!area || !spell.plan.tempo && !spell.plan.tracksFreeze) return value
    return recordSpeed(board, value, board.tokens.filter(token => area.has(token.id)), spell.key,
      spell.plan.tempo, spell.plan.tracksFreeze, spell.plan.effect, false, true)
  }, effects)
}

export function applyCastSpeed(board: GmEncounter, cast: TacticalCast, prior?: SpellSpeed[]) {
  if (!castAppliesEffect(cast) || !cast.plan.tempo && !cast.plan.tracksFreeze) return prior
  const { tempo, tracksFreeze, effect, upkeep, targets } = cast.plan
  return recordSpeed(board, prior, board.tokens.filter(token => targets.some(target => target.token === token.id)),
    upkeep?.source ?? cast.key, tempo, tracksFreeze, effect, cast.rolled?.benefit === 'spell', castKeepsFocus(cast))
}

export function applyImbueSpeed(board: GmEncounter, attack: AttackCheck, prior?: SpellSpeed[]) {
  const release = attack.plan.imbue?.release
  const critical = attack.damage?.benefit === 'spell'
  if (!release || !release.tempo && !release.tracksFreeze || release.mode === 'damage' && !critical || !attackHits(attack)) return prior
  const token = linkedToken(board, { id: attack.plan.target, type: 'creature' })
  return token ? recordSpeed(board, prior, [token], attack.key, release.tempo, release.tracksFreeze, release.effect, critical, false) : prior
}
