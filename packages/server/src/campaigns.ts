import { createHash } from 'node:crypto'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { gmSharedSheetContext } from '@vagabond/domain/gm-hero-combat'
import { feetPerSquare, kilometersPerTravelUnit, metersPerSquare } from '@vagabond/domain/distance'
import type { CampaignPartyHero } from '@vagabond/contracts/campaigns'
import type { CampaignDesk, CampaignRole, CampaignSummary } from '@vagabond/contracts/campaigns'
import { diffCloudDesk, patchCloudDesk, restoreCloudDesk, splitCloudDesk } from '@vagabond/domain/gm-cloud'
import type { DeskPatch, DeskSnapshot } from '@vagabond/domain/gm-cloud'
import { gmLimits, initialGmTable } from '@vagabond/domain/gm-table'
import { assertReadyImages, campaignImages } from './assets'
import { campaignDeskWriteBytes } from '@vagabond/contracts/campaign-transfer'
import type { CampaignDeskSlice } from '@vagabond/contracts/campaign-transfer'
import { ApiError, exactObject, integer, json, methodNotAllowed, object, parseJson, queryInt, readJson, serializedJson, uuid } from './http'
import { authenticate, mutationClient } from './supabase'
import type { Principal, SupabaseEnvironment } from './supabase'
import { canReadHeroDirectory, canUseGmTools } from './heroes'

type CampaignRow = {
  id: string; owner_id: string; name: string; description: string; revision: number
  created_at: string; updated_at: string; deleted_at: string | null
}
type Membership = { user_id: string; role: 'gm' | 'player' }
type ReadableCampaign = CampaignRow & { role: CampaignRole }
type DeskRow = { campaign: CampaignRow; desk: DeskSnapshot }
type SaveResponse = { outcome: 'saved' | 'replayed'; record: CampaignRow; role: CampaignRole }
  | { outcome: 'stale'; revision: number }
  | { outcome: 'missing' | 'forbidden' | 'rate_limited' | 'quota' | 'idempotency_conflict' }

const fields = 'id,owner_id,name,description,revision,created_at,updated_at,deleted_at'
const missing = () => new ApiError('NOT_FOUND', 'Campaign not found.')
const unavailable = () => new ApiError('UNAVAILABLE', 'Campaign storage is temporarily unavailable.')
const conflict = (revision: number) => new ApiError('CONFLICT', 'The campaign changed in another session.', { revision })

function summary(row: CampaignRow, role: CampaignRole): CampaignSummary {
  return {
    id: row.id, name: row.name, description: row.description, role, revision: row.revision,
    createdAt: row.created_at, updatedAt: row.updated_at, deletedAt: row.deleted_at,
  }
}

async function campaignById(principal: Principal, id: string) {
  const [data] = await principal.read<ReadableCampaign>(
    'select ' + fields + ', private.current_campaign_role(id) as role from public.campaigns where id = $1', [id],
  )
  if (!data) throw missing()
  return summary(data, data.role)
}

async function listCampaigns(principal: Principal, query: URLSearchParams) {
  const offset = queryInt(query.get('offset'), 0, 0, 10000, 'offset')
  const limit = queryInt(query.get('limit'), 30, 1, 100, 'limit')
  const [page] = await principal.read<{ items: ReadableCampaign[]; total: number }>(
    'with matching as (select ' + fields + ', private.current_campaign_role(id) as role'
      + ' from public.campaigns where (deleted_at is not null) = $1)'
      + ' select (select count(*)::int from matching) as total,'
      + " coalesce((select jsonb_agg(page order by page.updated_at desc, page.id) from"
      + " (select * from matching order by updated_at desc, id limit $2 offset $3) page), '[]'::jsonb) as items",
    [query.get('trash') === 'true', limit, offset],
  )
  return json({ items: page.items.map((item) => summary(item, item.role)), total: page.total, offset, limit })
}

async function deskById(principal: Principal, id: string): Promise<CampaignDesk> {
  const [{ data: loaded, role }] = await principal.read<{ data: DeskRow | null; role: CampaignRole | null }>(
    'select public.read_campaign_desk($1) as data, private.current_campaign_role($1) as role', [id],
  )
  if (!loaded || !role || role === 'player') throw missing()
  return { campaign: summary(loaded.campaign, role), desk: loaded.desk }
}

function text(value: unknown, min: number, max: number, field: string) {
  if (typeof value !== 'string' || value.trim().length < min || value.length > max) {
    throw new ApiError('INVALID_DATA', 'Invalid campaign ' + field + '.')
  }
  return value.trim()
}

function validPatch(raw: unknown) {
  const parsed = exactObject(raw, ['head', 'sessions', 'encounters'])
  if ((parsed.head !== undefined && (!object(parsed.head) || !Array.isArray(parsed.head.sessionIds)))
    || !Array.isArray(parsed.sessions) || parsed.sessions.length > gmLimits.sessions
    || !Array.isArray(parsed.encounters) || parsed.encounters.length > gmLimits.sessions * gmLimits.encounters) {
    throw new ApiError('INVALID_DATA', 'Invalid campaign document structure.')
  }
  const sessionKeys = new Set<number>()
  for (const session of parsed.sessions) {
    if (!object(session) || !Array.isArray(session.encounterIds) || session.encounterIds.length > gmLimits.encounters) {
      throw new ApiError('INVALID_DATA', 'Invalid campaign session.')
    }
    const key = integer(session.id, 1, Number.MAX_SAFE_INTEGER, 'session id')
    if (sessionKeys.has(key)) throw new ApiError('INVALID_DATA', 'Duplicate session key.')
    sessionKeys.add(key)
  }
  const encounterKeys = new Set<string>()
  for (const entry of parsed.encounters) {
    if (!object(entry) || !object(entry.state)) throw new ApiError('INVALID_DATA', 'Invalid campaign encounter.')
    const key = integer(entry.sessionId, 1, Number.MAX_SAFE_INTEGER, 'session id') + ':'
      + integer(entry.state.id, 1, Number.MAX_SAFE_INTEGER, 'encounter id')
    if (encounterKeys.has(key)) throw new ApiError('INVALID_DATA', 'Duplicate encounter key.')
    encounterKeys.add(key)
  }
  return parsed as DeskPatch
}

function verifiedDesk(snapshot: DeskSnapshot | undefined) {
  try {
    if (snapshot && restoreCloudDesk(snapshot)) return snapshot
  } catch { /* The persistence API returns a structured error for a malformed draft. */ }
  throw new ApiError('INVALID_DATA', 'The submitted campaign cannot be restored.')
}

type CampaignPayload = { name?: string; description?: string; desk?: DeskPatch & { refs?: Record<string, number[]> } }

async function save(
  request: Request,
  principal: Principal,
  environment: SupabaseEnvironment,
  action: 'create' | 'save' | 'archive' | 'restore',
  id: string | undefined,
  revision: number | undefined,
  input: unknown,
  prepare: () => CampaignPayload | Promise<CampaignPayload>,
) {
  const key = uuid(request.headers.get('Idempotency-Key'), 'Idempotency-Key')
  const service = mutationClient(environment)
  const fingerprint = createHash('sha256').update(JSON.stringify([action, id, revision, input])).digest('hex')
  const replay = async () => {
    const { data: receipt, error } = await service.from('campaign_mutations').select('campaign_id,fingerprint')
      .eq('user_id', principal.id).eq('request_id', key).maybeSingle<{ campaign_id: string; fingerprint: string }>()
    if (error) throw unavailable()
    if (!receipt) return
    if (fingerprint !== receipt.fingerprint) throw new ApiError('CONFLICT', 'That request identifier was used for a different operation.')
    return json(await campaignById(principal, receipt.campaign_id), { status: action === 'create' ? 201 : 200,
      headers: { 'Idempotency-Replayed': 'true' } })
  }
  const previous = await replay()
  if (previous) return previous
  let payload: CampaignPayload
  try {
    payload = await prepare()
  } catch (error) {
    // A concurrent retry can commit and discard its staging data while this request is preparing.
    if (error instanceof ApiError && (error.code === 'CONFLICT' || error.code === 'NOT_FOUND')) {
      const completed = await replay()
      if (completed) return completed
    }
    throw error
  }
  const { data, error } = await service.rpc('apply_campaign_mutation', {
    p_user: principal.id, p_action: action, p_campaign: id ?? null, p_revision: revision ?? null,
    p_request: key, p_fingerprint: fingerprint, p_payload: payload,
  })
  const result = data as unknown as SaveResponse | null
  if (error?.code === 'P0001') throw new ApiError('INVALID_DATA', 'One or more map images have not been verified.')
  if (error || !result) throw unavailable()
  switch (result.outcome) {
    case 'saved':
    case 'replayed': return json(summary(result.record, result.role), { status: action === 'create' ? 201 : 200,
      headers: result.outcome === 'replayed' ? { 'Idempotency-Replayed': 'true' } : undefined })
    case 'stale': throw conflict(result.revision)
    case 'missing': throw missing()
    case 'forbidden': throw new ApiError('FORBIDDEN', 'Your campaign role does not allow this operation.')
    case 'rate_limited': throw new ApiError('RATE_LIMITED', 'Too many changes. Try again in a moment.')
    case 'quota': throw new ApiError('CONFLICT', 'The account has reached its limit of 20 campaigns, including archived campaigns.')
    case 'idempotency_conflict': throw new ApiError('CONFLICT', 'That request identifier was used for a different operation.')
    default: throw unavailable()
  }
}

function deskPayload(candidate: DeskSnapshot, previous?: DeskSnapshot) {
  const delta = previous ? diffCloudDesk(previous, candidate) : candidate
  const refs = (snapshot: DeskSnapshot) => Object.fromEntries(snapshot.sessions.map(({ id, encounterIds }) => [id, encounterIds]))
  const next = refs(candidate)
  const topologyChanged = !previous || JSON.stringify(refs(previous)) !== JSON.stringify(next)
  return { ...delta, ...(topologyChanged && { refs: next }) }
}

async function activeDeskAtRevision(principal: Principal, campaign: string, revision: number) {
  const current = await deskById(principal, campaign)
  if (current.campaign.deletedAt) throw missing()
  if (current.campaign.revision !== revision) throw conflict(current.campaign.revision)
  return current
}

async function prepareDeskChange(principal: Principal, current: CampaignDesk, patch: unknown) {
  const updated = verifiedDesk(patchCloudDesk(current.desk, validPatch(patch)))
  if (updated.head.mapLibrary?.length) {
    const previousImages = new Set(current.desk.head.mapLibrary?.map(({ id }) => id))
    await assertReadyImages(principal, current.campaign.id, updated.head.mapLibrary.map(({ id }) => id).filter((asset) => !previousImages.has(asset)))
  }
  return deskPayload(updated, current.desk)
}

async function deskSlice(principal: Principal, campaign: string, query: URLSearchParams) {
  const offset = queryInt(query.get('offset'), 0, 0, 32 * 1024 * 1024, 'offset')
  const revisionText = query.get('revision')
  const revision = revisionText === null ? null : queryInt(revisionText, 0, 1, 2147483647, 'revision')
  if (offset > 0 && revision === null) throw new ApiError('BAD_REQUEST', 'Provide the revision when advancing the desk download.')
  const [{ data: slice }] = await principal.read<{ data: CampaignDeskSlice | null }>(
    'select public.read_campaign_desk_slice($1, $2, $3) as data', [campaign, offset, revision],
  )
  if (!slice) throw missing()
  if (revision !== null && slice.revision !== revision) throw conflict(slice.revision)
  if (offset >= slice.total && offset !== 0) throw new ApiError('BAD_REQUEST', 'Invalid desk download offset.')
  return json(slice)
}

async function deskUpload(
  request: Request, principal: Principal, environment: SupabaseEnvironment, campaign: string, upload: string,
) {
  const service = mutationClient(environment)
  const args = { p_user: principal.id, p_campaign: campaign, p_upload: upload }
  if (request.method === 'PUT') {
    const input = exactObject(await readJson(request, 1024 * 1024), ['revision', 'index', 'total', 'body'])
    const revision = integer(input.revision, 1, 2147483647, 'revision')
    const total = integer(input.total, 1, 128, 'total')
    const index = integer(input.index, 0, total - 1, 'index')
    if (typeof input.body !== 'string' || Buffer.byteLength(input.body) < 1 || Buffer.byteLength(input.body) > 768 * 1024) {
      throw new ApiError('INVALID_DATA', 'Invalid campaign chunk size.')
    }
    const { data, error } = await service.rpc('stage_campaign_desk_chunk', {
      ...args, p_revision: revision, p_index: index, p_total: total, p_body: input.body,
    })
    if (error) throw unavailable()
    if (data === 'staged') return json({ index })
    if (data === 'missing') throw missing()
    if (data === 'stale') throw new ApiError('CONFLICT', 'The campaign changed in another session.')
    if (data === 'incomplete') throw incompleteUpload()
    if (data === 'mismatch') throw new ApiError('CONFLICT', 'That transfer identifier was used for different content.')
    if (data === 'size') throw new ApiError('TOO_LARGE', 'The campaign transfer is too large.')
    if (data === 'quota') throw new ApiError('RATE_LIMITED', 'Too many unfinished campaign transfers.')
    throw new ApiError('INVALID_DATA', 'Invalid campaign chunk.')
  }
  if (request.method !== 'POST') return methodNotAllowed(['PUT', 'POST'])
  const input = exactObject(await readJson(request, 4096), ['revision'])
  const revision = integer(input.revision, 1, 2147483647, 'revision')
  if (uuid(request.headers.get('Idempotency-Key'), 'Idempotency-Key') !== upload) {
    throw new ApiError('BAD_REQUEST', 'Use the transfer identifier as the request identifier.')
  }
  const response = await save(request, principal, environment, 'save', campaign, revision, { upload }, async () => {
    const { data, error } = await service.rpc('read_campaign_desk_upload', { ...args, p_revision: revision })
    if (error) throw unavailable()
    if (typeof data !== 'string') {
      const current = await campaignById(principal, campaign)
      if (current.role === 'player' || current.deletedAt) throw missing()
      if (current.revision !== revision) throw conflict(current.revision)
      throw incompleteUpload()
    }
    const current = await activeDeskAtRevision(principal, campaign, revision)
    return { desk: await prepareDeskChange(principal, current, parseJson(data)) }
  })
  await service.from('campaign_desk_uploads').delete().eq('user_id', principal.id).eq('campaign_id', campaign).eq('upload_id', upload)
  return response
}

function incompleteUpload() {
  return new ApiError('CONFLICT', 'The campaign transfer is incomplete or expired.', { reason: 'incomplete_upload' })
}

async function membership(request: Request, principal: Principal, environment: SupabaseEnvironment, campaign: string, member: string | undefined) {
  const current = await campaignById(principal, campaign)
  if (current.role !== 'owner' || current.deletedAt) throw new ApiError('FORBIDDEN', 'Only the campaign owner may manage members.')
  if (!member && request.method === 'GET') {
    const data = await principal.read<Membership & { username: string | null }>(
      'select user_id, role, username from public.read_campaign_members($1)', [campaign],
    )
    return json(data.map(({ user_id, role, username }) => ({ userId: user_id, role, username: username ?? undefined })))
  }
  if ((!member && request.method !== 'POST') || (member && request.method !== 'PATCH' && request.method !== 'DELETE')) {
    return methodNotAllowed(member ? ['PATCH', 'DELETE'] : ['GET', 'POST'])
  }
  const input = request.method === 'DELETE' ? {} : exactObject(await readJson(request, 4096), member ? ['role'] : ['userId', 'username', 'role'])
  const role = request.method === 'DELETE' ? null : input.role
  if (role !== null && role !== 'gm' && role !== 'player') throw new ApiError('INVALID_DATA', 'Invalid campaign role.')
  const client = mutationClient(environment)
  let user: string | undefined
  let outcome: unknown
  if (input.username !== undefined) {
    const username = typeof input.username === 'string' ? input.username.trim().toLowerCase() : ''
    if (input.userId !== undefined || !/^[a-z0-9._]{3,32}$/.test(username) || role === null) {
      throw new ApiError('INVALID_DATA', 'Provide one valid account username.')
    }
    const { data, error } = await client.rpc('set_campaign_member_by_username', {
      p_user: principal.id, p_campaign: campaign, p_username: username, p_role: role,
    })
    if (error) throw unavailable()
    outcome = data?.outcome
    user = data?.userId
  } else {
    user = uuid(member ?? input.userId, 'userId')
    const { data, error } = await client.rpc('set_campaign_member', {
      p_user: principal.id, p_campaign: campaign, p_member: user, p_role: role,
    })
    if (error) throw unavailable()
    outcome = data
  }
  if (outcome === 'missing') throw missing()
  if (outcome === 'quota') throw new ApiError('CONFLICT', 'This campaign already has 25 members.')
  if (outcome !== 'saved' || !user) throw new ApiError('INVALID_DATA', 'That account cannot be added to the campaign.')
  return json({ userId: user, role })
}

async function associations(request: Request, principal: Principal, environment: SupabaseEnvironment, campaign: string, hero: string | undefined) {
  if ((await campaignById(principal, campaign)).deletedAt) throw missing()
  if (!hero && request.method === 'GET') {
    const [{ data }] = await principal.read<{ data: unknown }>('select public.read_campaign_heroes($1) as data', [campaign])
    if (!Array.isArray(data)) throw unavailable()
    return json(data)
  }
  if (request.method !== (hero ? 'DELETE' : 'POST')) return methodNotAllowed(hero ? ['DELETE'] : ['GET', 'POST'])
  const input = hero ? {} : exactObject(await readJson(request, 2048), ['heroId'])
  const heroId = uuid(hero ?? input.heroId, 'heroId')
  if (hero && !await canReadHeroDirectory(principal)) {
    const [own] = await principal.read('select 1 from public.heroes where id = $1 and owner_id = $2', [heroId, principal.id])
    if (!own) throw missing()
  }
  let shared: CampaignPartyHero | null = null
  let revision: number | null = null
  if (!hero) {
    const [lookup] = await principal.read<{ state: Decisions; revision: number }>(
      'select state, revision from public.heroes where id = $1 and owner_id = $2 and deleted_at is null', [heroId, principal.id],
    )
    if (!lookup) throw missing()
    const { state } = lookup
    const sheet = deriveCharacter(state)
    const resources = currentResources(sheet, state.tracking)
    const { effective, conditions, combat } = gmSharedSheetContext(sheet, state.tracking, state)
    revision = lookup.revision
    shared = {
      id: heroId, name: state.name.trim(), ancestry: state.ancestry, heroClass: state.heroClass, gender: state.gender, level: sheet.level,
      hp: resources.hp, maxHp: resources.maxHp, mana: resources.mana, maxMana: resources.maxMana,
      armor: effective.armor, speed: effective.speed === null ? null : effective.speed * metersPerSquare / feetPerSquare,
      travelSpeed: sheet.travel === null ? null : sheet.travel * kilometersPerTravelUnit,
      saves: { fortitude: effective.saves[0].difficulty, reflex: effective.saves[1].difficulty, will: effective.saves[2].difficulty },
      conditions, combat: { ...combat, modifiers: combat.modifiers.map(({ kind, amount }) => ({ kind, amount, note: '' })) },
    }
  }
  const { data, error } = await mutationClient(environment).rpc('set_campaign_hero', {
    p_user: principal.id, p_campaign: campaign, p_hero: heroId, p_attach: !hero, p_revision: revision, p_summary: shared,
  })
  if (error) throw unavailable()
  if (data === 'stale') throw new ApiError('CONFLICT', 'The hero changed before it could be shared. Try again.')
  if (data !== 'saved') throw missing()
  return json({ heroId })
}

export async function campaigns(request: Request, parts: readonly string[], query: URLSearchParams, environment: SupabaseEnvironment) {
  const principal = await authenticate(request, environment)
  const [campaign, action, child, assetAction, ...extra] = parts
  if (extra.length || (assetAction && action !== 'assets' && action !== 'desk')) throw missing()
  if (!campaign && request.method === 'GET') return listCampaigns(principal, query)
  if (campaign && !action && request.method === 'GET') return json(await campaignById(principal, uuid(campaign)))
  if (campaign && action === 'heroes') return associations(request, principal, environment, uuid(campaign), child)
  if (!campaign && request.method === 'POST') {
    if (!await canUseGmTools(principal)) throw missing()
    const input = exactObject(await readJson(request), ['name', 'description', 'desk'])
    const name = text(input.name, 1, 200, 'name')
    const description = text(input.description ?? '', 0, 4000, 'description')
    return save(request, principal, environment, 'create', undefined, undefined, input, () => {
      const blank = splitCloudDesk(initialGmTable())
      const snapshot = input.desk === undefined ? blank : verifiedDesk(patchCloudDesk(blank, validPatch(input.desk)))
      if (snapshot.head.mapLibrary?.length) throw new ApiError('INVALID_DATA', 'Upload campaign maps before associating them with the desk.')
      return { name, description, desk: deskPayload(snapshot) }
    })
  }
  if (!campaign) return methodNotAllowed(['GET', 'POST'])
  const id = uuid(campaign)
  const scope = await campaignById(principal, id)
  if (scope.role === 'player' || (scope.role === 'owner' && !await canUseGmTools(principal))) throw missing()
  if (action === 'assets') return campaignImages(request, principal, environment, scope, query, child, assetAction)
  if (action === 'members') return membership(request, principal, environment, id, child)
  if (action === 'desk' && child === 'uploads' && assetAction) return deskUpload(request, principal, environment, id, uuid(assetAction))
  if (child) throw missing()
  if (action === 'desk') {
    if (request.method !== 'GET') return methodNotAllowed(['GET'])
    if (query.has('offset') || query.has('revision')) return deskSlice(principal, id, query)
    const data = await deskById(principal, id)
    if (data.campaign.deletedAt) throw missing()
    const body = JSON.stringify(data)
    if (Buffer.byteLength(body) > campaignDeskWriteBytes) {
      throw new ApiError('TOO_LARGE', 'This campaign must be downloaded in parts.')
    }
    return serializedJson(body)
  }
  if (!action && request.method === 'PATCH') {
    const input = exactObject(await readJson(request, campaignDeskWriteBytes), ['revision', 'name', 'description', 'desk'])
    const revision = integer(input.revision, 1, 2147483647, 'revision')
    return save(request, principal, environment, 'save', id, revision, input, async () => {
      const current = await activeDeskAtRevision(principal, id, revision)
      const name = input.name === undefined ? undefined : text(input.name, 1, 200, 'name')
      const description = input.description === undefined ? undefined : text(input.description, 0, 4000, 'description')
      if (current.campaign.role !== 'owner' && (name !== undefined || description !== undefined)) {
        throw new ApiError('FORBIDDEN', 'Only the campaign owner may rename the campaign.')
      }
      const desk = input.desk === undefined ? undefined : await prepareDeskChange(principal, current, input.desk)
      return { name, description, ...(desk && { desk }) }
    })
  }
  if (!action && request.method === 'DELETE') {
    const revision = queryInt(query.get('revision'), 0, 1, 2147483647, 'revision')
    if (!revision) throw new ApiError('INVALID_DATA', 'Provide the campaign revision.')
    return save(request, principal, environment, 'archive', id, revision, revision, () => ({}))
  }
  if (action === 'restore' && request.method === 'POST') {
    const input = exactObject(await readJson(request, 4096), ['revision'])
    const revision = integer(input.revision, 1, 2147483647, 'revision')
    return save(request, principal, environment, 'restore', id, revision, input, () => ({}))
  }
  if (!action) return methodNotAllowed(['GET', 'PATCH', 'DELETE'])
  if (action === 'restore') return methodNotAllowed(['POST'])
  throw missing()
}
