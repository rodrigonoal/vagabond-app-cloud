import { createHash } from 'node:crypto'
import type { HeroBackup, HeroRecord, HeroSummary } from '@vagabond/contracts/heroes'
import type { Decisions } from '@vagabond/domain/choices'
import { advanceLevel, confirmAdvance } from '@vagabond/domain/advance'
import { isLevelChoices, supportedLevel } from '@vagabond/domain/progress'
import { maxBackupBytes, readCharacterBackup, rulesetVersion, schemaVersion } from '@vagabond/domain/backup'
import { ApiError, exactObject, integer, json, methodNotAllowed, queryInt, readJson, uuid } from './http'
import { authenticate, mutationClient } from './supabase'
import type { Principal, SupabaseEnvironment } from './supabase'

type HeroRow = {
  id: string; name: string; ancestry_id: string; class_id: string; level: number
  created_at: string; updated_at: string; deleted_at: string | null; revision: number
}
type FullHeroRow = HeroRow & { state: Decisions; ruleset_version: string; schema_version: number }
const summaryFields = 'id,name,ancestry_id,class_id,level,revision,created_at,updated_at,deleted_at'
const recordFields = summaryFields + ',state,ruleset_version,schema_version'

function summary(row: HeroRow): HeroSummary {
  return {
    id: row.id, name: row.name, heroClass: row.class_id, ancestry: row.ancestry_id, level: row.level, revision: row.revision,
    createdAt: row.created_at, updatedAt: row.updated_at, deletedAt: row.deleted_at,
  }
}

function record(row: FullHeroRow): HeroRecord {
  if (row.ruleset_version !== rulesetVersion || row.schema_version !== schemaVersion) {
    throw new ApiError('CONFLICT', 'This hero belongs to a different ruleset or schema version.')
  }
  return { ...summary(row), estado: row.state, rulesetVersion, schemaVersion }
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

async function getHero(principal: Principal, id: string, includeTrash = false) {
  const query = principal.scoped.from('heroes').select(recordFields).eq('id', id).eq('owner_id', principal.id)
  const { data, error } = await (includeTrash ? query : query.is('deleted_at', null)).maybeSingle<FullHeroRow>()
  if (error) throw databaseUnavailable()
  if (!data) throw missing()
  return record(data)
}

async function listHeroes(principal: Principal, query: URLSearchParams) {
  const offset = queryInt(query.get('offset'), 0, 0, 10000, 'offset')
  const limit = queryInt(query.get('limit'), 30, 1, 100, 'limit')
  const trash = query.get('trash')
  const term = query.get('q')?.trim() ?? ''
  if (term.length > 100 || (trash !== null && trash !== 'true' && trash !== 'false')) {
    throw new ApiError('BAD_REQUEST', 'Invalid hero library filter.')
  }
  let filter = principal.scoped.from('heroes').select(summaryFields, { count: 'exact' }).eq('owner_id', principal.id)
  filter = trash === 'true' ? filter.not('deleted_at', 'is', null) : filter.is('deleted_at', null)
  if (term) filter = filter.ilike('name', '%' + term.replace(/[\\%_*]/g, '\\$&') + '%')
  const { data, count, error } = await filter.order('updated_at', { ascending: false }).order('id')
    .range(offset, offset + limit - 1).returns<HeroRow[]>()
  if (error) throw databaseUnavailable()
  return json({ items: data.map(summary), total: count ?? 0, offset, limit })
}

type Mutation = {
  verb: 'create' | 'replace' | 'archive' | 'restore'
  id?: string
  revision?: number
  payload?: ReturnType<typeof validateState>
}
type MutationResult = { outcome: 'saved' | 'replayed'; record: FullHeroRow; applied_revision: number }
  | { outcome: 'stale'; revision: number }
  | { outcome: 'missing' | 'idempotency_conflict' | 'version_conflict' | 'rate_limited' | 'quota' }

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
  const { data, error } = await client.rpc('apply_hero_mutation', {
    p_owner: principal.id, p_action: mutation.verb, p_id: mutation.id ?? null, p_revision: mutation.revision ?? null,
    p_request_id: key, p_fingerprint: digest, p_payload: mutation.payload ?? null,
  })
  const result = data as unknown as MutationResult | null
  if (error || !result) throw databaseUnavailable()
  switch (result.outcome) {
    case 'saved':
    case 'replayed': return json(record(result.record), { status: created ? 201 : 200,
      headers: result.outcome === 'replayed' ? { 'Idempotency-Replayed': 'true' } : undefined })
    case 'stale': throw stale(result.revision)
    case 'missing': throw missing()
    case 'quota': throw new ApiError('CONFLICT', 'The account has reached its limit of 100 stored heroes, including archived heroes.')
    case 'rate_limited': throw new ApiError('RATE_LIMITED', 'Too many changes. Your hero remains saved at the previous revision.')
    case 'idempotency_conflict': throw new ApiError('CONFLICT', 'That request identifier was used for a different operation.')
    case 'version_conflict': throw new ApiError('CONFLICT', 'The saved ruleset version needs a migration before editing.')
    default: throw databaseUnavailable()
  }
}

export async function heroes(request: Request, parts: readonly string[], query: URLSearchParams, environment: SupabaseEnvironment) {
  const principal = await authenticate(request, environment)
  const [segment, action, ...extra] = parts
  if (extra.length) throw missing()
  if (!segment && request.method === 'GET') return listHeroes(principal, query)
  if ((!segment || segment === 'import' && !action) && request.method === 'POST') {
    const submitted = await readJson(request, maxBackupBytes)
    return mutate(request, principal, environment, undefined, segment ?? 'create', submitted, () => ({
      verb: 'create', payload: segment === 'import' ? validatedHero(submitted) : validateState(exactObject(submitted, ['estado']).estado),
    }))
  }
  if (!segment) return methodNotAllowed(['GET', 'POST'])
  if (segment === 'import' && !action) return methodNotAllowed(['POST'])
  const id = uuid(segment)
  if (!action && request.method === 'GET') return json(await getHero(principal, id, query.get('trash') === 'true'))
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
    return mutate(request, principal, environment, id, 'replace', submitted, () => ({
      verb: 'replace', id, revision, payload: validateState(submitted.estado),
    }))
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
      return { verb: 'replace', id, revision, payload: validateState(updated) }
    })
  }
  if (!action) return methodNotAllowed(['GET', 'PATCH', 'DELETE'])
  if (action === 'export') return methodNotAllowed(['GET'])
  if (['duplicate', 'restore', 'level-up'].includes(action)) return methodNotAllowed(['POST'])
  throw missing()
}
