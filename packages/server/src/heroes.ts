import { createHash } from 'node:crypto'
import type { HeroBackup, HeroDirectoryEntry, HeroGmShare, HeroRecord, HeroSummary } from '@vagabond/contracts/heroes'
import { heroPortraitMaxBytes } from '@vagabond/contracts/heroes'
import type { Decisions } from '@vagabond/domain/choices'
import { advanceLevel, confirmAdvance } from '@vagabond/domain/advance'
import { isLevelChoices, supportedLevel } from '@vagabond/domain/progress'
import { alpha5RulesetVersion, canBackUpCharacter, legacyRulesetVersion, maxBackupBytes, readCharacterBackup, rulesetVersion, schemaVersion } from '@vagabond/domain/backup'
import { materializeAlpha4Perks, removeRetiredHomebrew } from '@vagabond/domain/decisions-codec'
import { ApiError, exactObject, integer, json, methodNotAllowed, queryInt, readJson, uuid } from './http'
import { heroPortrait, parsePortrait, portraitPayload } from './hero-portrait'
import { authenticate, mutationClient } from './supabase'
import type { Principal, SupabaseEnvironment } from './supabase'

type HeroRow = {
  id: string; name: string; ancestry_id: string; class_id: string; level: number
  created_at: string; updated_at: string; deleted_at: string | null; revision: number
  gender?: Decisions['gender'] | null
  portrait_version?: string | null
}
type DirectoryRow = HeroRow & { owner_id: string; owner_username: string | null }
type FullHeroRow = HeroRow & { state: Decisions; ruleset_version: string; schema_version: number }
const summaryFields = 'id,name,ancestry_id,class_id,level,revision,created_at,updated_at,deleted_at,portrait_version'
const recordFields = summaryFields + ',state,ruleset_version,schema_version'

function summary(row: HeroRow): HeroSummary {
  return {
    id: row.id, name: row.name, heroClass: row.class_id, ancestry: row.ancestry_id, level: row.level, revision: row.revision,
    createdAt: row.created_at, updatedAt: row.updated_at, deletedAt: row.deleted_at,
    ...(row.gender && { gender: row.gender }),
    ...(row.portrait_version && { portraitVersion: row.portrait_version }),
  }
}

function record(row: FullHeroRow): HeroRecord {
  if ((row.ruleset_version !== rulesetVersion && row.ruleset_version !== alpha5RulesetVersion && row.ruleset_version !== legacyRulesetVersion) || row.schema_version !== schemaVersion) {
    throw new ApiError('CONFLICT', 'This hero belongs to a different ruleset or schema version.')
  }
  const estado = removeRetiredHomebrew(row.ruleset_version === legacyRulesetVersion ? materializeAlpha4Perks(row.state) : row.state)
  return { ...summary(row), estado, rulesetVersion: row.ruleset_version, schemaVersion }
}

function backup(row: HeroRecord): HeroBackup {
  return { estado: row.estado, rulesetVersion: row.rulesetVersion, schemaVersion: row.schemaVersion }
}

export function validatedHero(raw: unknown) {
  const validated = readCharacterBackup(JSON.stringify(raw))
  if ('error' in validated) {
    throw new ApiError('INVALID_DATA', 'The submitted hero is invalid for this ruleset.', { reason: validated.error })
  }
  const { state, character } = validated.backup
  if (!canBackUpCharacter(character, state)) {
    throw new ApiError('INVALID_DATA', 'Review the character’s choices under Alpha 6 before saving.', { reason: 'choices' })
  }
  if (state.name.length > 200) throw new ApiError('INVALID_DATA', 'Character names must be at most 200 characters.')
  const name = state.name.trim()
  if (!name) throw new ApiError('INVALID_DATA', 'Enter a character name.')
  return {
    name, ancestry: character.ancestry!.id, heroClass: character.heroClass!.id, level: character.level,
    rulesetVersion, schemaVersion, estado: state,
  }
}

function validateState(estado: unknown) {
  return validatedHero({ rulesetVersion, schemaVersion, estado })
}

const databaseUnavailable = () => new ApiError('UNAVAILABLE', 'Hero storage is temporarily unavailable.')
const missing = () => new ApiError('NOT_FOUND', 'Hero not found.')
const stale = (revision: number) => new ApiError('CONFLICT', 'The hero changed in another session.', { revision })

export async function canReadHeroDirectory(principal: Principal) {
  const [permission] = await principal.read<{ allowed: boolean }>('select private.can_read_hero_directory() as allowed', [])
  return permission.allowed
}

export async function accountPermissions(principal: Principal) {
  const [permission] = await principal.read<{ directory: boolean; gm: boolean }>(
    'select private.can_read_hero_directory() as directory, private.can_use_gm_tools() as gm', [],
  )
  return { canReadAllHeroes: permission.directory, canUseGmTools: permission.gm }
}

export async function canUseGmTools(principal: Principal) {
  return (await accountPermissions(principal)).canUseGmTools
}

async function getHero(principal: Principal, id: string, includeTrash = false, directory = false, table = false) {
  const [data] = await principal.read<FullHeroRow>(
    'select ' + recordFields + ' from public.heroes where id = $1 and ($4 or owner_id = $2 or ($5 and private.can_read_shared_hero(id)))'
      + ' and ($3 or deleted_at is null)',
    [id, principal.id, includeTrash && !table, directory, table],
  )
  if (!data) throw missing()
  return record(data)
}

async function listHeroes(principal: Principal, query: URLSearchParams, directory: boolean, table: boolean) {
  const offset = queryInt(query.get('offset'), 0, 0, 10000, 'offset')
  const limit = queryInt(query.get('limit'), 30, 1, 100, 'limit')
  const trash = query.get('trash')
  const term = query.get('q')?.trim() ?? ''
  if (term.length > 100 || (trash !== null && trash !== 'true' && trash !== 'false')) {
    throw new ApiError('BAD_REQUEST', 'Invalid hero library filter.')
  }
  const filter = ' from public.heroes where ($6 or owner_id = $1 or ($7 and private.can_read_shared_hero(id))) and (deleted_at is not null) = $2 and ($3::text is null or name ilike $3)'
  const values = [principal.id, !table && trash === 'true', term ? '%' + term.replace(/[\\%_]/g, '\\$&') + '%' : null]
  const fields = summaryFields + ",state->>'gender' as gender" + (directory ? ',owner_id' : '')
  const pageFields = directory ? '*, private.hero_directory_username(owner_id) as owner_username' : '*'
  const [page] = await principal.read<{ items: (HeroRow | DirectoryRow)[]; total: number }>(
    'with matching as (select ' + fields + filter + ')'
      + ' select (select count(*)::int from matching) as total,'
      + " coalesce((select jsonb_agg(page order by page.updated_at desc, page.id) from"
      + ` (select ${pageFields} from matching order by updated_at desc, id limit $4 offset $5) page), '[]'::jsonb) as items`,
    [...values, limit, offset, directory, table],
  )
  const items = page.items.map((row): HeroSummary | HeroDirectoryEntry => 'owner_id' in row
    ? { ...summary(row), ownerId: row.owner_id, ownerUsername: row.owner_username }
    : summary(row))
  return json({ items, total: page.total, offset, limit })
}

type Mutation = {
  verb: 'create' | 'replace' | 'archive' | 'restore'
  id?: string
  revision?: number
  payload?: Omit<ReturnType<typeof validateState>, 'rulesetVersion'> & Pick<HeroRecord, 'rulesetVersion'>
  portrait?: Buffer
}
type MutationResult = { outcome: 'saved' | 'replayed'; record: FullHeroRow; applied_revision: number }
  | { outcome: 'stale'; revision: number }
  | { outcome: 'missing' | 'idempotency_conflict' | 'version_conflict' | 'rate_limited' | 'quota' | 'forbidden' }

function mutationResponse(result: MutationResult, created = false) {
  switch (result.outcome) {
    case 'saved':
    case 'replayed': return json(record(result.record), { status: created ? 201 : 200,
      headers: result.outcome === 'replayed' ? { 'Idempotency-Replayed': 'true' } : undefined })
    case 'stale': throw stale(result.revision)
    case 'missing': throw missing()
    case 'forbidden': throw new ApiError('FORBIDDEN', 'Your account cannot archive or restore other heroes.')
    case 'quota': throw new ApiError('CONFLICT', 'The account has reached its limit of 100 stored heroes, including archived heroes.')
    case 'rate_limited': throw new ApiError('RATE_LIMITED', 'Too many changes. Your hero remains saved at the previous revision.')
    case 'idempotency_conflict': throw new ApiError('CONFLICT', 'That request identifier was used for a different operation.')
    case 'version_conflict': throw new ApiError('CONFLICT', 'The saved ruleset version needs a migration before editing.')
    default: throw databaseUnavailable()
  }
}

function canonical(key: string, value: unknown): unknown {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value
  // Payloads with the same JSON content may arrive in a different property order.
  if (key === '__proto__') throw new ApiError('INVALID_DATA', 'Invalid property name.')
  return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0))
}

async function mutate(
  request: Request,
  principal: Principal,
  environment: SupabaseEnvironment,
  id: string | undefined,
  action: string,
  submitted: unknown,
  serverMutation: () => Mutation | Promise<Mutation>,
) {
  const key = uuid(request.headers.get('Idempotency-Key'), 'Idempotency-Key')
  const client = mutationClient(environment)
  const digest = createHash('sha256').update(JSON.stringify([request.method, action, id, submitted], canonical)).digest('hex')
  const created = action === 'create' || action === 'import' || action === 'duplicate'

  // Check for a replay before validating against current state. The SQL function checks again under the transaction lock.
  const { data: previous, error: previousError } = await client.from('hero_mutations').select('fingerprint,hero_id,revision')
    .eq('owner_id', principal.id).eq('request_id', key).maybeSingle<{ fingerprint: string; hero_id: string; revision: number }>()
  if (previousError) throw databaseUnavailable()
  if (previous) {
    if (previous.fingerprint !== digest) throw new ApiError('CONFLICT', 'That request identifier was used for a different operation.')
    const saved = await getHero(principal, previous.hero_id, true)
    return json(saved, { status: created ? 201 : 200, headers: { 'Idempotency-Replayed': 'true' } })
  }

  let mutation: Mutation
  try {
    mutation = await serverMutation()
  } catch (error) {
    if (error instanceof ApiError && ['CONFLICT', 'NOT_FOUND'].includes(error.code)) {
      // A retry can race an earlier commit between the receipt read and the state read.
      const { data: receipt } = await client.from('hero_mutations').select('fingerprint,hero_id')
        .eq('owner_id', principal.id).eq('request_id', key).maybeSingle<{ fingerprint: string; hero_id: string }>()
      if (receipt?.fingerprint === digest) {
        return json(await getHero(principal, receipt.hero_id, true),
          { status: created ? 201 : 200, headers: { 'Idempotency-Replayed': 'true' } })
      }
    }
    throw error
  }
  const fields = { p_owner: principal.id, p_request_id: key, p_fingerprint: digest, p_payload: mutation.payload ?? null }
  const { data, error } = mutation.portrait
    ? await client.rpc('create_hero_with_portrait', { ...fields, ...portraitPayload(mutation.portrait) })
    : await client.rpc('apply_hero_mutation', { ...fields, p_action: mutation.verb, p_id: mutation.id ?? null, p_revision: mutation.revision ?? null })
  const result = data as unknown as MutationResult | null
  if (error || !result) throw databaseUnavailable()
  return mutationResponse(result, created)
}

async function moderateHero(request: Request, principal: Principal, environment: SupabaseEnvironment, id: string) {
  if (request.method !== 'POST') return methodNotAllowed(['POST'])
  const { action, revision: value } = exactObject(await readJson(request, 1024), ['action', 'revision'])
  if (action !== 'archive' && action !== 'restore') throw new ApiError('INVALID_DATA', 'Choose archive or restore.')
  const revision = integer(value, 1, 2147483647, 'revision')
  const key = uuid(request.headers.get('Idempotency-Key'), 'Idempotency-Key')
  const fingerprint = createHash('sha256').update(JSON.stringify(['moderation', principal.id, id, action, revision])).digest('hex')
  const { data, error } = await mutationClient(environment).rpc('moderate_hero', {
    p_actor: principal.id, p_action: action, p_hero: id, p_revision: revision, p_request_id: key, p_fingerprint: fingerprint,
  })
  const result = data as unknown as MutationResult | null
  if (error || !result) throw databaseUnavailable()
  return mutationResponse(result)
}

async function heroShares(request: Request, principal: Principal, environment: SupabaseEnvironment, heroId: string, recipient?: string) {
  if (!recipient) {
    if (request.method !== 'GET') return methodNotAllowed(['GET'])
    const [row] = await principal.read<{ items: HeroGmShare[] }>(
      'select private.hero_sharing_options($1) as items', [heroId],
    )
    if (!Array.isArray(row?.items)) throw missing()
    return json(row.items)
  }
  if (request.method !== 'PUT' && request.method !== 'DELETE') return methodNotAllowed(['PUT', 'DELETE'])
  const gm = uuid(recipient, 'gmId')
  const shared = request.method === 'PUT'
  const { data, error } = await mutationClient(environment).rpc('set_hero_gm_share', {
    p_user: principal.id, p_hero: heroId, p_gm: gm, p_granted: shared,
  })
  if (error) throw databaseUnavailable()
  if (data === 'missing') throw missing()
  if (data === 'invalid') throw new ApiError('INVALID_DATA', 'That account cannot receive this sheet.')
  if (data !== 'saved') throw databaseUnavailable()
  return json({ id: gm, shared })
}

export async function heroes(request: Request, parts: readonly string[], query: URLSearchParams, environment: SupabaseEnvironment) {
  const principal = await authenticate(request, environment)
  const [segment, action, recipient, ...extra] = parts
  if (extra.length || recipient && action !== 'shares') throw missing()
  const scope = query.get('scope')
  if (scope !== null && (!['all', 'table'].includes(scope) || request.method !== 'GET' || action && action !== 'portrait')) {
    throw new ApiError('BAD_REQUEST', 'Invalid hero directory scope.')
  }
  const directory = scope === 'all'
  const table = scope === 'table'
  if (action === 'portrait') return heroPortrait(request, principal, environment, uuid(segment), query, directory, table)
  if (directory && !await canReadHeroDirectory(principal)) {
    throw new ApiError('FORBIDDEN', 'Your account cannot read the hero directory.')
  }
  if (!segment && request.method === 'GET') return listHeroes(principal, query, directory, table)
  if ((!segment || segment === 'import' && !action) && request.method === 'POST') {
    const limit = segment === 'import' ? maxBackupBytes : maxBackupBytes + Math.ceil(heroPortraitMaxBytes / 3) * 4 + 16
    const submitted = await readJson(request, limit)
    return mutate(request, principal, environment, undefined, segment ?? 'create', submitted, () => {
      if (segment === 'import') return { verb: 'create', payload: validatedHero(submitted) }
      const { estado, portrait } = exactObject(submitted, ['estado', 'portrait'])
      return { verb: 'create', payload: validateState(estado), portrait: portrait === undefined ? undefined : parsePortrait(portrait) }
    })
  }
  if (!segment) return methodNotAllowed(['GET', 'POST'])
  if (segment === 'import' && !action) return methodNotAllowed(['POST'])
  const id = uuid(segment)
  if (action === 'shares') return heroShares(request, principal, environment, id, recipient)
  if (action === 'moderation') return moderateHero(request, principal, environment, id)
  if (!action && request.method === 'GET') return json(await getHero(principal, id, query.get('trash') === 'true', directory, table))
  if (action === 'export' && request.method === 'GET') {
    return json(backup(await getHero(principal, id, true)), {
      headers: { 'Content-Disposition': 'attachment; filename="vagabond-hero-' + id + '.json"' },
    })
  }
  if (!action && request.method === 'DELETE') {
    const revision = queryInt(query.get('revision'), 0, 1, 2147483647, 'revision')
    if (!revision) throw new ApiError('INVALID_DATA', 'Provide the hero revision.')
    return mutate(request, principal, environment, id, 'archive', revision, () => ({ verb: 'archive', id, revision }))
  }
  if (!action && request.method === 'PATCH') {
    const submitted = exactObject(await readJson(request, maxBackupBytes), ['revision', 'estado'])
    const revision = integer(submitted.revision, 1, 2147483647, 'revision')
    return mutate(request, principal, environment, id, 'replace', submitted, async () => {
      const current = await getHero(principal, id)
      if (current.revision !== revision) throw stale(current.revision)
      return { verb: 'replace', id, revision, payload: { ...validateState(submitted.estado), rulesetVersion: current.rulesetVersion } }
    })
  }
  if (action === 'restore' && request.method === 'POST') {
    const submitted = exactObject(await readJson(request, 1024), ['revision'])
    const revision = integer(submitted.revision, 1, 2147483647, 'revision')
    return mutate(request, principal, environment, id, action, revision, () => ({ verb: 'restore', id, revision }))
  }
  if (action === 'duplicate' && request.method === 'POST') {
    const submitted = exactObject(await readJson(request, 2048), ['name'])
    const name = submitted.name
    if (name !== undefined && (typeof name !== 'string' || name.trim().length === 0 || name.length > 200)) {
      throw new ApiError('INVALID_DATA', 'Enter a valid copy name.')
    }
    return mutate(request, principal, environment, id, action, submitted, async () => {
      const current = await getHero(principal, id)
      return { verb: 'create', payload: validateState({ ...current.estado, name: name ?? current.name }) }
    })
  }
  if (action === 'level-up' && request.method === 'POST') {
    const submitted = exactObject(await readJson(request, 4096), ['revision', 'level', 'choices', 'method'])
    const revision = integer(submitted.revision, 1, 2147483647, 'revision')
    const level = integer(submitted.level, 2, supportedLevel, 'level')
    const { choices, method } = submitted
    if (!isLevelChoices(choices) || (method !== undefined && method !== 'manual' && method !== 'configured')) {
      throw new ApiError('INVALID_DATA', 'Invalid progression choice or method.')
    }
    return mutate(request, principal, environment, id, action, submitted, async () => {
      const current = await getHero(principal, id)
      if (current.revision !== revision) throw stale(current.revision)
      const advance = method === 'manual' ? advanceLevel : confirmAdvance
      const updated = advance(current.estado, level, choices)
      if (updated === current.estado) throw new ApiError('INVALID_DATA', 'The current hero is not eligible for that advancement.')
      return { verb: 'replace', id, revision, payload: { ...validateState(updated), rulesetVersion: current.rulesetVersion } }
    })
  }
  if (!action) return methodNotAllowed(['GET', 'PATCH', 'DELETE'])
  if (action === 'export') return methodNotAllowed(['GET'])
  if (['duplicate', 'restore', 'level-up'].includes(action)) return methodNotAllowed(['POST'])
  throw missing()
}
