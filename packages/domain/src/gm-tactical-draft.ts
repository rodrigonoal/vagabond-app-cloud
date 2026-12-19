import {equipForDarkness} from './gm-npc-lights'
import {generateTerrain} from './gm-terrain-plan'
import { gmLayerSeed as bits } from './gm-generation-random'
import { furnishingScore, interruption, sceneAtmosphere, stageResidents } from './gm-staging'
import { generateDiscoveries, normalDiscoveries } from './gm-discoveries'
import type { DiscoverySettings } from './gm-discoveries'
import { syncDiscoveryHosts } from './gm-discovery-state'
import { gmEncounterCreatureById } from '@vagabond/rulebook/gm-creatures'
import { gmCreatureThreatUnits, gmThreatUnits } from '@vagabond/rulebook/gm-threat'
import { feetPerSquare } from './distance'
import { composeGmEnemies, gmCompositionLimit } from './gm-enemy-composition'
import type { GmCompositionRequest, GmCreatureOrder } from './gm-enemy-composition'
import { gmScenery } from './gm-scenery'
import { recipeFor } from './gm-environment-recipes'
import { buildGmGeometry, gmEnvironmentPresets, gmLayoutDimensions, judgeGmEnvironment } from './gm-encounter-layout'
import type { GmLayoutControls } from './gm-encounter-layout'
import { addProfileEnemies } from './gm-enemy-factory'
import { gmRepresentativeHeroes } from './gm-generation-party'
import { gmSeededRandom } from './gm-generation-random'
import { gmFootprintCells, gmFootprintHasCell, gmFootprintsOverlap } from './gm-grid'
import { gmMapSemantic } from './gm-map-semantics'
import { gmParticipantMovement, gmSquareVisibility } from './gm-movement'
import { judgeGmMovementEconomy } from './gm-movement-judge'
import type { GmPlanningAreaCoverage } from './gm-movement-judge'
import { gmEnemyZone } from './gm-opposition'
import { gmParticipantFootprint } from './gm-size'
import { gmLimits, newEncounter, nextGmId, placeParticipant } from './gm-table'
import type { GmEncounter, GmHero, GmLink, GmToken } from './gm-table'

export const gmDraftSizes = ['small', 'medium', 'large', 'veryLarge'] as const
export const gmDraftDistances = ['auto', 'close', 'standard', 'distant'] as const
export const gmDraftModes = ['full', 'geometry', 'enemies'] as const
export const gmRegenerationLayers = ['obstacles', 'terrain', 'positions', 'composition'] as const
export const gmDraftPartyLimit = 8
export type GmTacticalDraftRequest = {
  seed: number; heroes: readonly GmHero[]; size: typeof gmDraftSizes[number]
  distance: typeof gmDraftDistances[number]; mode: typeof gmDraftModes[number]; layout: GmLayoutControls
  manual?: readonly GmCreatureOrder[]; composition?: GmCompositionRequest; locale?: 'pt' | 'en'
  discoveries?: DiscoverySettings
  source?: GmEncounter; useExisting?: boolean; locked?: readonly number[]
  regenerate?: typeof gmRegenerationLayers[number]; revision?: number
}

type Metrics = ReturnType<typeof judgeGmMovementEconomy>
type Environment = ReturnType<typeof judgeGmEnvironment>
type BoardSettings = ReturnType<typeof gmLayoutDimensions>
type Diagnostics = {
  shape: BoardSettings['shape']; formation: string; connected: boolean; floors: number; waterRatio: number
  obstacles: number; score: number; eligibleCandidates: number; testedCandidates: number
}
type PerformancePhase = 'composition' | 'geometry' | 'positioning' | 'movement'
type Audit = {
  timing?: (phase: PerformancePhase, elapsed: number) => void
  candidate?: (entry: { environment: Environment; validPlacement: boolean; score: number | null; furnishing?: ReturnType<typeof furnishingScore> }) => void
  rejected?: (index:number,reason:'capacity'|'dry-route'|'disconnected'|'terrain'|'landmark'|'placement'|'duplicate')=>void
  attempt?: () => void
}
type Placement = { board: GmEncounter; scatter: number; blocked: number }

const movementLengths = { small: 1.35, medium: 2.25, large: 3.25, veryLarge: 4.5 }
const median = (data: number[]) => {
  const values = data.slice().sort((a, b) => a - b)
  const middle = Math.floor(values.length / 2)
  return values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2
}
const markerType = (token: GmToken) => {
  const type = gmMapSemantic(token)
  return type === 'obstacle' || type === 'barrier' ? 'obstacles'
    : token.terrain && token.terrain !== 'wall' ? 'terrain' : 'structure'
}

function actorsFor(board: GmEncounter, heroes: readonly GmHero[]) {
  const links: GmLink[] = [
    ...board.heroIds.map((id): GmLink => ({ type: 'hero', id })),
    ...board.enemies.filter((enemy) => enemy.hp > 0 && enemy.kind !== 'npc').map(({ id }): GmLink => ({ type: 'creature', id })),
  ]
  return links.map((link) => {
    const hero = link.type === 'hero' ? heroes.find(({ id }) => id === link.id) : undefined
    const enemy = link.type === 'creature' ? board.enemies.find(({ id }) => id === link.id) : undefined
    const footprint = gmParticipantFootprint(board, link, hero)
    const modes = gmParticipantMovement(undefined, hero, enemy).modes
    return { link, hero, enemy, footprint, aquatic: modes.length === 1 && modes[0] === 'swim', zone: enemy && gmEnemyZone(enemy).effective }
  })
}

function transformScenery(spec: BoardSettings, tokens: GmToken[]) {
  return tokens.map((token) => {
    const { width = 1, height = 1 } = token
    const x = spec.reverse ? spec.columns - token.x - width : token.x
    const y = spec.mirrored ? spec.rows - token.y - height : token.y
    return spec.rotated ? { ...token, x: y, y: x, width: height, height: width } : { ...token, x, y }
  })
}

function totalThreat(enemies: GmEncounter['enemies']) {
  let total = 0
  for (const { profileId, variant, kind } of enemies) {
    if (kind === 'npc') continue
    const threat = gmCreatureThreatUnits(profileId, variant)
    if (threat === undefined) return null
    total += threat
  }
  return total
}

function sourceDraft(source: GmEncounter) {
  // A preparation is a new encounter. Session counters, combat state and imported assets stay with their existing owners.
  return { ...newEncounter(1), columns: source.columns, rows: source.rows, grid: source.grid,
    gridStyle: source.gridStyle, surface: source.surface, lighting:source.lighting, relief:source.relief, tokens: source.tokens, heroIds: source.heroIds, enemies: source.enemies, overlays: source.overlays,
    ...(source.atmosphere && {atmosphere:source.atmosphere}), ...(source.weather && {weather:source.weather}),
    ...(source.discoveries && { discoveries: source.discoveries }) }
}

function formFor(request: GmTacticalDraftRequest) {
  if (request.layout.formation && request.layout.formation !== 'auto') return request.layout.formation
  const fromPattern = { patrol: 'patrol', leader: 'leader', horde: 'cluster', elite: 'defense', pack: 'ambush' } as const
  const pattern = request.composition?.pattern
  if (pattern && Object.hasOwn(fromPattern, pattern)) return fromPattern[pattern as keyof typeof fromPattern]
  const choices = ['cluster', 'spread', 'defense', 'patrol', 'entry', 'ambush'] as const
  return choices[Math.floor(gmSeededRandom(bits(request.seed, 0, 7))() * choices.length)]
}

function layoutRoster(board: GmEncounter, actors: ReturnType<typeof actorsFor>, spec: BoardSettings,
  request: GmTacticalDraftRequest, formation: ReturnType<typeof formFor>, separation: number, seed: number, alignGate: boolean): Placement {
  const random = gmSeededRandom(seed)
  const tokens = [...board.tokens]
  const recipe = recipeFor(request.layout.environment,request.layout.variant)
  const walls = tokens.filter((token) => recipe && (token.mapRole==='opening' || token.scenery && gmScenery[token.scenery].layer!=='floor' && !token.terrain) || ['wall', 'barrier', 'obstacle'].includes(gmMapSemantic(token)) ||
    request.layout.environment === 'tavern' && (token.scenery || token.mapRole === 'opening'))
  const screens = recipe ? walls.flatMap(t=>{
    if (!t.scenery) return []
    const art = gmScenery[t.scenery]
    if(art.layer==='floor')return []
    const cx = t.x + (t.width ?? 1)/2
    const base = t.y + (t.scenery==='ledge'?1:t.height ?? 1)
    return [{left:cx-art.width/2,right:cx+art.width/2,top:base-art.height/.58,base}]
  }) : []
  const sees = recipe && gmSquareVisibility(board)
  const unsafe=new Set(board.relief?.filter(c=>!c.walkable).map(c=>c.y*board.columns+c.x))
  const decks=new Set(board.relief?.filter(c=>c.material==='bridge'||!c.walkable).map(c=>c.y*board.columns+c.x))
  const water = tokens.filter((token) => token.terrain === 'water')
  const entries = tokens.filter((token) => token.mapRole === 'opening')
  const length = spec.rotated ? board.rows : board.columns
  const cross = spec.rotated ? board.columns : board.rows
  const coordinates = (x: number, y: number) => {
    const depth = spec.reverse ? length - 1 - x : x
    return spec.rotated ? { x: y, y: depth } : { x: depth, y }
  }
  const openings = alignGate ? Array.from({ length: cross }, (_, lane) => coordinates(Math.floor(length / 2), lane))
    .filter((point) => !walls.some((wall) => gmFootprintHasCell(wall, point))) : []
  const gates = openings.map(({ x, y }) => spec.rotated ? x : y)
  const party = actors.filter(({ link }) => link.type === 'hero')
  const foes = actors.filter(({ link }) => link.type === 'creature')
  const sorted = [...actors].sort((a, b) => Number(b.aquatic) - Number(a.aquatic) ||
    (b.footprint?.width ?? 1) * (b.footprint?.height ?? 1) - (a.footprint?.width ?? 1) * (a.footprint?.height ?? 1))
  const depths: number[] = []
  let blocked = 0
  for (const actor of sorted) {
    const { link, hero, enemy, footprint, aquatic, zone } = actor
    if (tokens.some((token) => link.type === 'hero' ? token.heroId === link.id : token.enemyId === link.id)) continue
    const isHero = link.type === 'hero'
    const team = isHero ? party : foes
    const ordinal = team.indexOf(actor)
    const lane = (ordinal + 1) / (team.length + 1)
    const zoneOffset = zone === 'Backline' ? Math.min(3, length * .18) : zone === 'Midline' ? 1 : 0
    const start = request.distance === 'close' ? Math.max(1, (length - separation) / 2 - 1) : Math.max(1, length * .17)
    let depth = isHero ? start : Math.min(length - 2, start + separation + zoneOffset)
    let lateral = cross * lane
    if (!isHero) {
      switch (formation) {
        case 'cluster': lateral = cross * (.48 + (lane - .5) * .45); depth += (ordinal % 3 - 1) * .8; break
        case 'spread': depth += (ordinal % 3 - 1) * 1.15; break
        case 'defense': depth = Math.max(depth, length * .72) + ordinal % 2; break
        case 'patrol': lateral = cross * (.43 + (ordinal % 2) * .17); depth += (lane - .5) * Math.max(2, length * .24); break
        case 'leader': lateral = cross * (.5 + (lane - .5) * .60); depth += ordinal === 0 ? 1.5 : -1; break
        case 'entry': depth = Math.max(depth, length * .74); break
        case 'ambush': lateral = cross * (ordinal % 2 ? .72 : .26); depth += (ordinal % 3 - 1) * 1.3; break
      }
    }
    if (gates.length && gates.length < cross * .8) {
      const door = gates.reduce((nearest, gate) => Math.abs(gate - lateral) < Math.abs(nearest - lateral) ? gate : nearest)
      lateral = lateral * .33 + door * .67
    }
    const width = footprint?.width ?? 1
    const height = footprint?.height ?? 1
    // Let long figures stand a square in from the near rail. A narrow
    // deck can still use its last row when the crew needs the space.
    const longOnDeck = request.layout.environment === 'sailingShip' && !aquatic && height > 1
    const desired = coordinates(depth, lateral)
    const pawns = tokens.filter((token) => token.kind !== 'object')
    const teammates = pawns.filter((token) => token.kind === (isHero ? 'hero' : 'enemy'))
    let best: { x: number; y: number; score: number; depth: number } | undefined
    for (let y = 0; y <= board.rows - height; y++) {
      for (let x = 0; x <= board.columns - width; x++) {
        const candidate = { ...footprint, x, y }
        if (walls.some((token) => gmFootprintsOverlap(token, candidate)) ||
          pawns.some((token) => gmFootprintsOverlap(token, candidate))) continue
        if(unsafe.size&&gmFootprintCells(candidate).some(p=>unsafe.has(p.y*board.columns+p.x)))continue
        if (recipe && !aquatic && water.some(t=>gmFootprintsOverlap(t,candidate))) continue
        if (aquatic && !gmFootprintCells(candidate).every((point) => !decks.has(point.y*board.columns+point.x)&&water.some((token) => gmFootprintHasCell(token, point)))) continue
        const center = { x: x + (width - 1) / 2, y: y + (height - 1) / 2 }
        const along = spec.rotated ? center.y : center.x
        const toward = spec.reverse ? length - 1 - along : along
        const across = spec.rotated ? center.x : center.y
        if (!aquatic && (isHero ? toward > length * .68 : toward < Math.min(start + 1.8, length * .48))) continue
        const crowding = teammates.reduce((sum, token) => sum + Math.max(0, 2.1 - Math.hypot(center.x - token.x, center.y - token.y)), 0)
        const entryDistance = entries.length ? Math.min(...entries.map((port) => Math.hypot(center.x - port.x, center.y - port.y))) : 0
        const cramped = (recipe || request.layout.environment === 'tavern') && (walls.some(t =>
          t.scenery && t.y === y + height && t.x < x+width && t.x+(t.width ?? 1) > x) ||
          pawns.some(t => t.x === x && Math.abs(t.y-y) <= 2))
        const obscured = screens.some(s=>s.base>y+height && s.top<y+height+.95 && s.left<x+width-.1 && s.right>x+.1)
        const isolated=sees && teammates.length && !teammates.some(other=>sees(candidate,other))
        // Check the corners too, as the curved rail rises at the stern.
        const onRail = longOnDeck && (y + height === board.rows ||
          water.some(t => gmFootprintsOverlap(t, { x: x - 1, y: y + height, width: width + 2, height: 1 })))
        const score = (isolated?(isHero?14:4):0) + (recipe && (y+height===board.rows || y===0) ? 5 : 0) + (obscured ? 16 : 0) + (cramped ? 2.8 : 0) + Math.abs(toward - depth) * 1.65 + Math.abs(across - lateral) +
          (onRail ? 12 : 0) +
          crowding * (formation === 'cluster' ? .35 : 1.1) +
          (isHero || formation === 'entry' ? entryDistance * .27 : 0) +
          (formation === 'defense' && walls.some((wall) =>
            Math.abs(center.x - wall.x) + Math.abs(center.y - wall.y) < 3) ? -.55 : 0) +
          Math.hypot(desired.x - center.x, desired.y - center.y) * .05 + random() * 1.4
        if (!best || score < best.score) best = { x, y, score, depth: toward }
      }
    }
    if (!best) { blocked++; continue }
    const placed = placeParticipant({ ...board, tokens }, link, best.x, best.y)
    if (placed.tokens.length === tokens.length) { blocked++; continue }
    const lights=request.regenerate==='positions'?request.source?.tokens.find(t=>isHero?t.heroId===link.id:t.enemyId===link.id)?.lights:undefined
    tokens.push({ ...footprint, ...placed.tokens.at(-1)!, ...(lights&&{lights}), name: hero?.name ?? enemy?.name ?? '',
      color: hero?.color ?? enemy?.color ?? (isHero ? 'blue' : 'red'),
      symbol: hero?.symbol ?? enemy?.symbol ?? (isHero ? 'initials' : 'skull') })
    if (!isHero) depths.push(best.depth)
  }
  return { board: { ...board, tokens }, scatter: depths.length > 1 ? new Set(depths.map(Math.round)).size / depths.length : 1, blocked }
}

function tileAt(board: GmEncounter) {
  const tiles = Array.from({ length: board.columns * board.rows }, (): { terrain?: GmToken['terrain']; mapRole?: GmToken['mapRole'] } => ({}))
  for (const token of board.tokens) {
    if (token.kind !== 'object') continue
    const terrain = ['wall', 'barrier', 'obstacle'].includes(gmMapSemantic(token)) ? 'wall' : token.terrain
    if (!terrain) continue
    for (const { x, y } of gmFootprintCells(token)) {
      if (x >= board.columns || y >= board.rows) continue
      const key = y * board.columns + x
      if (tiles[key].terrain !== 'wall') tiles[key] = { terrain, mapRole: token.mapRole }
    }
  }
  return tiles
}

function isMobilityReady(metrics: Metrics, distance: GmTacticalDraftRequest['distance']) {
  if (metrics.largeMobility !== null && metrics.largeMobility < 1) return false
  if (distance === 'distant') return true
  const enemies = metrics.actors.filter((actor) => !actor.hero && actor.rated)
  return (metrics.partyParticipation ?? 1) >= 2 / 3 &&
    (!enemies.length || enemies.some((actor) => actor.approach.fastest)) &&
    enemies.every((actor) => actor.zone !== 'Frontline' || !(actor.speed && actor.meleeCapable) || actor.melee.fastest)
}

function movementQuality(metrics: Metrics) {
  const rated = metrics.actors.filter((actor) => actor.rated)
  const opportunities = rated.reduce((sum, actor) => sum +
    (actor.approach.fastest ? 3 : -2) + Math.min(1, actor.attackPositions / 4) + Math.min(1, actor.reachable.length / 10)
      + (actor.midlineSplit ? .7 : 0) + (actor.backlineOpening ? .65 : 0)
      - (actor.startingDistance <= feetPerSquare && actor.reachable.length < 5 ? .9 : 0), 0)
  return opportunities / Math.max(1, rated.length) - (metrics.rushFrequency ?? 0)
}

export function generateGmTacticalDraft(request: GmTacticalDraftRequest, area: GmPlanningAreaCoverage, audit?: Audit) {
  const measure = <T>(phase: PerformancePhase, run: () => T) => {
    const start = audit?.timing && performance.now()
    const result = run()
    if (start !== undefined) audit?.timing?.(phase, performance.now() - start)
    return result
  }
  const actual = request.heroes.filter((hero) => !hero.archived && hero.hp !== 0)
  const source = request.source && (request.useExisting || request.regenerate) ? sourceDraft(request.source) : undefined
  const preservePlaced = request.useExisting && source?.tokens.some(({ heroId }) => heroId !== undefined)
  const representative = actual.length === 0 && !preservePlaced
  const heroes = representative ? gmRepresentativeHeroes() : actual
  if (heroes.length > gmDraftPartyLimit || new Set(heroes.map(({ id }) => id)).size !== heroes.length ||
    (request.useExisting || request.regenerate) && !request.source) return { status: 'invalid-request' } as const
  if (source?.grid?.mode === 'hex' && request.mode !== 'enemies') return { status: 'square-required' } as const
  const locked = new Set(request.locked)
  const revision = request.revision ?? 0
  const regenerate = request.regenerate
  const compositionChanges = request.mode !== 'geometry' && (!regenerate || regenerate === 'composition')
  const remap = request.useExisting && !regenerate
  let base = source ?? newEncounter(1)
  if (compositionChanges) {
    const kept = base.tokens.filter((token) => !token.enemyId || token.kind === 'npc' || locked.has(token.id))
    base = { ...base, tokens: kept, enemies: base.enemies.filter((enemy) => kept.some((token) => token.enemyId === enemy.id)) }
  }
  if (regenerate === 'positions') base = { ...base, tokens: base.tokens.filter((token) => token.kind === 'object' || token.kind === 'npc' || locked.has(token.id)) }
  const habitat = gmEnvironmentPresets[request.layout.environment].habitat
  const tavern = request.layout.environment === 'tavern'
  const recipe = recipeFor(request.layout.environment,request.layout.variant)
  const wet = habitat === 'aquatic' || !!recipe?.water || !recipe && !tavern && request.layout.terrainType === 'water' || !!source?.tokens.some((token) => token.terrain === 'water')
  const budgetTl = request.composition?.budgetTl
  const budget = gmThreatUnits(budgetTl)
  const keptThreat = totalThreat(base.enemies)
  if (request.composition && (budget === undefined || budget < 1)) return { status: 'invalid-request' } as const
  if (budget !== undefined && keptThreat === null) return { status: 'unknown-preserved-threat' } as const
  if (budget !== undefined && keptThreat !== null && keptThreat > budget) return { status: 'no-composition' } as const
  const constraints = compositionChanges ? request.composition : undefined
  const combatants = base.enemies.filter(enemy=>enemy.kind!=='npc').length
  const remaining = budget !== undefined && keptThreat !== null ? budget - keptThreat : undefined
  const preservedRequired = base.enemies.some(({ profileId }) => profileId === constraints?.required)
  const composition = constraints && remaining !== undefined ? measure('composition', () => composeGmEnemies({
    ...constraints, budgetTl: remaining / 10,
    min: Math.max(1, (constraints.min ?? 1) - combatants),
    max: Math.min(gmCompositionLimit, (constraints.max ?? gmCompositionLimit) - combatants),
    required: preservedRequired ? undefined : constraints.required,
  }, bits(request.seed, regenerate === 'composition' ? revision : 0, 4), wet, habitat)) : undefined
  if (composition && composition.status !== 'ready') return { status: composition.status } as const
  const orders = compositionChanges ? composition?.orders ?? request.manual ?? [] : []
  if (compositionChanges && orders.length === 0 || orders.reduce((count, row) => count + row.copies, combatants) > gmCompositionLimit)
    return { status: 'invalid-roster' } as const
  for (const row of orders) {
    const profile = gmEncounterCreatureById.get(row.profileId)
    if (!profile) return { status: 'invalid-roster' } as const
    const updated = addProfileEnemies(base, row.profileId, (request.locale === 'en' ? profile.original : profile.name).slice(0, gmLimits.name),
      row.copies, row.variant)
    if (updated === base) return { status: 'invalid-roster' } as const
    base = updated
  }
  const threat = totalThreat(base.enemies)
  const usedTl = threat === null ? null : threat / 10
  if (request.mode === 'enemies') return { status: 'ready', board: base, representative: false, usedTl, budgetTl,
    archetype: composition?.pattern as string | undefined, metrics: undefined, diagnostics: undefined } as const
  if (request.mode === 'full') {
    const neededHeroes = new Set([...heroes.map(({ id }) => id), ...base.tokens.flatMap(({ heroId }) => heroId === undefined ? [] : [heroId])])
    base = { ...base, heroIds: [...neededHeroes], tokens: representative && regenerate === 'positions'
      ? base.tokens.filter((token) => token.mapRole !== 'start' || locked.has(token.id)) : base.tokens }
  }

  const actors = request.mode === 'full' ? actorsFor(base, heroes) : []
  if (!wet && actors.some(({ aquatic }) => aquatic)) return { status: 'needs-water' } as const
  const speeds = heroes.map((hero) => gmParticipantMovement(undefined, hero).effective ?? 0).filter((speed) => speed > 0)
  const length = (speeds.length ? median(speeds) : median(gmRepresentativeHeroes().map((hero) => gmParticipantMovement(undefined, hero).effective ?? 0)))
    * movementLengths[request.size] / feetPerSquare
  const footprint = Math.max(1, ...actors.map(({ footprint: body }) => Math.max(body?.height ?? 1, body?.width ?? 1)))
  const bodies = actors.reduce((n, { footprint: body }) => n + (body?.footprint?.count ?? (body?.width ?? 1) * (body?.height ?? 1)), 0)
  const dimensionFloor = Math.max(footprint + 3, Math.sqrt(bodies * 2.6))
  const formation = formFor(request)
  const candidates: { board: GmEncounter; shape: BoardSettings['shape']; environment: Environment; score: number }[] = []
  const observed = new Set<string>()
  // A geometric incumbent guides the next small mutations. The movement judge ranks
  // a fixed shortlist, which bounds work and makes the winner independent of runtime load.
  let incumbent = { score: -Infinity, growth: 0, separation: 0, alignGate: false }
  const totalCandidates = source && (remap || regenerate === 'composition' || regenerate === 'positions') ? 3 : 7
  for (let i = 0; i < totalCandidates; i++) {
    audit?.attempt?.()
    const preserveDimensions = !!source
    const exploratory = i < 3
    const growth = exploratory ? [0, 0, 2][i] : Math.max(0, incumbent.growth + (i === 6 ? 3 : i === 4 ? 1 : 0))
    const offset = exploratory ? [0, -1, 0][i] : incumbent.separation + (i === 4 && request.distance !== 'distant' ? -1 : i === 5 ? 1 : 0)
    const alignGate = i % 3 === 1 || !exploratory && incumbent.alignGate
    const layoutSeed = bits(request.seed, 0, 0)
    const spec = gmLayoutDimensions(request.layout, length + growth, dimensionFloor + growth, footprint + 3 + growth, layoutSeed)
    if (preserveDimensions) {
      spec.columns = spec.rotated ? source.rows : source.columns
      spec.rows = spec.rotated ? source.columns : source.rows
    }
    const geometry = measure('geometry', () => {
      if (source && (remap || regenerate === 'composition' || regenerate === 'positions')) return base.tokens
      const pattern = buildGmGeometry(spec, spec.shape, request.layout, layoutSeed,
        bits(request.seed, regenerate === 'obstacles' ? revision : 0, 1) + i,
        bits(request.seed, regenerate === 'terrain' ? revision : 0, 2) + i,
        footprint + (i % 3 === 2 ? 1 : 0))
      const columns = spec.rotated ? spec.rows : spec.columns
      const rows = spec.rotated ? spec.columns : spec.rows
      const newTiles = transformScenery(spec, pattern.tokens)
      const preserved = base.tokens.filter((token) => locked.has(token.id) || regenerate && markerType(token) !== regenerate)
        .filter((token) => token.x + (token.width ?? 1) <= columns && token.y + (token.height ?? 1) <= rows)
      const kept = preserved.slice()
      for (const entry of newTiles) {
        if (regenerate && markerType(entry) !== regenerate) continue
        if (kept.some((token) => gmFootprintsOverlap(token, entry) &&
          (token.kind === 'object' || entry.terrain === 'wall'))) continue
        kept.push({ ...entry, id: nextGmId(kept) })
      }
      return kept
    })
    if (geometry.length > gmLimits.tokens - actors.length) {
      audit?.rejected?.(i,'capacity')
      continue
    }
    const surface = recipe?.ground ?? (tavern||habitat==='interior'?'wood':
      habitat==='underground'||request.layout.environment==='partialFlood'?'stone':
      request.layout.environment==='flooded'?'sea':habitat==='aquatic'?'sand':'grass')
    const board = { ...base, ...(!source && { surface: surface as GmEncounter['surface'] }), columns: spec.rotated ? spec.rows : spec.columns, rows: spec.rotated ? spec.columns : spec.rows, tokens: geometry }
    if(!source || regenerate==='terrain')generateTerrain(board,request.layout,bits(request.seed,regenerate==='terrain'?revision:0,7))
    if(source?.lighting && regenerate==='terrain')
      board.lighting={...source.lighting,...(request.layout.ambient&&{ambient:request.layout.ambient})}
    const separation = request.distance === 'close' ? Math.max(2, spec.columns * .25) : request.distance === 'distant'
      ? Math.max(2, spec.columns * .62) : Math.max(2, Math.min(spec.columns * .52, length / movementLengths[request.size] * 1.24))
    const tiles = tileAt(board)
    const environment = judgeGmEnvironment(board, tiles, request.layout.environment)
    const dryConnected = !recipe?.water || source || judgeGmEnvironment(board,
      tiles.map(tile=>tile.terrain==='water'?{terrain:'wall'}:tile),request.layout.environment).connected
    const acceptsSurface = request.layout.terrainDensity === 'none' || environment.suitable || !!source
    if(recipe && !source && (!dryConnected || !environment.connected || !acceptsSurface ||
      recipe.required.some(id=>!geometry.some(t=>t.scenery===id)))) {
      audit?.rejected?.(i,!dryConnected?'dry-route':!environment.connected?'disconnected':!acceptsSurface?'terrain':'landmark')
      continue
    }
    const entry = tavern && geometry.find(token => token.mapRole === 'opening')
    const side = request.layout.arrival
    const orientation = recipe ? { ...spec,rotated:side==='north'||side==='south',reverse:side==='east'||side==='south' } : entry ? { ...spec, rotated: entry.y === 0 || entry.y === board.rows - 1,
      reverse: entry.x === board.columns - 1 || entry.y === board.rows - 1 } : spec
    const spacing = (tavern || recipe) && orientation.rotated && request.distance !== 'distant' ?
      Math.min(separation, board.rows * .38) : separation
    const placement = measure('positioning', () => layoutRoster(board, actors, orientation, request, formation,
      spacing + offset, bits(request.seed, regenerate === 'positions' ? revision : 0, 3) + i, alignGate))
    const positions = placement.board.tokens.filter((token) => token.kind !== 'object')
    const invalid = placement.blocked || positions.some((token, index) => {
      const wall = gmFootprintCells(token).some(({ x, y }) => tiles[y * board.columns + x]?.terrain === 'wall')
      return wall || positions.slice(index + 1).some((other) => gmFootprintsOverlap(token, other))
    }) || actors.some(({ enemy, aquatic }) => aquatic && placement.board.tokens.some((token) =>
      token.enemyId === enemy?.id && gmFootprintCells(token).some(({ x, y }) => tiles[y * board.columns + x]?.terrain !== 'water')))
    const valid = !invalid && dryConnected && acceptsSurface && (environment.connected || !!source && regenerate !== 'obstacles')
    const furnishing = !source && (tavern || recipe) ? furnishingScore(board) : undefined
    const score = valid ? (furnishing?.value ?? 0) + (board.relief?.length ? .08 : 0) + (environment.connected ? 4 : 0) + .8 * placement.scatter -
      .14 * growth - .75 * Number(environment.floors < bodies * 1.6) : null
    audit?.candidate?.({ environment, validPlacement: !invalid, score, furnishing })
    if (score === null) {
      audit?.rejected?.(i,invalid?'placement':!dryConnected?'dry-route':!acceptsSurface?'terrain':'disconnected')
      continue
    }
    if (score > incumbent.score) incumbent = { growth, score, separation: offset, alignGate }
    const key = JSON.stringify([board.columns, board.rows, placement.board.tokens])
    if (observed.has(key)) {
      audit?.rejected?.(i,'duplicate')
      continue
    }
    observed.add(key)
    candidates.push({ board: placement.board, shape: spec.shape, environment, score })
  }
  if (!candidates.length) return { status: 'no-layout' } as const
  candidates.sort((a, b) => b.score - a.score)
  let best: (typeof candidates)[number] & { metrics?: Metrics; accepted: boolean } | undefined
  let tested = 0
  const scan = request.mode === 'full' ? Math.min(candidates.length, actors.length > 12 ? 2 : 3) : 1
  for (const candidate of candidates) {
    if(tested>=scan && (!recipe || best?.accepted || actors.length>12)) break
    const metrics = request.mode === 'geometry' ? undefined : measure('movement', () => judgeGmMovementEconomy(candidate.board, heroes, area, {
      rounds: 2, compareTerrain: false, openingOnly: true,
    }))
    tested++
    // A long base can be trapped between deck cargo and a bulkhead even
    // when its size class is below the general large-creature check.
    const stranded = !source && request.layout.environment === 'sailingShip' &&
      metrics?.actors.some(actor => (actor.speed ?? 0) > 0 && !actor.reachable.length)
    const accepted = !stranded && (!metrics || isMobilityReady(metrics, request.distance))
    const score = candidate.score + (metrics ? movementQuality(metrics) : 0)
    if (!best || Number(accepted) > Number(best.accepted) || accepted === best.accepted && score > best.score) {
      best = { ...candidate, metrics, accepted, score }
    }
  }
  const { board, metrics, accepted, environment, shape, score } = best!
  const diagnostics: Diagnostics = { shape, formation, score, testedCandidates: tested,
    eligibleCandidates: candidates.length, connected: environment.connected, floors: environment.floors,
    waterRatio: environment.waterRatio, obstacles: environment.obstacles }
  // Resolve only the winning board. A reroll of a tactical layer should never restock a searched container.
  const discoveries = source ? source.discoveries : generateDiscoveries(board, request.layout.environment,
    request.discoveries ?? normalDiscoveries, bits(request.seed,0,5), bits(request.seed,0,6), request.locale==='en')
  const staged = discoveries?.length ? syncDiscoveryHosts({ ...board, discoveries }) : board
  const complete = compositionChanges ? equipForDarkness(staged,bits(request.seed,0,9),locked) : staged
  const dressed = !source && request.layout.occasion==='interrupted' ? interruption(complete,request.seed,recipe?.required) : complete
  const populated = source ? complete : stageResidents(dressed,request.layout,request.seed)
  const atmosphere = !source && sceneAtmosphere(request.layout,request.seed)
  return { status: accepted ? 'ready' : 'review', board: atmosphere ? {...populated,atmosphere} : populated, representative: representative && request.mode === 'full',
    usedTl, budgetTl, metrics, diagnostics, archetype: composition?.pattern as string | undefined } as const
}

export type GmTacticalDraftResult = ReturnType<typeof generateGmTacticalDraft>

export function gmFinalizeTacticalDraft(board: GmEncounter, representative: boolean) {
  if (!representative) return board
  const ids = new Set(board.tokens.flatMap((token) => token.heroId === undefined ? [] : [token.heroId]))
  return { ...board, heroIds: board.heroIds.filter((id) => !ids.has(id)), tokens: board.tokens.map((token): GmToken =>
    token.kind !== 'hero' ? token : { ...token, heroId: undefined, kind: 'object', symbol: 'flag', mapRole: 'start', name: '' }) }
}
