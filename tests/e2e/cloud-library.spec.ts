import { normalizeAppearance } from '@vagabond/domain/appearance'
import { savedGmTable } from './gm-workspace-navigation'
import { selectChoice } from './selection'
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
import example from '../fixtures/example-hazel.json' with { type: 'json' }
import { presentationFixture } from '../fixtures/gm-presentation'
import { downloadCharacter, openSheetFiles } from './export'
import { enableGmAccount, logout, openLogin, openNavigation } from './account-navigation'
import { chooseCatalog } from './catalog'
import { closeSessionTools, openSessionTool } from './gm-workspace-navigation'

const owner = '00000000-0000-4000-8000-000000000001'
const id = '00000000-0000-4000-8000-000000000011'
const campaignId = '00000000-0000-4000-8000-000000000021'

const account = { id: owner, username: 'veramestre' }

test('salva o layout de Jogar na nuvem só ao confirmar e o mantém separado por herói', async ({ context, page }) => {
  const validated = readCharacterBackup(JSON.stringify(example))
  if (!('backup' in validated)) throw new Error('Invalid baseline hero fixture')
  const { state, character } = validated.backup
  const now = new Date().toISOString()
  let hero: HeroRecord = {
    id, name: state.name, level: character.level, ancestry: state.ancestry, heroClass: state.heroClass,
    estado: { ...state, tracking: { ...state.tracking, hp: 3 } }, rulesetVersion, schemaVersion,
    revision: 1, createdAt: now, updatedAt: now, deletedAt: null,
  }
  const other = { ...hero, id: '00000000-0000-4000-8000-000000000012', name: 'Outra ficha',
    estado: { ...hero.estado, name: 'Outra ficha' } }
  let writes = 0
  await context.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const { pathname } = new URL(request.url())
    if (pathname === '/api/v1/auth/config') return route.fulfill({ json: { enabled: true } })
    if (pathname === '/api/v1/auth/get-session') return route.fulfill({ json: { user: account } })
    if (pathname === '/api/v1/account/hero-directory') return route.fulfill({ json: { canReadAllHeroes: false, canUseGmTools: false } })
    if (pathname === '/api/v1/heroes') return route.fulfill({ json: { items: [hero, other], total: 2, limit: 20, offset: 0 } })
    if (pathname === '/api/v1/heroes/' + other.id) return route.fulfill({ json: other })
    if (pathname === '/api/v1/heroes/' + id) {
      if (request.method() === 'PATCH') {
        writes += 1
        const { estado, revision } = request.postDataJSON() as Pick<HeroRecord, 'estado' | 'revision'>
        expect(revision).toBe(hero.revision)
        hero = { ...hero, estado, revision: revision + 1 }
      }
      return route.fulfill({ json: hero })
    }
    return route.fulfill({ status: 404, json: {} })
  })
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/#ficha')
  const open = async (name: string) => {
    await page.getByRole('link', { name: 'Heróis', exact: true }).click()
    await page.getByRole('button', { name: `Abrir ficha de ${name}`, exact: true }).click()
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
  }
  const columns = page.locator('#ficha .play-column')
  const inventory = page.locator('#inventario-jogo h2')
  await open(hero.name)
  await expect(columns.nth(0).locator('#inventario-jogo')).toBeVisible()
  await inventory.press('ArrowRight')
  await expect(columns.nth(1).locator('#inventario-jogo')).toBeVisible()
  expect(writes).toBe(0)
  await page.getByRole('button', { name: 'Salvar alterações na nuvem' }).click()
  await expect(page.getByText('Ficha salva na nuvem.', { exact: true })).toBeVisible()
  expect(writes).toBe(1)
  expect(hero.estado.tracking?.playLayout?.wide?.[1]).toContain('inventory')
  await open(other.name)
  await expect(columns.nth(0).locator('#inventario-jogo')).toBeVisible()
  await open(hero.name)
  await expect(columns.nth(1).locator('#inventario-jogo')).toBeVisible()
})

test('mantém resetar junto aos arquivos da ficha sem misturar as ações da conta', async ({ context, page }) => {
  await context.route('**/api/v1/**', (route) => {
    const { pathname } = new URL(route.request().url())
    if (pathname === '/api/v1/auth/config') return route.fulfill({ json: { enabled: true } })
    if (pathname === '/api/v1/auth/get-session') return route.fulfill({ json: { user: account } })
    if (pathname === '/api/v1/account/hero-directory') return route.fulfill({ json: { canReadAllHeroes: false, canUseGmTools: false } })
    return route.fulfill({ status: 404, json: {} })
  })
  await page.goto('/#ficha')
  await expect(page.getByRole('button', { name: 'Sair da conta', exact: true })).toBeVisible({ timeout: 15_000 })
  await page.getByLabel('Nome do personagem').fill('Ficha para apagar')
  const reset = page.getByRole('button', { name: 'Resetar ficha', exact: true })
  await openSheetFiles(page)
  await reset.click()
  await page.getByRole('dialog', { name: 'Apagar a Ficha?' }).getByRole('button', { name: 'Apagar ficha' }).click()
  await expect(page.getByLabel('Nome do personagem')).toHaveValue('')
  await chooseCatalog(page, 'ancestry', 'fiend')
  await expect(page.getByRole('group', { name: 'Modo da ficha' }).getByRole('button', { name: 'Jogar' })).toBeDisabled()
  await page.setViewportSize({ width: 1440, height: 900 })
  const files = await openSheetFiles(page)
  await expect(files.getByRole('button', { name: 'Resetar ficha' })).toBeVisible()
  await expect(files.getByRole('button', { name: 'Sair da conta' })).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1440)
  await files.getByRole('button', { name: 'Fechar' }).click()
  await page.setViewportSize({ width: 320, height: 900 })
  await expect(reset).toBeHidden()
  await openNavigation(page)
  await expect(reset).toBeHidden()
  await page.getByRole('button', { name: 'Fechar menu', exact: true }).click()
  await openSheetFiles(page)
  await expect(reset).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test('opens the authorized campaign table and reviews scoping without directory administration', async ({ context, page }) => {
  const campaign: CampaignSummary = { id: campaignId, name: 'Ruínas', description: '', role: 'gm', revision: 1,
    createdAt: '2026-12-07T12:00:00Z', updatedAt: '2026-12-07T12:00:00Z', deletedAt: null }
  const playerCampaign: CampaignSummary = { ...campaign, id, name: 'Bosque', role: 'player' }
  await context.route('**/api/v1/**', async (route) => {
    const url = new URL(route.request().url())
    if (url.pathname === '/api/v1/auth/config') return route.fulfill({ json: { enabled: true } })
    if (url.pathname === '/api/v1/auth/get-session') return route.fulfill({ json: { user: account } })
    if (url.pathname === '/api/v1/account/hero-directory') return route.fulfill({ json: { canReadAllHeroes: false } })
    if (url.pathname === '/api/v1/campaigns') return route.fulfill({ json: { items: [campaign, playerCampaign], total: 2, limit: 100, offset: 0 } })
    if (url.pathname === '/api/v1/campaigns/' + campaignId + '/desk') {
      return route.fulfill({ json: { campaign, desk: splitCloudDesk(initialGmTable()) } satisfies CampaignDesk })
    }
    if (url.pathname === '/api/v1/dice/rolls') {
      expect(url.searchParams.get('campaign')).toBe(campaignId)
      return route.fulfill({ json: { entries: [], heroes: [], players: [], asOf: new Date().toISOString(), next: null } })
    }
    return route.fulfill({ json: { items: [], total: 0, limit: 30, offset: 0 } })
  })
  await page.goto('/#herois')
  await expect(page.getByRole('link', { name: 'Mesa', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Campanhas na nuvem' }).click()
  await expect(page.getByRole('button', { name: 'Abrir mesa' })).toHaveCount(1)
  await page.getByRole('button', { name: 'Abrir mesa' }).click()
  await expect(page.getByRole('heading', { name: 'Mesa do Mestre', level: 1 })).toBeVisible({ timeout: 15_000 })
  await expect(page.getByRole('link', { name: 'Referência do Mestre', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Ferramentas da sessão', exact: true }).click()
  await page.getByRole('tab', { name: 'Rolagens', exact: true }).click()
  await page.getByRole('button', { name: 'Rolagens', exact: true }).click()
  await expect(page.getByText('Nenhuma rolagem disponível.', { exact: false })).toBeVisible()
})

test('limits the GM views to admins and keeps mobile navigation behind the hamburger menu', async ({ context, page }) => {
  let signedIn = false
  let admin = false
  await context.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === '/api/v1/auth/config') return route.fulfill({ json: { enabled: true } })
    if (path === '/api/v1/auth/get-session') return route.fulfill({ json: { user: signedIn ? account : null } })
    if (path === '/api/v1/auth/sign-in/username') {
      signedIn = true
      return route.fulfill({ json: { user: account } })
    }
    if (path === '/api/v1/auth/sign-out') {
      signedIn = false
      return route.fulfill({ json: { ok: true } })
    }
    if (path === '/api/v1/account/hero-directory') return route.fulfill({ json: { canReadAllHeroes: admin, canUseGmTools: admin } })
    return route.fulfill({ json: { items: [], total: 0, limit: 20, offset: 0 } })
  })

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#gm')
  await expect(page).toHaveURL(/\/ficha$/, { timeout: 15_000 })
  const nav = page.getByRole('navigation', { name: 'Navegação principal' })
  await expect(nav).toBeHidden()
  await openNavigation(page)
  await expect(nav.getByRole('link')).toHaveText(['Ficha', 'Guia do Jogador', 'Referência', 'Sobre'])
  const login = await openLogin(page)
  await login.getByLabel('Usuário').fill(account.username)
  await login.getByLabel('Senha', { exact: true }).fill('example-password')
  await login.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(nav.getByRole('link', { name: 'Heróis', exact: true })).toBeVisible()
  await page.goto('/#gm-referencia-tabelas')
  await expect(page).toHaveURL(/\/ficha$/)
  await page.goto('/#gm-guia/aventuras')
  await expect(page.getByRole('heading', { name: 'Guia do Jogador', level: 1 })).toBeVisible()
  await expect(page.getByText('Conduzir a sessão', { exact: true })).toHaveCount(0)

  admin = true
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Guia do Mestre', level: 1 })).toBeVisible()
  await expect(page.getByText('Durante o jogo', { exact: true })).toBeVisible()
  await expect(page.getByText('Conduzir a sessão', { exact: true })).toBeVisible()
  await openNavigation(page)
  await expect(nav.getByRole('link', { name: 'Guia do Jogador', exact: true })).toHaveCount(0)
  await expect(nav.getByRole('link', { name: 'Mesa', exact: true })).toBeVisible()
  const linkPositions = await nav.getByRole('link').evaluateAll((links) => links.map((link) => {
    const { x, y } = link.getBoundingClientRect()
    return { x, y }
  }))
  expect(new Set(linkPositions.map(({ x }) => x)).size).toBe(1)
  expect(new Set(linkPositions.map(({ y }) => y)).size).toBe(linkPositions.length)
  await page.getByRole('button', { name: 'Sair da conta', exact: true }).click()
  const confirmation = page.getByRole('dialog', { name: 'Sair da Conta?' })
  const cancel = confirmation.getByRole('button', { name: 'Cancelar' })
  const signOut = confirmation.getByRole('button', { name: 'Sair', exact: true })
  await expect(signOut).toBeVisible()
  expect((await signOut.boundingBox())!.height).toBe((await cancel.boundingBox())!.height)
  await cancel.click()
  expect(signedIn).toBe(true)
  await logout(page)
  await expect(page.getByRole('heading', { name: 'Guia do Jogador', level: 1 })).toBeVisible()
})

test('frames and keeps a local portrait before adding the hero to the cloud', async ({ context, page }) => {
  const backup = readCharacterBackup(JSON.stringify(example))
  if (!('backup' in backup)) throw new Error('Invalid hero fixture')
  const character = backup.backup.state
  const name = character.name
  let signedIn = false
  let hero: HeroRecord | undefined
  let uploadedPortrait = ''
  await context.addInitScript((state) => {
    if (!localStorage.getItem('vagabond-character-draft')) {
      localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices: state }))
    }
  }, character)
  await context.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    if (path === '/api/v1/auth/config') return route.fulfill({ json: { enabled: true } })
    if (path === '/api/v1/auth/get-session') return route.fulfill({ json: { user: signedIn ? account : null } })
    if (path === '/api/v1/auth/sign-in/username') {
      signedIn = true
      return route.fulfill({ json: { user: account } })
    }
    if (path === '/api/v1/account/hero-directory') return route.fulfill({ json: { canReadAllHeroes: false } })
    if (path === '/api/v1/heroes' && request.method() === 'POST') {
      const { estado, portrait } = request.postDataJSON() as { estado: HeroRecord['estado']; portrait: string }
      uploadedPortrait = portrait
      hero = { id, name, revision: 1, level: 1, ancestry: estado.ancestry, heroClass: estado.heroClass,
        estado, rulesetVersion, schemaVersion, createdAt: '', updatedAt: '', deletedAt: null,
        portraitVersion: createHash('sha256').update(Buffer.from(portrait, 'base64')).digest('hex') }
      return route.fulfill({ status: 201, json: hero })
    }
    if (path === '/api/v1/heroes') return route.fulfill({ json: { items: hero ? [hero] : [], total: hero ? 1 : 0, limit: 20, offset: 0 } })
    if (path === `/api/v1/heroes/${id}/portrait`) return route.fulfill({ contentType: 'image/jpeg', body: Buffer.from(uploadedPortrait, 'base64') })
    return route.fulfill({ status: 404, json: {} })
  })

  await page.goto('/#ficha')
  await page.getByRole('button', { name: 'Editar', exact: true }).click()
  await page.getByRole('button', { name: 'Adicionar retrato', exact: true }).click()
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 400
    canvas.height = 600
    const drawing = canvas.getContext('2d')!
    drawing.fillStyle = '#294c6b'
    drawing.fillRect(0, 0, 400, 300)
    drawing.fillStyle = '#8c4e3f'
    drawing.fillRect(0, 300, 400, 300)
    return canvas.toDataURL('image/png').split(',')[1]
  })
  const editor = page.getByRole('dialog', { name: /^Retrato do personagem$/i })
  await editor.getByRole('button', { name: 'Imagem', exact: true }).click()
  await editor.getByLabel('Arquivo de retrato').setInputFiles({ name: 'Retrato.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') })
  const zoom = editor.getByRole('slider', { name: /^Zoom/ })
  await zoom.press('End')
  await expect(zoom).toHaveValue('4')
  const viewport = editor.locator('.hero-portrait-crop')
  const box = (await viewport.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 25, box.y + box.height / 2 + 35)
  await page.mouse.up()
  await editor.getByRole('button', { name: 'Editar miniatura' }).click()
  await editor.getByRole('tab', { name: 'Roupa' }).click()
  await editor.getByRole('group', { name: 'Tecido' }).getByTitle('Pinho').click()
  await editor.getByRole('button', { name: 'Imagem', exact: true }).click()
  await expect(zoom).toHaveValue('4')
  await editor.getByRole('button', { name: 'Salvar retrato' }).click()
  await expect(editor).toHaveCount(0)
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-local-portrait')!))
  expect(saved.frame).toEqual({ zoom: 4, x: expect.any(Number), y: expect.any(Number) })
  expect(saved.frame.y).toBeGreaterThan(0.1)
  await page.locator('.sheet-mode').getByText(/Jogar/i).click()
  await page.getByRole('dialog', { name: /Salvar alterações/i }).getByRole('button', { name: /Salvar/ }).click()
  await expect(page.locator('.character-heading-play')).toBeVisible()
  expect(signedIn).toBe(false)
  expect(uploadedPortrait).toBe('')

  await page.reload()
  const header = page.locator('.character-heading')
  await expect(header.locator('img')).toHaveAttribute('src', saved.preview)
  await header.getByRole('button', { name: 'Jogar', exact: true }).click()
  await expect(header.getByRole('button', { name: 'Jogar', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await header.getByRole('button', { name: 'Editar retrato', exact: true }).click()
  await editor.getByRole('button', { name: 'Imagem', exact: true }).click()
  await expect(zoom).toHaveValue('4')
  await expect(editor.getByRole('button', { name: 'Trocar imagem' })).toBeVisible()
  const replacement = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 384
    const drawing = canvas.getContext('2d')!
    drawing.fillStyle = '#795e40'
    drawing.fillRect(0, 0, 384, 384)
    return canvas.toDataURL('image/png').split(',')[1]
  })
  await editor.getByLabel('Arquivo de retrato').setInputFiles({ name: 'Novo retrato.png', mimeType: 'image/png', buffer: Buffer.from(replacement, 'base64') })
  await expect(zoom).toHaveValue('1')
  await editor.getByRole('button', { name: 'Salvar retrato' }).click()
  const replaced = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-local-portrait')!))
  expect(replaced.preview).not.toBe(saved.preview)
  await expect(header.locator('img')).toHaveAttribute('src', replaced.preview)
  await header.getByRole('button', { name: 'Editar', exact: true }).click()
  await expect(header.locator('img')).toHaveAttribute('src', replaced.preview)
  const login = await openLogin(page)
  await login.getByLabel('Usuário').fill(account.username)
  await login.getByLabel('Senha', { exact: true }).fill('example-password')
  await login.getByRole('button', { name: 'Entrar', exact: true }).click()
  await page.getByRole('link', { name: 'Heróis', exact: true }).click()
  const library = page.getByRole('main', { name: 'Heróis', exact: true })
  await library.getByRole('button', { name: 'Guardar ficha atual na nuvem' }).click()
  const card = library.getByRole('listitem').filter({ hasText: name })
  await expect.poll(() => card.locator('.hero-portrait img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(384)
  expect(uploadedPortrait).toBe(replaced.preview.split(',')[1])
  expect(hero?.estado.appearance?.fabric).toBe('pine')
})

test('copies a cloud hero into the GM encounter without synchronizing later changes', async ({ context, page }) => {
  const backup = readCharacterBackup(JSON.stringify(example))
  if (!('backup' in backup)) throw new Error('Invalid hero fixture')
  const name = 'Protagonista da nuvem'
  const appearance = normalizeAppearance(backup.backup.state,{dye:'jade',outfit:'court'})
  const estado = { ...backup.backup.state, name, appearance, tracking: { ...backup.backup.state.tracking, hp: 4 } }
  const source: HeroRecord = {
    id, name, revision: 1, level: 1, ancestry: estado.ancestry, heroClass: estado.heroClass,
    estado, schemaVersion, rulesetVersion, createdAt: '', updatedAt: '', deletedAt: null, portraitVersion: null,
  }
  const writes: string[] = []
  await context.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    if (path === '/api/v1/auth/config') return route.fulfill({ json: { enabled: true } })
    if (path === '/api/v1/auth/get-session') return route.fulfill({ json: { user: account } })
    if (path === '/api/v1/account/hero-directory') return route.fulfill({ json: { canReadAllHeroes: true, canUseGmTools: true } })
    if (path.startsWith('/api/v1/heroes') && request.method() !== 'GET') writes.push(request.method())
    if (path === '/api/v1/heroes') return route.fulfill({ json: { items: [source], total: 1, limit: 100, offset: 0 } })
    if (path === `/api/v1/heroes/${id}`) return route.fulfill({ json: source })
    return route.fulfill({ status: 404, json: {} })
  })

  await page.goto('/#gm')
  const roster = page.getByRole('region', { name: 'Protagonistas' })
  await roster.getByRole('button', { name: 'Protagonista', exact: true }).click()
  const form = page.getByRole('dialog', { name: 'Novo Protagonista' })
  await selectChoice(form.getByLabel('Copiar dados de uma ficha'), id)
  await expect(form.getByLabel('Nome', { exact: true })).toHaveValue(name)
  await form.getByRole('button', { name: 'Salvar', exact: true }).click()
  const token = roster.getByRole('article', { name, exact: true })
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await token.getByRole('button', { name, exact: true }).click()
  await inspector.getByRole('button', { name: 'Reduzir PV em 1' }).click()
  await expect(inspector.getByLabel('Pontos de vida')).toHaveText(/^3\//)
  expect(writes).toEqual([])

  expect((await savedGmTable(page)).heroes[0].combat?.sprite?.appearance).toEqual(appearance)
  source.name = 'Novo nome da ficha'
  source.estado.name = source.name
  source.estado.tracking.hp = 5
  await page.reload()
  await token.getByRole('button', { name, exact: true }).click()
  await expect(inspector.getByLabel('Pontos de vida')).toHaveText(/^3\//)
  await expect(roster.getByText(source.name)).toHaveCount(0)
})

test('archives and restores a player hero from the administrator library', async ({ context, page }) => {
  const name = 'Heroína de outra conta'
  let archived = false
  let revision = 1
  const actions: string[] = []
  const entry = () => ({ id, name, revision, level: 2, ancestry: 'dwarf', heroClass: 'rogue',
    ownerId: campaignId, ownerUsername: 'jogadora', deletedAt: archived ? '2026-12-06T15:00:00Z' : null })
  await context.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.pathname === '/api/v1/auth/config') return route.fulfill({ json: { enabled: true } })
    if (url.pathname === '/api/v1/auth/get-session') return route.fulfill({ json: { user: account } })
    if (url.pathname === '/api/v1/account/hero-directory') return route.fulfill({ json: { canReadAllHeroes: true, canUseGmTools: true } })
    if (url.pathname === '/api/v1/heroes') {
      expect(url.searchParams.get('scope')).toBe('all')
      const items = (url.searchParams.get('trash') === 'true') === archived ? [entry()] : []
      return route.fulfill({ json: { items, total: items.length, limit: 20, offset: 0 } })
    }
    if (url.pathname === `/api/v1/heroes/${id}/moderation`) {
      expect(request.method()).toBe('POST')
      const action = archived ? 'restore' : 'archive'
      expect(request.postDataJSON()).toEqual({ action, revision })
      actions.push(action)
      archived = !archived
      revision += 1
      return route.fulfill({ json: entry() })
    }
    return route.fulfill({ status: 404, json: {} })
  })

  await page.goto('/#herois')
  const archive = page.getByRole('button', { name: 'Arquivar ' + name, exact: true })
  await expect(page.getByRole('button', { name: 'Duplicar ' + name, exact: true })).toHaveCount(0)
  page.once('dialog', (confirmation) => {
    expect(confirmation.message()).toContain(name)
    void confirmation.dismiss()
  })
  await archive.click()
  expect(actions).toEqual([])
  page.once('dialog', (confirmation) => confirmation.accept())
  await archive.click()
  await expect(archive).toHaveCount(0)
  await page.getByRole('button', { name: 'Lixeira', exact: true }).click()
  await page.getByRole('button', { name: 'Restaurar ' + name, exact: true }).click()
  await expect(page.getByRole('button', { name: 'Restaurar ' + name, exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Lixeira', exact: true }).click()
  await expect(archive).toBeVisible()
  expect(actions).toEqual(['archive', 'restore'])
})

test('registers in the header modal and verifies the administrator session after reload', async ({ context, page }) => {
  const calls: string[] = []
  let registered = false
  let signedIn = false
  let sessionChecks = 0
  await context.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    if (path === '/api/v1/auth/config') return route.fulfill({ json: { enabled: true } })
    if (path === '/api/v1/auth/get-session') {
      sessionChecks += 1
      return route.fulfill({ json: { user: signedIn ? account : null } })
    }
    if (path === '/api/v1/auth/register') {
      expect(request.postDataJSON()).toEqual({ username: account.username, password: 'A new test password', invitation: 'convite-da-mesa' })
      calls.push('register')
      registered = true
      return route.fulfill({ json: { ok: true } })
    }
    if (path === '/api/v1/auth/sign-in/username' && registered) {
      expect(request.postDataJSON()).toEqual({ username: account.username, password: 'A new test password' })
      calls.push('login')
      signedIn = true
      return route.fulfill({ json: { user: account } })
    }
    if (path === '/api/v1/account/hero-directory' && signedIn) return route.fulfill({ json: { canReadAllHeroes: true, canUseGmTools: true } })
    return route.fulfill({ status: 401, json: {} })
  })
  await page.clock.install()
  await page.goto('/#ficha')
  const library = await openLogin(page)
  await library.getByRole('button', { name: 'Usar convite' }).click()
  await library.getByLabel('Usuário').fill(account.username)
  await library.getByLabel('Código de convite').fill('convite-da-mesa')
  await library.getByLabel('Nova senha').fill('A new test password')
  await library.getByRole('button', { name: 'Criar conta', exact: true }).click()
  await expect(library).toBeHidden()
  const accountButton = page.getByRole('button', { name: 'Sair da conta', exact: true })
  await expect(accountButton).toBeVisible()
  await expect(page.getByRole('link', { name: 'Mesa', exact: true })).toBeVisible()
  expect(calls).toEqual(['register', 'login'])
  await page.reload()
  await expect(accountButton).toBeVisible()
  expect(calls).toEqual(['register', 'login'])

  const checksBeforeIdle = sessionChecks
  signedIn = false
  await page.clock.fastForward(65_000)
  await expect(accountButton).toBeVisible()
  expect(sessionChecks).toBe(checksBeforeIdle)
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(page.getByRole('button', { name: 'Entrar na conta', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Mesa', exact: true })).toHaveCount(0)
  expect(sessionChecks).toBeGreaterThan(checksBeforeIdle)
})

test('recovers the initial sign-in without reusing a consumed invitation', async ({ context, page }) => {
  let registrations = 0
  let attempts = 0
  await context.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === '/api/v1/auth/config') return route.fulfill({ json: { enabled: true } })
    if (path === '/api/v1/auth/get-session') return route.fulfill({ json: { user: null } })
    if (path === '/api/v1/auth/register') {
      registrations++
      return route.fulfill({ json: { ok: true } })
    }
    if (path === '/api/v1/auth/sign-in/username') {
      attempts++
      if (attempts === 1) return route.fulfill({ status: 503, json: { error: { code: 'UNAVAILABLE' } } })
      return route.fulfill({ json: { user: account } })
    }
    return route.fulfill({ json: { items: [], total: 0, limit: 20, offset: 0 } })
  })
  await page.goto('/#ficha')
  const library = await openLogin(page)
  await library.getByRole('button', { name: 'Usar convite' }).click()
  await library.getByLabel('Usuário').fill(account.username)
  await library.getByLabel('Código de convite').fill('convite-da-mesa')
  await library.getByLabel('Nova senha').fill('A new test password')
  await library.getByRole('button', { name: 'Criar conta', exact: true }).click()
  await expect(library.getByRole('status')).toContainText('Conta criada.')
  await expect(library.getByLabel('Usuário')).toHaveValue(account.username)
  await library.getByLabel('Senha', { exact: true }).fill('A new test password')
  await library.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(library).toBeHidden()
  await expect(page.getByRole('button', { name: 'Sair da conta', exact: true })).toBeVisible()
  expect(registrations).toBe(1)
  expect(attempts).toBe(2)
})

test('recovers account drafts after an involuntary session loss and clears them after a confirmed sign-out', async ({ context, page }) => {
  const validated = readCharacterBackup(JSON.stringify(example))
  if (!('backup' in validated)) throw new Error('Invalid baseline hero fixture')
  const timestamps = { createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), deletedAt: null, revision: 1 }
  const hero: HeroRecord = {
    ...timestamps, id, name: validated.backup.state.name, level: validated.backup.character.level, ancestry: validated.backup.state.ancestry,
    heroClass: validated.backup.state.heroClass, estado: { ...validated.backup.state, tracking: { hp: 3 } }, rulesetVersion, schemaVersion,
  }
  const campaign: CampaignSummary = { ...timestamps, id: campaignId, name: 'Ruínas isoladas', description: '', role: 'owner' }
  const desk = splitCloudDesk(initialGmTable())
  let signedIn = true
  let heroWrites = 0
  await context.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    if (path === '/api/v1/auth/config') return route.fulfill({ json: { enabled: true } })
    if (path === '/api/v1/auth/get-session') return route.fulfill({ json: { user: signedIn ? account : null } })
    if (path === '/api/v1/auth/sign-out') {
      signedIn = false
      return route.fulfill({ json: { ok: true } })
    }
    if (!signedIn || request.headers()['x-vagabond-account'] !== owner) return route.fulfill({ status: 401, json: {} })
    if (path === '/api/v1/account/hero-directory') return route.fulfill({ json: { canReadAllHeroes: true, canUseGmTools: true } })
    if (path === '/api/v1/heroes') return route.fulfill({ json: { items: [hero], total: 1, limit: 20, offset: 0 } })
    if (path === '/api/v1/heroes/' + id && request.method() === 'GET') return route.fulfill({ json: hero })
    if (path === '/api/v1/heroes/' + id && request.method() === 'PATCH') heroWrites += 1
    if (path === '/api/v1/campaigns') return route.fulfill({ json: { items: [campaign], total: 1, limit: 20, offset: 0 } })
    if (path === '/api/v1/campaigns/' + campaignId + '/desk') return route.fulfill({ json: { campaign, desk } satisfies CampaignDesk })
    return route.fulfill({ status: 503, json: {} })
  })

  const updateSession = async (value: boolean) => {
    signedIn = value
    await page.evaluate(() => window.dispatchEvent(new Event('vagabond:check-cloud-session')))
  }
  const openHero = async () => {
    await page.goto('/#ficha')
    await page.getByRole('link', { name: 'Heróis', exact: true }).click()
    await page.getByRole('button', { name: `Abrir ficha de ${hero.name}`, exact: true }).click()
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
  await openSessionTool(page, 'Notas')
  const notes = page.getByLabel('Anotações da sessão')
  const draftNotes = 'Anotação pendente antes da expiração'
  await notes.fill(draftNotes)
  await updateSession(false)
  await expect(page).toHaveURL(/\/ficha$/)
  await expect(page.locator('#gm').getByText(campaign.name, { exact: true })).toHaveCount(0)

  await openLogin(page)
  await expect(page.locator('.app-toast').filter({ hasText: 'Sua sessão terminou.' })).toBeVisible()
  await page.keyboard.press('Escape')
  await updateSession(true)
  await expect(page.getByRole('link', { name: 'Mesa', exact: true })).toBeVisible()
  await openCampaign()
  await openSessionTool(page, 'Notas')
  await expect(notes).toHaveValue(draftNotes)
  await closeSessionTools(page)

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
  await page.getByRole('button', { name: 'Diminuir · Pontos de Vida', exact: true }).click()
  await expect.poll(heroDraft).not.toBeNull()

  await page.getByRole('link', { name: 'Heróis', exact: true }).click()
  const library = page.getByRole('main', { name: 'Heróis', exact: true })
  await expect(library).not.toContainText('Sua sessão terminou.')
  await expect(library.getByRole('button', { name: 'Sair', exact: true })).toHaveCount(0)
  await logout(page)
  await expect(page.getByRole('button', { name: 'Entrar na conta', exact: true })).toBeVisible()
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
  const key = 'vagabond-cloud-hero:' + owner + ':' + id
  await context.addInitScript(({ key, localDraft }) => {
    localStorage.setItem(key, JSON.stringify(localDraft))
  }, { key, localDraft })

  const requests: string[] = []
  let newHero: HeroRecord | undefined
  await context.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    const method = request.method()
    if (path === '/api/v1/auth/config') return route.fulfill({ json: { enabled: true } })
    if (path === '/api/v1/auth/get-session') return route.fulfill({ json: { user: account } })
    if (request.headers()['x-vagabond-account'] !== owner) return route.fulfill({ status: 401, json: {} })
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
  const openLibrary = () => page.getByRole('link', { name: 'Heróis', exact: true }).click()
  const library = page.getByRole('main', { name: 'Heróis', exact: true })
  const openOriginal = async () => {
    await openLibrary()
    const original = library.getByRole('listitem').filter({ hasText: cloudName })
    await original.getByRole('button', { name: `Abrir ficha de ${cloudName}`, exact: true }).click()
    await expect(page.getByRole('heading', { name: draftName, exact: true })).toBeVisible()
  }
  await openOriginal()
  await expect(page.getByRole('status').filter({ hasText: 'rascunho local aberto' })).toBeVisible()
  await page.getByRole('button', { name: 'Diminuir · Pontos de Vida', exact: true }).click()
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
  await expect(library.getByRole('heading', { name: draftName, exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Ficha', exact: true }).click()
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
  await context.route(mapUrl, (route) => mapAvailable
    ? route.fulfill({ contentType: 'image/png', body: png })
    : route.fulfill({ status: 503, body: '' }))
  await context.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.pathname === '/api/v1/auth/config') return route.fulfill({ json: { enabled: true } })
    if (url.pathname === '/api/v1/auth/get-session') return route.fulfill({ json: { user: account } })
    if (url.pathname === '/api/v1/account/hero-directory') return route.fulfill({ json: { canReadAllHeroes: true, canUseGmTools: true } })
    if (request.headers()['x-vagabond-account'] !== owner) return route.fulfill({ status: 401, json: {} })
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
      if (!url.searchParams.has('urls')) return mapAvailable
        ? route.fulfill({ json: { items: [] } }) : route.fulfill({ status: 503, json: {} })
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
  const expectNotes = async (value: string) => {
    await openSessionTool(page, 'Notas')
    await expect(notes).toHaveValue(value)
    await closeSessionTools(page)
  }
  const exportDraft = async () => {
    const [download] = await Promise.all([
      page.waitForEvent('download'), page.getByRole('button', { name: 'Backup da mesa', exact: true }).click(),
    ])
    if (!mapAvailable) expect(download.suggestedFilename()).toBe('vagabond-mesa-parcial.json')
    return readGmBackup(await readFile(await download.path(), 'utf8'))
  }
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

  await expectNotes('')
  await openCampaign()
  if (!conflict) {
    await expect(page.getByRole('alert')).toHaveText('Não foi possível carregar ou salvar a campanha. Tente novamente.')
    await expect(page.locator('#gm .gm-notice').filter({ hasText: campaign.name })).toHaveCount(0)
    denied = false
    await page.getByRole('button', { name: 'Abrir mesa', exact: true }).click()
  }
  await expect(page.getByText(conflict ? 'Conflito de versões.' : 'Os mapas da nuvem estão indisponíveis.', { exact: false })).toBeVisible()
  await expectNotes(localNotes)
  const initialImageRequests = conflict ? 0 : 2
  expect(signedImageRequests).toBe(initialImageRequests)
  expect(await exportDraft()).toMatchObject({
    mapLibrary: [{ id: mapId, src: source }],
    sessions: [{ notes: localNotes, encounters: [{ underlay: { assetId: mapId, src: source } }] }],
  })

  await reopen()
  await expect(page.getByText(conflict ? 'A campanha não pôde ser reaberta.' : 'A sincronização não pôde ser retomada.', { exact: true })).toBeVisible()
  await expectNotes(localNotes)
  expect(signedImageRequests).toBe(initialImageRequests + 1)

  mapAvailable = true
  pauseMap = true
  const newNotes = 'Alteração feita durante a reabertura'
  try {
    await reopen()
    await expect.poll(() => Boolean(releaseMap)).toBe(true)
    await openSessionTool(page, 'Notas')
    await notes.fill(newNotes)
    await closeSessionTools(page)
  } finally { releaseMap?.() }
  await expect(page.getByText('A mesa mudou durante a reabertura. Seu rascunho foi mantido.', { exact: true })).toBeVisible()
  expect(await exportDraft()).toMatchObject({ sessions: [{ notes: newNotes }] })
  expect(writes).toEqual([])

  pauseMap = false
  await reopen()
  const finalNotes = conflict ? remoteNotes : newNotes
  await expect(page.locator('.gm-grid[data-has-underlay=true] canvas[data-battlefield=ready]')).toBeVisible()
  await expect(page.getByRole('status').filter({ hasText: 'Campanha salva na nuvem.' })).toBeVisible()
  await expectNotes(finalNotes)
  await openCampaign()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expectNotes(finalNotes)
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
  let databaseAvailable = true
  const restoredNote = 'Relógio recuperado pelo backup.'
  let releaseRestore: (() => void) | undefined

  for (const context of contexts) {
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
      if (path === '/auth/config') return route.fulfill({ json: { enabled: true } })
      if (path === '/auth/get-session') return route.fulfill({ json: { user: account } })
      if (path === '/account/hero-directory') return route.fulfill({ json: { canReadAllHeroes: true, canUseGmTools: true } })
      if (request.headers()['x-vagabond-account'] !== owner) return route.fulfill({ status: 401, json: {} })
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
        return route.fulfill({ status: 201, json: { asset, upload: { url: storage + '/storage/v1/object/upload/sign/' + assets.get(asset.id)!.bucket + '/' + campaignId + '/' + asset.id + '?token=' + ticket } } })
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
      if (path === imageBase && request.method() === 'GET') {
        return route.fulfill({ json: { items: [...assets.values()].map(({ asset }) => asset) } })
      }
      if (path === '/campaigns/' + campaignId && request.method() === 'PATCH') {
        if (!databaseAvailable) return route.fulfill({ status: 503, json: { error: { code: 'UNAVAILABLE' } } })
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
      await page.getByRole('link', { name: 'Heróis', exact: true }).click()
      await page.getByRole('button', { name: /^Abrir ficha de / }).click()
      await expect(page.getByRole('heading', { name: hero.name, exact: true })).toBeVisible()
      expect(await page.evaluate(() => localStorage.getItem('vagabond-character-draft'))).toBeNull()
      await page.goto('/#gm')
      await page.getByRole('button', { name: 'Campanhas na nuvem' }).click()
      await page.getByRole('button', { name: 'Abrir mesa' }).click()
      await expect(page.locator('#gm').getByText('Ruínas isoladas', { exact: true })).toBeVisible()
      if (page === first) {
        await openSessionTool(page, 'Notas')
        const notes = page.getByLabel('Anotações da sessão')
        databaseAvailable = false
        await notes.fill('Relógio revisado por Vera.')
        expect(desk.sessions[0].notes).toBe('')
        await expect(notes).toHaveValue('Relógio revisado por Vera.')
        await closeSessionTools(page)
        const failure = page.locator('.app-toast[data-severity="error"]')
        await expect(failure).toContainText('Falha ao salvar na nuvem.')
        databaseAvailable = true
        await failure.getByRole('button', { name: 'Tentar novamente', exact: true }).click()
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
        expect(backup.originals).toEqual([{ id: original!.asset.id, assetId: original!.asset.originalOf,
          name: 'Cisterna.png', src: 'data:image/png;base64,' + png.toString('base64') }])
        backup.table.sessions[0].notes = restoredNote
        assets.delete(original!.asset.id)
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
        expect(assets.get(original!.asset.id)?.data).toEqual(png)

        const offline = await browser.newContext({ baseURL, acceptDownloads: true })
        try {
          await offline.route('**/api/v1/**', (route) => route.abort())
          await enableGmAccount(offline)
          const local = await offline.newPage()
          await local.goto('/#gm')
          await local.getByRole('button', { name: 'Importar mesa', exact: true }).click()
          const importer = local.getByRole('dialog', { name: /^Importar mesa$/i })
          await importer.getByLabel('Arquivo JSON da mesa').setInputFiles({
            name: 'mesa.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)),
          })
          await importer.getByRole('button', { name: 'Substituir mesa', exact: true }).click()
          await expect(local.getByText('Mesa importada.', { exact: true })).toBeVisible()
          await local.reload()
          await expect(local.locator('.gm-grid[data-has-underlay=true] canvas[data-battlefield=ready]')).toBeVisible()
          const [reexport] = await Promise.all([
            local.waitForEvent('download'), local.getByRole('button', { name: 'Backup da mesa', exact: true }).click(),
          ])
          expect(JSON.parse(await readFile(await reexport.path(), 'utf8')).originals).toEqual(backup.originals)
        } finally { await offline.close() }
      } else {
        await openSessionTool(page, 'Notas')
        await expect(page.getByLabel('Anotações da sessão')).toHaveValue(restoredNote)
        await closeSessionTools(page)
        await expect(page.locator('.gm-grid[data-has-underlay=true] canvas[data-battlefield=ready]')).toBeVisible()
      }
      const guest = await page.evaluate(() => localStorage.getItem('vagabond-gm-table'))
      expect(guest ?? '').not.toContain(restoredNote)
    }
  } finally {
    releaseRestore?.()
    await Promise.all(contexts.map((context) => context.close()))
  }
})

test('saves on entering play and enables an explicit save after play changes', async ({ context, page }) => {
  const backup = readCharacterBackup(JSON.stringify(example))
  if (!('backup' in backup)) throw new Error('Invalid hero fixture')
  const initial = { ...backup.backup.state, name: 'Sílvia', tracking: undefined }
  await context.addInitScript((state) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices: state }))
  }, initial)
  let hero: HeroRecord | undefined
  const requests: string[] = []
  let failNextSave = true
  await context.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const { pathname } = new URL(request.url())
    if (pathname === '/api/v1/auth/config') return route.fulfill({ json: { enabled: true } })
    if (pathname === '/api/v1/auth/get-session') return route.fulfill({ json: { user: account } })
    if (pathname === '/api/v1/account/hero-directory') return route.fulfill({ json: { canReadAllHeroes: false, canUseGmTools: false } })
    if (pathname === '/api/v1/heroes' && request.method() === 'POST'
      || pathname === '/api/v1/heroes/' + id && request.method() === 'PATCH') {
      requests.push(request.method())
      if (request.method() === 'PATCH' && failNextSave) {
        failNextSave = false
        return route.fulfill({ status: 500, json: {} })
      }
      const { estado, revision } = request.postDataJSON() as { estado: HeroRecord['estado']; revision?: number }
      expect(revision).toBe(hero?.revision)
      hero = { id, name: estado.name, revision: (revision ?? 0) + 1, level: 1, ancestry: estado.ancestry, heroClass: estado.heroClass,
        estado, rulesetVersion, schemaVersion, createdAt: '', updatedAt: '', deletedAt: null, portraitVersion: null }
      return route.fulfill({ status: revision ? 200 : 201, json: hero })
    }
    return route.fulfill({ status: 404, json: {} })
  })
  await page.goto('/#ficha')
  await expect(page.getByRole('button', { name: 'Sair da conta', exact: true })).toBeVisible({ timeout: 18_000 })
  const header = page.locator('.character-heading')
  await expect(header.getByRole('button', { name: /Salvar|Guardar ficha/ })).toHaveCount(0)
  expect(requests).toEqual([])
  await header.getByRole('button', { name: 'Jogar', exact: true }).click()
  const actions = header.getByRole('group', { name: 'Ações da ficha' })
  const save = actions.getByRole('button', { name: 'Salvar alterações na nuvem' })
  const name = header.getByRole('heading', { name: 'Sílvia', exact: true })
  const identity = header.locator('.character-identity-line')
  const progress = header.locator('.character-progress')
  await expect(name).toBeVisible()
  await expect(identity).toBeVisible()
  await expect(progress).toContainText('Nível 1')
  await expect(progress).toContainText('0 XP')
  await expect(header.locator('.character-identity-icons .reference-marker-ancestry')).toBeVisible()
  await expect(header.locator('.character-identity-icons .reference-marker-class-identity')).toBeVisible()
  await expect(header.getByRole('button', { name: 'Jogar', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(header.getByRole('button', { name: 'Arquivos da ficha' })).toBeVisible()
  expect((await name.boundingBox())!.y).toBeLessThan((await identity.boundingBox())!.y)
  expect((await identity.boundingBox())!.y).toBeLessThan((await progress.boundingBox())!.y)
  await expect(save).toBeDisabled()
  expect(requests).toEqual(['POST'])
  const currentHp = Number((await page.locator('#play-hp-value').innerText()).split('/')[0])
  expect(currentHp).toBeGreaterThan(1)

  await page.setViewportSize({ width: 360, height: 800 })
  await expect(save).toBeHidden()
  await expect(header.getByRole('button', { name: 'Editar', exact: true })).toBeVisible()
  await expect(header.getByRole('button', { name: 'Jogar', exact: true })).toBeHidden()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  await page.getByRole('button', { name: 'Diminuir · Pontos de Vida', exact: true }).click()
  await expect(save).toBeEnabled()
  expect((await save.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  expect(requests).toEqual(['POST'])
  await save.click()
  const syncError = page.locator('.app-toast').filter({ hasText: 'A operação na nuvem falhou.' })
  await expect(syncError).toBeVisible()
  await expect(actions.getByRole('status')).toHaveCount(0)
  expect((await syncError.boundingBox())!.y).toBeGreaterThan((await actions.boundingBox())!.y)
  await save.click()
  await expect(save).toBeHidden()
  const savedNotice = page.locator('.app-toast').filter({ hasText: 'Ficha salva na nuvem.' })
  await expect(savedNotice).toBeInViewport({ ratio: 1 })
  await expect(savedNotice.locator('..')).toHaveCSS('position', 'fixed')
  await expect(savedNotice).toHaveCSS('pointer-events', 'none')
  const savedHeader = await header.boundingBox()
  await expect(savedNotice).toHaveCount(0, { timeout: 5000 })
  expect(await header.boundingBox()).toEqual(savedHeader)
  expect(requests).toEqual(['POST', 'PATCH', 'PATCH'])
  expect(hero?.estado.tracking?.hp).toBe(currentHp - 1)

  await header.getByRole('button', { name: 'Editar', exact: true }).click()
  await expect(save).toHaveCount(0)
  await header.getByRole('textbox', { name: 'Nome do personagem' }).fill('Sílvia do Bosque')
  await header.getByRole('button', { name: 'Salvar e jogar', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Salvar e jogar', exact: true }).click()
  await expect.poll(() => hero?.name).toBe('Sílvia do Bosque')
  await expect(save).toBeHidden()
  expect(requests).toEqual(['POST', 'PATCH', 'PATCH', 'PATCH'])
})
