import { selectChoice } from './selection'
import { createHash, randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
import { expect, test } from '@playwright/test'
import pg from 'pg'
import type { BrowserContext, Page } from '@playwright/test'
import { campaignImageBucket } from '@vagabond/contracts/assets'
import type { CampaignImage, ImageTicket } from '@vagabond/contracts/assets'
import type { CampaignDesk, CampaignSummary } from '@vagabond/contracts/campaigns'
import type { HeroRecord } from '@vagabond/contracts/heroes'
import { restoreCloudDesk, splitCloudDesk } from '@vagabond/domain/gm-cloud'
import { initialGmPresentationSettings, projectGmScene } from '@vagabond/domain/gm-presentation'
import { currentGmEncounter, currentGmSession, gmBackup, readGmBackup } from '@vagabond/domain/gm-table'
import { handleRequest } from '@vagabond/server/router'
import { postgresPoolConfig } from '@vagabond/server/postgres'
import { migrateGmImages } from '../../apps/web/src/storage/gm-map-library'
import { initializeCampaignDatabase, isolatedCampaignEnvironment as environment, isolatedCampaignStorage, queryCampaignDatabase, startIsolatedIdentity } from '../fixtures/isolated-campaign'
import { presentationFixture } from '../fixtures/gm-presentation'
import { serveVercelArtifact } from '../fixtures/vercel-artifact'
import example from '../fixtures/example-hazel.json' with { type: 'json' }
import { openLogin } from './account-navigation'
import { closeSessionTools, openSessionTool } from './gm-workspace-navigation'

const isolatedUserIds = {
  owner: '00000000-0000-4000-8000-000000000001',
  gm: '00000000-0000-4000-8000-000000000002',
  player: '00000000-0000-4000-8000-000000000003',
}
type Role = keyof typeof isolatedUserIds

const unchangedDigest = (value: unknown) => createHash('sha256').update(JSON.stringify(value, (_key, node) =>
  node && typeof node === 'object' && !Array.isArray(node)
    ? Object.fromEntries(Object.keys(node).sort().map((key) => [key, node[key]])) : node)).digest('hex')

function readSignedObject(address: string) {
  const url = new URL(address)
  url.searchParams.set('cacheNonce', randomUUID())
  return fetch(url, { cache: 'no-store', redirect: 'error' })
}

async function campaignArchives(requireReal: boolean): Promise<Buffer[]> {
  const paths = JSON.parse(process.env.VAGABOND_REHEARSAL_ARCHIVES ?? '[]') as string[]
  if (requireReal && (!Array.isArray(paths) || new Set(paths).size < 2)) {
    throw new Error('Provide at least two distinct checkpoints from the real campaign.')
  }
  if (paths.length) return Promise.all(paths.map((path) => readFile(path)))
  const fixture = presentationFixture()
  const historical = gmBackup(fixture.table)
  const { table } = await migrateGmImages(fixture.table, () => 'Mapa de teste')
  const mixed = JSON.parse(gmBackup(table))
  // Some portable archives have a library and also include inline maps from earlier sessions.
  mixed.table.sessions[0].encounters[0].underlay = fixture.encounter.underlay
  mixed.table.sessions[0].notes = 'Restauração de um arquivo misto'
  return [Buffer.from(historical), Buffer.from(JSON.stringify(mixed))]
}

async function openLibrary(page: Page) {
  await page.goto('/#gm')
  const library = page.getByRole('dialog', { name: 'Campanhas', exact: true })
  if (!await library.isVisible()) await page.getByRole('button', { name: 'Campanhas na nuvem' }).click()
  return library
}

async function restoreFromBrowser(page: Page, archive: Buffer, campaign: string) {
  await page.getByRole('button', { name: 'Importar mesa', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: /^Importar mesa$/i })
  await dialog.getByLabel('Arquivo JSON da mesa').setInputFiles({ name: 'mesa.json', mimeType: 'application/json', buffer: archive })
  const saved = page.waitForResponse((response) => {
    const path = new URL(response.url()).pathname
    const method = response.request().method()
    const deskPath = '/api/v1/campaigns/' + campaign
    return (path === deskPath && method === 'PATCH') || (path.startsWith(deskPath + '/desk/uploads/') && method === 'POST')
  }, { timeout: 90_000 })
  await dialog.getByRole('button', { name: 'Substituir mesa', exact: true }).click()
  const reply = await saved
  expect(reply.status(), reply.status() === 200 ? undefined : await reply.text()).toBe(200)
  await expect(page.getByRole('status').filter({ hasText: 'Campanha salva na nuvem.' })).toBeVisible({ timeout: 60_000 })
}

test('rehearses a legacy campaign restore through the browser, API, database and private image storage', async ({ browser, baseURL }) => {
  const hostedUrl = process.env.VAGABOND_REHEARSAL_URL
  const artifactPath = process.env.VAGABOND_VERCEL_ARTIFACT
  test.setTimeout(hostedUrl ? 360_000 : 120_000)
  if (hostedUrl && artifactPath) throw new Error('Choose a single rehearsal target.')
  const invitations = hostedUrl ? JSON.parse(process.env.VAGABOND_REHEARSAL_INVITES ?? '{}') as Partial<Record<Role, string>> : undefined
  const previewAccess = process.env.VAGABOND_PREVIEW_TEST_ACCESS
  const hostedDatabaseUrl = process.env.DATABASE_URL
  let app = new URL(hostedUrl ?? baseURL!)
  if (hostedUrl && (app.protocol !== 'https:' || !app.hostname.endsWith('.vercel.app') || app.username || app.password ||
    !previewAccess || !hostedDatabaseUrl || new Set(Object.values(invitations ?? {})).size !== 3 || !Object.keys(isolatedUserIds).every((role) =>
      /^[a-zA-Z0-9_-]{43}$/.test(invitations?.[role as Role] ?? '')) || !process.env.VAGABOND_REHEARSAL_ARCHIVES)) {
    throw new Error('Provide a protected Vercel Preview URL, three distinct invitation codes and the real campaign archive paths.')
  }
  const userIds = { ...isolatedUserIds }
  let artifact: Awaited<ReturnType<typeof serveVercelArtifact>> | undefined
  const previewEnvironment: Record<string, string> = {
    VERCEL_ENV: 'preview', SUPABASE_URL: '', DATABASE_URL: '',
    SUPABASE_PREVIEW_URL: environment.SUPABASE_URL,
    SUPABASE_PREVIEW_SECRET_KEY: environment.SUPABASE_SECRET_KEY,
    DATABASE_PREVIEW_URL: '', BETTER_AUTH_PREVIEW_URL: '', BETTER_AUTH_PREVIEW_SECRET: '',
  }
  const previousEnvironment = Object.entries(previewEnvironment).map(([name]) => [name, process.env[name]] as const)
  const db = hostedUrl ? undefined : new PGlite()
  const managedDb = hostedUrl ? new pg.Pool({ ...postgresPoolConfig(hostedDatabaseUrl!), max: 1, connectionTimeoutMillis: 5_000 }) : undefined
  const storage = hostedUrl ? undefined : isolatedCampaignStorage()
  let identity: Awaited<ReturnType<typeof startIsolatedIdentity>> | undefined
  const contexts: BrowserContext[] = []
  const hostedPages = new Map<Role, Page>()
  const credentialsByRole = new Map<Role, { username: string; password: string }>()
  const backupTimings: { bytes: number; ms: number }[] = []
  const storageTimings: { method: string; ms: number }[] = []
  let originalBytes = 0
  let portableBackupBytes = 0
  const timings: { processing: number; total: number }[] = []
  const originalFetch = globalThis.fetch
  // PGlite exposes a single PostgreSQL session to the SQL fixture and socket clients.
  let pendingApi = Promise.resolve()
  const dispatchApi = async (execute: () => Promise<Response>) => {
    const previous = pendingApi
    let release!: () => void
    pendingApi = new Promise((resolve) => { release = resolve })
    await previous
    try { return await execute() } finally { release() }
  }
  const call = async (role: Role, path: string, method = 'GET', body?: unknown, requestId = randomUUID()) => {
    const cookies = hostedUrl ? await hostedPages.get(role)!.context().cookies(app.origin) : undefined
    const cookie = cookies ? cookies.filter(({ name }) => name.endsWith('vagabond.session_token'))
      .map(({ name, value }) => name + '=' + value).join('; ') : identity!.cookies.get(userIds[role])!
    const request = new Request(app.origin + '/api/v1' + path, {
      method, redirect: 'error',
      headers: { Cookie: cookie, Origin: app.origin, 'Content-Type': 'application/json', 'Idempotency-Key': requestId,
        ...(hostedUrl ? { 'x-vercel-protection-bypass': previewAccess! } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    return artifact || hostedUrl ? fetch(request) : dispatchApi(() => handleRequest(request, identity!.environment))
  }

  async function pageFor(role: Role) {
    const context = await browser.newContext({ baseURL: app.origin, acceptDownloads: true, serviceWorkers: 'block' })
    contexts.push(context)
    if (hostedUrl) {
      context.on('requestfinished', (request) => {
        const address = new URL(request.url())
        if (address.hostname.endsWith('.supabase.co') && address.pathname.startsWith('/storage/v1/object/')) {
          storageTimings.push({ method: request.method(), ms: Math.round(request.timing().responseEnd) })
        }
      })
      await context.route(app.origin + '/**', (route) => route.continue({
        headers: { ...route.request().headers(), 'x-vercel-protection-bypass': previewAccess! },
      }))
      const page = await context.newPage()
      await page.goto('/#ficha')
      const library = await openLogin(page)
      await library.getByRole('button', { name: 'Usar convite' }).click()
      const username = 'vagabond_' + role + '_' + randomUUID().slice(0, 8)
      const password = randomUUID() + 'Aa1!'
      await library.getByLabel('Usuário').fill(username)
      await library.getByLabel('Código de convite').fill(invitations![role]!)
      await library.getByLabel('Nova senha').fill(password)
      await library.getByRole('button', { name: 'Criar conta', exact: true }).click()
      await expect(page.getByRole('button', { name: 'Sair da conta', exact: true })).toBeVisible()
      const cookie = (await context.cookies(app.origin)).find(({ name }) => name === '__Secure-vagabond.session_token')
      expect(cookie?.httpOnly).toBe(true)
      expect(cookie?.secure).toBe(true)
      expect(cookie?.sameSite).toBe('Lax')
      hostedPages.set(role, page)
      const session = await call(role, '/auth/get-session')
      expect(session.status).toBe(200)
      const { user } = await session.json() as { user?: { id: string; username: string } }
      expect(user?.username).toBe(username)
      userIds[role] = user!.id
      if (role !== 'player') {
        await managedDb!.query('insert into private.hero_directory_admins values ($1)', [user!.id])
        await managedDb!.query('insert into private.gm_accounts values ($1)', [user!.id])
      }
      credentialsByRole.set(role, { username, password })
      return page
    }
    if (!artifact || role !== 'owner') {
      const cookie = identity!.cookies.get(userIds[role])!
      const separator = cookie.indexOf('=')
      await context.addCookies([{ name: cookie.slice(0, separator), value: cookie.slice(separator + 1), url: app.origin, httpOnly: true }])
    }
    if (!artifact) {
      await context.route(app.origin + '/api/v1/**', async (route) => {
        const started = performance.now()
        const request = route.request()
        const input = new Request(request.url(), {
          method: request.method(), headers: await request.allHeaders(), body: request.postDataBuffer(),
        })
        let processing = 0
        const response = await dispatchApi(async () => {
          const start = performance.now()
          const result = await handleRequest(input, identity!.environment)
          processing = performance.now() - start
          return result
        })
        await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: Buffer.from(await response.arrayBuffer()) })
        timings.push({ processing, total: performance.now() - started })
      })
    }
    const cors = {
      'access-control-allow-origin': app.origin,
      'access-control-allow-headers': 'apikey, authorization, content-type, x-client-info, x-upsert',
      'access-control-allow-methods': 'GET, PUT, OPTIONS',
    }
    await context.route(environment.SUPABASE_URL + '/storage/v1/object/**', async (route) => {
      const request = route.request()
      if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
      const response = await storage!.handle(new Request(request.url(), {
        method: request.method(), headers: request.headers(), body: request.postDataBuffer(),
      }))
      await route.fulfill({ status: response.status, headers: { ...Object.fromEntries(response.headers), ...cors }, body: Buffer.from(await response.arrayBuffer()) })
    })
    return context.newPage()
  }

  try {
    const archives = await campaignArchives(Boolean(hostedUrl))
    if (hostedUrl) {
      const response = await fetch(app.origin + '/api/v1/auth/config', {
        headers: { 'x-vercel-protection-bypass': previewAccess! }, redirect: 'error',
      })
      expect(response.status).toBe(200)
      expect(await response.json()).toEqual({ enabled: true })
    }
    if (db && storage) {
      await initializeCampaignDatabase(db, Object.values(userIds))
      globalThis.fetch = async (input, init) => {
        const url = new URL(input instanceof Request ? input.url : input)
        if (url.origin !== environment.SUPABASE_URL) return originalFetch(input, init)
        const request = new Request(input, init)
        return url.pathname.startsWith('/storage/v1/object/') ? storage.handle(request) : queryCampaignDatabase(db, request)
      }
      if (artifactPath) {
        artifact = await serveVercelArtifact(artifactPath, dispatchApi)
        app = new URL(artifact.origin)
      }
      identity = await startIsolatedIdentity(db, Object.values(userIds), app.origin)
      await db.query('insert into private.hero_directory_admins values ($1), ($2)', [userIds.owner, userIds.gm])
      await db.query('insert into private.gm_accounts values ($1), ($2)', [userIds.owner, userIds.gm])
      if (artifactPath) {
        previewEnvironment.DATABASE_PREVIEW_URL = identity.environment.DATABASE_URL
        previewEnvironment.BETTER_AUTH_PREVIEW_URL = identity.environment.BETTER_AUTH_URL
        previewEnvironment.BETTER_AUTH_PREVIEW_SECRET = identity.environment.BETTER_AUTH_SECRET
        Object.assign(process.env, previewEnvironment)
      }
    }

    const ownerPage = await pageFor('owner')
    const hostedGm = hostedUrl ? await pageFor('gm') : undefined
    const hostedPlayer = hostedUrl ? await pageFor('player') : undefined
    if (artifact) {
      const credentials = identity!.credentials.get(userIds.owner)!
      await ownerPage.goto('/#ficha')
      const login = await openLogin(ownerPage)
      await login.getByLabel('Usuário').fill(credentials.username)
      await login.getByLabel('Senha', { exact: true }).fill(credentials.password)
      await login.getByRole('button', { name: 'Entrar', exact: true }).click()
      await expect(ownerPage.getByRole('button', { name: 'Sair da conta', exact: true })).toBeVisible()
      expect(await ownerPage.context().cookies()).toEqual(expect.arrayContaining([
        expect.objectContaining({ name: 'vagabond.session_token', httpOnly: true, sameSite: 'Lax' }),
      ]))
    }
    const library = await openLibrary(ownerPage)
    const campaignName = hostedUrl ? 'Wet Dreams · Ensaio ' + randomUUID().slice(0, 8) : 'Campanha de verificação'
    await library.getByLabel('Nome da campanha').fill(campaignName)
    await library.getByRole('button', { name: 'Criar campanha', exact: true }).click()
    await expect(ownerPage.locator('#gm').getByText(campaignName, { exact: true })).toBeVisible()
    const catalog = await (await call('owner', '/campaigns')).json() as { items: CampaignSummary[] }
    const campaign = catalog.items.find(({ name }) => name === campaignName)!.id
    const path = '/campaigns/' + campaign
    expect((await call('gm', path + '/desk')).status).toBe(404)
    for (const role of hostedUrl ? ['gm'] as const : ['gm', 'player'] as const) {
      expect((await call('owner', path + '/members', 'POST', { userId: userIds[role], role })).status).toBe(200)
    }
    if (hostedUrl) {
      const ownerLibrary = await openLibrary(ownerPage)
      const row = ownerLibrary.getByRole('listitem').filter({ hasText: campaignName })
      await row.getByRole('button', { name: 'Participantes', exact: true }).click()
      const username = credentialsByRole.get('player')!.username
      await row.getByLabel('Usuário ou ID da conta').fill(username)
      await row.getByRole('button', { name: 'Adicionar conta', exact: true }).click()
      await expect(row.getByText(username, { exact: true })).toBeVisible()
      expect((await call('player', path + '/members')).status).toBe(403)
      await ownerLibrary.getByRole('button', { name: 'Fechar', exact: true }).click()
    }
    const playerHero = await call('player', '/heroes/import', 'POST', example)
    expect(playerHero.status, playerHero.status === 201 ? undefined : await playerHero.text()).toBe(201)
    const hero = await playerHero.json() as HeroRecord
    const newHero = await call('gm', '/heroes', 'POST', { estado: { ...hero.estado, name: 'Ficha de ensaio' } })
    expect(newHero.status).toBe(201)
    const newHeroRecord = await newHero.json() as HeroRecord
    const newHeroId = newHeroRecord.id
    expect(await (await call('gm', '/heroes/' + newHeroId)).json()).toMatchObject({ name: 'Ficha de ensaio', level: 1 })
    expect((await call('player', '/heroes/' + newHeroId)).status).toBe(404)
    expect((await call('gm', '/heroes/' + hero.id)).status).toBe(404)
    const revisions = await Promise.all(['Ficha de ensaio A', 'Ficha de ensaio B'].map((name) =>
      call('gm', '/heroes/' + newHeroId, 'PATCH', { revision: newHeroRecord.revision, estado: { ...newHeroRecord.estado, name } }),
    ))
    expect(revisions.map(({ status }) => status).sort()).toEqual([200, 409])
    const winner = await revisions.find(({ ok }) => ok)!.json() as HeroRecord
    expect((await (await call('gm', '/heroes/' + newHeroId)).json() as HeroRecord).name).toBe(winner.name)
    expect((await call('player', path + '/heroes', 'POST', { heroId: hero.id })).status).toBe(200)
    expect(await (await call('gm', path + '/heroes')).json()).toMatchObject([{ id: hero.id, hp: expect.any(Number) }])
    const playerSummary = await (await call('player', path + '/heroes')).json()
    expect(playerSummary).toMatchObject([{ id: hero.id }])
    expect(playerSummary[0]).not.toHaveProperty('hp')
    expect((await call('player', path + '/desk')).status).toBe(404)
    const advance = await call('player', '/heroes/' + hero.id + '/level-up', 'POST',
      { revision: hero.revision, level: 2, method: 'manual', choices: { stat: 'might' } })
    expect(advance.status, advance.status === 200 ? undefined : await advance.text()).toBe(200)

    const temporaryImage = presentationFixture().encounter.underlay!.src
    const mimeType = 'image/png'
    const imageBytes = Buffer.from(temporaryImage.split(',')[1]!, 'base64')
    const temporaryId = createHash('sha256').update(temporaryImage).digest('hex')
    const assetPath = path + '/assets'
    const reserved = await call('gm', assetPath, 'POST', { id: temporaryId, filename: 'mapa-temporario.png', mimeType, bytes: imageBytes.length })
    expect(reserved.status).toBe(201)
    const ticket = await reserved.json() as ImageTicket
    const form = new FormData()
    form.append('cacheControl', '0')
    form.append('', new Blob([new Uint8Array(imageBytes)], { type: mimeType }))
    const upload = await fetch(ticket.upload!.url, {
      method: 'PUT', body: form, headers: { 'x-upsert': 'false' }, redirect: 'error',
    })
    expect(upload.ok).toBe(true)
    expect((await call('gm', assetPath + '/' + temporaryId + '/complete', 'POST')).status).toBe(200)
    const temporaryLink = await call('gm', assetPath + '?urls=' + temporaryId)
    expect(temporaryLink.status).toBe(200)
    const { items: [signedTemporary] } = await temporaryLink.json() as { items: Array<{ url: string }> }
    expect((await readSignedObject(signedTemporary!.url)).status).toBe(200)
    expect((await call('player', assetPath + '/' + temporaryId, 'DELETE')).status).toBe(404)
    expect((await call('owner', assetPath + '/' + temporaryId, 'DELETE')).status).toBe(409)
    // Age just the expendable test reservation. The real upload ticket lasts two hours.
    const expireUpload = "update public.campaign_assets set upload_until = now() - interval '1 minute' where campaign_id = $1 and id = $2"
    if (managedDb) {
      expect((await managedDb.query(expireUpload, [campaign, temporaryId])).rowCount).toBe(1)
    } else await db!.query(expireUpload, [campaign, temporaryId])
    expect((await call('owner', assetPath + '/' + temporaryId, 'DELETE')).status).toBe(200)
    expect((await call('gm', assetPath + '?urls=' + temporaryId)).status).toBe(404)
    if (managedDb) {
      const deleted = await managedDb.query('select 1 from storage.objects where bucket_id = $1 and name = $2',
        [campaignImageBucket, campaign + '/' + temporaryId])
      expect(deleted.rowCount).toBe(0)
    }
    if (!managedDb) expect((await readSignedObject(signedTemporary!.url)).ok).toBe(false)

    const encounteredImages = new Set<string>()
    for (const archive of archives) {
      const legacy = readGmBackup(archive.toString('utf8'))
      expect(legacy).toBeDefined()
      const expected = (await migrateGmImages(legacy!, (index) => 'Mapa ' + index)).table
      for (const image of expected.mapLibrary ?? []) encounteredImages.add(image.id)
      const started = performance.now()
      await restoreFromBrowser(ownerPage, archive, campaign)
      if (hostedUrl) backupTimings.push({ bytes: archive.length, ms: Math.round(performance.now() - started) })
      const remote = await (await call('gm', path + '/desk')).json() as CampaignDesk
      expect(unchangedDigest(remote.desk)).toBe(unchangedDigest(splitCloudDesk(expected)))
      expect(JSON.stringify(remote.desk)).not.toContain('data:image')
      if (storage) expect(storage.objects.size).toBe(encounteredImages.size)
      const imageId = remote.desk.head.mapLibrary?.[0]?.id
      if (imageId) expect((await call('player', path + '/assets?urls=' + imageId)).status).toBe(404)
    }

    if (hostedUrl) {
      const portable = JSON.parse(archives.at(-1)!.toString('utf8'))
      const assetId = portable.table.mapLibrary[0].id as string
      const src = await ownerPage.evaluate(() => {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 1280
        const context = canvas.getContext('2d')!
        const image = context.createImageData(canvas.width, canvas.height)
        let value = 1234567
        for (let i = 0; i < image.data.length; i += 4) {
          value = (Math.imul(value, 1664525) + 1013904223) >>> 0
          image.data[i] = value >>> 24
          image.data[i + 1] = (value >>> 16) & 255
          image.data[i + 2] = (value >>> 8) & 255
          image.data[i + 3] = 255
        }
        context.putImageData(image, 0, 0)
        return canvas.toDataURL('image/png')
      })
      const binary = Buffer.from(src.split(',')[1]!, 'base64')
      originalBytes = binary.length
      expect(originalBytes).toBeGreaterThan(3 * 1024 * 1024)
      const id = createHash('sha256').update(assetId).update(binary).digest('hex')
      portable.originals = [{ id, assetId, name: 'Original-beta.png', src }]
      portable.table.sessions[0].notes = 'Backup de validação com imagem original.'
      const archive = Buffer.from(JSON.stringify(portable))
      portableBackupBytes = archive.length
      await restoreFromBrowser(ownerPage, archive, campaign)
      const download = ownerPage.waitForEvent('download')
      await ownerPage.getByRole('button', { name: 'Backup da mesa', exact: true }).click()
      const exported = JSON.parse(await readFile(await (await download).path(), 'utf8'))
      const restored = exported.originals?.find((item: { id: string }) => item.id === id)
      expect(restored?.assetId).toBe(assetId)
      expect(createHash('sha256').update(assetId).update(Buffer.from(restored.src.split(',')[1]!, 'base64')).digest('hex')).toBe(id)
    }

    const gmPage = hostedGm ?? await pageFor('gm')
    if (hostedGm) await gmPage.reload()
    const gmLibrary = await openLibrary(gmPage)
    await gmLibrary.getByRole('button', { name: 'Abrir mesa', exact: true }).click()
    await expect(gmPage.locator('#gm').getByText(campaignName, { exact: true })).toBeVisible()
    const final = await (await call('owner', path + '/desk')).json() as CampaignDesk
    const images = new Map<string, string>()
    const imageIds = final.desk.head.mapLibrary?.map(({ id }) => id) ?? []
    const signedImages = new Map<string, string>()
    if (hostedUrl && imageIds.length) {
      const response = await call('gm', path + '/assets?urls=' + imageIds.join(','))
      expect(response.status).toBe(200)
      const { items } = await response.json() as { items: Array<CampaignImage & { url: string }> }
      for (const { id, url } of items) signedImages.set(id, url)
    }
    for (const { id } of final.desk.head.mapLibrary ?? []) {
      let file = storage?.objects.get(campaignImageBucket + '/' + campaign + '/' + id)
      if (hostedUrl) {
        const signed = new URL(signedImages.get(id)!)
        const download = await fetch(signed, { redirect: 'error' })
        expect(download.status).toBe(200)
        file = await download.blob()
        signed.pathname = signed.pathname.replace('/object/sign/', '/object/public/')
        signed.search = ''
        expect((await fetch(signed, { redirect: 'error' })).ok).toBe(false)
      }
      expect(file).toBeDefined()
      const dataUrl = 'data:' + file!.type + ';base64,' + Buffer.from(await file!.arrayBuffer()).toString('base64')
      expect(createHash('sha256').update(dataUrl).digest('hex')).toBe(id)
      images.set(id, dataUrl)
    }
    const restored = restoreCloudDesk(final.desk, images)!
    const active = currentGmSession(restored)
    const sessionSelect = gmPage.getByRole('combobox', { name: 'Sessão', exact: true })
    for (const session of restored.sessions) {
      await selectChoice(sessionSelect, String(session.id))
      for (const encounter of session.encounters) {
        await selectChoice(gmPage.getByRole('combobox', { name: 'Encontro', exact: true }), String(encounter.id))
        const underlay = gmPage.locator('.gm-grid img.gm-map-underlay')
        if (encounter.underlay) {
          await expect(underlay).toBeVisible()
          const values = await underlay.evaluate(async (element: HTMLImageElement) => {
            await element.decode()
            return element.src
          })
          expect(unchangedDigest(values)).toBe(unchangedDigest(encounter.underlay.src))
        } else await expect(underlay).toHaveCount(0)
      }
    }

    await selectChoice(sessionSelect, String(active.id))
    const encounter = currentGmEncounter(active)
    await selectChoice(gmPage.getByRole('combobox', { name: 'Encontro', exact: true }), String(encounter.id))
    const note = 'Retomada em outro navegador'
    await openSessionTool(gmPage, 'Notas')
    if (hostedUrl) await gmPage.context().setOffline(true)
    await gmPage.getByLabel('Anotações da sessão').fill(note, { timeout: 10_000 })
    await closeSessionTools(gmPage)
    if (hostedUrl) {
      await expect(gmPage.getByRole('status').filter({ hasText: 'Falha ao salvar na nuvem.' })).toBeVisible()
      const beforeRetry = await (await call('owner', path + '/desk')).json() as CampaignDesk
      expect(beforeRetry.desk.sessions.find(({ id }) => id === active.id)?.notes).not.toBe(note)
      await gmPage.context().setOffline(false)
      await gmPage.getByRole('button', { name: 'Tentar novamente', exact: true }).click()
    }
    await expect.poll(async () => {
      const data = await (await call('owner', path + '/desk')).json() as CampaignDesk
      return data.desk.sessions.find(({ id }) => id === active.id)?.notes
    }).toBe(note)
    const projected = active.encounters.map((entry) => ({ entry, tokens: projectGmScene({ encounter: entry, heroes: restored.heroes },
      initialGmPresentationSettings, 'pt').tokens.length }))
    const publicMap = projected.find(({ tokens }) => tokens > 0) ?? projected[0]
    await selectChoice(gmPage.getByRole('combobox', { name: 'Encontro', exact: true }), String(publicMap.entry.id))
    const presentationOpened = gmPage.context().waitForEvent('page')
    await gmPage.getByRole('button', { name: 'Exibir aos jogadores', exact: true }).click()
    const presentation = await presentationOpened
    await expect(presentation.locator('.gm-public-map')).toBeVisible()
    await expect(presentation.locator('.gm-public-marker')).toHaveCount(publicMap.tokens)
    await expect(presentation.locator('body')).not.toContainText(note)

    const playerPage = hostedPlayer ?? await pageFor('player')
    if (hostedPlayer) await playerPage.reload()
    await playerPage.goto('/#herois')
    await playerPage.getByRole('button', { name: 'Campanhas na nuvem' }).click()
    const playerLibrary = playerPage.getByRole('dialog', { name: 'Campanhas', exact: true })
    await expect(playerLibrary.getByText(campaignName, { exact: true })).toBeVisible()
    await expect(playerLibrary.getByRole('button', { name: 'Abrir mesa', exact: true })).toHaveCount(0)
    await playerLibrary.getByRole('button', { name: 'Fechar', exact: true }).click()
    await playerPage.goto('/#ficha')
    await playerPage.getByRole('link', { name: 'Heróis', exact: true }).click()
    const heroes = playerPage.getByRole('main', { name: 'Heróis', exact: true })
    await expect(heroes.getByText('Nv. 2', { exact: true })).toBeVisible()
    await heroes.getByRole('button', { name: 'Abrir ficha de ' + hero.name, exact: true }).click()
    await expect(playerPage.getByRole('heading', { name: hero.name, exact: true })).toBeVisible()
    const resources = playerPage.getByRole('region', { name: 'Recursos', exact: true })
    const currentHp = Number((await resources.locator('#play-hp-value').innerText()).split('/')[0])
    const change = currentHp > 0 ? -1 : 1
    await resources.getByRole('button', { name: (change < 0 ? 'Diminuir' : 'Aumentar') + ' · Pontos de Vida', exact: true }).click()
    await playerPage.getByRole('button', { name: 'Salvar alterações na nuvem', exact: true }).click()
    await expect.poll(async () => {
      const saved = await (await call('player', '/heroes/' + hero.id)).json() as HeroRecord
      return saved.estado.tracking?.hp
    }).toBe(currentHp + change)
    const portraitPath = '/heroes/' + hero.id + '/portrait'
    const portraitFile = Buffer.from(presentationFixture().encounter.underlay!.src.split(',')[1], 'base64')
    await expect(playerPage.getByRole('button', { name: 'Adicionar retrato', exact: true })).toBeVisible()
    await playerPage.getByRole('button', { name: 'Editar', exact: true }).click()
    await playerPage.getByRole('button', { name: 'Adicionar retrato', exact: true }).click()
    const portrait = playerPage.getByRole('dialog', { name: /^Retrato do personagem$/i })
    await portrait.getByRole('button', { name: 'Imagem', exact: true }).click()
    await portrait.getByLabel('Arquivo de retrato').setInputFiles({ name: 'Retrato.png', mimeType: 'image/png', buffer: portraitFile })
    await expect(portrait.getByRole('img', { name: 'Prévia do retrato' })).toBeVisible()
    await portrait.getByRole('button', { name: 'Salvar retrato', exact: true }).click()
    await expect(portrait).toHaveCount(0)
    await playerPage.getByRole('button', { name: 'Jogar', exact: true }).click()
    await expect(playerPage.locator('.character-portrait-display img')).toBeVisible()
    await expect(playerPage.getByRole('button', { name: 'Editar retrato', exact: true })).toBeVisible()
    await playerPage.getByRole('link', { name: 'Heróis', exact: true }).click()
    const image = heroes.getByRole('listitem').filter({ hasText: hero.name }).locator('.hero-portrait img')
    await expect(image).toBeVisible()
    await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(384)
    const savedImage = await call('player', portraitPath)
    expect(savedImage.status).toBe(200)
    expect(savedImage.headers.get('Cache-Control')).toContain('no-store')
    expect((await call('gm', portraitPath)).status).toBe(404)
    const savedHero = await (await call('player', '/heroes/' + hero.id)).json() as HeroRecord
    expect(savedHero.portraitVersion).toMatch(/^[a-f0-9]{64}$/)
    expect((await call('gm', portraitPath, 'DELETE', { expectedVersion: savedHero.portraitVersion })).status).toBe(404)
    const archivePath = '/heroes/' + hero.id + '?revision=' + savedHero.revision
    expect((await call('gm', archivePath, 'DELETE')).status).toBe(404)
    const archived = await call('player', archivePath, 'DELETE')
    expect(archived.status).toBe(200)
    const archivedHero = await archived.json() as HeroRecord
    expect(archivedHero.deletedAt).toEqual(expect.any(String))
    expect((await call('player', '/heroes/' + hero.id)).status).toBe(404)
    expect((await call('player', portraitPath)).status).toBe(404)
    expect((await call('player', portraitPath + '?trash=true')).status).toBe(200)
    expect(await (await call('player', '/heroes?trash=true')).json()).toMatchObject({ items: [{ id: hero.id }] })
    const restore = await call('player', '/heroes/' + hero.id + '/restore', 'POST', { revision: archivedHero.revision })
    expect(restore.status).toBe(200)
    expect(await restore.json()).toMatchObject({ id: hero.id, deletedAt: null, level: 2, portraitVersion: savedHero.portraitVersion,
      estado: { tracking: { hp: currentHp + change } } })
    expect((await call('player', portraitPath, 'DELETE', { expectedVersion: null })).status).toBe(409)
    const portraitBytes = Buffer.from(await savedImage.arrayBuffer())
    const localHero = { estado: { ...savedHero.estado, name: 'Retrato salvo primeiro no navegador' }, portrait: portraitBytes.toString('base64') }
    const localHeroRequest = randomUUID()
    const synced = await call('player', '/heroes', 'POST', localHero, localHeroRequest)
    expect(synced.status).toBe(201)
    const withPortrait = await synced.json() as HeroRecord
    expect(withPortrait.portraitVersion).toBe(savedHero.portraitVersion)
    const replay = await call('player', '/heroes', 'POST', localHero, localHeroRequest)
    expect(replay.headers.get('Idempotency-Replayed')).toBe('true')
    expect(await replay.json()).toMatchObject({ id: withPortrait.id })
    const syncedImage = await call('player', `/heroes/${withPortrait.id}/portrait`)
    expect(Buffer.from(await syncedImage.arrayBuffer())).toEqual(portraitBytes)
    const exported = await call('player', '/heroes/' + hero.id + '/export')
    expect(exported.status).toBe(200)
    expect(exported.headers.get('Content-Disposition')).toContain('.json')
    expect(await exported.json()).toMatchObject({ estado: { name: hero.name, tracking: { hp: currentHp + change } } })
    if (managedDb) {
      await playerPage.goto('/#ficha')
      const expired = await managedDb.query('update vagabond_identity.session set "expiresAt" = now() - interval \'1 second\' where "userId" = $1',
        [userIds.player])
      expect(expired.rowCount).toBe(1)
      expect((await call('player', '/heroes/' + hero.id)).status).toBe(401)
      await playerPage.reload()
      await playerPage.getByRole('button', { name: 'Biblioteca na nuvem' }).click()
      const credentials = credentialsByRole.get('player')!
      await heroes.getByLabel('Usuário').fill(credentials.username)
      await heroes.getByLabel('Senha', { exact: true }).fill(credentials.password)
      await heroes.getByRole('button', { name: 'Entrar', exact: true }).click()
      await expect(heroes.getByText('Nv. 2', { exact: true })).toBeVisible()
      expect((await call('player', '/heroes/' + hero.id)).status).toBe(200)
    }
    if (hostedUrl && imageIds.length) {
      const requestImages = () => call('gm', path + '/assets?urls=' + imageIds[0])
      const response = await requestImages()
      expect(response.status).toBe(200)
      const { items } = await response.json() as { items: Array<{ url: string }> }
      const issuedUrl = items[0]!.url
      expect((await call('owner', path + '/members/' + userIds.gm, 'DELETE')).status).toBe(200)
      expect((await requestImages()).status).toBe(404)
      expect((await call('gm', path + '/desk')).status).toBe(404)
      expect((await readSignedObject(issuedUrl)).status).toBe(200)
      await expect.poll(async () => (await readSignedObject(issuedUrl)).ok,
        { intervals: [110_000, 10_000, 5_000], timeout: 140_000 }).toBe(false)
      expect((await readSignedObject(signedTemporary!.url)).ok).toBe(false)
    }
    if (timings.length) await test.info().attach('isolated-api-ms', {
      contentType: 'application/json', body: Buffer.from(JSON.stringify(timings)),
    })
    console.log(JSON.stringify({ backend: hostedUrl ? 'managed preview' : artifact ? artifact.metadata.runtime : 'source',
      archiveCheckpoints: archives.length, encounters: final.desk.encounters.length, protagonists: restored.heroes.length,
      distinctMaps: encounteredImages.size, verifiedImageUses: restored.sessions.flatMap(({ encounters }) => encounters).filter(({ underlay }) => underlay).length,
      ...(hostedUrl ? { backupTimings, storageTimings, originalBytes, portableBackupBytes } : {}),
    }))
  } finally {
    try {
      await Promise.all(contexts.map((context) => context.close()))
      await artifact?.close()
    } finally {
      globalThis.fetch = originalFetch
      if (artifactPath) for (const [name, value] of previousEnvironment) {
        if (value === undefined) delete process.env[name]
        else process.env[name] = value
      }
      await identity?.close()
      await db?.close()
      await managedDb?.end()
    }
  }
})
