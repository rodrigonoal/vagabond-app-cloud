import { expect, test } from '@playwright/test'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { battleFixture } from '../fixtures/gm-battle'
import { enableGmAccount } from './account-navigation'
import { savedGmTable } from './gm-workspace-navigation'
import { stage } from './gm-native'

if (process.env.GM_LIBRARY_ORIGIN) test.use({ baseURL: process.env.GM_LIBRARY_ORIGIN })
test.use({ serviceWorkers: 'block', viewport: { width: 1440, height: 900 } })

for (const fault of ['aborted', 'missing', 'stale', 'request', 'unauthorized', 'forbidden', 'render'] as const) {
  test('campaign recovery during a live presentation · ' + fault, async ({ page, context, baseURL }, info) => {
    test.setTimeout(120_000)
    page.setDefaultTimeout(20_000)
    if (!baseURL || !/^http:\/\/127\.0\.0\.1:\d+$/.test(baseURL)) throw new Error('Local rehearsal only')
    const seed = 'QA-Presentation-library-' + fault + '-' + Date.now()
    const { table, encounter, hero } = battleFixture()
    encounter.name = seed
    delete hero.cloudHeroId
    const errors: string[] = []
    const blocked: string[] = []
    const assets: string[] = []
    const campaign = { name: seed, id: '00000000-0000-4000-8000-000000000022', role: 'owner', revision: 1 }
    let active = true
    let reads = 0
    const english = fault === 'forbidden'
    const label = (pt: string, en: string) => english ? en : pt
    const missing = fault === 'aborted' || fault === 'missing' || fault === 'stale'
    const persistent = fault === 'missing' || fault === 'stale'
    context.on('weberror', event => errors.push(event.error().message))
    context.on('console', message => { if (message.text().startsWith('Audio attempt')) errors.push(message.text()) })
    context.on('request', request => {
      if (request.resourceType() === 'media' || /\.(wav|mp3|ogg|m4a|flac)(\?|$)/i.test(request.url())) errors.push(request.url())
    })
    await context.addInitScript(() => {
      const open = window.open
      window.open = (url, name) => open(url, name, 'popup,width=1280,height=720,left=600,top=40')
      for (const [object,key] of [[HTMLMediaElement.prototype,'play'],[window.speechSynthesis,'speak'],[AudioNode.prototype,'connect']] as const) {
        if (object) Reflect.set(object, key, new Proxy(Reflect.get(object, key), { apply(target, receiver, args) {
          console.error('Audio attempt ' + key)
          return Reflect.apply(target, receiver, args)
        }}))
      }
    })
    await enableGmAccount(context)
    await context.route('**/*', async route => {
      const request = route.request()
      const url = new URL(request.url())
      if (url.origin !== baseURL || request.method() !== 'GET') {
        blocked.push(request.method() + ' ' + request.url())
        return route.abort()
      }
      if (url.pathname === '/api/v1/campaigns') {
        expect(request.headers()['x-vagabond-account']).toBe('00000000-0000-4000-8000-000000000001')
        reads++
        const status = active && ({ request: 503, forbidden: 403, unauthorized: 401 } as Record<string,number>)[fault]
        if (status) return route.fulfill({ status, json: { error: { code: 'QA' } } })
        // A non-renderable React child fails during the actual component render.
        const item = active && fault === 'render' ? { ...campaign, name: { invalid: seed } } : campaign
        return route.fulfill({ json: { items: [item], total: 1, limit: 100, offset: 0 } })
      }
      if (url.pathname.startsWith('/api/')) {
        if (/^\/api\/v1\/(auth\/(config|get-session)|account\/hero-directory)$/.test(url.pathname)) return route.fallback()
        return route.fulfill({ json: { items: [], total: 0 } })
      }
      if (/^\/(assets\/CampaignLibrary-[\w-]+\.js|src\/cloud\/CampaignLibrary\.tsx)$/.test(url.pathname)) {
        assets.push(url.pathname + url.search)
        if (active && missing && request.frame().page() === page)
          return fault === 'aborted' ? route.abort('failed') : route.fulfill({ status: 404 })
      }
      // Only a subsequent version check sees an updated entry. The open GM
      // document and the popup are both the real, unmodified application.
      if (fault === 'stale' && url.pathname === '/gm' && request.resourceType() === 'fetch') {
        const original = await route.fetch()
        const body = (await original.text()).replace(/src="\/(?:assets\/main-[\w-]+\.js|src\/main\.tsx)"/, 'src="/assets/main-QA-next.js"')
        return route.fulfill({ response: original, body })
      }
      return route.continue()
    })
    await page.goto('/sobre')
    await page.evaluate(async ({ origin, key, save }) => {
      const session = await (await fetch('/api/v1/auth/get-session')).json()
      if (location.origin !== origin || session.user?.id !== '00000000-0000-4000-8000-000000000001' || localStorage.getItem(key))
        throw new Error('Expected a clean local GM fixture')
      localStorage.setItem(key, save)
    }, { origin: baseURL, key: gmStorageKey, save: gmBackup(table) })
    await page.goto('/gm')
    if (english) await page.getByRole('button', { name: 'EN — English' }).click()
    const button = (name: string) => page.getByRole('button', { name, exact: true }).first()
    const open = button(label('Campanhas na nuvem', 'Cloud campaigns'))
    const dialog = page.getByRole('dialog', { name: label('Campanhas', 'Campaigns'), exact: true })
    const retry = dialog.getByRole('button', { name: label('Tentar novamente', 'Try again') })
    const close = dialog.getByRole('button', { name: label('Fechar', 'Close'), exact: true }).first()
    const [player] = await Promise.all([context.waitForEvent('page'), button(label('Exibir aos jogadores', 'Show to players')).click()])
    await player.setViewportSize({ width: 1280, height: 720 })
    if (info.project.use.headless === false) {
      const windowId = async (target: typeof page) => (await (await context.newCDPSession(target)).send('Browser.getWindowForTarget')).windowId
      expect(await windowId(page)).not.toBe(await windowId(player))
    }
    const actor = page.locator('.gm-grid button[data-token="1"]')
    const mirror = player.locator('.gm-public-marker[data-token="1"]')
    await expect(mirror).toBeVisible()
    await page.bringToFront()
    const boards = await Promise.all([stage(page), stage(player)].map(locator => locator.elementHandle()))
    const inspector = page.getByRole('region', { name: label('Participante selecionado', 'Selected participant') })
    await actor.click()
    await actor.press('ArrowLeft')
    await expect(mirror).toHaveAttribute('data-x', '2')
    await expect(inspector).toBeVisible()
    expect(assets).toEqual([])
    if (fault === 'missing') {
      await button('Conjurar').click()
      await page.locator('.gm-spell-list').getByRole('button', { name: 'Congelar' }).click()
      await page.locator('.gm-grid [data-token="2"]').click()
      await page.locator('.gm-cast [data-result=pass]').click()
      await page.locator('.gm-cast').getByLabel('Dano', { exact: true }).fill('4')
    }
    await open.click()
    await expect(retry).toBeVisible()
    const feedback = dialog.getByRole('alert')
    await expect(feedback).toContainText(missing ? /carregar a biblioteca/i : fault === 'render' ? /exibir a biblioteca/i
      : fault === 'forbidden' ? /permission/i : fault === 'unauthorized' ? /sessão/i : /lista de campanhas/i)
    expect(assets).toHaveLength(1)
    expect(reads).toBe(missing ? 0 : 1)
    await page.screenshot({ path: info.outputPath('gm-fault.png') })
    await player.screenshot({ path: info.outputPath('player-fault.png') })
    if (persistent) {
      await retry.click()
      await expect.poll(() => assets.length).toBe(2)
      await expect(retry).toBeVisible()
      const update = dialog.getByRole('link', { name: /nova aba/i })
      if (fault === 'stale') {
        await expect(update).toBeVisible()
        await expect(update).toHaveAttribute('target', '_blank')
        await expect(update).toHaveAttribute('rel', /noopener/)
        await page.screenshot({ path: info.outputPath('gm-new-version.png') })
        const [fresh] = await Promise.all([context.waitForEvent('page'), update.click()])
        await expect(fresh).toHaveURL(baseURL + '/gm')
        await expect(fresh.locator('.gm-grid button[data-token="1"]')).toHaveAttribute('data-x', '2')
        expect(await fresh.evaluate(() => window.opener)).toBeNull()
        await fresh.getByRole('button', { name: 'Campanhas na nuvem' }).click()
        await expect(fresh.getByRole('dialog').getByText(seed, { exact: true })).toBeVisible()
        await fresh.close()
        await expect(dialog).toBeVisible()
      } else await expect(update).toHaveCount(0)
      await close.click()
      await expect(open).toBeFocused()
      if (fault === 'missing') {
        await expect(page.locator('.gm-cast').getByLabel('Dano', { exact: true })).toHaveValue('4')
        await page.keyboard.press('Escape')
      }
      await actor.press('ArrowDown')
      await expect(mirror).toHaveAttribute('data-y', '4')
      await button('Contar turno').click()
      await page.locator('.gm-turn-bar').getByRole('button', { name: /Nova rodada/ }).click()
      await expect.poll(async () => (await savedGmTable(page))?.sessions[0].time.round).toBe(table.sessions[0].time.round + 1)
      await open.click()
      await expect(retry).toBeVisible()
    } else {
      active = false
      await retry.click()
      await expect(dialog.getByText(seed, { exact: true })).toBeVisible()
      expect(reads).toBe(missing ? 1 : 2)
      expect(assets).toHaveLength(missing ? 2 : 1)
    }
    await close.click()
    await expect(open).toBeFocused()
    await expect(inspector).toBeVisible()
    await expect(actor).toHaveAttribute('aria-pressed', 'true')
    if (!persistent) {
      await button(label('Desfazer', 'Undo')).click()
      await expect(mirror).toHaveAttribute('data-x', '3')
    }
    await actor.press('ArrowLeft')
    await expect(mirror).toHaveAttribute('data-x', persistent ? '1' : '2')
    for (const board of boards) expect(await board.evaluate(node => node.isConnected)).toBe(true)
    expect((await savedGmTable(page))?.sessions[0].encounters[0].name).toBe(seed)
    await page.screenshot({ path: info.outputPath('gm-continued.png') })
    await player.screenshot({ path: info.outputPath('player-continued.png') })
    expect(errors).toEqual([])
    expect(blocked).toEqual([])
    console.log(JSON.stringify({ seed, assets, reads }))
  })
}
