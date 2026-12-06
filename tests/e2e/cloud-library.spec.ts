import { expect, test } from '@playwright/test'
import type { CampaignDesk, CampaignSummary } from '@vagabond/contracts/campaigns'
import type { HeroRecord } from '@vagabond/contracts/heroes'
import { readCharacterBackup, rulesetVersion, schemaVersion } from '@vagabond/domain/backup'
import { initialGmTable } from '@vagabond/domain/gm-table'
import { patchCloudDesk, splitCloudDesk } from '@vagabond/domain/gm-cloud'
import example from '../../docs/example-hazel.json' with { type: 'json' }

const owner = '00000000-0000-4000-8000-000000000001'
const id = '00000000-0000-4000-8000-000000000011'
const campaignId = '00000000-0000-4000-8000-000000000021'

test('opens a saved hero and a campaign in a second browser, retaining their local counterparts', async ({ browser, baseURL }) => {
  const validated = readCharacterBackup(JSON.stringify(example))
  if (!('backup' in validated)) throw new Error('Invalid baseline hero fixture')
  const base = { createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), deletedAt: null, revision: 1 }
  let hero: HeroRecord = {
    ...base, id, name: validated.backup.state.name, level: validated.backup.character.level, ancestry: validated.backup.state.ancestry,
    heroClass: validated.backup.state.heroClass, estado: validated.backup.state, rulesetVersion, schemaVersion,
  }
  let campaign: CampaignSummary = { ...base, id: campaignId, name: 'Ruínas isoladas', description: '', role: 'owner' }
  let desk = splitCloudDesk(initialGmTable())
  const contexts = await Promise.all([browser.newContext({ baseURL }), browser.newContext({ baseURL })])
  const expires = Math.floor(Date.now() / 1000) + 3600
  const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' + Buffer.from(JSON.stringify({ exp: expires, sub: owner })).toString('base64url') + '.test'
  const session = {
    access_token: token, refresh_token: 'test-refresh', expires_at: expires, expires_in: 3600, token_type: 'bearer',
    user: { id: owner, email: 'player@example.test', aud: 'authenticated', app_metadata: {}, user_metadata: {} },
  }

  for (const context of contexts) {
    await context.addInitScript((fixture) => {
      if (!localStorage.getItem('sb-preview-auth-token')) localStorage.setItem('sb-preview-auth-token', JSON.stringify(fixture))
    }, session)
    await context.route('**/api/v1/**', async (route) => {
      const request = route.request()
      const path = new URL(request.url()).pathname.replace('/api/v1', '')
      if (path === '/auth/config') return route.fulfill({ json: {
        enabled: true, url: 'https://preview.supabase.co', publishableKey: 'sb_publishable_fake', provider: 'github',
      } })
      if (request.headers().authorization !== 'Bearer ' + token) return route.fulfill({ status: 401, json: {} })
      if (path === '/heroes') return route.fulfill({ json: { items: [hero], total: 1, limit: 20, offset: 0 } })
      if (path === '/heroes/' + id && request.method() === 'GET') return route.fulfill({ json: hero })
      if (path === '/heroes/' + id && request.method() === 'PATCH') {
        const { revision, estado } = request.postDataJSON()
        if (hero.revision !== revision) return route.fulfill({ status: 409, json: { error: { code: 'CONFLICT' } } })
        hero = { ...hero, estado, revision: hero.revision + 1 }
        return route.fulfill({ json: hero })
      }
      if (path === '/campaigns') return route.fulfill({ json: { items: [campaign], total: 1, limit: 100, offset: 0 } })
      if (path === '/campaigns/' + campaignId + '/desk') return route.fulfill({ json: { campaign, desk } satisfies CampaignDesk })
      if (path === '/campaigns/' + campaignId && request.method() === 'PATCH') {
        const input = request.postDataJSON()
        if (input.revision !== campaign.revision) return route.fulfill({ status: 409, json: { error: { code: 'CONFLICT' } } })
        const next = patchCloudDesk(desk, input.desk)
        expect(next).toBeDefined()
        desk = next!
        campaign = { ...campaign, revision: campaign.revision + 1 }
        return route.fulfill({ json: campaign })
      }
      return route.fulfill({ status: 404, json: {} })
    })
  }
  try {
    const first = await contexts[0].newPage()
    const second = await contexts[1].newPage()
    for (const page of [first, second]) {
      await page.goto('/#ficha')
      await page.getByRole('button', { name: 'Biblioteca na nuvem' }).click()
      await page.getByRole('button', { name: 'Abrir', exact: true }).click()
      await expect(page.getByRole('heading', { name: hero.name, exact: true })).toBeVisible()
      expect(await page.evaluate(() => localStorage.getItem('vagabond-character-draft'))).toBeNull()
      await page.goto('/#gm')
      await page.getByRole('button', { name: 'Campanhas na nuvem' }).click()
      await page.getByRole('button', { name: 'Abrir mesa' }).click()
      await expect(page.locator('#gm').getByText('Ruínas isoladas', { exact: true })).toBeVisible()
      if (page === first) {
        const notes = page.locator('#gm textarea').first()
        await notes.fill('Relógio revisado por Vera.')
        await expect.poll(() => desk.sessions[0].notes).toBe('Relógio revisado por Vera.')
      } else {
        await expect(page.locator('#gm textarea').first()).toHaveValue('Relógio revisado por Vera.')
      }
      const guest = await page.evaluate(() => localStorage.getItem('vagabond-gm-table'))
      expect(guest ?? '').not.toContain('Relógio revisado por Vera.')
    }
  } finally { await Promise.all(contexts.map((context) => context.close())) }
})
