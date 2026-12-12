import { randomInt } from 'node:crypto'
import { quickDiceCountLimit, quickDiceFaces, rollQuickDice } from '@vagabond/domain/quick-roll'
import type { QuickDiceEdge, QuickDieConfig, QuickDiceFace } from '@vagabond/domain/quick-roll'
import type { DiceRollPage, DiceRollReceipt } from '@vagabond/contracts/dice'
import { ApiError, exactObject, integer, json, methodNotAllowed, queryInt, readJson, uuid } from './http'
import { authenticate, mutationClient } from './supabase'
import type { SupabaseEnvironment } from './supabase'

function validatePool(value: unknown): QuickDieConfig[] {
  if (!Array.isArray(value) || !value.length || value.length > quickDiceFaces.length + 4) {
    throw new ApiError('INVALID_DATA', 'Provide at least one group of supported dice.')
  }
  const seen = new Set<number>()
  const totalBySide = new Map<number, number>()
  return value.map((raw) => {
    const config = exactObject(raw, ['sides', 'count', 'explosion', 'edge', 'damage', 'countdown'])
    const sides = integer(config.sides, 3, 66, 'sides') as QuickDiceFace
    if (!quickDiceFaces.includes(sides) || config.damage === undefined && seen.has(sides)) {
      throw new ApiError('INVALID_DATA', 'Invalid or duplicate die type.')
    }
    const rawDamage = config.damage === undefined ? undefined : exactObject(config.damage, ['fixed', 'perDie', 'healing', 'armorIgnored'])
    if (rawDamage && (sides >= 20 || config.edge !== undefined || rawDamage.healing !== undefined && rawDamage.healing !== true)) throw new ApiError('INVALID_DATA', 'Invalid contextual damage group.')
    const damage = rawDamage ? { fixed: integer(rawDamage.fixed, -1000, 1000, 'damage.fixed'),
      perDie: integer(rawDamage.perDie, -1000, 1000, 'damage.perDie'), ...(rawDamage.healing === true && { healing: true as const }),
      ...(rawDamage.armorIgnored !== undefined && { armorIgnored: integer(rawDamage.armorIgnored, 1, 1000, 'damage.armorIgnored') }) } : undefined
    if (!damage) seen.add(sides)
    const count = integer(config.count, damage ? 0 : 1, quickDiceCountLimit, 'count')
    const total = (totalBySide.get(sides) ?? 0) + count
    if (total > quickDiceCountLimit || count === 0 && (config.explosion !== undefined || damage?.perDie !== 0)) {
      throw new ApiError('INVALID_DATA', 'Invalid number of dice in a damage group.')
    }
    totalBySide.set(sides, total)
    if (config.edge !== undefined && (sides !== 20 || (config.edge !== 'favor' && config.edge !== 'hinder'))) {
      throw new ApiError('INVALID_DATA', 'Only a d20 can roll with Favor or Hinder.')
    }
    const edge = { ...(config.edge !== undefined && { edge: config.edge as QuickDiceEdge }), ...(damage && { damage }) }
    if (config.countdown !== undefined && (config.countdown !== true || ![4, 6, 8, 10, 12].includes(sides) || !count)) {
      throw new ApiError('INVALID_DATA', 'Invalid countdown die.')
    }
    const countdown = config.countdown === true ? { countdown: true as const } : {}
    if (config.explosion === undefined) return { sides, count, ...edge, ...countdown }
    if (sides === 66) throw new ApiError('INVALID_DATA', 'A d66 does not explode.')
    const range = exactObject(config.explosion, ['from', 'to'])
    const from = integer(range.from, 1, sides, 'explosion.from')
    const to = integer(range.to, from, sides, 'explosion.to')
    return { sides, count, explosion: { from, to }, ...edge, ...countdown }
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
