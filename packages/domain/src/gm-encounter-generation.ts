import { feetPerSquare } from './distance'
import { gmFootprintCells, gmFootprintsOverlap } from './gm-grid'
import type { GmPoint } from './gm-grid'
import { gmRepresentativeHeroes } from './gm-generation-party'
import { addProfileEnemies } from './gm-enemy-factory'
import { gmParticipantMovement } from './gm-movement'
import { judgeGmMovementEconomy } from './gm-movement-judge'
import type { GmPlanningAreaCoverage } from './gm-movement-judge'
import { gmEnemyZone } from './gm-opposition'
import { gmParticipantFootprint } from './gm-size'
import { gmLimits, newEncounter, nextGmId, placeParticipant } from './gm-table'
import type { GmEncounter, GmHero, GmLink, GmToken } from './gm-table'

export const gmGenerationSizes = ['small', 'medium', 'large', 'veryLarge'] as const
export const gmGenerationTerrain = ['open', 'varied', 'choke', 'flooded'] as const
export const gmGenerationPartyLimit = 8
export const gmGenerationEnemyLimit = 8
export type GmGenerationRequest = {
  seed: number
  heroes: readonly GmHero[]
  enemies: readonly { profileId: string; name: string; copies: number; variant?: number }[]
  size: typeof gmGenerationSizes[number]
  terrain: typeof gmGenerationTerrain[number]
  distant?: boolean
}

type Geometry = Pick<GmEncounter, 'columns' | 'rows'>
type Plan = Geometry & { entry: number; gap: number; walls: number; debris: number; shift: number }
type Metrics = ReturnType<typeof judgeGmMovementEconomy>

function rng(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let bits = Math.imul(state ^ state >>> 15, state | 1)
    bits ^= bits + Math.imul(bits ^ bits >>> 7, bits | 61)
    return ((bits ^ bits >>> 14) >>> 0) / 4294967296
  }
}

const limitGrid = (dimension: number) => Math.min(gmLimits.maxGrid, Math.max(gmLimits.minGrid, Math.round(dimension)))
const movementLengths = { small: 1.35, medium: 2.25, large: 3.25, veryLarge: 4.5 }
const median = (values: number[]) => {
  const ordered = values.sort((a, b) => a - b)
  const middle = Math.floor(values.length / 2)
  return ordered.length % 2 ? ordered[middle] : (ordered[middle - 1] + ordered[middle]) / 2
}

function roster(base: GmEncounter, heroes: readonly GmHero[]) {
  const links: GmLink[] = [
    ...base.heroIds.map((id): GmLink => ({ type: 'hero', id })),
    ...base.enemies.map(({ id }): GmLink => ({ type: 'creature', id })),
  ]
  return links.map((link) => {
    const hero = link.type === 'hero' ? heroes.find(({ id }) => id === link.id) : undefined
    const enemy = link.type === 'creature' ? base.enemies.find(({ id }) => id === link.id) : undefined
    return { link, hero, enemy, footprint: gmParticipantFootprint(base, link, hero),
      zone: enemy && gmEnemyZone(enemy).effective }
  })
}

type Roster = ReturnType<typeof roster>
function placeRoster(board: GmEncounter, actors: Roster, plan: Plan, random: () => number) {
  // Largest bodies get space before single-cell tokens take their preferred anchors.
  const sorted = [...actors].sort((a, b) =>
    (b.footprint?.width ?? 1) * (b.footprint?.height ?? 1) - (a.footprint?.width ?? 1) * (a.footprint?.height ?? 1))
  const lane = new Map<Roster[number], number>()
  for (const team of [actors.filter((actor) => actor.hero), actors.filter((actor) => !actor.hero)]) {
    team.forEach((actor, index) => lane.set(actor, (index + 1) * board.rows / (team.length + 1) - .5))
  }
  for (const actor of sorted) {
    const { hero, enemy, link, footprint, zone } = actor
    const width = footprint?.width ?? 1
    const height = footprint?.height ?? 1
    const offset = zone === 'Backline' ? 3 : zone === 'Midline' ? 1 : 0
    const preferredX = hero ? plan.entry : plan.entry + plan.gap + offset
    const preferredY = (lane.get(actor) ?? 0) + plan.shift * (hero ? -1 : 1)
    let best: { point: GmPoint; distance: number } | undefined
    for (let x = 0; x <= board.columns - width; x++) {
      if (hero ? x + width > plan.entry + Math.max(2, Math.ceil(plan.gap / 2)) : x <= plan.entry + Math.floor(plan.gap / 2)) continue
      for (let y = 0; y <= board.rows - height; y++) {
        const point = { x, y }
        if (board.tokens.some((token) => gmFootprintsOverlap(token, { ...point, ...footprint }))) continue
        const distance = Math.abs(x + (width - 1) / 2 - preferredX) * 2 +
          Math.abs(y + (height - 1) / 2 - preferredY) + random() * .85
        if (!best || distance < best.distance) best = { point, distance }
      }
    }
    if (!best) return
    const placed = placeParticipant(board, link, best.point.x, best.point.y)
    if (placed === board) return
    const token = placed.tokens.at(-1)!
    board = { ...placed, tokens: [...board.tokens, { ...token, ...footprint, name: hero?.name ?? enemy?.name ?? token.name,
      symbol: hero?.symbol ?? enemy?.symbol ?? token.symbol, color: hero?.color ?? enemy?.color ?? token.color }] }
  }
  return board
}

function terrain(board: GmEncounter, plan: Plan, request: GmGenerationRequest, actors: Roster, random: () => number): GmEncounter {
  if (request.terrain === 'open') return board
  const tokens = [...board.tokens]
  const add = (point: GmPoint, width: number, height: number, kind: NonNullable<GmToken['terrain']>, underfoot = false) => {
    const marker: GmToken = { ...point, width, height, id: nextGmId(tokens), kind: 'object', terrain: kind, name: '',
      color: kind === 'water' ? 'blue' : kind === 'wall' ? 'steel' : 'amber',
      symbol: kind === 'wall' ? 'wall' : kind === 'water' ? 'waves' : 'mountain', shape: 'square' }
    if (width > 0 && height > 0 && tokens.length < gmLimits.tokens &&
        !tokens.some((token) => (!underfoot || token.kind === 'object') && gmFootprintsOverlap(token, marker))) tokens.push(marker)
  }
  if (request.terrain === 'flooded') add({ x: 0, y: 0 }, board.columns, board.rows, 'water', true)
  const middle = Math.max(1, Math.min(board.columns - 2, plan.entry + Math.floor(plan.gap / 2)))
  if (request.terrain === 'choke') {
    const body = Math.max(1, ...actors.map(({ footprint }) => footprint?.height ?? 1))
    const gap = Math.min(board.rows - 2, body + (plan.walls % 2 + 2) % 2)
    const start = Math.max(1, Math.min(board.rows - gap - 1, Math.floor((board.rows - gap) / 2) + plan.shift))
    add({ x: middle, y: 0 }, 1, start, 'wall')
    add({ x: middle, y: start + gap }, 1, board.rows - start - gap, 'wall')
  }
  for (let i = 0; i < plan.walls && request.terrain === 'varied'; i++) {
    const x = Math.max(1, Math.min(board.columns - 2, middle - 2 + Math.floor(random() * 5)))
    const height = Math.min(board.rows - 2, 1 + Math.floor(random() * Math.max(1, board.rows * .3)))
    const y = Math.floor(random() * (board.rows - height + 1))
    add({ x, y }, 1, height, 'wall')
  }
  for (let i = 0; i < plan.debris && request.terrain !== 'flooded'; i++) {
    const x = Math.floor(random() * (board.columns - 1))
    const y = Math.floor(random() * board.rows)
    add({ x, y }, 2, 1, 'difficult')
  }
  return { ...board, tokens }
}

function grade(metrics: Metrics, board: GmEncounter, plan: Plan, preferred: Plan, request: GmGenerationRequest) {
  const { actors, partyParticipation } = metrics
  const rated = actors.filter((actor) => actor.rated)
  const missing = (actor: Metrics['actors'][number]) => !actor.approach.fastest
  const frontier = rated.filter((actor) => actor.zone === 'Frontline')
  const opponents = rated.filter((actor) => !actor.hero)
  const stalled = (partyParticipation ?? 1) < 2 / 3 || !!opponents.length && opponents.every(missing) ||
    frontier.some((actor) => (actor.speed ?? 0) > 0 && !(actor.meleeCapable ? actor.melee : actor.approach).fastest)
  const trapped = metrics.largeMobility !== null && metrics.largeMobility < 1
  const wallCount = board.tokens.filter(({ terrain }) => terrain === 'wall').length
  const hasRequestedTerrain = request.terrain === 'choke' ? wallCount === 2
    : request.terrain !== 'varied' || board.tokens.some((token) => token.terrain)
  const acceptable = hasRequestedTerrain && !trapped && (request.distant || !stalled)
  const score = rated.reduce((sum, actor) => {
    const attack = actor.approach.fastest
    const roundValue = attack ? (attack.round === 1 ? 3 : 2) - Math.min(1.5, attack.rushes) : -4
    const reachesMelee = actor.zone === 'Frontline' && actor.melee.fastest ? 1.5 : 0
    const worksInZone = actor.midlineSplit ? 1.5 : actor.backlineFar ? 1.2 : actor.backlineOpening ? .8 : 0
    const room = Math.min(1, actor.attackPositions / 4) + Math.min(1, actor.reachable.length / 5)
    const cramped = actor.startingDistance <= feetPerSquare && actor.reachable.length < 5 ? 2 : 0
    return sum + roundValue + room + worksInZone + reachesMelee - cramped
  }, 0) / Math.max(1, rated.length)
  const terrainPreference = request.terrain === 'varied' ? Math.min(wallCount, 3) * .16 : 0
  return { acceptable, score: score + terrainPreference
    - .07 * (Math.abs(plan.columns - preferred.columns) + Math.abs(plan.rows - preferred.rows))
    - .1 * Math.abs(plan.gap - preferred.gap)
    - (trapped ? 2 : 0) - (stalled && !request.distant ? 4 : 0) }
}

export function generateGmEncounter(request: GmGenerationRequest, areaCoverage: GmPlanningAreaCoverage) {
  const usable = request.heroes.filter((hero) => !hero.archived && hero.hp !== 0)
  const representative = !usable.length
  const heroes = representative ? gmRepresentativeHeroes() : usable
  if (heroes.length > gmGenerationPartyLimit || new Set(heroes.map(({ id }) => id)).size !== heroes.length ||
      !request.enemies.length || request.enemies.reduce((count, row) => count + row.copies, 0) > gmGenerationEnemyLimit) {
    return { status: 'invalid-roster' } as const
  }
  let base = { ...newEncounter(1), heroIds: heroes.map(({ id }) => id) }
  for (const row of request.enemies) {
    const updated = addProfileEnemies(base, row.profileId, row.name, row.copies, row.variant)
    if (base === updated) return { status: 'invalid-roster' } as const
    base = updated
  }
  const actors = roster(base, heroes)
  if (request.terrain !== 'flooded' && actors.some(({ enemy }) => {
    const { modes } = gmParticipantMovement(undefined, undefined, enemy)
    return modes.length === 1 && modes[0] === 'swim'
  })) return { status: 'needs-water' } as const
  const random = rng(request.seed)
  const speeds = (group: readonly GmHero[]) => group.map((hero) => gmParticipantMovement(undefined, hero).effective ?? 0)
    .filter((speed) => speed > 0)
  const squares = median(speeds(heroes).length ? speeds(heroes) : speeds(gmRepresentativeHeroes())) / feetPerSquare
  const bodyWidth = Math.max(...actors.map(({ footprint }) => footprint?.width ?? 1))
  const bodyHeight = Math.max(...actors.map(({ footprint }) => footprint?.height ?? 1))
  const cells = actors.reduce((sum, { footprint }) => sum + gmFootprintCells({ ...footprint, x: 0, y: 0 }).length, 0)
  const columns = limitGrid(Math.max(squares * movementLengths[request.size], bodyWidth * 2 + 2, Math.sqrt(cells * 3)))
  const rows = limitGrid(Math.max(columns * .65, bodyHeight + 3, cells * 3 / columns))
  const entry = Math.min(Math.floor(columns / 4), Math.floor(squares / 2))
  const gap = Math.max(2, Math.min(columns - entry - 1,
    request.distant ? columns - entry - Math.ceil(bodyWidth / 2) : Math.round(squares * 1.25) + Math.ceil(bodyWidth / 2)))
  const preferred = { columns, rows, entry, gap, walls: request.terrain === 'varied' ? 2 : 0, debris: 1, shift: 0 }
  let best: { board: GmEncounter; plan: Plan; score: number; acceptable: boolean } | undefined
  const tried = new Set<string>()
  let judged = 0
  // Each mutation changes one property of the incumbent. Keep room variety and penalize
  // drift from the movement-relative dimensions and intended initial separation.
  const offsets = [0, -1, 1, -2, 2]
  const mutations: Plan[] = [preferred,
    { ...preferred, gap: Math.max(2, gap - 2), walls: 1, debris: 0 },
    { ...preferred, columns: limitGrid(columns + 2), rows: limitGrid(rows + 2), gap: Math.max(2, gap - 1), walls: 0, debris: 0 }]
  for (let index = 0; index < 9; index++) {
    const incumbent = best?.plan ?? preferred
    const plan = mutations[index] ?? { ...incumbent }
    if (index >= mutations.length) {
      const field = (['gap', 'rows', 'walls', 'shift', 'columns', 'debris'] as const)[index - mutations.length]
      const delta = offsets[1 + Math.floor(random() * (offsets.length - 1))]
      plan[field] += delta
    }
    plan.rows = limitGrid(plan.rows)
    plan.columns = limitGrid(plan.columns)
    plan.gap = Math.max(2, Math.min(plan.gap, plan.columns - plan.entry - 1))
    plan.walls = Math.min(5, Math.max(request.terrain === 'varied' ? 1 : 0, plan.walls))
    plan.debris = Math.min(4, Math.max(0, plan.debris))
    const signature = JSON.stringify(plan)
    if (tried.has(signature)) continue
    tried.add(signature)
    const sample = rng(request.seed)
    const placed = placeRoster({ ...base, columns: plan.columns, rows: plan.rows }, actors, plan, sample)
    if (!placed) continue
    const board = terrain(placed, plan, request, actors, sample)
    const metrics = judgeGmMovementEconomy(board, heroes, areaCoverage, { rounds: 2, compareTerrain: false, openingOnly: true })
    const { acceptable, score } = grade(metrics, board, plan, preferred, request)
    judged++
    if (!best || Number(acceptable) > Number(best.acceptable) || acceptable === best.acceptable && score > best.score) {
      best = { board, plan, score, acceptable }
    }
  }
  if (!best) return { status: 'no-layout' } as const
  return { status: best.acceptable ? 'ready' : 'review', board: best.board, representative, judged,
    metrics: judgeGmMovementEconomy(best.board, heroes, areaCoverage, { rounds: 3 }) } as const
}

export type GmGenerationResult = ReturnType<typeof generateGmEncounter>
