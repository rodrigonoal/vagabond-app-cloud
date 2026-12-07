import { afterEach, expect, it, vi } from 'vitest'
import { campaignDeskChunkUnits, campaignDeskWriteBytes } from '@vagabond/contracts/campaign-transfer'
import type { CampaignDesk } from '@vagabond/contracts/campaigns'
import { splitCloudDesk } from '@vagabond/domain/gm-cloud'
import { initialGmTable, newSession } from '@vagabond/domain/gm-table'
import { loadCampaignDesk, sendCampaignDesk } from '../../apps/web/src/cloud/campaign-transfer'
import type { CampaignTransfer } from '../../apps/web/src/cloud/campaign-transfer'

const revision = 4
const campaign = '/campaigns/example'
const account = '00000000-0000-4000-8000-000000000001'
const read = (input: unknown, init?: RequestInit) => new Request('http://localhost' + String(input), init)
const response = (data: unknown, status = 200) => Response.json(data, { status })

afterEach(() => vi.unstubAllGlobals())

it('uploads a large backup in bounded blocks, resumes a lost response and commits the same Unicode document', async () => {
  const note = '🎲 Árvore '.repeat(5_500)
  const table = initialGmTable()
  table.sessions = Array.from({ length: 42 }, (_, index) => {
    const session = newSession(index + 1, 'Sessão ' + index)
    return { ...session, notes: note, encounters: [{ ...session.encounters[0], notes: note }] }
  })
  const patch = splitCloudDesk(table)
  expect(Buffer.byteLength(JSON.stringify(patch))).toBeGreaterThan(campaignDeskWriteBytes)
  const attempt = { id: 'large-import', transfer: undefined as CampaignTransfer | undefined }
  const chunks = new Map<number, string>()
  let lostAcknowledgement = false
  let expireTransfer = true
  let commits = 0

  vi.stubGlobal('fetch', async (input: unknown, init?: RequestInit) => {
    const req = read(input, init)
    expect(req.headers.get('x-vagabond-account')).toBe(account)
    expect(req.headers.get('authorization')).toBeNull()
    expect(req.url).toMatch(/\/desk\/uploads\/large-import$/)
    const wire = await req.text()
    expect(Buffer.byteLength(wire)).toBeLessThan(1024 * 1024)
    const payload = JSON.parse(wire)
    expect(payload.revision).toBe(revision)
    if (req.method === 'PUT') {
      expect(payload.body.length).toBeLessThanOrEqual(campaignDeskChunkUnits)
      if (chunks.has(payload.index)) expect(chunks.get(payload.index)).toBe(payload.body)
      chunks.set(payload.index, payload.body)
      if (payload.index === 1 && !lostAcknowledgement) {
        lostAcknowledgement = true
        throw new TypeError('Connection failed after upload')
      }
      return response({ index: payload.index })
    }
    expect(req.method).toBe('POST')
    expect(req.headers.get('idempotency-key')).toBe(attempt.id)
    if (expireTransfer) {
      expireTransfer = false
      chunks.clear()
      return response({ error: { code: 'CONFLICT', message: '', details: { reason: 'incomplete_upload' } } }, 409)
    }
    const joined = [...chunks.entries()].sort(([a], [b]) => a - b).map(([, text]) => text).join('')
    expect(JSON.parse(joined)).toEqual(patch)
    commits++
    return response({ revision: revision + 1 })
  })

  await expect(sendCampaignDesk(campaign, account, revision, patch, attempt)).rejects.toThrow('Connection failed')
  expect(attempt.transfer?.next).toBe(1)
  await expect(sendCampaignDesk(campaign, account, revision, patch, attempt)).resolves.toMatchObject({ revision: revision + 1 })
  expect(commits).toBe(1)
})

it('reconstructs the same revision after a 413 response and stops for a racing editor', async () => {
  const document = { campaign: { revision, name: '🎲 Árvore' }, desk: splitCloudDesk(initialGmTable()) } as CampaignDesk
  const parts = Array.from(JSON.stringify(document))
  let race = false
  vi.stubGlobal('fetch', async (input: unknown, init?: RequestInit) => {
    const req = read(input, init)
    const query = new URL(req.url).searchParams
    if (!query.has('offset')) return response({}, 413)
    const offset = Number(query.get('offset'))
    if (offset > 0) expect(query.get('revision')).toBe(String(revision))
    if (offset > 0 && race) return response({ error: { code: 'CONFLICT', message: 'Revision changed' } }, 409)
    return response({ revision, offset, total: parts.length, nextOffset: offset === 0 ? 41 : null,
      body: offset === 0 ? parts.slice(0, 41).join('') : parts.slice(41).join('') })
  })
  await expect(loadCampaignDesk(campaign, account)).resolves.toEqual(JSON.parse(JSON.stringify(document)))
  race = true
  await expect(loadCampaignDesk(campaign, account)).rejects.toMatchObject({ status: 409 })
})
