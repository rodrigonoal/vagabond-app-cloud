import { createHash } from 'node:crypto'
import { imageSize } from 'image-size'
import { heroPortraitMaxBytes, heroPortraitSize } from '@vagabond/contracts/heroes'
import { ApiError, exactObject, json, methodNotAllowed, readJson } from './http'
import { mutationClient } from './supabase'
import type { Principal, SupabaseEnvironment } from './supabase'

const mime = 'image/jpeg'
const missing = () => new ApiError('NOT_FOUND', 'Hero portrait not found.')
const portraitVersion = /^[a-f0-9]{64}$/
const encodedLimit = Math.ceil(heroPortraitMaxBytes / 3) * 4

export function parsePortrait(value: unknown) {
  if (typeof value !== 'string' || value.length > encodedLimit || !/^[A-Za-z0-9+/]+={0,2}$/.test(value)) {
    throw new ApiError('INVALID_DATA', 'Provide a JPEG portrait within the allowed size.')
  }
  const image = Buffer.from(value, 'base64')
  if (image.length > heroPortraitMaxBytes) throw new ApiError('TOO_LARGE', 'The portrait is too large.')
  try {
    if (image.toString('base64') !== value || image.readUInt16BE(image.length - 2) !== 0xffd9) throw new Error()
    const { type, width, height } = imageSize(image)
    if (type !== 'jpg' || width !== heroPortraitSize || height !== heroPortraitSize) throw new Error()
  } catch {
    throw new ApiError('INVALID_DATA', `Provide a ${heroPortraitSize} × ${heroPortraitSize} JPEG portrait.`)
  }
  return image
}

export function portraitPayload(image: Buffer | null) {
  return { p_version: image ? createHash('sha256').update(image).digest('hex') : null, p_image_hex: image?.toString('hex') ?? null }
}

export async function heroPortrait(request: Request, principal: Principal, environment: SupabaseEnvironment,
  id: string, query: URLSearchParams, directory: boolean, table = false) {
  if (request.method === 'GET') {
    const [portrait] = await principal.read<{ image: Buffer }>(`select p.image
      from private.hero_portraits p join public.heroes h on h.id = p.hero_id
      where h.id = $1 and (h.deleted_at is null or $4)
        and (case when $3 then private.can_read_hero_directory() else h.owner_id = $2 or ($5 and private.can_read_shared_hero(h.id)) end)`,
    [id, principal.id, directory, !table && query.get('trash') === 'true', table])
    if (!portrait) throw missing()
    return new Response(new Uint8Array(portrait.image), { headers: {
      'Content-Type': mime, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'same-origin',
    } })
  }
  if (request.method !== 'PUT' && request.method !== 'DELETE') return methodNotAllowed(['GET', 'PUT', 'DELETE'])

  const { expectedVersion, image: encoded } = exactObject(await readJson(request, encodedLimit + 256),
    request.method === 'PUT' ? ['expectedVersion', 'image'] : ['expectedVersion'])
  if (expectedVersion !== null && (typeof expectedVersion !== 'string' || !portraitVersion.test(expectedVersion))) {
    throw new ApiError('INVALID_DATA', 'Provide the current portrait version.')
  }
  const image = request.method === 'PUT' ? parsePortrait(encoded) : null
  const payload = portraitPayload(image)
  const { data, error } = await mutationClient(environment).rpc('set_hero_portrait', {
    p_owner: principal.id, p_hero: id, p_expected: expectedVersion, ...payload,
  })
  if (error || !data) throw new ApiError('UNAVAILABLE', 'The portrait could not be saved.')
  if (data.outcome === 'missing') throw missing()
  if (data.outcome === 'conflict') throw new ApiError('CONFLICT', 'The portrait changed in another session.')
  if (data.outcome !== 'saved') throw new ApiError('UNAVAILABLE', 'The portrait could not be saved.')
  return json({ version: payload.p_version })
}
