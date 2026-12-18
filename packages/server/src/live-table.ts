import { publicDiscoveries, triggerDiscoveries } from '@vagabond/domain/gm-discovery-state'

import { createHash } from 'node:crypto'
import { apiPrefix } from '@vagabond/contracts/api'
import { campaignImageBucket, campaignImageMaxBytes } from '@vagabond/contracts/assets'
import type { CampaignImageType } from '@vagabond/contracts/assets'
import type { LiveGrant, LiveMove, LiveMoveConfirmation, LiveMovement, LivePawnRevision, LiveOperatorState, LivePublication, LiveRoom, LiveScene } from '@vagabond/contracts/live-table'
import { gmDeclareRush, gmLiveMovementLeg, gmMovementTerrain, gmMoveTrackedPawn, gmParticipantMovement, gmResetMovement, newGmMovement } from '@vagabond/domain/gm-movement'
import { gmDruidProfile, gmHeroForm } from '@vagabond/domain/gm-druid'
import { gmHeroActions, gmProfileAbilities, gmProfileActions } from '@vagabond/domain/gm-action-range'
import { gmMovementModes } from '@vagabond/domain/gm-speed'
import type { GmMovementMode } from '@vagabond/domain/gm-speed'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { spells } from '@vagabond/rulebook/magic'
import type { LiveParticipant } from '@vagabond/contracts/live-table'
import { gmMapPublishedSymbol, gmMapSemantic, gmPublishedMapElement } from '@vagabond/domain/gm-map-semantics'
import { gmTokenFacing } from '@vagabond/domain/gm-facing'
import type { GmEncounter, GmHero, GmToken } from '@vagabond/domain/gm-table'
import { gmLimits, gmMarkerFits } from '@vagabond/domain/gm-table'
import { publicAreaGeometry } from '@vagabond/domain/gm-presentation'
import { ApiError, exactObject, integer, json, methodNotAllowed, readJson, uuid } from './http'
import { authenticate, mutationClient } from './supabase'
import type { Principal, SupabaseEnvironment } from './supabase'

type Publication = {
  identity: [number, string | null, GmToken['kind'], number | null, number | null]
  id: string
  version: number
  account?: string
  hero?: string
  heroName?: string
  vitals?: boolean
}
type StoredEncounter = Omit<GmEncounter, 'underlay'> & {
  underlay?: Omit<NonNullable<GmEncounter['underlay']>, 'src'>
}
type Room = {
  id: string
  campaignId: string
  campaign: string
  revision: number
  sessionKey: number
  encounterKey: number
  state: StoredEncounter
  heroes: GmHero[]
  operator: boolean
  movement: boolean
  away: boolean
  configuration: number
  boardVersion: number
  motion: number
  map: { id: string; type: CampaignImageType } | null
  publication: Publication[]
  areas: [number, string | null][]
  activePlayers: string[]
}
const missing = () => new ApiError('NOT_FOUND', 'Live table not found.')
const unavailable = () => new ApiError('UNAVAILABLE', 'Live Table is temporarily unavailable.')
const digest = (value: string) => createHash('sha256').update(value).digest('base64url')
const identity = (token: GmToken) => [token.id, token.instanceId ?? null, token.kind, token.heroId ?? null, token.enemyId ?? null]
const version = (value: unknown) => integer(value, 1, 2147483647, 'version')

async function read<T>(principal: Principal, id?: string, campaign?: string) {
  const [{ data }] = await principal.read<{ data: T | null }>(
    'select public.read_live_table($1, $2) as data', [id ?? null, campaign ?? null],
  )
  if (!data) throw missing()
  return data
}

function summary(room: Room): LiveRoom {
  return { id: room.id, campaign: room.campaign, title: room.state.name, movement: room.movement, ...(room.away && { gmAway: true }) }
}

function publishedMap(room: Room) {
  return room.map && apiPrefix + '/live/' + room.id + '/map?v=' + digest(room.map.id)
}

function liveAreas(room: Room) {
  const approvals = new Map(room.areas)
  return (room.state.overlays ?? []).filter(({ id, instanceId, public: visible }) =>
    visible === true && approvals.get(id) === (instanceId ?? null))
}

function publicTerrain(room: Room) {
  const tokens = new Map(room.state.tokens.map((token) => [token.id, token]))
  const markers = room.publication.flatMap((pin) => {
    const token = tokens.get(pin.identity[0])
    if (!token || token.kind !== 'object' || token.publication?.showTerrain !== true ||
      JSON.stringify(identity(token)) !== JSON.stringify(pin.identity)) return []
    const { x, y, width, height, footprint, kind, symbol, terrain } = token
    return [{ id: pin.id, x, y, width, height, footprint, kind, symbol, terrain }]
  })
  return gmMovementTerrain(markers)
}

const terrainVersion = (terrain: ReturnType<typeof publicTerrain>) => digest(JSON.stringify(terrain))
const moveVersion = (terrain: string, rules: LiveMovement) => digest(JSON.stringify([terrain, rules]))

function pawnRules(room: Room, pawn: GmToken, hero?: GmHero, creature?: GmEncounter['enemies'][number]) {
  const rules = gmParticipantMovement(pawn, hero, creature, gmHeroForm(room.state, pawn.heroId))
  return { rules, tracked: pawn.movement?.enabled ?? (rules.allowance !== undefined) }
}

function publicMovement({ rules, tracked }: ReturnType<typeof pawnRules>): LiveMovement {
  const { allowance, remaining, prone, unable, movementMode, modes, speeds, rush, rushDeclared } = rules
  return {
    tracked,
    rush: tracked && rushDeclared === undefined ? rush : undefined, rushDeclared,
    mode: movementMode, treadsLightly: rules.treadsLightly || undefined, modes: modes.map((id) => ({ id, speed: speeds[id]! })),
    restriction: unable ? 'immobile' : prone ? 'prone' : undefined,
    ...(allowance !== undefined && remaining !== undefined && {
      maximum: allowance, remaining: Math.max(0, remaining), range: Math.max(0, remaining) / (prone ? 2 : 1),
    }),
  }
}

const knownSpellIds = new Set(spells.map(({ id }) => id))
const castingStops = new Set(['berserk', 'incapacitated', 'paralyzed', 'unconscious'])

function participant(room: Room, pawn: GmToken, pin: Publication, hero?: GmHero, creature?: GmEncounter['enemies'][number]): LiveParticipant {
  const ownsHero = !!hero && hero.cloudHeroId === pin.hero
  const form = ownsHero ? gmHeroForm(room.state, pawn.heroId) : undefined
  const shape = gmDruidProfile(form)
  const profile = shape?.profile ?? gmReferenceProfileById.get(creature?.profileId ?? '')
  const vitals = ownsHero ? hero : pin.vitals ? creature : undefined
  const actions = ownsHero ? gmHeroActions(hero, 'touch', form).filter(({ kind, id }) => kind !== 'cast' || !id.startsWith('spell-'))
    : profile ? gmProfileActions(profile.id) : []
  const combat = ownsHero && (!form || form.ownActions) ? hero.combat : undefined
  const casting = combat && combat.spells.length ? {
    spells: [...new Set(combat.spells)].filter((id) => knownSpellIds.has(id)).map((id) => {
      const known = combat.spellCasting?.find((entry) => entry.id === id)
      return { id, discount: known?.deliveryDiscount ?? 0, elven: known?.checks.some(({ discount }) => Boolean(discount)) ?? false }
    }),
    classId: combat.classId, level: hero?.level ?? 1, resonant: combat.delivery?.resonant ?? false,
    snareroot: combat.perks.includes('snareroot-trapper'),
    mana: hero?.mana ?? undefined, maximumMana: hero?.maxMana ?? undefined, limit: combat.delivery?.limit ?? undefined,
    blocked: combat.delivery?.ready === false || hero?.conditions.some((condition) => castingStops.has(condition)),
  } : undefined
  return {
    ...(ownsHero && { ancestry: hero.ancestry, heroClass: hero.heroClass, level: hero.level ?? undefined }),
    ...(profile && { creatureType: profile.type, abilities: gmProfileAbilities(profile.id) }),
    hp: vitals?.hp != null && vitals.maxHp != null ? { current: vitals.hp, maximum: vitals.maxHp } : undefined,
    armor: (shape?.profile.armor ?? vitals?.armor) ?? undefined,
    actions: actions.map(({ id, names, kind, range, detail, notes, skill, critical }) => ({ id, names, kind, range, detail, notes, critical,
      ...(skill && { skill: { names: skill.names, difficulty: skill.difficulty } }) })),
    casting,
  }
}

function scene(room: Room, account: string): LiveScene {
  const { columns, rows, gridStyle, underlay, enemies, tokens } = room.state
  const byId = new Map(tokens.map((pawn) => [pawn.id, pawn]))
  const heroes = new Map(room.heroes.map((hero) => [hero.id, hero]))
  const creatures = new Map(enemies.map((creature) => [creature.id, creature]))
  const src = publishedMap(room)
  const terrain = terrainVersion(publicTerrain(room))

  return {
    ...summary(room), boardVersion: room.boardVersion,
    grid: { columns, rows, hex: false, visible: gridStyle?.visible !== false, color: gridStyle?.color, opacity: gridStyle?.opacity },
    ...(src && underlay && { background: { src, x: underlay.x, y: underlay.y, width: underlay.width, height: underlay.height, scale: underlay.scale } }),
    ...publicDiscoveries(room.state),
    overlays: liveAreas(room).map((area) => ({ ...publicAreaGeometry(area), id: area.id, color: area.color, opacity: area.opacity })),
    tokens: room.publication.flatMap((pin) => {
      const pawn = byId.get(pin.identity[0])
      if (!pawn || JSON.stringify(identity(pawn)) !== JSON.stringify(pin.identity)) return []
      const hero = pawn.heroId === undefined ? undefined : heroes.get(pawn.heroId)
      const creature = pawn.enemyId === undefined ? undefined : creatures.get(pawn.enemyId)
      const { x, y, width, height, shape, footprint } = pawn
      const label = pawn.publication?.showName !== false
      const shareDescription = pawn.kind !== 'object' || pawn.publication?.showTerrain === true || gmMapSemantic(pawn) === 'marker'
      const name = label ? pawn.publication?.name?.trim() || hero?.name || creature?.name ||
        (shareDescription ? pawn.name : undefined) : undefined
      const movement = pin.account === account ? publicMovement(pawnRules(room, pawn, hero, creature)) : undefined
      return [{
        id: pin.id, x, y, width, height, shape, facing: gmTokenFacing(pawn),
        ...(footprint && { footprint: { archetype: footprint.archetype, count: footprint.count, cells: footprint.cells.map(({ x, y }) => ({ x, y })) } }),
        kind: hero ? 'hero' as const : pawn.kind === 'object' ? 'object' as const : 'marker' as const,
        label, name, color: hero?.color ?? creature?.color ?? pawn.color, symbol: hero?.symbol ?? creature?.symbol ?? gmMapPublishedSymbol(pawn),
        ...gmPublishedMapElement(pawn),
        ...(movement && { control: pin.version, rollerHero: pin.hero, rollerName: pin.heroName ?? (pin.hero === hero?.cloudHeroId ? hero?.name : undefined),
          movement, moveVersion: moveVersion(terrain, movement), participant: participant(room, pawn, pin, hero, creature) }),
      }]
    }),
  }
}

function conditional(request: Request, data: unknown) {
  const body = JSON.stringify(data)
  const etag = '"' + digest(body) + '"'
  const headers = { 'ETag': etag, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Type': 'application/json' }
  return request.headers.get('If-None-Match') === etag
    ? new Response(null, { status: 304, headers }) : new Response(body, { headers })
}

function bool(value: unknown) {
  if (typeof value !== 'boolean') throw new ApiError('INVALID_DATA', 'Expected a boolean.')
  return value
}

function publication(input: Record<string, unknown>): LivePublication {
  if (!Array.isArray(input.pawns) || input.pawns.length > gmLimits.tokens) throw new ApiError('INVALID_DATA', 'Invalid pawn selection.')
  const pawns = input.pawns.map((value): LiveGrant => {
    const { tokenId, heroId, vitals } = exactObject(value, ['tokenId', 'heroId', 'vitals'])
    const shareVitals = vitals === undefined ? false : bool(vitals)
    if (shareVitals && heroId === undefined) throw new ApiError('INVALID_DATA', 'Creature vitals require a controller.')
    return { tokenId: integer(tokenId, 1, Number.MAX_SAFE_INTEGER, 'pawn'), ...(heroId !== undefined && { heroId: uuid(heroId) }),
      ...(shareVitals && { vitals: true }) }
  })
  if (new Set(pawns.map(({ tokenId }) => tokenId)).size !== pawns.length) throw new ApiError('INVALID_DATA', 'Duplicate pawn.')
  if (!Array.isArray(input.areas) || input.areas.length > gmLimits.overlays) throw new ApiError('INVALID_DATA', 'Invalid overlay selection.')
  const areas = input.areas.map((id) => integer(id, 1, Number.MAX_SAFE_INTEGER, 'area'))
  if (new Set(areas).size !== areas.length) throw new ApiError('INVALID_DATA', 'Duplicate overlay.')
  return { background: bool(input.background), pawns, areas }
}

async function command(environment: SupabaseEnvironment, principal: Principal, action: string,
  input: object, scope: { id?: string; campaign?: string }) {
  const { data, error } = await mutationClient(environment).rpc('live_table_command', {
    p_user: principal.id, p_campaign: scope.campaign ?? null, p_id: scope.id ?? null, p_action: action, p_input: input,
  })
  if (error || !data) throw unavailable()
  const result = data as { outcome: string; id?: string; confirmation?: LiveMoveConfirmation }
  if (result.outcome === 'retry' || result.outcome === 'saved') return result
  if (result.outcome === 'missing') throw missing()
  if (result.outcome === 'denied') throw new ApiError('FORBIDDEN', 'You cannot move this pawn.', { reason: 'denied' })
  if (result.outcome === 'paused') throw new ApiError('CONFLICT', 'Player movement is paused.', { reason: 'paused' })
  if (result.outcome === 'blocked') throw new ApiError('INVALID_DATA', 'Public terrain blocks this passage.', { reason: 'blocked' })
  if (result.outcome === 'budget') throw new ApiError('INVALID_DATA', 'Not enough movement remaining.', { reason: 'budget' })
  if (result.outcome === 'rush') throw new ApiError('INVALID_DATA', 'Rush is unavailable this turn.', { reason: 'rush' })
  if (result.outcome === 'mode') throw new ApiError('INVALID_DATA', 'This movement mode is unavailable.', { reason: 'mode' })
  if (result.outcome === 'untracked') throw new ApiError('INVALID_DATA', 'Tracked movement is unavailable for this pawn.', { reason: 'untracked' })
  if (result.outcome === 'bounds') throw new ApiError('INVALID_DATA', 'The pawn does not fit at this destination.', { reason: 'bounds' })
  if (result.outcome === 'active') throw new ApiError('CONFLICT', 'This campaign already has a live table.')
  if (result.outcome === 'stale') throw new ApiError('CONFLICT', 'The live table changed. Refresh and try again.', { reason: 'stale' })
  if (result.outcome === 'limited') throw new ApiError('RATE_LIMITED', 'Too many moves. Wait a moment.')
  throw new ApiError('INVALID_DATA', 'The encounter or requested settings are invalid.')
}

async function operatorView(request: Request, principal: Principal, campaign: string) {
  const data = await read<{ room: Room | null; options: LiveOperatorState['heroes'] }>(principal, undefined, campaign)
  const room = data.room
  const query = new URL(request.url).searchParams
  const session = Number(query.get('session'))
  const encounter = Number(query.get('encounter'))
  const previous = !room && Number.isSafeInteger(session) && session > 0 && Number.isSafeInteger(encounter) && encounter > 0
    ? (await principal.read<{ data: LivePublication | null }>(
      'select public.read_live_table_setup($1, $2, $3) as data', [campaign, session, encounter],
    ))[0].data : undefined
  return conditional(request, {
    heroes: data.options, previous: previous ?? undefined,
    ...(room && { room: {
      ...summary(room), sessionKey: room.sessionKey, encounterKey: room.encounterKey, version: room.configuration,
      operator: room.operator, motion: room.motion, away: room.away, activePlayers: room.activePlayers,
      background: !!room.map, areas: liveAreas(room).map(({ id }) => id), pawns: room.publication.map(({ identity, hero, vitals }) => ({ tokenId: identity[0], heroId: hero ?? undefined, vitals: hero && vitals ? true : undefined })),
    } }),
  } satisfies LiveOperatorState)
}

type PawnAction = (LiveMove & { type: 'move' })
  | (LivePawnRevision & ({ type: 'tracking'; enabled: boolean } | { type: 'new-turn' | 'rush' } | { type: 'mode'; mode: GmMovementMode }))

function pawnAction(input: Record<string, unknown>, type: PawnAction['type']): PawnAction {
  const base = { pawn: uuid(input.pawn), pawnVersion: version(input.pawnVersion), boardVersion: version(input.boardVersion) }
  if (type === 'move') {
    const key = input.moveVersion
    if (key !== undefined && (typeof key !== 'string' || !/^[\w-]{43}$/.test(key))) throw new ApiError('INVALID_DATA', 'Invalid movement version.')
    return { ...base, type, moveVersion: key,
      x: integer(input.x, 0, gmLimits.maxGrid - 1, 'column'), y: integer(input.y, 0, gmLimits.maxGrid - 1, 'row'),
    }
  }
  if (type === 'tracking') return { ...base, type, enabled: bool(input.enabled) }
  if (type === 'mode') {
    const mode = gmMovementModes.find((mode) => mode === input.mode)
    if (!mode) throw new ApiError('INVALID_DATA', 'Invalid movement mode.')
    return { ...base, type, mode }
  }
  return { ...base, type }
}

function applyPawnAction(room: Room, token: GmToken, action: PawnAction) {
  const hero = room.heroes.find(({ id }) => id === token.heroId)
  const creature = room.state.enemies.find(({ id }) => id === token.enemyId)
  const { rules, tracked } = pawnRules(room, token, hero, creature)
  const pawn = tracked && !token.movement
    ? { ...token, movement: { ...newGmMovement(token), displacement: 'reposition' as const } }
    : token
  let next = pawn
  if (action.type === 'move') {
    const { x, y } = action
    const terrain = publicTerrain(room)
    if (action.moveVersion !== undefined && action.moveVersion !== moveVersion(terrainVersion(terrain), publicMovement({ rules, tracked }))) {
      return { rejection: 'stale' }
    }
    if (!gmMarkerFits(room.state, { ...pawn, x, y })) return { rejection: 'bounds' }
    if (tracked && gmLiveMovementLeg(pawn, action, { ...rules, remaining: rules.remaining }, terrain).blocked) return { rejection: 'blocked' }
    const moved = x === pawn.x && y === pawn.y ? token : gmMoveTrackedPawn(pawn, { x, y }, rules, terrain)
    if (!moved) return { rejection: rules.allowance === undefined ? 'untracked' : 'budget' }
    next = moved
  } else if (action.type === 'tracking') {
    if (action.enabled && rules.allowance === undefined) return { rejection: 'untracked' }
    if (action.enabled !== Boolean(pawn.movement?.enabled)) {
      const record = pawn.movement ?? { ...newGmMovement(pawn), displacement: 'reposition' as const }
      next = { ...pawn, movement: { ...record, enabled: action.enabled } }
    }
  } else if (action.type === 'mode') {
    if (rules.prone || rules.unable || !rules.modes.includes(action.mode)) return { rejection: 'mode' }
    next = { ...pawn, movementMode: action.mode }
  } else if (action.type === 'rush') {
    const movement = gmDeclareRush(pawn, rules)
    if (!movement) return { rejection: 'rush' }
    next = { ...pawn, movement }
  } else {
    if (!pawn.movement?.enabled || rules.allowance === undefined) return { rejection: 'untracked' }
    next = { ...pawn, movement: gmResetMovement(pawn) }
  }
  const budget = publicMovement(pawnRules(room, next, hero, creature))
  const committed = action.type === 'move' ? triggerDiscoveries(room.state, token, [], next) : room.state
  return { ...(committed !== room.state && { discoveries: committed.discoveries }),
    x: next.x, y: next.y, record: next.movement, mode: next.movementMode, budget,
    moveVersion: moveVersion(terrainVersion(publicTerrain(room)), budget) }
}

async function changePawn(request: Request, principal: Principal, environment: SupabaseEnvironment, id: string, type: PawnAction['type']) {
  const fields = ['pawn', 'pawnVersion', 'boardVersion']
  if (type === 'move') fields.push('x', 'y', 'moveVersion')
  if (type === 'tracking') fields.push('enabled')
  if (type === 'mode') fields.push('mode')
  const action = pawnAction(exactObject(await readJson(request, 2048), fields), type)
  const key = uuid(request.headers.get('Idempotency-Key'), 'Idempotency-Key')
  const fingerprint = digest(JSON.stringify(action))
  // Calculate on one snapshot. The SQL write compares its revision under the
  // same lock as the Desk and checks the receipt before applying the budget.
  for (let attempt = 0; attempt < 3; attempt++) {
    const room = await read<Room>(principal, id)
    const pin = room.publication.find(({ id, account }) => id === action.pawn && account === principal.id)
    const token = pin && room.state.tokens.find((pawn) => JSON.stringify(identity(pawn)) === JSON.stringify(pin.identity))
    if (!token) throw new ApiError('FORBIDDEN', 'You cannot control this pawn.', { reason: 'denied' })
    const update = applyPawnAction(room, token, action)
    const result = await command(environment, principal, type, {
      ...update, pawn: action.pawn, pawnVersion: action.pawnVersion, boardVersion: action.boardVersion,
      revision: room.revision, request: key, fingerprint,
    }, { id })
    if (result.outcome !== 'retry') return json(result.confirmation)
  }
  throw new ApiError('CONFLICT', 'The live table changed. Refresh and try again.', { reason: 'stale' })
}

export async function liveTable(request: Request, parts: readonly string[], environment: SupabaseEnvironment) {
  const principal = await authenticate(request, environment)
  const [first, action, ...extra] = parts
  if (extra.length) throw missing()
  if (!first) return request.method === 'GET'
    ? conditional(request, await read<LiveRoom[]>(principal)) : methodNotAllowed(['GET'])
  if (first === 'campaigns' && action) {
    const campaign = uuid(action)
    if (request.method === 'GET') return operatorView(request, principal, campaign)
    if (request.method !== 'POST') return methodNotAllowed(['GET', 'POST'])
    const input = exactObject(await readJson(request, 65536), ['sessionKey', 'encounterKey', 'revision', 'background', 'pawns', 'areas'])
    const result = await command(environment, principal, 'start', {
      ...publication(input), revision: version(input.revision),
      sessionKey: integer(input.sessionKey, 1, Number.MAX_SAFE_INTEGER, 'session'),
      encounterKey: integer(input.encounterKey, 1, Number.MAX_SAFE_INTEGER, 'encounter'),
    }, { campaign })
    return json({ id: result.id }, { status: 201 })
  }

  const id = uuid(first)
  if (action === 'map' && request.method === 'GET') {
    const room = await read<Room>(principal, id)
    if (!room.map || new URL(request.url).searchParams.get('v') !== digest(room.map.id)) throw missing()
    const { data, error } = await mutationClient(environment).storage.from(campaignImageBucket).download(room.campaignId + '/' + room.map.id)
    if (error || !data || data.size > campaignImageMaxBytes) throw missing()
    return new Response(data, { headers: {
      'Content-Type': room.map.type, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff',
    } })
  }
  if (!action && request.method === 'GET') return conditional(request, scene(await read<Room>(principal, id), principal.id))
  if (request.method !== 'POST') return methodNotAllowed([action ? 'POST' : 'GET', ...(!action ? ['POST'] : [])])
  if (action === 'moves' || action === 'tracking' || action === 'new-turn' || action === 'mode' || action === 'rush') {
    return changePawn(request, principal, environment, id, action === 'moves' ? 'move' : action)
  }
  if (action === 'presence' || action === 'end') {
    await command(environment, principal, action, {}, { id })
    return json({ ok: true })
  }
  if (action === 'movement') {
    const input = exactObject(await readJson(request, 2048), ['enabled', 'version'])
    await command(environment, principal, action, { enabled: bool(input.enabled), version: version(input.version) }, { id })
    return json({ ok: true })
  }
  if (action === 'publication') {
    const input = exactObject(await readJson(request, 65536), ['background', 'pawns', 'areas', 'version', 'revision'])
    const result = await command(environment, principal, 'configure', {
      ...publication(input), version: version(input.version), revision: version(input.revision),
    }, { id })
    if (result.outcome === 'retry') throw new ApiError('CONFLICT', 'The encounter changed. Try again.')
    return json({ ok: true })
  }
  throw missing()
}
