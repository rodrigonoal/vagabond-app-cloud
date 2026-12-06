import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { campaignImageBucket, campaignImageQuotaReason, campaignOriginalBucket } from '@vagabond/contracts/assets'
import type { CampaignImage } from '@vagabond/contracts/assets'
import type { CampaignDesk, CampaignSummary } from '@vagabond/contracts/campaigns'
import type { HeroRecord } from '@vagabond/contracts/heroes'
import { readCharacterBackup, rulesetVersion, schemaVersion } from '@vagabond/domain/backup'
import { initialGmTable, readGmBackup } from '@vagabond/domain/gm-table'
import { patchCloudDesk, splitCloudDesk } from '@vagabond/domain/gm-cloud'
import example from '../../docs/example-hazel.json' with { type: 'json' }
import { presentationFixture } from '../fixtures/gm-presentation'
import { downloadCharacter } from './export'

const owner = '00000000-0000-4000-8000-000000000001'
const id = '00000000-0000-4000-8000-000000000011'
const campaignId = '00000000-0000-4000-8000-000000000021'

function ownerSession() {
  const expires = Math.floor(Date.now() / 1000) + 3600
  const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' + Buffer.from(JSON.stringify({ exp: expires, sub: owner })).toString('base64url') + '.test'
  return {
    access_token: token, refresh_token: 'test-refresh', expires_at: expires, expires_in: 3600, token_type: 'bearer',
    user: { id: owner, email: 'player@example.test', aud: 'authenticated', app_metadata: {}, user_metadata: {} },
  }
}

test('exchanges the OAuth callback with PKCE and returns to the GM campaign library', async ({ context, page, baseURL }) => {
  const app = new URL(baseURL!)
  const identity = 'https://oauth-preview.supabase.co'
  const code = 'oauth-code-from-the-test-provider'
  const session = ownerSession()
  let challenge: string | null = null
  let exchanges = 0
  const cors = {
    'access-control-allow-origin': app.origin,
    'access-control-allow-headers': 'apikey, authorization, content-type, x-client-info, x-supabase-api-version',
    'access-control-allow-methods': 'GET, POST, OPTIONS',
  }
  await context.route(identity + '/auth/v1/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
    if (url.pathname === '/auth/v1/authorize') {
      expect(url.searchParams.get('provider')).toBe('github')
      expect(url.searchParams.get('code_challenge_method')).toBe('s256')
      challenge = url.searchParams.get('code_challenge')
      expect(challenge).toBeTruthy()
      const callback = new URL(url.searchParams.get('redirect_to')!)
      expect(callback.origin).toBe(app.origin)
      expect(callback.hash).toBe('#gm')
      expect(callback.searchParams.get('cloud')).toBe('1')
      callback.searchParams.set('code', code)
      return route.fulfill({ status: 302, headers: { location: callback.href } })
    }
    if (url.pathname === '/auth/v1/token' && url.searchParams.get('grant_type') === 'pkce') {
      expect(request.method()).toBe('POST')
      const { auth_code: authCode, code_verifier: verifier } = request.postDataJSON()
      expect(authCode).toBe(code)
      expect(createHash('sha256').update(verifier).digest('base64url')).toBe(challenge)
      exchanges++
      return route.fulfill({ headers: cors, json: session })
    }
    return route.fulfill({ status: 404, headers: cors, json: {} })
  })
  await context.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    if (path === '/api/v1/auth/config') return route.fulfill({ json: {
      enabled: true, url: identity, publishableKey: 'sb_publishable_fake', provider: 'github',
    } })
    if (request.headers().authorization !== 'Bearer ' + session.access_token) return route.fulfill({ status: 401, json: {} })
    if (path === '/api/v1/campaigns') return route.fulfill({ json: { items: [], total: 0, limit: 30, offset: 0 } })
    return route.fulfill({ status: 404, json: {} })
  })

  await page.goto('/#gm')
  await page.getByRole('button', { name: 'Campanhas na nuvem' }).click()
  await page.getByRole('button', { name: 'Entrar com GitHub', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Campanhas', exact: true }).getByRole('button', { name: 'Sair', exact: true })).toBeVisible()
  expect(new URL(page.url()).hash).toBe('#gm')
  expect(new URL(page.url()).searchParams.has('code')).toBe(false)
  expect(exchanges).toBe(1)
  await page.reload()
  await expect(page.getByRole('dialog', { name: 'Campanhas', exact: true }).getByRole('button', { name: 'Sair', exact: true })).toBeVisible()
  expect(exchanges).toBe(1)
})

test('recovers account drafts after an involuntary session loss and clears them after a confirmed sign-out', async ({ context, page, baseURL }) => {
  const validated = readCharacterBackup(JSON.stringify(example))
  if (!('backup' in validated)) throw new Error('Invalid baseline hero fixture')
  const timestamps = { createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), deletedAt: null, revision: 1 }
  const hero: HeroRecord = {
    ...timestamps, id, name: validated.backup.state.name, level: validated.backup.character.level, ancestry: validated.backup.state.ancestry,
    heroClass: validated.backup.state.heroClass, estado: { ...validated.backup.state, tracking: { hp: 3 } }, rulesetVersion, schemaVersion,
  }
  const campaign: CampaignSummary = { ...timestamps, id: campaignId, name: 'Ruínas isoladas', description: '', role: 'owner' }
  const desk = splitCloudDesk(initialGmTable())
  const session = ownerSession()
  const identity = 'https://draft-recovery.supabase.co'
  const sessionKey = 'sb-draft-recovery-auth-token'
  let heroWrites = 0
  await context.addInitScript(({ sessionKey, session }) => {
    localStorage.setItem(sessionKey, JSON.stringify(session))
  }, { sessionKey, session })
  await context.route(identity + '/auth/v1/logout**', (route) => route.fulfill({
    status: 204, headers: {
      'access-control-allow-origin': new URL(baseURL!).origin,
      'access-control-allow-headers': 'apikey, authorization, x-client-info, x-supabase-api-version',
      'access-control-allow-methods': 'POST, OPTIONS',
    },
  }))
  await context.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    if (path === '/api/v1/auth/config') return route.fulfill({ json: {
      enabled: true, url: identity, publishableKey: 'sb_publishable_fake', provider: 'github',
    } })
    if (request.headers().authorization !== 'Bearer ' + session.access_token) return route.fulfill({ status: 401, json: {} })
    if (path === '/api/v1/heroes') return route.fulfill({ json: { items: [hero], total: 1, limit: 20, offset: 0 } })
    if (path === '/api/v1/heroes/' + id && request.method() === 'GET') return route.fulfill({ json: hero })
    if (path === '/api/v1/heroes/' + id && request.method() === 'PATCH') heroWrites += 1
    if (path === '/api/v1/campaigns') return route.fulfill({ json: { items: [campaign], total: 1, limit: 20, offset: 0 } })
    if (path === '/api/v1/campaigns/' + campaignId + '/desk') return route.fulfill({ json: { campaign, desk } satisfies CampaignDesk })
    return route.fulfill({ status: 503, json: {} })
  })

  const updateSession = (next: typeof session | null) => page.evaluate(({ sessionKey, next }) => {
    if (next) localStorage.setItem(sessionKey, JSON.stringify(next))
    else localStorage.removeItem(sessionKey)
    const channel = new BroadcastChannel(sessionKey)
    channel.postMessage({ event: next ? 'SIGNED_IN' : 'SIGNED_OUT', session: next })
    channel.close()
  }, { sessionKey, next })
  const openHero = async () => {
    await page.goto('/#ficha')
    await page.getByRole('button', { name: 'Biblioteca na nuvem' }).click()
    await page.getByRole('button', { name: 'Abrir', exact: true }).click()
  }
  const openCampaign = async () => {
    await page.goto('/#gm')
    await page.getByRole('button', { name: 'Campanhas na nuvem' }).click()
    await page.getByRole('button', { name: 'Abrir mesa', exact: true }).click()
    await expect(page.locator('#gm').getByText(campaign.name, { exact: true })).toBeVisible()
  }

  await openHero()
  await expect(page.getByRole('heading', { name: hero.name, exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Editar', exact: true }).click()
  const name = page.getByLabel('Nome do personagem')
  const draftName = 'Nome ainda em edição'
  await name.fill(draftName)
  await openCampaign()
  const notes = page.getByLabel('Anotações da sessão')
  const draftNotes = 'Anotação pendente antes da expiração'
  await notes.fill(draftNotes)
  await updateSession(null)
  await expect(page.locator('#gm').getByText(campaign.name, { exact: true })).toHaveCount(0)
  await expect(notes).toHaveValue('')

  await page.getByRole('button', { name: 'Campanhas na nuvem' }).click()
  await expect(page.getByRole('button', { name: 'Entrar com GitHub' })).toBeVisible()
  await expect(page.getByRole('dialog')).toContainText('Sua sessão terminou.')
  await updateSession(session)
  await page.getByRole('button', { name: 'Abrir mesa', exact: true }).click()
  await expect(notes).toHaveValue(draftNotes)

  await openHero()
  await expect(name).toHaveValue(draftName)
  await page.getByRole('button', { name: 'Jogar', exact: true }).click()
  const confirmation = page.getByRole('dialog', { name: /Salvar alterações\?/i })
  await expect(confirmation).toBeVisible()
  expect(heroWrites).toBe(0)
  await confirmation.getByRole('button', { name: 'Descartar alterações' }).click()
  await expect(page.getByRole('heading', { name: hero.name, exact: true })).toBeVisible()
  const heroDraft = () => page.evaluate(({ owner, id }) => localStorage.getItem('vagabond-cloud-hero:' + owner + ':' + id), { owner, id })
  expect(await heroDraft()).toBeNull()
  await page.getByRole('button', { name: 'Ajustar Pontos de Vida', exact: true }).click()
  const hp = page.getByRole('dialog', { name: /^Pontos de Vida$/i })
  await hp.getByRole('button', { name: 'Diminuir · Valor', exact: true }).click()
  await hp.getByRole('button', { name: 'Fechar', exact: true }).click()
  await expect.poll(heroDraft).not.toBeNull()

  await page.getByRole('button', { name: 'Biblioteca na nuvem' }).click()
  const library = page.getByRole('dialog', { name: /Biblioteca de heróis/i })
  await expect(library).not.toContainText('Sua sessão terminou.')
  page.once('dialog', (dialog) => dialog.accept())
  await library.getByRole('button', { name: 'Sair', exact: true }).click()
  await expect(library.getByRole('button', { name: 'Entrar com GitHub' })).toBeVisible()
  expect(await heroDraft()).toBeNull()
  await expect.poll(() => page.evaluate(({ owner, campaignId }) => new Promise<unknown>((resolve, reject) => {
    const open = indexedDB.open('vagabond-cloud-campaign-drafts', 1)
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const request = open.result.transaction('drafts', 'readonly').objectStore('drafts').get([owner, campaignId])
      request.onerror = () => { open.result.close(); reject(request.error) }
      request.onsuccess = () => { open.result.close(); resolve(request.result) }
    }
  }), { owner, campaignId })).toBeUndefined()
})

test('exports and copies an outdated hero draft while preserving the newer cloud version', async ({ context, page }) => {
  const validated = readCharacterBackup(JSON.stringify(example))
  if (!('backup' in validated)) throw new Error('Invalid baseline hero fixture')
  const timestamps = { createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), deletedAt: null }
  const cloudName = 'Ficha revisada na nuvem'
  const draftName = 'Ficha com mudanças locais'
  const cloudHero: HeroRecord = {
    ...timestamps, id, revision: 2, name: cloudName, level: validated.backup.character.level, ancestry: validated.backup.character.ancestry,
    heroClass: validated.backup.character.heroClass, estado: { ...validated.backup.state, name: cloudName, tracking: { hp: 4 } },
    rulesetVersion, schemaVersion,
  }
  const localDraft = { revision: 1, state: { ...cloudHero.estado, name: draftName, tracking: { hp: 3 } } }
  const identity = 'https://hero-conflict.supabase.co'
  const key = 'vagabond-cloud-hero:' + owner + ':' + id
  const session = ownerSession()
  await context.addInitScript(({ session, key, localDraft }) => {
    localStorage.setItem('sb-hero-conflict-auth-token', JSON.stringify(session))
    localStorage.setItem(key, JSON.stringify(localDraft))
  }, { session, key, localDraft })

  const requests: string[] = []
  let newHero: HeroRecord | undefined
  await context.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    const method = request.method()
    if (path === '/api/v1/auth/config') return route.fulfill({ json: {
      enabled: true, url: identity, publishableKey: 'sb_publishable_fake', provider: 'github',
    } })
    if (request.headers().authorization !== 'Bearer ' + session.access_token) return route.fulfill({ status: 401, json: {} })
    if (method !== 'GET') requests.push(method + ' ' + path)
    if (path === '/api/v1/heroes' && method === 'POST') {
      const { estado } = request.postDataJSON() as { estado: HeroRecord['estado'] }
      newHero = { ...cloudHero, id: '00000000-0000-4000-8000-000000000012', name: estado.name, revision: 1, estado }
      return route.fulfill({ status: 201, json: newHero })
    }
    if (path === '/api/v1/heroes' && method === 'GET') {
      const items = newHero ? [cloudHero, newHero] : [cloudHero]
      return route.fulfill({ json: { items, total: items.length, limit: 20, offset: 0 } })
    }
    if (path === '/api/v1/heroes/' + id && method === 'GET') return route.fulfill({ json: cloudHero })
    return route.fulfill({ status: 409, json: { error: { code: 'CONFLICT' } } })
  })

  await page.clock.install()
  await page.goto('/#ficha')
  const openLibrary = () => page.getByRole('button', { name: 'Biblioteca na nuvem' }).click()
  const library = page.getByRole('dialog', { name: /Biblioteca de heróis/i })
  const openOriginal = async () => {
    await openLibrary()
    const original = library.getByRole('listitem').filter({ hasText: cloudName })
    await original.getByRole('button', { name: 'Abrir', exact: true }).click()
    await expect(page.getByRole('heading', { name: draftName, exact: true })).toBeVisible()
  }
  await openOriginal()
  await expect(page.getByRole('status').filter({ hasText: 'rascunho local aberto' })).toBeVisible()
  await page.getByRole('button', { name: 'Ajustar Pontos de Vida', exact: true }).click()
  const hp = page.getByRole('dialog', { name: /^Pontos de Vida$/i })
  await hp.getByRole('button', { name: 'Diminuir · Valor', exact: true }).click()
  await hp.getByRole('button', { name: 'Fechar', exact: true }).click()
  await page.clock.runFor(1800)
  expect(requests).toEqual([])

  const download = await downloadCharacter(page)
  const exported = readCharacterBackup(await readFile(await download.path(), 'utf8'))
  expect(exported).toMatchObject({ backup: { state: { name: draftName, tracking: { hp: 2 } } } })
  const readDraft = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), key)
  expect(await readDraft()).toMatchObject({ revision: 1, state: { tracking: { hp: 2 } } })

  await openLibrary()
  await library.getByRole('button', { name: 'Salvar como nova ficha', exact: true }).click()
  await expect.poll(() => newHero?.estado).toMatchObject({ name: draftName, tracking: { hp: 2 } })
  await expect(library.getByRole('status').filter({ hasText: 'Ficha salva na nuvem.' })).toBeVisible()
  await library.getByRole('button', { name: 'Fechar', exact: true }).click()
  expect(requests).toEqual(['POST /api/v1/heroes'])
  expect(await readDraft()).toMatchObject({ revision: 1 })

  await openOriginal()
  await openLibrary()
  page.once('dialog', (dialog) => dialog.dismiss())
  await library.getByRole('button', { name: 'Reabrir versão da nuvem', exact: true }).click()
  await expect(library).toBeVisible()
  expect(await readDraft()).toMatchObject({ revision: 1 })
  page.once('dialog', (dialog) => dialog.accept())
  await library.getByRole('button', { name: 'Reabrir versão da nuvem', exact: true }).click()
  await expect(page.getByRole('heading', { name: cloudName, exact: true })).toBeVisible()
  expect(await readDraft()).toBeNull()
  expect(requests).toEqual(['POST /api/v1/heroes'])
})

const campaignDraftRecovery = (scenario: 'conflict' | 'map outage') => test(`recovers a campaign draft during a ${scenario}`, async ({ context, page, baseURL }) => {
  const conflict = scenario === 'conflict'
  const session = ownerSession()
  const identity = 'https://campaign-conflict.supabase.co'
  const path = '/api/v1/campaigns/' + campaignId
  const mapUrl = new URL('/campaign-conflict-map.png', baseURL!).href
  const fixture = presentationFixture()
  const underlay = fixture.encounter.underlay!
  const source = underlay.src
  const mapId = createHash('sha256').update(source).digest('hex')
  const png = Buffer.from(source.split(',')[1], 'base64')
  const localNotes = 'Anotação ainda no rascunho local'
  const remoteNotes = 'Anotações da nova versão'
  const makeTable = (notes: string, name: string) => {
    const table = initialGmTable()
    table.mapLibrary = [{ id: mapId, name, src: source }]
    table.sessions[0].notes = notes
    table.sessions[0].encounters[0].underlay = { ...underlay, assetId: mapId }
    return table
  }
  const draft = { revision: conflict ? 1 : 2, table: makeTable(localNotes, 'Mapa local') }
  let desk = splitCloudDesk(makeTable(remoteNotes, 'Mapa remoto'))
  const campaign: CampaignSummary = {
    id: campaignId, name: 'Ruínas isoladas', description: '', role: 'owner', revision: 2, deletedAt: null,
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  }

  let signedImageRequests = 0
  let denied = !conflict
  let mapAvailable = false
  let pauseMap = false
  let releaseMap: (() => void) | undefined
  const writes: string[] = []
  await context.addInitScript((fixture) => localStorage.setItem('sb-campaign-conflict-auth-token', JSON.stringify(fixture)), session)
  await context.route(mapUrl, (route) => mapAvailable
    ? route.fulfill({ contentType: 'image/png', body: png })
    : route.fulfill({ status: 503, body: '' }))
  await context.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.pathname === '/api/v1/auth/config') return route.fulfill({ json: {
      enabled: true, url: identity, publishableKey: 'sb_publishable_fake', provider: 'github',
    } })
    if (request.headers().authorization !== 'Bearer ' + session.access_token) return route.fulfill({ status: 401, json: {} })
    if (request.method() !== 'GET') writes.push(request.method() + ' ' + url.pathname)
    if (url.pathname === '/api/v1/campaigns') return route.fulfill({ json: { items: [campaign], total: 1, limit: 20, offset: 0 } })
    if (url.pathname === path && request.method() === 'PATCH' && !conflict) {
      const requestBody = request.postDataJSON()
      expect(requestBody.revision).toBe(campaign.revision)
      desk = patchCloudDesk(desk, requestBody.desk)
      campaign.revision += 1
      return route.fulfill({ json: campaign })
    }
    if (url.pathname === path + '/desk') return route.fulfill({ json: { campaign, desk } satisfies CampaignDesk })
    if (url.pathname === path + '/assets') {
      signedImageRequests += 1
      expect(url.searchParams.get('urls')).toBe(mapId)
      if (denied) return route.fulfill({ status: 403, json: {} })
      if (conflict && !mapAvailable) return route.fulfill({ status: 503, json: {} })
      if (pauseMap) await new Promise<void>((resolve) => { releaseMap = resolve })
      return route.fulfill({ json: { items: [{ id: mapId, url: mapUrl, mimeType: 'image/png' }] } })
    }
    return route.fulfill({ status: 404, json: {} })
  })

  const openCampaign = async () => {
    await page.getByRole('button', { name: 'Campanhas na nuvem' }).click()
    await page.getByRole('button', { name: 'Abrir mesa', exact: true }).click()
  }
  const reopen = async () => {
    if (conflict) page.once('dialog', (dialog) => dialog.accept())
    await page.getByRole('button', { name: conflict ? 'Reabrir versão da nuvem' : 'Retomar sincronização', exact: true }).click()
  }
  const notes = page.getByLabel('Anotações da sessão')
  await page.goto('/#gm')
  await page.evaluate(({ owner, campaignId, draft }) => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('vagabond-cloud-campaign-drafts', 1)
    request.onerror = () => reject(request.error)
    request.onupgradeneeded = () => request.result.createObjectStore('drafts')
    request.onsuccess = () => {
      const store = request.result
      const transaction = store.transaction('drafts', 'readwrite')
      transaction.objectStore('drafts').put(draft, [owner, campaignId])
      transaction.onabort = () => { store.close(); reject(transaction.error) }
      transaction.oncomplete = () => { store.close(); resolve() }
    }
  }), { owner, campaignId, draft })

  await openCampaign()
  if (!conflict) {
    await expect(page.getByRole('alert')).toHaveText('Não foi possível carregar ou salvar a campanha. Tente novamente.')
    await expect(notes).toHaveValue('')
    denied = false
    await page.getByRole('button', { name: 'Abrir mesa', exact: true }).click()
  }
  await expect(notes).toHaveValue(localNotes)
  await expect(page.getByText(conflict ? 'Conflito de versões.' : 'Os mapas da nuvem estão indisponíveis.', { exact: false })).toBeVisible()
  const initialImageRequests = conflict ? 0 : 2
  expect(signedImageRequests).toBe(initialImageRequests)
  const [backup] = await Promise.all([
    page.waitForEvent('download'), page.getByRole('button', { name: 'Backup da mesa', exact: true }).click(),
  ])
  expect(readGmBackup(await readFile(await backup.path(), 'utf8'))).toMatchObject({
    mapLibrary: [{ id: mapId, src: source }],
    sessions: [{ notes: localNotes, encounters: [{ underlay: { assetId: mapId, src: source } }] }],
  })

  await reopen()
  await expect(page.getByText(conflict ? 'A campanha não pôde ser reaberta.' : 'A sincronização não pôde ser retomada.', { exact: true })).toBeVisible()
  await expect(notes).toHaveValue(localNotes)
  expect(signedImageRequests).toBe(initialImageRequests + 1)

  mapAvailable = true
  pauseMap = true
  const newNotes = 'Alteração feita durante a reabertura'
  try {
    await reopen()
    await expect.poll(() => Boolean(releaseMap)).toBe(true)
    await notes.fill(newNotes)
  } finally { releaseMap?.() }
  await expect(page.getByText('A mesa mudou durante a reabertura. Seu rascunho foi mantido.', { exact: true })).toBeVisible()
  await expect(notes).toHaveValue(newNotes)
  expect(writes).toEqual([])

  pauseMap = false
  await reopen()
  const finalNotes = conflict ? remoteNotes : newNotes
  await expect(notes).toHaveValue(finalNotes)
  await expect(page.locator('.gm-grid img.gm-map-underlay')).toBeVisible()
  await expect(page.getByRole('status').filter({ hasText: 'Campanha salva na nuvem.' })).toBeVisible()
  await openCampaign()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(notes).toHaveValue(finalNotes)
  expect(signedImageRequests).toBe(initialImageRequests + 4)
  expect(writes).toEqual(conflict ? [] : ['PATCH ' + path])
})

campaignDraftRecovery('conflict')
campaignDraftRecovery('map outage')

test('opens a saved hero, notes and a private map in a second browser, preserving their local counterparts', async ({ browser, baseURL }) => {
  test.setTimeout(60_000)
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
  const session = ownerSession()
  const token = session.access_token
  const storage = 'https://preview.supabase.co'
  const cors = {
    'access-control-allow-origin': new URL(baseURL!).origin,
    'access-control-allow-headers': 'apikey, authorization, content-type, x-client-info, x-upsert',
    'access-control-allow-methods': 'GET, PUT, OPTIONS',
  }
  const assets = new Map<string, { asset: CampaignImage; bucket: string; token: string; data?: Buffer }>()
  const imageBase = '/campaigns/' + campaignId + '/assets'
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGM4tX3KfwAHeQMVXn++dwAAAABJRU5ErkJggg==', 'base64')
  let quota = true
  const restoredNote = 'Relógio recuperado pelo backup.'
  let releaseRestore: (() => void) | undefined

  for (const context of contexts) {
    await context.addInitScript((fixture) => {
      if (!localStorage.getItem('sb-preview-auth-token')) localStorage.setItem('sb-preview-auth-token', JSON.stringify(fixture))
    }, session)
    await context.route(storage + '/storage/v1/object/**', async (route) => {
      const request = route.request()
      if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
      const url = new URL(request.url())
      const asset = assets.get(url.pathname.split('/').at(-1) ?? '')
      if (!asset || url.searchParams.get('token') !== asset.token) return route.fulfill({ status: 404, headers: cors })
      if (request.method() === 'PUT') {
        expect(url.pathname).toBe('/storage/v1/object/upload/sign/' + asset.bucket + '/' + campaignId + '/' + asset.asset.id)
        const multipart = new Response(request.postDataBuffer(), { headers: { 'Content-Type': request.headers()['content-type'] } })
        const file = (await multipart.formData()).get('')
        expect(file).toBeInstanceOf(Blob)
        asset.data = Buffer.from(await (file as Blob).arrayBuffer())
        expect(asset.data.length).toBe(asset.asset.bytes)
        return route.fulfill({ headers: cors, json: { Key: asset.bucket + '/' + campaignId + '/' + asset.asset.id } })
      }
      if (asset.asset.status !== 'ready') return route.fulfill({ status: 404, headers: cors })
      return route.fulfill({ headers: cors, contentType: asset.asset.mimeType, body: asset.data })
    })
    await context.route('**/api/v1/**', async (route) => {
      const request = route.request()
      const url = new URL(request.url())
      const path = url.pathname.replace('/api/v1', '')
      if (path === '/auth/config') return route.fulfill({ json: {
        enabled: true, url: storage, publishableKey: 'sb_publishable_fake', provider: 'github',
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
      if (path === imageBase && request.method() === 'POST') {
        const body = request.postDataJSON()
        if (quota) return route.fulfill({ status: 409, json: { error: { code: 'CONFLICT', message: 'Map storage quota',
          details: { reason: campaignImageQuotaReason } } } })
        if (body.originalOf) expect(assets.get(body.originalOf)?.asset.status).toBe('ready')
        const asset = { ...body, status: 'pending', width: null, height: null } as CampaignImage
        const ticket = crypto.randomUUID()
        assets.set(asset.id, { asset, bucket: asset.originalOf ? campaignOriginalBucket : campaignImageBucket, token: ticket })
        return route.fulfill({ status: 201, json: { asset, upload: { path: campaignId + '/' + asset.id, token: ticket } } })
      }
      if (path.startsWith(imageBase + '/') && path.endsWith('/complete')) {
        const entry = assets.get(path.split('/').at(-2)!)!
        expect(entry.data).toBeDefined()
        entry.asset.status = 'ready'
        return route.fulfill({ json: entry.asset })
      }
      if (path === imageBase && url.searchParams.has('urls')) {
        const ids = url.searchParams.get('urls')!.split(',')
        return route.fulfill({ json: { items: ids.map((id) => {
          const entry = assets.get(id)!
          expect(entry.asset.status).toBe('ready')
          return { ...entry.asset, url: storage + '/storage/v1/object/sign/' + entry.bucket + '/' + campaignId + '/' + id + '?token=' + entry.token }
        }) } })
      }
      if (path === '/campaigns/' + campaignId && request.method() === 'PATCH') {
        const input = request.postDataJSON()
        expect(JSON.stringify(input.desk)).not.toContain('data:image')
        if (input.revision !== campaign.revision) return route.fulfill({ status: 409, json: { error: { code: 'CONFLICT' } } })
        const next = patchCloudDesk(desk, input.desk)
        expect(next).toBeDefined()
        if (next?.sessions[0].notes === restoredNote) await new Promise<void>((resolve) => { releaseRestore = resolve })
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
        await page.getByRole('button', { name: 'Imagem de fundo', exact: true }).click()
        const dialog = page.getByRole('dialog', { name: /^Imagem de fundo$/i })
        await dialog.getByLabel('Arquivo de imagem do mapa').setInputFiles({ name: 'Cisterna.png', mimeType: 'image/png', buffer: png })
        await expect(dialog.locator('.gm-map-underlay')).toBeVisible()
        const apply = dialog.getByRole('button', { name: 'Aplicar imagem', exact: true })
        await apply.click()
        await expect(dialog.getByRole('alert')).toContainText('Campanhas › Imagens')
        expect(desk.head.mapLibrary).toBeUndefined()
        expect(assets.size).toBe(0)
        quota = false
        await apply.click()
        await expect(dialog).toHaveCount(0)
        await expect.poll(() => desk.head.mapLibrary?.length).toBe(1)
        const original = [...assets.values()].find(({ asset }) => asset.originalOf)
        expect(original?.asset.originalOf).toBe(desk.head.mapLibrary?.[0].id)
        expect(original?.data).toEqual(png)

        const [download] = await Promise.all([
          page.waitForEvent('download'), page.getByRole('button', { name: 'Backup da mesa', exact: true }).click(),
        ])
        const backup = JSON.parse(await readFile(await download.path(), 'utf8'))
        backup.table.sessions[0].notes = restoredNote
        await page.getByRole('button', { name: 'Importar mesa', exact: true }).click()
        const restoreDialog = page.getByRole('dialog', { name: /^Importar mesa$/i })
        await restoreDialog.getByLabel('Arquivo JSON da mesa').setInputFiles({
          name: 'mesa.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)),
        })
        await restoreDialog.getByRole('button', { name: 'Substituir mesa', exact: true }).click()
        await expect.poll(() => Boolean(releaseRestore)).toBe(true)
        await expect(page.getByRole('status').filter({ hasText: 'Alterações pendentes na nuvem.' })).toBeVisible()
        await expect(page.getByText('Mesa importada.', { exact: true })).toHaveCount(0)
        expect(desk.sessions[0].notes).toBe('Relógio revisado por Vera.')
        releaseRestore?.()
        await expect(page.getByRole('status').filter({ hasText: 'Campanha salva na nuvem.' })).toBeVisible()
        expect(desk.sessions[0].notes).toBe(restoredNote)
        expect(assets.size).toBe(2)
      } else {
        await expect(page.locator('#gm textarea').first()).toHaveValue(restoredNote)
        await expect(page.locator('.gm-grid img.gm-map-underlay')).toBeVisible()
      }
      const guest = await page.evaluate(() => localStorage.getItem('vagabond-gm-table'))
      expect(guest ?? '').not.toContain(restoredNote)
    }
  } finally {
    releaseRestore?.()
    await Promise.all(contexts.map((context) => context.close()))
  }
})
