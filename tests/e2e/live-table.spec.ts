
import { expect, test } from '@playwright/test'
import type { Locator, Page, TestInfo } from '@playwright/test'
import type { LiveScene } from '@vagabond/contracts/live-table'
import { diffCloudDesk, restoreCloudDesk, splitCloudDesk } from '@vagabond/domain/gm-cloud'
import { gmApplyDruidForm } from '@vagabond/domain/gm-size'
import { demoCampaign, demoName, startLiveDatabase } from '../fixtures/live-table'
import { largeDemoNames } from '../fixtures/live-table-large'
import { startLiveFrontends } from '../fixtures/live-table-web'
import { closeNavigation, openLogin, openNavigation, switchNavigationLanguage } from './account-navigation'
import type { DiceRollPage } from '@vagabond/contracts/dice'
import { selectChoice } from './selection'

async function login(page: Page, origin: string, credentials: { username: string; password: string }, mobile = false) {
  await page.goto(origin)
  if (mobile) await expect(page.locator('.masthead-toggle')).toBeVisible({ timeout: 20_000 })
  const form = await openLogin(page)
  await form.getByLabel('Usuário').fill(credentials.username)
  await form.getByLabel('Senha', { exact: true }).fill(credentials.password)
  await form.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(form).toBeHidden()
  await openNavigation(page)
  await page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Mesa', exact: true }).click()
}

async function archiveScreenshot(page: Page, info: TestInfo, name: string) {
  const path = info.outputPath(name + '.png')
  await page.screenshot({ path, animations: 'disabled' })
  await info.attach(name, { path, contentType: 'image/png' })
}

async function cell(map: Locator, x: number, y: number, touch = false) {
  await map.scrollIntoViewIfNeeded()
  const box = await map.boundingBox()
  if (!box) throw new Error('Map is not visible.')
  const position = { x: (x + .5) * box.width / 12, y: (y + .5) * box.height / 9 }
  if (touch) await map.tap({ position })
  else await map.click({ position })
}

async function gridPoint(map: Locator, x: number, y: number, columns = 12, rows = 9) {
  const box = (await map.boundingBox())!
  return { x: box.x + x * box.width / columns, y: box.y + y * box.height / rows }
}

async function beginDrag(page: Page, map: Locator, from: [number, number], to: [number, number], dimensions?: [number, number]) {
  const start = await gridPoint(map, ...from, ...dimensions ?? [])
  const target = await gridPoint(map, ...to, ...dimensions ?? [])
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(target.x, target.y, { steps: 4 })
}

async function visualLatency(page: Page, control: Locator, selector: string, value?: string) {
  await page.evaluate(({ selector, value }) => {
    const matches = () => {
      const current = document.querySelector(selector)
      return current && (value === undefined || current.textContent === value)
    }
    if (matches()) throw new Error('Timing requires a new visual state.')
    const metrics = window as Window & { liveLatency?: Promise<number> }
    metrics.liveLatency = new Promise((resolve) => {
      document.addEventListener('click', () => {
        const started = performance.now()
        const observer = new MutationObserver(() => {
          if (!matches()) return
          observer.disconnect()
          requestAnimationFrame(() => resolve(Math.round(performance.now() - started)))
        })
        observer.observe(document.body, { childList: true, subtree: true, attributes: true })
      }, { capture: true, once: true })
    })
  }, { selector, value })
  await control.click()
  return page.evaluate(() => (window as Window & { liveLatency?: Promise<number> }).liveLatency)
}

test('GM and two authenticated players share positions, retain edits and recover', async ({ browser }, info) => {
  test.setTimeout(180_000)
  const ports = [4273, 4274, 4275]
  const origins = ports.map((port) => 'http://127.0.0.1:' + port)
  const pilot = await startLiveDatabase(origins)
  const frontends = await startLiveFrontends(ports, pilot.api)
  const gmContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  const playerContext = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })
  const secondContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
  let releaseSave: (() => void) | undefined
  try {
    const legacy = await pilot.desk()
    const olderDesk = structuredClone(legacy.desk)
    delete olderDesk.encounters[0].state.tokens[2].instanceId
    delete olderDesk.encounters[0].state.overlays![0].instanceId
    expect((await pilot.call('gm', pilot.path, 'PATCH', {
      revision: legacy.campaign.revision, desk: diffCloudDesk(legacy.desk, olderDesk),
    })).status).toBe(200)
    const gm = await gmContext.newPage()
    const player = await playerContext.newPage()
    const second = await secondContext.newPage()
    await login(gm, origins[0], pilot.credentials.gm)
    await login(player, origins[1], pilot.credentials.player)
    await login(second, origins[2], pilot.credentials.second, true)
    await expect(player.getByText('Nenhum encontro ao vivo disponível.')).toBeVisible()
    await gm.getByRole('button', { name: 'Campanhas na nuvem' }).click()
    await gm.getByRole('listitem').filter({ hasText: demoCampaign }).getByRole('button', { name: 'Abrir mesa' }).click()
    await gm.getByRole('button', { name: 'Abrir Mesa ao Vivo', exact: true }).click()

    const setup = gm.getByRole('dialog', { name: 'Abrir Mesa ao Vivo' })
    await expect(setup).toBeVisible()
    await expect(setup.getByRole('combobox', { name: 'Controle · Lia', exact: true })).toBeDisabled()
    for (const name of ['Imagem de fundo', 'Altar secreto', 'Lia', 'Nilo', 'Bruma', 'Sentinela', 'Batedor']) {
      const shown = setup.getByRole('button', { name: 'Publicar · ' + name, exact: true })
      await expect(shown).toHaveAttribute('aria-pressed', 'false')
      await shown.click()
    }
    await selectChoice(setup.getByRole('combobox', { name: 'Controle · Lia', exact: true }), { label: 'Lia · fixture.1' })
    await selectChoice(setup.getByRole('combobox', { name: 'Controle · Nilo', exact: true }), { label: 'Nilo · fixture.2' })
    await selectChoice(setup.getByRole('combobox', { name: 'Controle · Bruma', exact: true }), { label: 'Lia · fixture.1' })
    await archiveScreenshot(gm, info, 'abertura')
    await setup.getByRole('button', { name: 'Abrir mesa', exact: true }).click()
    await expect(player.getByRole('heading', { name: demoName })).toBeVisible()
    await expect(second.getByRole('heading', { name: demoName })).toBeVisible()

    const playerMap = player.locator('.gm-public-map')
    const secondMap = second.locator('.gm-public-map')
    const gmLia = gm.locator('.gm-marker[data-token="1"]')
    const playerLia = playerMap.getByRole('button', { name: 'Lia', exact: true })
    const seenLia = secondMap.getByRole('img', { name: 'Lia', exact: true })
    const playerScene = async () => {
      const id = (await (await player.request.get(origins[1] + '/api/v1/live')).json())[0].id
      const response = await player.request.get(origins[1] + '/api/v1/live/' + id)
      expect(response.status()).toBe(200)
      return await response.json() as LiveScene
    }
    const originalScene = await playerScene()
    expect(originalScene.movement).toBe(false)
    expect(originalScene.tokens.some(({ name }) => name === 'Espião secreto')).toBe(false)
    expect(originalScene.overlays).toHaveLength(1)
    await expect(playerMap.locator('.gm-public-underlay')).toHaveJSProperty('naturalWidth', 720)
    await expect(playerMap.getByRole('img', { name: 'Sentinela', exact: true })).toBeVisible()

    await gm.getByRole('button', { name: 'Liberar movimento' }).click()
    await expect(player.getByRole('status').filter({ hasText: 'Movimento liberado' }).first()).toBeVisible()
    await expect(second.getByRole('status').filter({ hasText: 'Movimento liberado' }).first()).toBeVisible()

    const timings: Record<string, number | undefined> = {}
    timings.selection = await visualLatency(player, playerLia, '.live-tactics h2')
    const mapUsage = async (page: Page) => page.locator('.live-board').evaluate((workspace) => {
      const area = (element: Element) => element.clientWidth * element.clientHeight
      const map = workspace.querySelector('.live-player-map')!
      const board = workspace.querySelector('.gm-public-map')!
      const panel = workspace.querySelector('.live-tactics')
      const overlap = panel && getComputedStyle(panel).position === 'absolute' ? area(panel) : 0
      return { workspace: area(workspace), map: area(map), board: area(board), unoccluded: Math.round(100 * (area(map) - overlap) / area(workspace)) }
    })
    await expect(player.getByRole('combobox', { name: 'Peão', exact: true })).toHaveCount(0)
    await expect(player.getByRole('button', { name: 'Acompanhar', exact: true })).toHaveAttribute('aria-pressed', 'true')
    const remaining = player.getByRole('status', { name: 'Movimento restante', exact: true })
    await expect(remaining).toContainText('16 m restantes')
    const reach = playerMap.locator('[data-tactical="movement"]')
    await expect(reach.first()).toBeVisible()
    const initialCells = await reach.count()
    const desktopUsage = await mapUsage(player)
    await archiveScreenshot(player, info, 'tatico-desktop')
    const publishBefore = await playerScene()
    const localPosts: string[] = []
    const watchPreview = (request: import('@playwright/test').Request) => {
      if (request.method() !== 'GET' && request.url().includes('/api/v1/') && !request.url().endsWith('/presence')) localPosts.push(request.url())
    }
    player.on('request', watchPreview)
    const attack = player.locator('.live-action [data-action="melee"]').first()
    await expect(attack).toBeVisible()
    timings.attack = await visualLatency(player, attack, '.gm-public-action-area > span')
    await expect(player.locator('.live-action-info')).toBeVisible()
    await archiveScreenshot(player, info, 'ataque')
    timings.area = await visualLatency(player, player.getByRole('button', { name: 'Esfera', exact: true }),
      '.gm-map-area[data-variant="public"][data-tool="sphere"]')
    const companionOnMap = playerMap.getByRole('button', { name: 'Bruma', exact: true })
    const handle = (await playerMap.locator('[data-area-handle]').boundingBox())!
    const companion = await gridPoint(playerMap, Number(await companionOnMap.getAttribute('data-x')) + .5,
      Number(await companionOnMap.getAttribute('data-y')) + .5)
    await player.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2)
    await player.mouse.down()
    await player.mouse.move(companion.x, companion.y)
    await player.mouse.up()
    await expect(companionOnMap).toHaveAttribute('data-overlap', 'true')
    await expect(playerLia).toHaveAttribute('aria-pressed', 'true')
    await cell(playerMap, 7, 5)
    await expect(playerLia).toHaveAttribute('data-x', '2')
    const sphere = playerMap.locator('[data-tool="sphere"]')
    const placedSphere = await sphere.getAttribute('style')
    await beginDrag(player, playerMap, [2.5, 6.5], [3.5, 6.5])
    await expect(playerMap.locator('[data-drag-preview]')).toBeVisible()
    await player.keyboard.press('Escape')
    await player.mouse.up()
    await expect(sphere).toHaveAttribute('style', placedSphere!)
    await expect(playerMap.locator('[data-drag-preview]')).toHaveCount(0)
    timings.resize = await visualLatency(player, player.getByRole('button', { name: 'Aumentar Raio', exact: true }),
      '.live-area-axis strong', '4 m')
    await archiveScreenshot(player, info, 'esfera')
    await player.getByRole('button', { name: 'Aura', exact: true }).click()
    await selectChoice(player.getByRole('combobox', { name: 'Fonte da prévia', exact: true }), { label: 'Combustão' })
    await expect(player.locator('.live-area-quote')).toContainText('Mana')
    await expect(secondMap.locator('.gm-map-area[data-tool="sphere"]')).toHaveCount(0)
    await expect(playerScene()).resolves.toEqual(publishBefore)
    expect(localPosts).toEqual([])
    player.off('request', watchPreview)
    await archiveScreenshot(player, info, 'area-de-feitico')
    await player.getByRole('button', { name: 'Limpar área', exact: true }).click()
    timings.dice = await visualLatency(player, player.getByRole('button', { name: 'Rolador de dados', exact: true }), '.quick-dice-panel')
    const dice = player.locator('.quick-dice-panel')
    await expect(dice.locator('.quick-dice-attribution')).toHaveText('Personagem · Lia')
    await dice.getByRole('button', { name: 'Fechar rolador' }).focus()
    await player.locator('main.live-player').focus()
    await expect(dice).toBeVisible()
    await dice.getByRole('button', { name: 'Vantagem', exact: true }).click()
    await Promise.all([
      player.waitForResponse((response) => response.url().endsWith('/dice/roll') && response.ok()),
      dice.getByRole('button', { name: 'Rolar dados', exact: true }).click(),
    ])
    await expect(dice.locator('.quick-dice-chip').first()).toBeVisible()
    const diceHistory = await pilot.call('gm', '/dice/rolls?campaign=' + pilot.campaign.id)
    expect(diceHistory.status).toBe(200)
    expect((await diceHistory.json() as DiceRollPage).entries).toContainEqual(expect.objectContaining({ heroName: 'Lia', heroId: pilot.heroes[0].id }))
    await archiveScreenshot(player, info, 'dados')
    await dice.getByRole('button', { name: 'Fechar rolador' }).click()

    // Allow a normal GM autosave to leave the browser with the old revision,
    // then commit a player move before permitting that request to reach the API.
    const release = new Promise<void>((resolve) => { releaseSave = resolve })
    let held = false
    await gm.route('**/api/v1' + pilot.path, async (route) => {
      if (route.request().method() === 'PATCH' && !held) {
        held = true
        await release
      }
      await route.continue()
    })

    await gmLia.press('Shift+F10')
    await gm.getByRole('menuitem', { name: 'Editar marcador' }).click()
    const marker = gm.getByRole('dialog', { name: 'Editar Marcador' })
    await selectChoice(marker.getByRole('combobox', { name: 'Cor', exact: true }), 'purple')
    await marker.getByRole('button', { name: 'Salvar', exact: true }).click()
    await expect.poll(() => held, { timeout: 8000 }).toBe(true)
    await player.reload()
    await expect(playerLia).toHaveAttribute('aria-pressed', 'false')
    let moveRequests = 0
    player.on('request', (request) => { if (request.method() === 'POST' && request.url().endsWith('/moves')) moveRequests++ })
    const preview = playerMap.locator('[data-drag-preview]')
    await beginDrag(player, playerMap, [3.5, 7.5], [4.5, 7.5])
    await player.mouse.up()
    await expect(preview).toHaveCount(0)
    await expect(playerMap.getByRole('img', { name: 'Nilo', exact: true })).toHaveAttribute('data-x', '3')
    await player.evaluate(() => {
      const timing = window as Window & { dragFrame?: Promise<number> }
      timing.dragFrame = new Promise((resolve) => {
        const sample = (event: PointerEvent) => {
          if (!event.buttons) return
          document.removeEventListener('pointermove', sample, true)
          const started = performance.now()
          const observer = new MutationObserver(() => {
            if (!document.querySelector('[data-drag-preview]')) return
            observer.disconnect()
            requestAnimationFrame(() => resolve(Math.round(performance.now() - started)))
          })
          observer.observe(document.body, { childList: true, subtree: true })
        }
        document.addEventListener('pointermove', sample, true)
      })
    })
    await beginDrag(player, playerMap, [2.5, 6.5], [6.5, 6.5])
    await expect(preview).toHaveAttribute('data-x', '6')
    const previewMs = await player.evaluate(() => (window as Window & { dragFrame?: Promise<number> }).dragFrame)
    await expect(playerLia).toHaveAttribute('aria-pressed', 'true')
    await expect(playerLia).toHaveAttribute('data-x', '2')
    await expect(seenLia).toHaveAttribute('data-x', '2')
    await expect(player.locator('.live-drag-meter')).toContainText('Restariam 8 m')
    expect(moveRequests).toBe(0)
    await archiveScreenshot(player, info, 'arraste-desktop')
    const ack = player.waitForResponse((response) => response.url().endsWith('/moves') && response.ok())
    const moveStarted = Date.now()
    await player.mouse.up()
    await ack
    expect(moveRequests).toBe(1)
    const acceptedAt = Date.now()
    await expect(playerLia).toHaveAttribute('data-x', '6')
    await expect(remaining).toContainText('8 m restantes')
    await expect(seenLia).toHaveAttribute('data-x', '6', { timeout: 6000 })
    const playerPropagation = Date.now() - acceptedAt
    releaseSave?.()
    await expect(gmLia).toHaveAttribute('data-x', '6', { timeout: 10000 })
    await expect(gmLia).toHaveAttribute('data-color', 'purple')
    await expect(pilot.desk().then(({ desk }) => desk.encounters[0].state.tokens[0])).resolves.toMatchObject({ x: 6, y: 6, movement: { spent: 20 } })
    await expect(playerLia).toHaveAttribute('data-color', 'purple')
    const gmSettled = Date.now()
    const timing = { dragToFrameMs: previewMs, firstDropRequests: moveRequests, moveHttpMs: acceptedAt - moveStarted, secondPlayerAfterAckMs: playerPropagation, gmWithRebaseAfterAckMs: gmSettled - acceptedAt }

    await expect.poll(() => reach.count()).toBeLessThan(initialCells)
    await archiveScreenshot(player, info, 'movimento-primeiro-trecho')
    await beginDrag(player, playerMap, [6.5, 6.5], [8.5, 6.5])
    await expect(player.locator('.live-drag-meter')).toContainText('Restariam 4 m')
    await archiveScreenshot(player, info, 'arraste-segundo-trecho')
    await player.mouse.up()
    await expect(remaining).toContainText('4 m restantes')
    await archiveScreenshot(player, info, 'movimento-segundo-trecho')
    await beginDrag(player, playerMap, [8.5, 6.5], [7.5, 6.5])
    await expect(preview).toBeVisible()
    await player.keyboard.press('Escape')
    await player.mouse.up()
    await expect(preview).toHaveCount(0)
    expect(moveRequests).toBe(2)
    await beginDrag(player, playerMap, [8.5, 6.5], [11.5, 6.5])
    await expect(preview).toHaveAttribute('data-drag-preview', 'budget')
    await archiveScreenshot(player, info, 'arraste-sem-saldo')
    await player.mouse.up()
    expect(moveRequests).toBe(2)
    await expect(player.getByRole('alert')).toContainText('Movimento restante insuficiente.')
    await expect(playerLia).toHaveAttribute('data-x', '8')
    await expect(gmLia).toHaveAttribute('data-x', '8')

    // Ordinary GM map controls still reposition a player-controlled pawn.
    await beginDrag(player, playerMap, [8.5, 6.5], [7.5, 6.5])
    await expect(preview).toBeVisible()
    const gmMoveStarted = Date.now()
    await gmLia.press('ArrowRight')
    await expect(playerLia).toHaveAttribute('data-x', '9', { timeout: 6000 })
    await expect(seenLia).toHaveAttribute('data-x', '9', { timeout: 6000 })
    await expect(remaining).toContainText('4 m restantes')
    const gmMoveToPlayersMs = Date.now() - gmMoveStarted
    await expect(preview).toHaveCount(0)
    await player.mouse.up()
    expect(moveRequests).toBe(2)

    const secondNilo = secondMap.getByRole('button', { name: 'Nilo', exact: true })
    await expect(secondNilo).toHaveAttribute('aria-pressed', 'false')
    const mobile = await secondContext.newCDPSession(second)
    const touchFrom = await gridPoint(secondMap, 3.5, 7.5)
    const touchTo = await gridPoint(secondMap, 2.5, 7.5)
    let mobileMoves = 0
    second.on('request', (request) => { if (request.method() === 'POST' && request.url().endsWith('/moves')) mobileMoves++ })
    await mobile.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...touchFrom, id: 1 }] })
    await mobile.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...touchTo, id: 1 }] })
    await expect(secondMap.locator('[data-drag-preview]')).toHaveAttribute('data-x', '2')
    await expect(secondNilo).toHaveAttribute('data-x', '3')
    expect(mobileMoves).toBe(0)
    await archiveScreenshot(second, info, 'arraste-mobile')
    const secondAck = second.waitForResponse((response) => response.url().endsWith('/moves') && response.ok())
    await mobile.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await secondAck
    expect(mobileMoves).toBe(1)
    const secondAccepted = Date.now()
    await expect(secondNilo).toHaveAttribute('data-x', '2')
    await expect(gm.locator('.gm-marker[data-token="2"]')).toHaveAttribute('data-x', '2')
    const secondPlayerToIdleGmMs = Date.now() - secondAccepted
    const mobileRemaining = second.getByRole('status', { name: 'Movimento restante', exact: true })
    await expect(mobileRemaining).toContainText('28 m restantes')
    await second.getByRole('button', { name: 'Ataques', exact: true }).tap()
    await second.locator('.live-action button').first().tap()
    await expect(second.locator('.live-action-info')).toBeVisible()
    await archiveScreenshot(second, info, 'ataque-mobile')
    await second.getByRole('button', { name: 'Áreas', exact: true }).tap()
    await second.getByRole('button', { name: 'Esfera', exact: true }).tap()
    await cell(secondMap, 4, 3, true)
    await second.getByRole('button', { name: 'Aumentar Raio', exact: true }).tap()
    await expect(secondMap.locator('[data-tool="sphere"]')).toBeVisible()
    await archiveScreenshot(second, info, 'area-mobile')
    await second.getByRole('button', { name: 'Limpar área', exact: true }).tap()
    await expect(secondMap.locator('[data-tool="sphere"]')).toHaveCount(0)
    await second.getByRole('button', { name: 'Recolher painel tático' }).tap()
    await second.getByRole('button', { name: 'Movimento', exact: true }).tap()
    await expect(mobileRemaining).toContainText('28 m restantes')
    const viewport = second.getByLabel('Mapa dos jogadores', { exact: true })
    const bounds = (await viewport.boundingBox())!
    const point = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 }
    const touches = (span: number) => [{ x: point.x - span, y: point.y, id: 1 }, { x: point.x + span, y: point.y, id: 2 }]
    const fitWidth = (await secondMap.boundingBox())!.width
    const pinchFrom = await gridPoint(secondMap, 2.5, 7.5)
    const pinchStep = await gridPoint(secondMap, 3.5, 7.5)
    await mobile.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...pinchFrom, id: 1 }] })
    await mobile.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...pinchStep, id: 1 }] })
    const mobilePreview = secondMap.locator('[data-drag-preview]')
    await expect(mobilePreview).toBeVisible()
    await mobile.send('Input.dispatchTouchEvent', { type: 'touchStart',
      touchPoints: [{ ...pinchStep, id: 1 }, { x: pinchStep.x + 47, y: pinchStep.y, id: 2 }] })
    await expect(mobilePreview).toHaveCount(0)
    await mobile.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    expect(mobileMoves).toBe(1)
    await expect(secondNilo).toHaveAttribute('data-x', '2')
    await mobile.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: touches(30) })
    await mobile.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: touches(50) })
    await mobile.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect.poll(async () => (await secondMap.boundingBox())!.width).toBeGreaterThan(fitWidth * 1.2)
    const scrollBefore = await viewport.evaluate((map) => map.scrollLeft)
    await mobile.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...point, id: 1 }] })
    await mobile.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...point, x: point.x - 35, id: 1 }] })
    await mobile.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect.poll(() => viewport.evaluate((map) => map.scrollLeft)).toBeGreaterThan(scrollBefore)
    await expect(secondNilo).toHaveAttribute('data-x', '2')
    await second.getByRole('button', { name: 'Ajustar mapa à tela' }).click()
    await expect.poll(async () => Math.abs((await secondMap.boundingBox())!.width - fitWidth)).toBeLessThan(3)
    await expect(mobileRemaining).toContainText('28 m restantes')

    const bruma = playerMap.getByRole('button', { name: 'Bruma', exact: false })
    await bruma.click()
    const flight = player.getByRole('button', { name: /^Voo / })
    await flight.click()
    const bat = async () => (await playerScene()).tokens.find(({ name }) => name === 'Bruma')
    await expect.poll(async () => (await bat())?.movement?.mode).toBe('fly')
    await expect.poll(async () => (await pilot.desk()).desk.encounters[0].state.tokens[2].movementMode).toBe('fly')
    await expect(flight).toHaveAttribute('aria-pressed', 'true')
    await archiveScreenshot(player, info, 'criatura-voo')
    await player.getByRole('button', { name: /^Caminhada / }).click()
    await expect.poll(async () => (await bat())?.movement?.mode).toBe('walk')
    await expect(player.locator('.live-action-list')).toContainText(/Mordida|Bite/)
    await archiveScreenshot(player, info, 'criatura')
    await expect(remaining).toContainText('8 m restantes')
    await beginDrag(player, playerMap, [4.4, 6.55], [11.4, 8.55])
    await expect(preview).toHaveAttribute('data-drag-preview', 'bounds')
    await player.mouse.up()
    expect(moveRequests).toBe(2)
    await beginDrag(player, playerMap, [4.4, 6.55], [3.4, 4.55])
    await expect(preview).toHaveAttribute('data-x', '3')
    await expect(preview.locator('[data-facing="east"]')).toBeVisible()
    expect(await preview.locator('.gm-footprint-cell').count()).toBe(await bruma.locator('.gm-footprint-cell').count())
    await archiveScreenshot(player, info, 'arraste-criatura')
    await player.mouse.up()
    await expect(bruma).toHaveAttribute('data-x', '3')
    await expect(gm.locator('.gm-marker[data-token="3"]')).toHaveAttribute('data-x', '3')
    const brumaRecord = (await playerScene()).tokens.find(({ name }) => name === 'Bruma')?.movement
    expect(brumaRecord?.remaining).toBeCloseTo(20 - Math.hypot(1, 2) * 5, 8)
    await playerLia.click()
    await expect(remaining).toContainText('4 m restantes')
    await archiveScreenshot(gm, info, 'mestre')
    await archiveScreenshot(player, info, 'jogador')
    const mobileUsage = await mapUsage(second)
    await archiveScreenshot(second, info, 'jogador-mobile')

    await second.setViewportSize({ width: 320, height: 740 })
    await switchNavigationLanguage(second)
    await openNavigation(second)
    await second.getByRole('button', { name: 'Dark mode', exact: true }).click()
    await closeNavigation(second)
    await expect(second.locator('html')).toHaveAttribute('data-color-mode', 'dark')
    await expect(second.locator('.live-tactics-pawn')).toContainText('Dwarf · Rogue')
    const areaTab = second.getByRole('button', { name: 'Areas', exact: true })
    const diceButton = second.getByRole('button', { name: 'Dice roller', exact: true })
    const [areaBounds, diceBounds] = await Promise.all([areaTab.boundingBox(), diceButton.boundingBox()])
    expect(areaBounds!.x + areaBounds!.width).toBeLessThan(diceBounds!.x)
    await areaTab.click()
    await second.getByRole('button', { name: 'Sphere', exact: true }).click()
    const heading = second.locator('.live-tactics-heading')
    const [frame, pawnTitle, pawnSubtitle] = await Promise.all([
      heading.boundingBox(), heading.getByRole('heading', { name: 'Nilo', exact: true }).boundingBox(), heading.locator('small').boundingBox(),
    ])
    expect(pawnTitle!.y).toBeGreaterThanOrEqual(frame!.y)
    expect(pawnSubtitle!.y + pawnSubtitle!.height).toBeLessThanOrEqual(frame!.y + frame!.height)
    await archiveScreenshot(second, info, 'mobile-en-dark')
    await switchNavigationLanguage(player)
    await player.getByRole('button', { name: 'Dark mode', exact: true }).click()
    await expect(player.locator('.live-tactics-pawn')).toContainText('Fiend · Wizard')
    await archiveScreenshot(player, info, 'desktop-en-dark')
    await switchNavigationLanguage(player, 'pt')
    await player.getByRole('button', { name: 'Tema claro', exact: true }).click()

    console.log('Live Table layout', { desktopUsage, mobileUsage, ...timings })
    await info.attach('layout', { body: JSON.stringify({ desktopUsage, mobileUsage, ...timings }, null, 2), contentType: 'application/json' })

    await playerContext.setOffline(true)
    await player.evaluate(() => window.dispatchEvent(new Event('offline')))
    await expect(player.getByText('Reconectando…', { exact: true })).toBeVisible()
    await playerContext.setOffline(false)
    await player.reload()
    await expect(playerLia).toHaveAttribute('data-x', '9')
    await playerLia.press('Enter')
    await expect(player.getByLabel('Mapa dos jogadores', { exact: true })).toBeFocused()
    await expect(remaining).toContainText('4 m restantes')
    await player.getByRole('button', { name: 'Livre', exact: true }).click()
    await expect(remaining).toHaveCount(0)
    await beginDrag(player, playerMap, [9.5, 6.5], [.5, 6.5])
    await expect(preview).toHaveAttribute('data-drag-preview', 'within')
    await player.mouse.up()
    await expect(playerLia).toHaveAttribute('data-x', '0')
    await player.reload()
    await playerLia.click()
    await expect(player.getByRole('button', { name: 'Livre', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await beginDrag(player, playerMap, [.5, 6.5], [9.5, 6.5])
    await player.mouse.up()
    await expect(playerLia).toHaveAttribute('data-x', '9')
    await player.getByRole('button', { name: 'Acompanhar', exact: true }).click()
    await expect(remaining).toContainText('4 m restantes')
    await player.getByRole('button', { name: 'Novo turno', exact: true }).click()
    await expect(remaining).toContainText('16 m restantes')
    expect((await playerScene()).tokens.find(({ name }) => name === 'Bruma')?.movement).toEqual(brumaRecord)
    await player.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Ficha', exact: true }).click()
    await expect(player.locator('#ficha')).toBeVisible()
    await expect(player.locator('#ficha')).toContainText('Lia')
    let extraPolls = 0
    const countPoll = (request: import('@playwright/test').Request) => { if (new URL(request.url()).pathname.startsWith('/api/v1/live')) extraPolls++ }
    player.on('request', countPoll)
    await player.waitForTimeout(2300)
    player.off('request', countPoll)
    expect(extraPolls).toBe(0)
    await player.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Mesa', exact: true }).click()
    await expect(playerLia).toHaveAttribute('data-x', '9')
    await expect(playerLia).toHaveAttribute('aria-pressed', 'true')
    await expect(remaining).toContainText('16 m restantes')
    await gm.getByRole('button', { name: 'Pausar movimento' }).click()
    await expect(player.getByRole('status').filter({ hasText: 'Movimento pausado' }).first()).toBeVisible()
    await gm.getByRole('button', { name: 'Liberar movimento' }).click()
    await expect(player.getByRole('status').filter({ hasText: 'Movimento liberado' }).first()).toBeVisible()
    await beginDrag(player, playerMap, [9.5, 6.5], [10.5, 6.5])
    await expect(preview).toBeVisible()
    const beforeRevocation = moveRequests
    await gm.getByRole('button', { name: 'Publicação e controle', exact: true }).click()
    const manage = gm.getByRole('dialog', { name: 'Publicação e Controle' })
    await selectChoice(manage.getByRole('combobox', { name: 'Controle · Lia', exact: true }), { label: 'Somente Mestre' })
    await manage.getByRole('button', { name: 'Salvar publicação' }).click()
    await expect(playerMap.getByRole('img', { name: 'Lia', exact: true })).toBeVisible()
    await expect(preview).toHaveCount(0)
    await player.mouse.up()
    expect(moveRequests).toBe(beforeRevocation)
    await expect(playerMap.locator('.gm-public-action-area > span')).toHaveCount(0)
    await expect(player.locator('.live-tactics')).toHaveCount(0)

    // Use the canonical GM transformation on the existing controlled player marker.
    const beforeForm = await pilot.desk()
    const table = restoreCloudDesk(beforeForm.desk)!
    const nilo = table.heroes[1]
    nilo.heroClass = 'Druida'
    nilo.level = 10
    const transformed = gmApplyDruidForm(table, 1, 1, nilo.id, {
      profileId: 'lizard-giant-draco', variant: 0, ownActions: false, continual: false,
    })
    const form = transformed.sessions[0].encounters[0].tokens[1]
    expect(form.footprint?.count).toBeGreaterThan(1)
    expect((await pilot.call('gm', pilot.path, 'PATCH', {
      revision: beforeForm.campaign.revision, desk: diffCloudDesk(beforeForm.desk, splitCloudDesk(transformed)),
    })).status).toBe(200)
    await second.getByRole('button', { name: 'Clear area', exact: true }).click()
    await second.getByRole('button', { name: 'Movement', exact: true }).click()
    await expect(secondNilo).toHaveAttribute('data-silhouette', 'true')
    const occupied = form.footprint!.cells[0]
    const formFrom = await gridPoint(secondMap, form.x + occupied.x + .5, form.y + occupied.y + .5)
    const formTo = await gridPoint(secondMap, form.x + occupied.x + 1.5, form.y + occupied.y + .5)
    await mobile.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...formFrom, id: 1 }] })
    await mobile.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...formTo, id: 1 }] })
    await expect(mobilePreview).toHaveAttribute('data-x', String(form.x + 1))
    expect(await mobilePreview.locator('.gm-footprint-cell').count()).toBe(form.footprint!.count)
    await archiveScreenshot(second, info, 'arraste-transformado')
    await mobile.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(secondNilo).toHaveAttribute('data-x', String(form.x + 1))
    expect(mobileMoves).toBe(2)

    await gm.getByRole('button', { name: 'Encerrar', exact: true }).click()
    await gm.getByRole('button', { name: 'Encerrar sessão', exact: true }).click()
    await expect(player.getByText('Nenhum encontro ao vivo disponível.')).toBeVisible()
    const final = (await pilot.desk()).desk
    expect(final.encounters[0].state.tokens[0]).toMatchObject({ x: 9, movement: { spent: 0 } })
    expect(final.head.heroes[0].color).toBe('purple')
    console.log('Live Table timing (ms)', { ...timing, gmMoveToPlayersMs, secondPlayerToIdleGmMs })
    await info.attach('sincronizacao', { body: JSON.stringify({ ...timing, gmMoveToPlayersMs, secondPlayerToIdleGmMs }, null, 2), contentType: 'application/json' })
  } finally {
    releaseSave?.()
    await Promise.all([gmContext.close(), playerContext.close(), secondContext.close()])
    await frontends.close()
    await pilot.close()
  }
})

test('three large encounters exercise Rush, map navigation and simultaneous play', async ({ browser }, info) => {
  test.setTimeout(220_000)
  const ports = [4323, 4324, 4325]
  const origins = ports.map((port) => 'http://127.0.0.1:' + port)
  const pilot = await startLiveDatabase(origins, undefined, { largeEncounters: true })
  const frontends = await startLiveFrontends(ports, pilot.api)
  const gmContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  const playerContext = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })
  const secondContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
  try {
    const [gm, player, second] = await Promise.all([gmContext.newPage(), playerContext.newPage(), secondContext.newPage()])
    await login(gm, origins[0], pilot.credentials.gm)
    await login(player, origins[1], pilot.credentials.player)
    await login(second, origins[2], pilot.credentials.second, true)
    await gm.getByRole('button', { name: 'Campanhas na nuvem' }).click()
    await gm.getByRole('listitem').filter({ hasText: demoCampaign }).getByRole('button', { name: 'Abrir mesa' }).click()
    const map = (page: Page) => page.locator('.gm-public-map')
    const viewport = (page: Page) => page.locator('.gm-public-viewport')
    const pawn = (page: Page, name: string) => map(page).getByRole('button', { name, exact: true })
    const seen = (page: Page, name: string) => map(page).getByRole('img', { name, exact: true })
    const preview = (page: Page) => map(page).locator('[data-drag-preview]')
    const reach = (page: Page) => map(page).locator('[data-tactical="movement"]')
    const budget = (page: Page) => page.getByRole('status', { name: 'Movimento restante', exact: true })
    const rush = (page: Page) => page.getByRole('button', { name: /^Correr/ })
    const posts = new Map<Page, string[]>([[player, []], [second, []]])
    for (const [page, writes] of posts) page.on('request', (request) => {
      if (request.method() === 'POST' && request.url().includes('/api/v1/live/') && !request.url().endsWith('/presence')) {
        writes.push(new URL(request.url()).pathname.split('/').at(-1)!)
      }
    })
    let roomPath = ''
    let measuring = false
    const traffic = { discovery: 0, active: 0, gmDeskBytes: [] as number[] }
    for (const page of [player, second]) page.on('request', (request) => {
      if (!measuring || request.method() !== 'GET') return
      const path = new URL(request.url()).pathname
      if (path === '/api/v1/live') traffic.discovery++
      if (path === '/api/v1' + roomPath) traffic.active++
    })
    gm.on('response', async (reply) => {
      if (!measuring || !reply.ok() || !reply.url().endsWith(pilot.path + '/desk')) return
      const body = await reply.body().catch(() => undefined)
      if (body) traffic.gmDeskBytes.push(body.length)
    })
    const inspect = async () => await (await player.request.get(origins[1] + '/api/v1' + roomPath)).json() as LiveScene
    async function open(name: string, dimensions: [number, number], controllers: Record<string, string>) {
      const current = gm.getByRole('combobox', { name: 'Encontro', exact: true })
      if ((await current.textContent())?.trim() !== name) await selectChoice(current, { label: name })
      await gm.getByRole('button', { name: 'Abrir Mesa ao Vivo', exact: true }).click()
      const setup = gm.getByRole('dialog', { name: 'Abrir Mesa ao Vivo', exact: true })
      await expect(setup.getByRole('heading', { name, exact: true })).toBeVisible()
      for (const label of ['Imagem de fundo', 'Aura publicada', 'Linha publicada', 'Sentinela', 'Guardião', ...Object.keys(controllers)]) {
        await setup.getByRole('button', { name: 'Publicar · ' + label, exact: true }).click()
      }
      for (const [name, owner] of Object.entries(controllers)) {
        await selectChoice(setup.getByRole('combobox', { name: 'Controle · ' + name, exact: true }), { label: owner })
      }
      await setup.getByRole('button', { name: 'Abrir mesa', exact: true }).click()
      await gm.getByRole('button', { name: 'Liberar movimento' }).click()
      for (const page of [player, second]) {
        await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
        await expect(page.locator('.live-player-status')).toContainText('Conectado')
        await expect(page.locator('.live-player-status')).toContainText('Movimento liberado')
      }
      const rooms = await (await player.request.get(origins[1] + '/api/v1/live')).json()
      roomPath = '/live/' + rooms[0].id
      measuring = true
      const scene = await inspect()
      expect([scene.grid.columns, scene.grid.rows]).toEqual(dimensions)
      expect(scene.overlays).toHaveLength(2)
      expect(JSON.stringify(scene)).not.toMatch(/Vigia oculto|Barreira oculta|Área oculta/)
      await expect(map(player).locator('.gm-public-underlay')).toHaveJSProperty('naturalWidth', dimensions[0] * 16)
    }
    const end = async () => {
      measuring = false
      await gm.getByRole('button', { name: 'Encerrar', exact: true }).click()
      await gm.getByRole('button', { name: 'Encerrar sessão', exact: true }).click()
      await expect(player.getByText('Nenhum encontro ao vivo disponível.')).toBeVisible()
      await expect(second.getByText('Nenhum encontro ao vivo disponível.')).toBeVisible()
    }
    function response(page: Page, action: string) {
      return page.waitForResponse((response) => response.url().endsWith('/' + action) && response.request().method() === 'POST' && response.ok())
    }
    async function change(page: Page, action: string, control: Locator) {
      const ack = response(page, action)
      await control.click()
      return (await ack).json()
    }
    async function drag(from: [number, number], dest: [number, number], dimensions: [number, number],
      expected: { x: number; y: number; fit?: string }, screenshot?: string) {
      const count = posts.get(player)!.length
      await watchDrag(player)
      await beginDrag(player, map(player), from, dest, dimensions)
      await expect(preview(player)).toHaveAttribute('data-x', String(expected.x))
      await expect(preview(player)).toHaveAttribute('data-y', String(expected.y))
      await expect(preview(player)).toHaveAttribute('data-drag-preview', expected.fit ?? 'within')
      expect(posts.get(player)).toHaveLength(count)
      if (screenshot) await archiveScreenshot(player, info, screenshot)
      const ack = response(player, 'moves')
      await player.mouse.up()
      const result = await ack
      await result.finished()
      expect(result.request().postDataJSON()).toMatchObject({ x: expected.x, y: expected.y })
      const accepted = await result.json()
      expect(accepted).toMatchObject({ x: expected.x, y: expected.y })
      const at = Date.now()
      await expect(map(second).locator(`[data-live-pawn="${accepted.pawn}"]`)).toHaveAttribute('data-x', String(expected.x))
      await expect(map(second).locator(`[data-live-pawn="${accepted.pawn}"]`)).toHaveAttribute('data-y', String(expected.y))
      desktopSamples.push({ preview: (await dragFrame(player))!, confirmation: result.request().timing().responseEnd, remote: Date.now() - at })
      expect(posts.get(player)).toHaveLength(count + 1)
      return result
    }
    const frames: Record<string, number | number[] | object> = {}
    const desktopSamples: { preview: number; confirmation: number; remote: number }[] = []
    async function watchDrag(page: Page) {
      await page.evaluate(() => {
        const sample = (event: PointerEvent) => {
          if (!event.buttons) return
          document.removeEventListener('pointermove', sample, true)
          const started = performance.now()
          const observer = new MutationObserver(() => {
            if (!document.querySelector('[data-drag-preview]')) return
            observer.disconnect()
            requestAnimationFrame(() => resolve(Math.round(performance.now() - started)))
          })
          observer.observe(document.body, { childList: true, subtree: true })
        }
        let resolve!: (ms: number) => void
        const metrics = window as Window & { previewMs?: Promise<number> }
        metrics.previewMs = new Promise((done) => { resolve = done })
        document.addEventListener('pointermove', sample, true)
      })
    }
    const dragFrame = (page: Page) => page.evaluate(() => (window as Window & { previewMs?: Promise<number> }).previewMs)
    const dimensions: [number, number] = [50, 40]
    await open(largeDemoNames[1], dimensions, {
      Lia: 'Lia · fixture.1', Nilo: 'Nilo · fixture.2', Mara: 'Mara · fixture.1', Bruma: 'Lia · fixture.1',
    })
    await pawn(player, 'Mara').click()
    await expect(budget(player)).toContainText('16 m restantes')
    await expect(rush(player)).toContainText('16 m · 1 Ação')
    const baseReach = await reach(player).count()
    await watchDrag(player)
    const first = await drag([18.5, 19.5], [22.5, 19.5], dimensions, { x: 22, y: 19 })
    const acceptedAt = Date.now()
    frames.desktopPreview = (await dragFrame(player))!
    await expect(budget(player)).toContainText('8 m restantes')
    await expect(seen(second, 'Mara')).toHaveAttribute('data-x', '22')
    await expect(gm.locator('.gm-marker[data-token="3"]')).toHaveAttribute('data-x', '22')
    const firstTiming = await first.request().timing()
    frames.confirmation = Math.round(firstTiming.responseEnd)
    frames.remoteAfterAck = Date.now() - acceptedAt
    await archiveScreenshot(player, info, 'varzea-acao-correr')
    const raised = await change(player, 'rush', rush(player))
    expect(raised.movement).toMatchObject({ remaining: 60, maximum: 80, rushDeclared: 40 })
    await expect(budget(player)).toContainText('24 m restantes')
    expect(await reach(player).count()).toBeGreaterThan(baseReach)
    // The unpublished wall and pawn at x24 do not change what the player can see or do.
    await drag([22.5, 19.5], [24.5, 19.5], dimensions, { x: 24, y: 19 }, 'varzea-correr')
    await expect(budget(player)).toContainText('20 m restantes')
    await player.reload()
    await pawn(player, 'Mara').click()
    await expect(budget(player)).toContainText('20 m restantes')
    await expect(player.getByText('Corrida registrada')).toBeVisible()
    await change(player, 'tracking', player.getByRole('button', { name: 'Livre', exact: true }))
    await drag([24.5, 19.5], [33.5, 18.5], dimensions, { x: 33, y: 18 })
    await change(player, 'tracking', player.getByRole('button', { name: 'Acompanhar', exact: true }))
    await expect(budget(player)).toContainText('20 m restantes')
    const resetSeenByGm = gm.waitForResponse(async (response) => {
      if (!response.url().endsWith(pilot.path + '/desk') || !response.ok()) return false
      const { desk } = await response.json() as Awaited<ReturnType<typeof pilot.desk>>
      const current = desk.encounters.find(({ state }) => state.name === largeDemoNames[1])?.state.tokens.find(({ name }) => name === 'Mara')
      return current?.x === 33 && current.movement?.origin.x === 33 && current.movement.rush === undefined
    })
    await change(player, 'new-turn', player.getByRole('button', { name: 'Novo turno', exact: true }))
    await expect(budget(player)).toContainText('16 m restantes')
    await resetSeenByGm
    await expect(gm.locator('.gm-marker[data-token="3"]')).toHaveAttribute('data-x', '33')

    await beginDrag(player, map(player), [33.5, 18.5], [35.5, 18.5], dimensions)
    await expect(preview(player)).toBeVisible()
    const gmStarted = Date.now()
    await gm.locator('.gm-marker[data-token="3"]').press('ArrowRight')
    await expect(preview(player)).toHaveCount(0, { timeout: 8000 })
    await expect(seen(second, 'Mara')).toHaveAttribute('data-x', '34')
    frames.gmToBothPlayers = Date.now() - gmStarted
    const afterGm = posts.get(player)!.length
    await player.mouse.up()
    expect(posts.get(player)).toHaveLength(afterGm)

    await pawn(player, 'Bruma').click()
    await expect(rush(player)).toContainText('4 m')
    await change(player, 'mode', player.getByRole('button', { name: /^Voo/ }))
    await expect(rush(player)).toContainText('24 m')
    frames.rushRange = (await visualLatency(player, rush(player), '.live-rush-used'))!
    await expect(budget(player)).toContainText('48 m restantes')
    frames.rangeCells = await reach(player).count()
    await player.getByRole('button', { name: 'Mostrar alcance restante' }).click()
    await expect(reach(player)).toHaveCount(0)
    const rangeSamples: number[] = []
    const showRange = player.getByRole('button', { name: 'Mostrar alcance restante' })
    for (let sample = 0; sample < 3; sample++) {
      if (sample) await showRange.click()
      await expect(reach(player)).toHaveCount(0)
      rangeSamples.push((await visualLatency(player, showRange, '.gm-public-map [data-tactical="movement"]'))!)
      await expect(reach(player)).toHaveCount(frames.rangeCells as number)
    }
    frames.rangePaint = rangeSamples
    frames.desktopFitCell = await map(player).evaluate((element) => parseFloat(getComputedStyle(element).getPropertyValue('--gm-cell')))
    await watchDrag(player)
    const long = await drag([16.5, 16.5], [36.5, 16.5], dimensions, { x: 36, y: 16 })
    frames.longFlightConfirmation = Math.round(long.request().timing().responseEnd)
    frames.longFlightPreview = (await dragFrame(player))!
    await expect(budget(player)).toContainText('8 m restantes')
    await change(player, 'mode', player.getByRole('button', { name: /^Caminhada/ }))
    await expect(budget(player)).toContainText('0 m restantes')
    await expect(player.getByText('Corrida registrada')).toContainText('24 m')
    await expect((await inspect()).tokens.find(({ name }) => name === 'Bruma')?.movement?.rushDeclared).toBe(60)

    await pawn(player, 'Lia').click()
    const localOnly = posts.get(player)!.length
    await player.locator('.live-action [data-action="melee"]').first().click()
    await expect(map(player).locator('.gm-public-action-area > span').first()).toBeVisible()
    await pawn(second, 'Nilo').tap()
    await second.getByRole('button', { name: 'Ataques', exact: true }).tap()
    await second.locator('.live-action [data-action="ranged"]').first().tap()
    await expect(second.locator('.live-action-info')).toContainText('Confira visão')
    const spheres = map(player).locator('.gm-map-area[data-tool="sphere"]')
    frames.areaFrame = (await visualLatency(player, player.getByRole('button', { name: 'Esfera', exact: true }),
      '.gm-map-area[data-tool="sphere"]'))!
    await selectChoice(player.getByRole('combobox', { name: 'Fonte da prévia' }), { value: 'burn' })
    for (let step = 0; step < 7; step++) await player.getByRole('button', { name: 'Aumentar Raio' }).click()
    await expect(spheres).toBeVisible()
    const handle = map(player).locator('[data-area-handle]')
    const areaStart = (await handle.boundingBox())!
    const areaEnd = await gridPoint(map(player), 20.5, 15.5, ...dimensions)
    await player.mouse.move(areaStart.x + areaStart.width / 2, areaStart.y + areaStart.height / 2)
    await player.mouse.down()
    await player.mouse.move(areaEnd.x, areaEnd.y)
    await player.mouse.up()
    expect((await handle.boundingBox())!.x).not.toBe(areaStart.x)
    await expect(player.locator('.live-area-quote')).toContainText('Mana')
    await expect(map(second).locator('.gm-map-area[data-tool="sphere"]')).toHaveCount(0)
    expect(posts.get(player)).toHaveLength(localOnly)
    expect(posts.get(second)).toHaveLength(0)
    frames.simultaneousOverlays = await map(player).locator('.gm-map-area').count()
    await archiveScreenshot(player, info, 'varzea-area-e-publicacao')
    await end()

    const dungeon: [number, number] = [40, 30]
    await open(largeDemoNames[0], dungeon, { Lia: 'Lia · fixture.1', Nilo: 'Nilo · fixture.2', Fagulha: 'Nilo · fixture.2' })
    await pawn(player, 'Lia').click()
    await player.locator('.live-action [data-action="melee"]').first().click()
    await expect(map(player).locator('.gm-public-action-area > span').first()).toBeVisible()
    await drag([4.5, 5.5], [6.5, 5.5], dungeon, { x: 6, y: 5 })
    await expect(budget(player)).toContainText('10 m restantes')
    await expect(map(player).locator('.gm-public-action-area')).toHaveCount(0)
    await drag([6.5, 5.5], [7.5, 4.5], dungeon, { x: 7, y: 4 }, 'cisterna-deslocamento')
    const dungeonScene = await inspect()
    expect(dungeonScene.tokens.find(({ name }) => name === 'Lia')?.movement?.remaining).toBeCloseTo(25 - Math.sqrt(50), 8)
    const touch = await secondContext.newCDPSession(second)
    // Fagulha's label can overlap Nilo after the first move on the compact map.
    for (const [fromX, toX] of [[6, 7], [7, 6]]) {
      const from = await gridPoint(map(second), fromX + .5, 6.5, ...dungeon)
      const to = await gridPoint(map(second), toX + .5, 6.5, ...dungeon)
      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...from, id: 1 }] })
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...to, id: 1 }] })
      await expect(preview(second)).toHaveAttribute('data-x', String(toX))
      const confirmed = response(second, 'moves')
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      expect(await (await confirmed).json()).toMatchObject({ x: toX, y: 6 })
      await expect(pawn(second, 'Nilo')).toHaveAttribute('data-x', String(toX))
    }
    await pawn(second, 'Fagulha').tap()
    await second.getByRole('button', { name: 'Movimento', exact: true }).tap()
    await change(second, 'rush', rush(second))
    await expect(budget(second)).toContainText('32 m restantes')
    await second.getByRole('button', { name: 'Recolher painel tático' }).tap()
    const widthBefore = (await map(second).boundingBox())!.width
    const zoomPoint = await gridPoint(map(second), 13, 11, ...dungeon)
    const pair = (distance: number) => [{ x: zoomPoint.x - distance, y: zoomPoint.y, id: 1 }, { x: zoomPoint.x + distance, y: zoomPoint.y, id: 2 }]
    const zoomStarted = Date.now()
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pair(24) })
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pair(45) })
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect.poll(async () => (await map(second).boundingBox())!.width).toBeGreaterThan(widthBefore * 1.5)
    frames.mobileZoom = Date.now() - zoomStarted
    frames.mobileZoomCell = await map(second).evaluate((element) => parseFloat(getComputedStyle(element).getPropertyValue('--gm-cell')))
    frames.mobileZoomWindow = await viewport(second).evaluate((element) => element.clientWidth)
    const startScroll = await viewport(second).evaluate((element) => element.scrollLeft)
    const panPoint = await gridPoint(map(second), 18, 12, ...dungeon)
    const panStarted = Date.now()
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...panPoint, id: 1 }] })
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...panPoint, x: panPoint.x - 42, id: 1 }] })
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect.poll(() => viewport(second).evaluate((element) => element.scrollLeft)).toBeGreaterThan(startScroll + 20)
    frames.mobilePan = Date.now() - panStarted
    await second.getByRole('button', { name: 'Ajustar mapa à tela' }).tap()
    await expect.poll(async () => (await map(second).boundingBox())!.width).toBeLessThan(widthBefore * 1.2)
    frames.mobileFitCell = await map(second).evaluate((element) => parseFloat(getComputedStyle(element).getPropertyValue('--gm-cell')))
    const from = await gridPoint(map(second), 4.5, 7.5, ...dungeon)
    const to = await gridPoint(map(second), 10.5, 6.5, ...dungeon)
    const secondWrites = posts.get(second)!.length
    const beforeDrag = (await map(second).boundingBox())!
    await watchDrag(second)
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...from, id: 1 }] })
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...to, id: 1 }] })
    await expect(preview(second)).toHaveAttribute('data-x', '10')
    await expect(preview(second)).toHaveAttribute('data-y', '6')
    frames.mobilePreview = (await dragFrame(second))!
    frames.collapsedMapShift = (await map(second).boundingBox())!.y - beforeDrag.y
    expect(frames.collapsedMapShift).toBe(0)
    await expect(second.locator('.live-tactics')).toHaveAttribute('data-open', 'false')
    expect(posts.get(second)).toHaveLength(secondWrites)
    await archiveScreenshot(second, info, 'cisterna-mobile-correr')
    const mobileAck = response(second, 'moves')
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    const confirmed = await mobileAck
    expect(confirmed.request().postDataJSON()).toMatchObject({ x: 10, y: 6 })
    const touchMove = await confirmed.json()
    expect(touchMove).toMatchObject({ x: 10, y: 6 })
    expect(touchMove.movement.remaining).toBeCloseTo(80 - Math.hypot(6, 1) * 5, 8)
    frames.collapsedDrag = { preview: [10, 6], accepted: [touchMove.x, touchMove.y], remainingFeet: touchMove.movement.remaining,
      chargedFeet: 80 - touchMove.movement.remaining, confirmation: confirmed.request().timing().responseEnd }
    expect(posts.get(second)).toHaveLength(secondWrites + 1)
    await expect(seen(player, 'Fagulha')).toHaveAttribute('data-x', '10')
    const sheetReturn: number[] = []
    for (let visit = 0; visit < 2; visit++) {
      await openNavigation(second)
      await second.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Ficha', exact: true }).click()
      await expect(second.locator('#ficha')).toBeVisible()
      await expect(second.locator('#ficha')).toContainText('Nilo')
      await openNavigation(second)
      const returning = Date.now()
      await second.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Mesa', exact: true }).click()
      await expect(pawn(second, 'Fagulha')).toHaveAttribute('aria-pressed', 'true')
      await expect(pawn(second, 'Fagulha')).toHaveAttribute('data-x', '10')
      sheetReturn.push(Date.now() - returning)
    }
    frames.sheetReturn = sheetReturn
    await archiveScreenshot(second, info, 'cisterna-retorno-ao-peao')
    const mobileSamples: { preview: number; confirmation: number; remote?: number }[] = [
      { preview: frames.mobilePreview as number, confirmation: confirmed.request().timing().responseEnd },
    ]
    for (const [index, target] of [9, 10, 9].entries()) {
      if (index === 1) await second.getByRole('button', { name: 'Abrir painel tático', exact: true }).tap()
      const at = Number(await pawn(second, 'Fagulha').getAttribute('data-x'))
      const start = await gridPoint(map(second), at + .5, 6.5, ...dungeon)
      const next = await gridPoint(map(second), target + .5, 6.5, ...dungeon)
      await watchDrag(second)
      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...start, id: 1 }] })
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...next, id: 1 }] })
      await expect(preview(second)).toHaveAttribute('data-x', String(target))
      await expect(preview(second)).toHaveAttribute('data-y', '6')
      const previewMs = (await dragFrame(second))!
      const done = response(second, 'moves')
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      const reply = await done
      expect(reply.request().postDataJSON()).toMatchObject({ x: target, y: 6 })
      expect(await reply.json()).toMatchObject({ x: target, y: 6 })
      const accepted = Date.now()
      await expect(seen(player, 'Fagulha')).toHaveAttribute('data-x', String(target))
      mobileSamples.push({ preview: previewMs, confirmation: reply.request().timing().responseEnd, remote: Date.now() - accepted })
    }
    frames.mobileSamples = mobileSamples
    await end()

    const fortress: [number, number] = [30, 25]
    await open(largeDemoNames[2], fortress, { Lia: 'Lia · fixture.1', Iara: 'Iara · fixture.2', Junco: 'Lia · fixture.1' })
    const elong = pawn(player, 'Junco')
    await elong.click()
    await expect(elong).toHaveAttribute('data-silhouette', 'true')
    await expect(rush(player)).toHaveCount(0)
    const source = (await inspect()).tokens.find(({ name }) => name === 'Junco')!
    expect(source).toMatchObject({ width: 1, height: 3, facing: expect.any(String) })
    const form = pawn(second, 'Iara')
    await expect(form).toHaveAttribute('data-silhouette', 'true')
    await form.tap()
    await second.getByRole('button', { name: 'Movimento', exact: true }).tap()
    await expect(second.getByRole('button', { name: /^Planar/ })).toBeVisible()
    await expect(rush(second)).toContainText('16 m')
    await change(second, 'mode', second.getByRole('button', { name: /^Planar/ }))
    await expect(rush(second)).toContainText('28 m')
    await archiveScreenshot(second, info, 'fortaleza-druida-mobile')
    await player.getByRole('button', { name: 'Aproximar', exact: true }).click()
    await player.getByRole('button', { name: 'Aproximar', exact: true }).click()
    // Pan toward the right wing before grabbing a cell in the middle of the silhouette.
    await elong.scrollIntoViewIfNeeded()
    await watchDrag(player)
    await drag([source.x + .5, source.y + 1.5], [source.x - 1.5, source.y + .5], fortress,
      { x: source.x - 2, y: source.y - 1 }, 'fortaleza-pegada-rotacionada')
    frames.footprintPreview = (await dragFrame(player))!
    frames.footprintCells = source.footprint!.count
    await expect(seen(second, 'Junco')).toHaveAttribute('data-x', String(source.x - 2))
    await beginDrag(player, map(player), [source.x - 1.5, source.y + .5], [source.x - 2.5, source.y + .5], fortress)
    await expect(preview(player)).toBeVisible()
    const beforeRevocation = posts.get(player)!.length
    await gm.getByRole('button', { name: 'Publicação e controle', exact: true }).click()
    const manage = gm.getByRole('dialog', { name: 'Publicação e Controle' })
    await selectChoice(manage.getByRole('combobox', { name: 'Controle · Junco', exact: true }), { label: 'Somente Mestre' })
    await manage.getByRole('button', { name: 'Salvar publicação' }).click()
    await expect(seen(player, 'Junco')).toBeVisible()
    await expect(preview(player)).toHaveCount(0)
    await player.mouse.up()
    expect(posts.get(player)).toHaveLength(beforeRevocation)

    await gm.getByRole('region', { name: 'Protagonistas', exact: true }).getByRole('button', { name: 'Iara', exact: true }).click()
    await gm.getByRole('button', { name: 'Mudar de forma', exact: true }).click()
    const transformation = gm.getByRole('dialog', { name: 'Mudar de forma' })
    await selectChoice(transformation.getByLabel('Forma da fera'), 'original')
    let releaseTransformation: (() => void) | undefined
    let held = false
    const gate = new Promise<void>((resolve) => { releaseTransformation = resolve })
    await gm.route('**/api/v1' + pilot.path, async (route) => {
      if (route.request().method() === 'PATCH' && !held) { held = true; await gate }
      await route.continue()
    })
    try {
      await transformation.getByRole('button', { name: 'Voltar à forma original' }).click()
      await expect.poll(() => held).toBe(true)
      const own = (await (await pilot.call('second', roomPath)).json()) as LiveScene
      const lizard = own.tokens.find(({ name }) => name === 'Iara')!
      const moved = await pilot.call('second', roomPath + '/moves', 'POST', {
        pawn: lizard.id, pawnVersion: lizard.control, boardVersion: own.boardVersion, moveVersion: lizard.moveVersion,
        x: lizard.x + 1, y: lizard.y,
      }, { 'Idempotency-Key': crypto.randomUUID() })
      expect(moved.status, await moved.clone().text()).toBe(200)
      const current = restoreCloudDesk((await pilot.desk()).desk)!
      const session = current.sessions[0]
      const iaraId = current.heroes.find(({ name }) => name === 'Iara')!.id
      const encounter = session.encounters.find(({ name }) => name === largeDemoNames[2])!
      const next = gmApplyDruidForm(current, session.id, encounter.id, iaraId)
      const expected = next.sessions[0].encounters.find(({ id }) => id === encounter.id)!.tokens.find(({ heroId }) => heroId === iaraId)!
      releaseTransformation?.()
      await expect(transformation.getByText('O encontro foi atualizado.', { exact: false })).toBeVisible()
      await expect(form).toHaveAttribute('data-x', String(lizard.x + 1))
      await archiveScreenshot(gm, info, 'fortaleza-transformacao-conflito-reaplicar')
      await transformation.getByRole('button', { name: 'Reaplicar forma' }).click()
      await expect(transformation).toBeHidden()
      await expect(form).toHaveAttribute('data-x', String(expected.x))
      await expect(form).not.toHaveAttribute('data-silhouette', 'true')
      const saved = (await pilot.desk()).desk.encounters.find(({ state }) => state.id === encounter.id)!.state.tokens.find(({ heroId }) => heroId === iaraId)!
      expect(saved).toMatchObject({ x: expected.x, y: expected.y, movement: expected.movement })
      frames.recoveredTransformation = { playerMove: [lizard.x + 1, lizard.y], savedAnchor: [saved.x, saved.y], spentFeet: saved.movement?.spent }
    } finally { releaseTransformation?.() }
    await end()
    await gm.getByRole('button', { name: 'Abrir Mesa ao Vivo', exact: true }).click()
    const reuse = gm.getByRole('dialog', { name: 'Abrir Mesa ao Vivo' })
    await reuse.getByRole('button', { name: 'Reutilizar publicação anterior' }).click()
    await expect(reuse.getByRole('combobox', { name: 'Controle · Iara', exact: true })).toContainText('Iara · fixture.2')
    await expect(reuse.getByRole('combobox', { name: 'Controle · Junco', exact: true })).toContainText('Somente Mestre')
    await expect(reuse.getByRole('button', { name: 'Publicar · Vigia oculto', exact: true })).toHaveAttribute('aria-pressed', 'false')
    await archiveScreenshot(gm, info, 'fortaleza-reutilizacao-publicacao')
    await reuse.getByRole('button', { name: 'Abrir mesa', exact: true }).click()
    await gm.getByRole('button', { name: 'Liberar movimento' }).click()
    await expect(pawn(second, 'Iara')).toBeVisible()
    frames.reopenInteractions = 4
    frames.desktopSamples = desktopSamples
    frames.traffic = traffic
    expect(traffic.discovery).toBe(0)
    expect(traffic.active).toBeGreaterThan(0)
    frames.movesPosted = [...posts.values()].map((writes) => writes.filter((path) => path === 'moves').length)
    await expect(map(player).locator('.gm-public-grid')).toHaveCount(1)
    frames.squareGridElements = await map(player).locator('.gm-public-grid').count()
    console.log('Large Live Table timings and counts', frames)
    await info.attach('large-map-timings', { body: JSON.stringify(frames, null, 2), contentType: 'application/json' })
  } finally {
    await Promise.all([gmContext.close(), playerContext.close(), secondContext.close()])
    await frontends.close()
    await pilot.close()
  }
})


test('player inspects approved terrain under their pawn and resumes movement', async ({ browser }, info) => {
  test.setTimeout(90_000)
  const origin = 'http://127.0.0.1:4293'
  const pilot = await startLiveDatabase([origin])
  const frontend = await startLiveFrontends([4293], pilot.api)
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  try {
    const source = await pilot.desk()
    const terrain = structuredClone(source.desk)
    const actor = terrain.encounters[0].state.tokens[0]
    terrain.encounters[0].state.tokens.push(
      { id: 21, instanceId: crypto.randomUUID(), kind: 'object', color: 'blue', symbol: 'waves', terrain: 'water', name: 'Vau público',
        x: actor.x, y: actor.y, width: 2, height: 2, publication: { showTerrain: true } },
      { id: 22, instanceId: crypto.randomUUID(), kind: 'object', color: 'ink', symbol: 'wall', terrain: 'wall', name: 'Passagem reservada',
        x: actor.x + 1, y: actor.y - 1, publication: { showTerrain: false } },
      { id: 23, instanceId: crypto.randomUUID(), kind: 'object', color: 'ink', symbol: 'wall', terrain: 'wall', name: 'Parede secreta',
        x: actor.x + 1, y: actor.y - 2, publication: { showTerrain: true } },
      { id: 24, instanceId: crypto.randomUUID(), kind: 'object', color: 'ink', symbol: 'wall', terrain: 'wall', name: 'Parede pública',
        x: actor.x + 2, y: actor.y, publication: { showTerrain: true } },
    )
    expect((await pilot.call('gm', pilot.path, 'PATCH', {
      revision: source.campaign.revision, desk: diffCloudDesk(source.desk, terrain),
    })).status).toBe(200)
    const current = await pilot.desk()
    const response = await pilot.call('gm', '/live/campaigns/' + pilot.campaign.id, 'POST', {
      revision: current.campaign.revision, sessionKey: 1, encounterKey: 1, background: true, areas: [],
      pawns: [{ tokenId: 1, heroId: pilot.heroes[0].id }, { tokenId: 21 }, { tokenId: 22 }, { tokenId: 24 }],
    })
    expect(response.status, await response.clone().text()).toBe(201)
    const { id } = await response.json()
    const room = '/live/' + id
    const operator = await (await pilot.call('gm', '/live/campaigns/' + pilot.campaign.id)).json()
    expect((await pilot.call('gm', room + '/movement', 'POST', { enabled: true, version: operator.room.version })).status).toBe(200)
    const page = await context.newPage()
    await login(page, origin, pilot.credentials.player)
    const map = page.locator('.gm-public-map')
    await expect(map.locator('[data-semantic="water"]')).toHaveCount(1)
    await expect(map.locator('[data-semantic="wall"]')).toHaveCount(1)
    await expect(page.getByRole('img', { name: /Passagem reservada|Parede secreta/ })).toHaveCount(0)
    const pawn = map.getByRole('button', { name: 'Lia', exact: true })
    await pawn.click()
    await page.getByRole('button', { name: 'Inspecionar mapa', exact: true }).click()
    await pawn.click()
    const inspector = page.getByRole('region', { name: 'Inspetor do mapa' })
    await selectChoice(inspector.getByLabel('Elementos nesta posição'), { label: 'Vau público' })
    await expect(inspector.getByText('Travessia com custo dobrado.')).toBeVisible()
    await expect(inspector.getByText(/Referência · Lia/)).toBeVisible()
    expect((await (await pilot.call('player', room)).json() as LiveScene).tokens[0]).toMatchObject({ x: actor.x, y: actor.y })
    await archiveScreenshot(page, info, 'inspecao-terreno-publicado')
    await inspector.getByRole('button', { name: 'Fechar inspeção do mapa' }).click()
    const currentPawn = async () => ((await (await pilot.call('player', room)).json()) as LiveScene).tokens[0]
    const start = (await currentPawn()).movement!.remaining!
    const draw = map.locator('[data-drag-preview]')
    const post = () => page.waitForResponse((response) => response.url().endsWith('/moves') && response.ok())
    await beginDrag(page, map, [actor.x + .5, actor.y + .5], [actor.x + 1.5, actor.y + .5])
    await expect(page.locator('.live-drag-meter')).toContainText('4 m de movimento')
    const water = post()
    await page.mouse.up()
    expect((await (await water).json()).movement.remaining).toBe(start - 10)
    await expect(pawn).toHaveAttribute('data-x', String(actor.x + 1))
    await beginDrag(page, map, [actor.x + 1.5, actor.y + .5], [actor.x + 2.5, actor.y + .5])
    await expect(draw).toHaveAttribute('data-drag-preview', 'blocked')
    await archiveScreenshot(page, info, 'passagem-publica-bloqueada')
    await page.mouse.up()
    await expect(page.getByRole('alert')).toContainText('Passagem bloqueada.')
    expect((await currentPawn()).movement?.remaining).toBe(start - 10)
    await beginDrag(page, map, [actor.x + 1.5, actor.y + .5], [actor.x + 1.5, actor.y - 1.5])
    await expect(draw).toHaveAttribute('data-drag-preview', 'within')
    const absent = post()
    await page.mouse.up()
    expect((await (await absent).json()).movement.remaining).toBe(start - 20)
    await expect(pawn).toHaveAttribute('data-y', String(actor.y - 2))
    await beginDrag(page, map, [actor.x + 1.5, actor.y - 1.5], [actor.x + .5, actor.y - 1.5])
    await expect(draw).toBeVisible()
    await page.setViewportSize({ width: 1030, height: 760 })
    await expect(draw).toHaveCount(0)
    await page.mouse.up()
    expect(await currentPawn()).toMatchObject({ x: actor.x + 1, y: actor.y - 2, movement: { remaining: start - 20 } })
    const viewport = page.getByLabel('Mapa dos jogadores', { exact: true })
    for (let step = 0; step < 6; step++) await page.getByRole('button', { name: 'Aproximar', exact: true }).click()
    await pawn.scrollIntoViewIfNeeded()
    await viewport.evaluate((view) => view.scrollTo(0, view.scrollTop))
    const pawnCenter = await gridPoint(map, actor.x + 1.5, actor.y - 1.5)
    const bounds = (await viewport.boundingBox())!
    let edgeWrites = 0
    page.on('request', (request) => { if (request.method() === 'POST' && request.url().endsWith('/moves')) edgeWrites++ })
    await page.mouse.move(pawnCenter.x, pawnCenter.y)
    await page.mouse.down()
    await page.mouse.move(bounds.x + bounds.width - 6, pawnCenter.y, { steps: 4 })
    await expect.poll(() => viewport.evaluate((view) => view.scrollLeft)).toBeGreaterThan(10)
    await expect(draw).toBeVisible()
    await page.mouse.move(bounds.x + bounds.width / 2, pawnCenter.y)
    const afterEdge = await viewport.evaluate((view) => view.scrollLeft)
    await page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))))
    expect(await viewport.evaluate((view) => view.scrollLeft)).toBe(afterEdge)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    expect(edgeWrites).toBe(0)
  } finally {
    await context.close()
    await frontend.close()
    await pilot.close()
  }
})
