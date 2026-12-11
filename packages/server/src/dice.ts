import { randomInt } from 'node:crypto'
import { quickDiceCountLimit, quickDiceFaces, rollQuickDice } from '@vagabond/domain/quick-roll'
import type { QuickDiceEdge, QuickDieConfig, QuickDiceFace } from '@vagabond/domain/quick-roll'
import type { DiceRollPage, DiceRollReceipt } from '@vagabond/contracts/dice'
import { ApiError, exactObject, integer, json, methodNotAllowed, queryInt, readJson, uuid } from './http'
import { authenticate, mutationClient } from './supabase'
import type { SupabaseEnvironment } from './supabase'

function validatePool(value: unknown): QuickDieConfig[] {
  if (!Array.isArray(value) || !value.length || value.length > quickDiceFaces.length) {
    throw new ApiError('INVALID_DATA', 'Provide at least one group of supported dice.')
  }
  const seen = new Set<number>()
  return value.map((raw) => {
    const config = exactObject(raw, ['sides', 'count', 'explosion', 'edge'])
    const sides = integer(config.sides, 4, 66, 'sides') as QuickDiceFace
    if (!quickDiceFaces.includes(sides) || seen.has(sides)) throw new ApiError('INVALID_DATA', 'Invalid or duplicate die type.')
    seen.add(sides)
    const count = integer(config.count, 1, quickDiceCountLimit, 'count')
    if (config.edge !== undefined && (sides !== 20 || (config.edge !== 'favor' && config.edge !== 'hinder'))) {
      throw new ApiError('INVALID_DATA', 'Only a d20 can roll with Favor or Hinder.')
    }
    const edge = config.edge === undefined ? {} : { edge: config.edge as QuickDiceEdge }
    if (config.explosion === undefined) return { sides, count, ...edge }
    if (sides === 66) throw new ApiError('INVALID_DATA', 'A d66 does not explode.')
    const range = exactObject(config.explosion, ['from', 'to'])
    const from = integer(range.from, 1, sides, 'explosion.from')
    const to = integer(range.to, from, sides, 'explosion.to')
    return { sides, count, explosion: { from, to }, ...edge }
  })
}

export async function rollDiceForAccount(request: Request, environment: SupabaseEnvironment) {
  if (request.method !== 'POST') return methodNotAllowed(['POST'])
  const principal = await authenticate(request, environment)
  const key = uuid(request.headers.get('Idempotency-Key'), 'Idempotency-Key')
  const input = exactObject(await readJson(request, 2048), ['pool', 'heroId'])
  const hero = input.heroId === undefined ? null : uuid(input.heroId, 'heroId')
  const pool = validatePool(input.pool)
  const results = rollQuickDice(pool, (sides) => randomInt(1, sides + 1))
  const { data, error } = await mutationClient(environment).rpc('record_dice_roll', {
    p_user: principal.id, p_id: key, p_hero: hero, p_configuration: pool, p_results: results,
  })
  if (error || !data) throw new ApiError('UNAVAILABLE', 'The roll could not be recorded.')
  if (data.status === 'hero_not_found') throw new ApiError('NOT_FOUND', 'Hero not found.')
  if (data.status === 'conflict') throw new ApiError('CONFLICT', 'This dice request was already used.')
  if (data.status !== 'saved') throw new ApiError('UNAVAILABLE', 'The roll could not be recorded.')
  return json({ result: data.result, createdAt: data.createdAt } satisfies DiceRollReceipt)
}

export async function listDiceRolls(request: Request, query: URLSearchParams, environment: SupabaseEnvironment) {
  if (request.method !== 'GET') return methodNotAllowed(['GET'])
  const principal = await authenticate(request, environment)
  const campaign = query.has('campaign') ? uuid(query.get('campaign'), 'campaign') : null
  const user = query.has('player') ? uuid(query.get('player'), 'player') : null
  const hero = query.has('hero') ? uuid(query.get('hero'), 'hero') : null
  const limit = queryInt(query.get('limit'), 30, 1, 50, 'limit')
  const before = query.get('before')
  const beforeId = query.get('beforeId')
  const beforeUser = query.get('beforeUser')
  if ((before !== null || beforeId !== null || beforeUser !== null) && (!before || !beforeId || !beforeUser
    || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?(Z|[+-]\d{2}:\d{2})$/.test(before)
    || !Number.isFinite(Date.parse(before)))) {
    throw new ApiError('BAD_REQUEST', 'Invalid page cursor.')
  }
  const [row] = await principal.read<{ data: Omit<DiceRollPage, 'next'> | null }>(
    'select private.read_dice_rolls($1, $2, $3, $4, $5, $6, $7) as data',
    [campaign, user, hero, before, beforeId && uuid(beforeId, 'beforeId'), beforeUser && uuid(beforeUser, 'beforeUser'), limit],
  )
  if (!row?.data) throw new ApiError('FORBIDDEN', 'You cannot review these rolls.')
  const entries = row.data.entries.slice(0, limit)
  const last = entries.at(-1)
  const next = last && row.data.entries.length > limit ? { id: last.id, createdAt: last.createdAt, userId: last.userId } : null
  return json({ ...row.data, entries, next } satisfies DiceRollPage)
}
