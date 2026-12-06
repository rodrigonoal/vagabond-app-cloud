import { createHash, randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
import { expect, test } from '@playwright/test'
import type { BrowserContext, Page } from '@playwright/test'
import { campaignImageBucket } from '@vagabond/contracts/assets'
import type { CampaignDesk, CampaignSummary } from '@vagabond/contracts/campaigns'
import type { HeroRecord } from '@vagabond/contracts/heroes'
import { restoreCloudDesk, splitCloudDesk } from '@vagabond/domain/gm-cloud'
import { initialGmPresentationSettings, projectGmScene } from '@vagabond/domain/gm-presentation'
import { currentGmEncounter, currentGmSession, gmBackup, readGmBackup } from '@vagabond/domain/gm-table'
import { handleRequest } from '@vagabond/server/router'
import { migrateGmImages } from '../../apps/web/src/storage/gm-map-library'
import { initializeCampaignDatabase, isolatedCampaignEnvironment as environment, isolatedCampaignStorage, queryCampaignDatabase } from '../fixtures/isolated-campaign'
import { presentationFixture } from '../fixtures/gm-presentation'
import { serveVercelArtifact } from '../fixtures/vercel-artifact'
import example from '../../docs/example-hazel.json' with { type: 'json' }

const userIds = {
  owner: '00000000-0000-4000-8000-000000000001',
  gm: '00000000-0000-4000-8000-000000000002',
  player: '00000000-0000-4000-8000-000000000003',
}
type Role = keyof typeof userIds

const unchangedDigest = (value: unknown) => createHash('sha256').update(JSON.stringify(value, (_key, node) =>
  node && typeof node === 'object' && !Array.isArray(node)
    ? Object.fromEntries(Object.keys(node).sort().map((key) => [key, node[key]])) : node)).digest('hex')

async function campaignArchives(): Promise<Buffer[]> {
  const paths = JSON.parse(process.env.VAGABOND_REHEARSAL_ARCHIVES ?? '[]') as string[]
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
  await page.getByRole('button', { name: 'Campanhas na nuvem' }).click()
  return page.getByRole('dialog', { name: 'Campanhas', exact: true })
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
  })
  await dialog.getByRole('button', { name: 'Substituir mesa', exact: true }).click()
  const reply = await saved
  expect(reply.status(), reply.status() === 200 ? undefined : await reply.text()).toBe(200)
  await expect(page.getByRole('status').filter({ hasText: 'Campanha salva na nuvem.' })).toBeVisible()
}

test('rehearses a legacy campaign restore through the browser, API, database and private image storage', async ({ browser, baseURL }) => {
  test.setTimeout(120_000)
  const artifactPath = process.env.VAGABOND_VERCEL_ARTIFACT
  let app = new URL(baseURL!)
  let artifact: Awaited<ReturnType<typeof serveVercelArtifact>> | undefined
  const previewEnvironment = {
    VERCEL_ENV: 'preview', SUPABASE_URL: '', AUTH_OAUTH_PROVIDER: 'github',
    SUPABASE_PREVIEW_URL: environment.SUPABASE_URL,
    SUPABASE_PREVIEW_PUBLISHABLE_KEY: environment.SUPABASE_PUBLISHABLE_KEY,
    SUPABASE_PREVIEW_SECRET_KEY: environment.SUPABASE_SECRET_KEY,
  }
  const previousEnvironment = Object.entries(previewEnvironment).map(([name]) => [name, process.env[name]] as const)
  const db = new PGlite()
  const storage = isolatedCampaignStorage()
  const users = new Map<string, string>()
  const contexts: BrowserContext[] = []
  const originalFetch = globalThis.fetch
  const sessionFor = (role: Role) => {
    const id = userIds[role]
    const expires = Math.floor(Date.now() / 1000) + 3600
    const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' + Buffer.from(JSON.stringify({ exp: expires, sub: id })).toString('base64url') + '.rehearsal'
    users.set(token, id)
    return { access_token: token, refresh_token: 'fixture-refresh', expires_at: expires, expires_in: 3600, token_type: 'bearer',
      user: { id, email: role + '@example.test', aud: 'authenticated', app_metadata: {}, user_metadata: {} } }
  }
  const sessions = { owner: sessionFor('owner'), gm: sessionFor('gm'), player: sessionFor('player') }
  const call = (role: Role, path: string, method = 'GET', body?: unknown) => {
    const request = new Request(app.origin + '/api/v1' + path, {
      method, headers: { Authorization: 'Bearer ' + sessions[role].access_token, 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID() },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    return artifact ? fetch(request) : handleRequest(request, environment)
  }

  async function pageFor(role: Role) {
    const context = await browser.newContext({ baseURL: app.origin, acceptDownloads: true })
    contexts.push(context)
    await context.addInitScript(({ session, origin }) => {
      if (location.origin === origin) localStorage.setItem('sb-isolated-campaign-auth-token', JSON.stringify(session))
    }, { session: sessions[role], origin: app.origin })
    if (!artifact) {
      await context.route(app.origin + '/api/v1/**', async (route) => {
        const request = route.request()
        const response = await handleRequest(new Request(request.url(), {
          method: request.method(), headers: request.headers(), body: request.postDataBuffer(),
        }), environment)
        await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: Buffer.from(await response.arrayBuffer()) })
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
      const response = await storage.handle(new Request(request.url(), {
        method: request.method(), headers: request.headers(), body: request.postDataBuffer(),
      }))
      await route.fulfill({ status: response.status, headers: { ...Object.fromEntries(response.headers), ...cors }, body: Buffer.from(await response.arrayBuffer()) })
    })
    return context.newPage()
  }

  try {
    await initializeCampaignDatabase(db, Object.values(userIds))
    globalThis.fetch = async (input, init) => {
      const url = new URL(input instanceof Request ? input.url : input)
      if (url.origin !== environment.SUPABASE_URL) return originalFetch(input, init)
      const request = new Request(input, init)
      return url.pathname.startsWith('/storage/v1/object/') ? storage.handle(request) : queryCampaignDatabase(db, users, request)
    }
    if (artifactPath) {
      Object.assign(process.env, previewEnvironment)
      artifact = await serveVercelArtifact(artifactPath)
      app = new URL(artifact.origin)
    }

    const ownerPage = await pageFor('owner')
    const library = await openLibrary(ownerPage)
    const campaignName = 'Campanha de verificação'
    await library.getByLabel('Nome da campanha').fill(campaignName)
    await library.getByRole('button', { name: 'Criar campanha', exact: true }).click()
    await expect(ownerPage.locator('#gm').getByText(campaignName, { exact: true })).toBeVisible()
    const catalog = await (await call('owner', '/campaigns')).json() as { items: CampaignSummary[] }
    const campaign = catalog.items.find(({ name }) => name === campaignName)!.id
    const path = '/campaigns/' + campaign
    expect((await call('gm', path + '/desk')).status).toBe(404)
    for (const role of ['gm', 'player'] as const) {
      expect((await call('owner', path + '/members', 'POST', { userId: userIds[role], role })).status).toBe(200)
    }
    const playerHero = await call('player', '/heroes/import', 'POST', example)
    expect(playerHero.status, playerHero.status === 201 ? undefined : await playerHero.text()).toBe(201)
    const hero = await playerHero.json() as HeroRecord
    const newHero = await call('gm', '/heroes', 'POST', { estado: { ...hero.estado, name: 'Ficha de ensaio' } })
    expect(newHero.status).toBe(201)
    const newHeroId = (await newHero.json() as HeroRecord).id
    expect(await (await call('gm', '/heroes/' + newHeroId)).json()).toMatchObject({ name: 'Ficha de ensaio', level: 1 })
    expect((await call('player', '/heroes/' + newHeroId)).status).toBe(404)
    expect((await call('gm', '/heroes/' + hero.id)).status).toBe(404)
    expect((await call('player', path + '/heroes', 'POST', { heroId: hero.id })).status).toBe(200)
    expect(await (await call('gm', path + '/heroes')).json()).toMatchObject([{ id: hero.id, hp: expect.any(Number) }])
    const playerSummary = await (await call('player', path + '/heroes')).json()
    expect(playerSummary).toMatchObject([{ id: hero.id }])
    expect(playerSummary[0]).not.toHaveProperty('hp')
    expect((await call('player', path + '/desk')).status).toBe(404)
    const advance = await call('player', '/heroes/' + hero.id + '/level-up', 'POST',
      { revision: hero.revision, level: 2, method: 'manual', choices: { stat: 'might' } })
    expect(advance.status, advance.status === 200 ? undefined : await advance.text()).toBe(200)

    const archives = await campaignArchives()
    const encounteredImages = new Set<string>()
    for (const archive of archives) {
      const legacy = readGmBackup(archive.toString('utf8'))
      expect(legacy).toBeDefined()
      const expected = (await migrateGmImages(legacy!, (index) => 'Mapa ' + index)).table
      for (const image of expected.mapLibrary ?? []) encounteredImages.add(image.id)
      await restoreFromBrowser(ownerPage, archive, campaign)
      const remote = await (await call('gm', path + '/desk')).json() as CampaignDesk
      expect(unchangedDigest(remote.desk)).toBe(unchangedDigest(splitCloudDesk(expected)))
      expect(JSON.stringify(remote.desk)).not.toContain('data:image')
      expect(storage.objects.size).toBe(encounteredImages.size)
      const imageId = remote.desk.head.mapLibrary?.[0]?.id
      if (imageId) expect((await call('player', path + '/assets?urls=' + imageId)).status).toBe(404)
    }

    const gmPage = await pageFor('gm')
    const gmLibrary = await openLibrary(gmPage)
    await gmLibrary.getByRole('button', { name: 'Abrir mesa', exact: true }).click()
    await expect(gmPage.locator('#gm').getByText(campaignName, { exact: true })).toBeVisible()
    const final = await (await call('owner', path + '/desk')).json() as CampaignDesk
    const images = new Map<string, string>()
    for (const { id } of final.desk.head.mapLibrary ?? []) {
      const file = storage.objects.get(campaignImageBucket + '/' + campaign + '/' + id)
      expect(file).toBeDefined()
      images.set(id, 'data:' + file!.type + ';base64,' + Buffer.from(await file!.arrayBuffer()).toString('base64'))
    }
    const restored = restoreCloudDesk(final.desk, images)!
    const active = currentGmSession(restored)
    for (const encounter of active.encounters) {
      await gmPage.getByRole('combobox', { name: 'Encontro', exact: true }).selectOption(String(encounter.id))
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

    const encounter = currentGmEncounter(active)
    await gmPage.getByRole('combobox', { name: 'Encontro', exact: true }).selectOption(String(encounter.id))
    const note = 'Retomada em outro navegador'
    await gmPage.getByLabel('Anotações da sessão').fill(note)
    await expect.poll(async () => {
      const data = await (await call('owner', path + '/desk')).json() as CampaignDesk
      return data.desk.sessions.find(({ id }) => id === active.id)?.notes
    }).toBe(note)
    const projected = active.encounters.map((entry) => ({ entry, tokens: projectGmScene({ encounter: entry, heroes: restored.heroes },
      initialGmPresentationSettings, 'pt').tokens.length }))
    const publicMap = projected.find(({ tokens }) => tokens > 0) ?? projected[0]
    await gmPage.getByRole('combobox', { name: 'Encontro', exact: true }).selectOption(String(publicMap.entry.id))
    const presentationOpened = gmPage.context().waitForEvent('page')
    await gmPage.getByRole('button', { name: 'Exibir aos jogadores', exact: true }).click()
    const presentation = await presentationOpened
    await expect(presentation.locator('.gm-public-map')).toBeVisible()
    await expect(presentation.locator('.gm-public-marker')).toHaveCount(publicMap.tokens)
    await expect(presentation.locator('body')).not.toContainText(note)

    const playerPage = await pageFor('player')
    const playerLibrary = await openLibrary(playerPage)
    await expect(playerLibrary.getByText(campaignName, { exact: true })).toBeVisible()
    await expect(playerLibrary.getByRole('button', { name: 'Abrir mesa', exact: true })).toHaveCount(0)
    await playerLibrary.getByRole('button', { name: 'Fechar', exact: true }).click()
    await playerPage.goto('/#ficha')
    await playerPage.getByRole('button', { name: 'Biblioteca na nuvem' }).click()
    const heroes = playerPage.getByRole('dialog', { name: /^Biblioteca de heróis$/i })
    await expect(heroes.getByText('Nível 2', { exact: true })).toBeVisible()
    await heroes.getByRole('button', { name: 'Abrir', exact: true }).click()
    await expect(playerPage.getByRole('heading', { name: hero.name, exact: true })).toBeVisible()
    await playerPage.getByRole('button', { name: /^Ajustar Pontos de Vida$/i }).click()
    const resources = playerPage.getByRole('dialog', { name: /^Pontos de Vida$/i })
    const currentHp = Number(await resources.getByLabel('Valor', { exact: true }).inputValue())
    const change = currentHp > 0 ? -1 : 1
    await resources.getByRole('button', { name: (change < 0 ? 'Diminuir' : 'Aumentar') + ' · Valor', exact: true }).click()
    await expect.poll(async () => {
      const saved = await (await call('player', '/heroes/' + hero.id)).json() as HeroRecord
      return saved.estado.tracking?.hp
    }).toBe(currentHp + change)
    const savedHero = await (await call('player', '/heroes/' + hero.id)).json() as HeroRecord
    const archivePath = '/heroes/' + hero.id + '?revision=' + savedHero.revision
    expect((await call('gm', archivePath, 'DELETE')).status).toBe(404)
    const archived = await call('player', archivePath, 'DELETE')
    expect(archived.status).toBe(200)
    const archivedHero = await archived.json() as HeroRecord
    expect(archivedHero.deletedAt).toEqual(expect.any(String))
    expect((await call('player', '/heroes/' + hero.id)).status).toBe(404)
    expect(await (await call('player', '/heroes?trash=true')).json()).toMatchObject({ items: [{ id: hero.id }] })
    const restore = await call('player', '/heroes/' + hero.id + '/restore', 'POST', { revision: archivedHero.revision })
    expect(restore.status).toBe(200)
    expect(await restore.json()).toMatchObject({ id: hero.id, deletedAt: null, level: 2, estado: { tracking: { hp: currentHp + change } } })
    const exported = await call('player', '/heroes/' + hero.id + '/export')
    expect(exported.status).toBe(200)
    expect(exported.headers.get('Content-Disposition')).toContain('.json')
    expect(await exported.json()).toMatchObject({ estado: { name: hero.name, tracking: { hp: currentHp + change } } })
    console.log(JSON.stringify({ backend: artifact ? artifact.metadata.runtime : 'source', archiveCheckpoints: archives.length, encounters: final.desk.encounters.length,
      protagonists: restored.heroes.length, distinctMaps: encounteredImages.size, verifiedImageUses: active.encounters.filter(({ underlay }) => underlay).length }))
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
      await db.close()
    }
  }
})
