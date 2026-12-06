import { createHash } from 'node:crypto'
import { verifyImage } from '@vagabond/server/assets'
import { describe, expect, it, vi } from 'vitest'
import { handleRequest } from '@vagabond/server/router'
import { validatedHero } from '@vagabond/server/heroes'
import { rulesetVersion } from '@vagabond/domain/backup'
import { classes, ancestries, perks } from '@vagabond/rulebook/people'
import { spells } from '@vagabond/rulebook/magic'
import { gmReferenceProfiles } from '@vagabond/rulebook/gm-reference-profiles'
import example from '../../docs/example-hazel.json'

const request = (path: string, init?: RequestInit) =>
  handleRequest(new Request('http://127.0.0.1' + path, init), {})

describe('REST API', () => {
  it('serves the same API behind the Vercel rewrite', async () => {
    const response = await request('/api?__vagabond_path=health')
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ status: 'ok', apiVersion: 1 })
    expect(response.headers.get('Cache-Control')).toBe('private, no-store')
    expect((await request('/api/v1/unknown')).status).toBe(404)
    expect((await request('/api/v1/health', { method: 'POST' })).headers.get('Allow')).toBe('GET')
  })

  it('keeps hero and account routes behind authentication', async () => {
    for (const path of ['account', 'heroes', 'heroes/12345678-0000-4000-8000-012345678901', 'heroes/import']) {
      const response = await request('/api/v1/' + path)
      expect(response.status).toBe(401)
      expect(response.headers.get('Cache-Control')).toBe('private, no-store')
    }
    const config = await handleRequest(new Request('http://localhost/api/v1/auth/config'), {
      SUPABASE_URL: 'https://test.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_fake',
      SUPABASE_SECRET_KEY: 'a secret value',
    })
    expect(await config.json()).toEqual({
      enabled: true, url: 'https://test.supabase.co', publishableKey: 'sb_publishable_fake', provider: 'github',
    })
  })

  it('only enables cloud access for Vercel Preview with a separate Supabase project', async () => {
    const config = () => handleRequest(new Request('https://preview.example/api/v1/auth/config'))
    const activeProject = 'https://live.supabase.co'
    const previewProject = 'https://preview.supabase.co'
    const upstream = vi.fn(async () => Response.json({
      id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated',
    }))
    vi.stubGlobal('fetch', upstream)
    vi.stubEnv('VERCEL_ENV', undefined)
    vi.stubEnv('SUPABASE_URL', activeProject)
    vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_production_sample')
    vi.stubEnv('SUPABASE_SECRET_KEY', 'production_sample_secret')
    vi.stubEnv('SUPABASE_PREVIEW_URL', undefined)
    vi.stubEnv('SUPABASE_PREVIEW_PUBLISHABLE_KEY', undefined)
    vi.stubEnv('SUPABASE_PREVIEW_SECRET_KEY', undefined)
    try {
      expect(await (await config()).json()).toEqual({ enabled: false })
      vi.stubEnv('VERCEL_ENV', 'preview')
      expect(await (await config()).json()).toEqual({ enabled: false })
      const account = () => handleRequest(new Request('https://preview.example/api/v1/account', {
        headers: { Authorization: 'Bearer distinct-test-session-token' },
      }))
      expect((await account()).status).toBe(503)
      expect(upstream).not.toHaveBeenCalled()

      vi.stubEnv('SUPABASE_PREVIEW_URL', previewProject)
      vi.stubEnv('SUPABASE_PREVIEW_PUBLISHABLE_KEY', 'sb_publishable_preview_sample')
      expect(await (await config()).json()).toEqual({ enabled: false })
      vi.stubEnv('SUPABASE_PREVIEW_SECRET_KEY', 'preview_sample_secret')
      expect(await (await config()).json()).toMatchObject({
        enabled: true, url: previewProject, publishableKey: 'sb_publishable_preview_sample',
      })
      expect((await account()).status).toBe(200)
      expect(upstream).toHaveBeenCalledExactlyOnceWith(previewProject + '/auth/v1/user', expect.any(Object))

      vi.stubEnv('SUPABASE_PREVIEW_URL', 'https://LIVE.supabase.co/')
      expect(await (await config()).json()).toEqual({ enabled: false })
      vi.stubEnv('SUPABASE_PREVIEW_URL', previewProject)
      vi.stubEnv('VERCEL_ENV', 'production')
      expect(await (await config()).json()).toMatchObject({
        enabled: true, url: activeProject, publishableKey: 'sb_publishable_production_sample',
      })
    } finally {
      vi.unstubAllEnvs()
      vi.unstubAllGlobals()
    }
  })

  it('serves canonical totals and pages and revalidates the public cache', async () => {
    for (const [catalog, total] of Object.entries({
      classes: classes.length, ancestries: ancestries.length, perks: perks.length,
      spells: spells.length, 'gm-creatures': gmReferenceProfiles.length,
    })) {
      const path = '/api/v1/rules/' + catalog + '?limit=2&offset=1'
      const first = await request(path)
      expect(first.status).toBe(200)
      expect(first.headers.get('Cache-Control')).toMatch(/^public/)
      const etag = first.headers.get('ETag')!
      expect(await first.json()).toMatchObject({ version: { rulesetVersion }, total, limit: 2, offset: 1 })
      expect((await request(path, { headers: { 'If-None-Match': etag } })).status).toBe(304)
    }
  })

  it('searches names without accents, combines filters and returns details in both languages', async () => {
    const localized = await request('/api/v1/rules/search?catalog=ancestries&q=anao')
    expect((await localized.json()).items).toContainEqual(expect.objectContaining({ id: 'dwarf', name: 'Anão' }))
    const spells = await request('/api/v1/rules/spells?ids=animate,freeze&lang=en')
    expect((await spells.json()).items).toContainEqual(expect.objectContaining({ id: 'animate', name: 'Animate', data: expect.any(Object) }))
    const creatures = await request('/api/v1/rules/gm-creatures?type=Beast&hdMin=2&hdMax=4&detail=true')
    const { items, total } = await creatures.json()
    expect(total).toBeGreaterThan(0)
    expect(items.every(({ data }: { data: { types: string[]; numbers: { hd: number[] } } }) => data.types.includes('Beast')
      && data.numbers.hd.some((hd) => hd >= 2 && hd <= 4))).toBe(true)
    expect((await request('/api/v1/rules/search?q=x')).status).toBe(400)
  })

  it('derives a character using the existing choices and validates uploaded image bytes', async () => {
    const saved = validatedHero(example)
    const result = await request('/api/v1/characters/derive', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ estado: saved.estado }),
    })
    expect(result.status).toBe(200)
    expect(await result.json()).toMatchObject({ ready: true, level: saved.level, hp: expect.any(Number) })
    const body = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGM4tX3KfwAHeQMVXn++dwAAAABJRU5ErkJggg=='
    const bytes = Buffer.from(body, 'base64')
    const digest = createHash('sha256').update('data:image/png;base64,' + body).digest('hex')
    expect(verifyImage(bytes, 'image/png', digest)).toEqual({ width: 1, height: 1 })
    expect(verifyImage(bytes, 'image/webp', digest)).toBeUndefined()
    expect(verifyImage(bytes, 'image/png', 'a'.repeat(64))).toBeUndefined()
  })

  it('accepts a legacy local hero backup using the same codec and rejects corrupt data', () => {
    expect(validatedHero(example)).toMatchObject({ name: expect.any(String), level: 1, rulesetVersion })
    expect(() => validatedHero({ ...example, schemaVersion: 999 })).toThrow(/invalid/)
    expect(() => validatedHero({ ...example, schemaVersion: 2, estado: {} })).toThrow(/invalid/)
  })
})
