
import { chromium, expect, type BrowserContext, type Locator, type Page } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { gmPresentationSettingsKey } from '@vagabond/domain/gm-presentation'
import { gmStorageKey } from '@vagabond/domain/gm-table'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'
import { selectChoice } from '../../../tests/e2e/selection'
import { fixture } from './fixture'

type Mode = 'current' | 'optimized' | 'pixi'
type Probe = { mode: Mode; status: string; actors: number; gels: number; uploaded: number; actorHits: number; effects: number;
  cels: number; submissions: number; layoutsBuilt: number; layoutHits: number; cameraCommits: number; cameraPreviews: number }
type Point = { x: number; y: number }
type Trial = ReturnType<typeof fixture>
type StudyWindow = Window & { liveBattlefield?: () => Probe; pilotFrameSample?: { frames: number[]; request: number } }
const viewport = { width: 1440, height: 960 }
const output = fileURLToPath(new URL('../evidence/live/', import.meta.url))
const baseline = process.env.LIVE_REFERENCE_URL ?? 'http://127.0.0.1:5203'
const experiment = process.env.LIVE_EXPERIMENT_URL ?? 'http://127.0.0.1:5202'
const filter = process.env.LIVE_MODES?.split(',') ?? ['current', 'optimized', 'pixi']
const browser = await chromium.launch({ args: ['--enable-gpu', '--enable-precise-memory-info'] })
const gpu = (await (await browser.newBrowserCDPSession()).send('SystemInfo.getInfo')).gpu.auxAttributes
await mkdir(output, { recursive: true })
const evidence: Record<string, unknown> = {}
const errors: string[] = []
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).first()
const marker = (page: Page, id: number) => page.locator('.gm-grid > [data-token="' + id + '"]')
const probe = (page: Page) => page.evaluate(() => (window as StudyWindow).liveBattlefield?.())
const now = () => performance.now()
const readBoard = (page: Page) => page.locator('.gm-grid[data-diorama]').first().evaluate(grid =>
  [...grid.querySelectorAll<HTMLElement>(':scope > [data-token]')].map(t => [t.dataset.token, t.dataset.x, t.dataset.y, t.dataset.prop,
    t.querySelector<HTMLCanvasElement>('canvas.pixel-sprite')?.dataset.profile, t.querySelector('.gm-doorway')?.hasAttribute('data-open')]))
const waitPosition = async (target: Locator, point: Point) => {
  await expect(target).toHaveAttribute('data-x', String(point.x))
  await expect(target).toHaveAttribute('data-y', String(point.y))
}

function screen(page: Page, name: string) {
  return page.screenshot({ path: join(output, name + '.png') })
}

async function setup(mode: Mode, f: Trial, options: { mobile?: boolean; video?: boolean } = {}) {
  const size = options.mobile ? { width: 390, height: 844 } : viewport
  const context = await browser.newContext({
    viewport, deviceScaleFactor: 1,
    ...(options.video ? { recordVideo: { dir: output, size: viewport } } : {}),
  })
  context.setDefaultTimeout(10000)
  const origin = mode === 'current' ? baseline : experiment
  context.on('page', page => {
    page.on('pageerror', error => errors.push(mode + ': ' + error.message))
    page.on('console', message => {
      if (/live battlefield .*fallback|GL_INVALID|shader.+failed|could not initialize shader|gl.getProgramInfoLog/i.test(message.text())) errors.push(mode + ': ' + message.text())
    })
  })
  // tsx preserves local function names when it serializes browser probes.
  await context.addInitScript({ content: 'Object.defineProperty(window,"__name",{value:function(fn){return fn}})' })
  await context.addInitScript(({ origin, save, settings }) => {
    if (location.origin !== origin || window !== window.top) return
    if (!localStorage.getItem(save.key)) localStorage.setItem(save.key, save.value)
    if (!localStorage.getItem(settings.key)) localStorage.setItem(settings.key, settings.value)
  }, { origin, save: { key: gmStorageKey, value: f.stored },
    settings: { key: gmPresentationSettingsKey, value: JSON.stringify(f.settings) } })
  const gm = await context.newPage()
  const gmCdp = await context.newCDPSession(gm)
  await Promise.all([
    gmCdp.send('Performance.enable'),
    gmCdp.send('Network.setCacheDisabled', { cacheDisabled: true }),
  ])
  await gm.goto(origin + '/mesa-local/gm' + (mode === 'current' ? '' : '?battlefield=' + mode))
  const diorama = button(gm, 'Diorama')
  const visible = gm.locator('.gm-grid:has(> [data-token])').first()
  await visible.waitFor({ timeout: 30000 })
  const gmStartup = await resources(gm)
  const viewStart = now()
  if (await diorama.getAttribute('aria-pressed') !== 'true') await diorama.click()
  await gm.locator('.gm-grid[data-diorama]').waitFor()
  if (mode === 'pixi') await gm.waitForFunction(() => ((window as StudyWindow).liveBattlefield?.().submissions ?? 0) > 0)
  const gmDioramaMs = now() - viewStart
  const [player] = await Promise.all([context.waitForEvent('page'), button(gm, 'Exibir aos jogadores').click()])
  const playerCdp = await context.newCDPSession(player)
  await playerCdp.send('Performance.enable')
  if (options.mobile) {
    await player.setViewportSize(size)
    await playerCdp.send('Emulation.setDeviceMetricsOverride', {
      ...size, deviceScaleFactor: 2, mobile: true, screenWidth: size.width, screenHeight: size.height,
    })
    await playerCdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 })
    await playerCdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    await playerCdp.send('Network.setCacheDisabled', { cacheDisabled: true })
    await player.reload()
  }
  await player.locator('.gm-public-map > [data-token]').first().waitFor({ timeout: 30000 })
  if (mode === 'pixi') {
    for (const page of [gm, player])
      await page.waitForFunction(() => ((window as StudyWindow).liveBattlefield?.().submissions ?? 0) > 0, undefined, { timeout: 20000 })
  }
  await player.locator('canvas[data-profile="elemental-fire"]').waitFor()
  await player.locator('canvas[data-material="gel"]').waitFor()
  const playerStartup = await resources(player)
  return { context, gm, player, gmCdp, playerCdp, gmStartup, playerStartup, gmDioramaMs }
}

async function resources(page: Page) {
  return page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.querySelectorAll<HTMLImageElement>('.gm-grid img')].map(image => image.decode().catch(() => {})))
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const items = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
    return {
      ms: Math.round(performance.now()), resources: items.length,
      jsBytes: items.filter(resource => resource.name.endsWith('.js')).reduce((n, item) => n + item.decodedBodySize, 0),
      bodyBytes: items.reduce((n, item) => n + item.decodedBodySize, 0),
      cell: parseFloat(document.querySelector<HTMLElement>('.gm-grid[style]')?.style.getPropertyValue('--gm-cell') ?? ''),
    }
  })
}

function frameSummary(frames: number[]) {
  const sorted = [...frames].sort((a, b) => a - b)
  const p = (position: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * position))]
  return { frames: frames.length, fps: frames.length * 1000 / frames.reduce((sum, value) => sum + value, 0), p95: p(.95), p99: p(.99),
    over33: frames.filter(ms => ms > 33.4).length }
}

async function camera(page: Page, mode: Mode) {
  const viewport = page.locator('.gm-map-scroll[data-diorama]').first()
  if (!await viewport.isVisible()) throw Error('GM viewport unavailable')
  const zoom = await viewport.evaluate(async (element) => {
    const rect = element.getBoundingClientRect()
    const samples: number[] = []
    const frame = () => new Promise<number>(requestAnimationFrame)
    let last = await frame()
    for (let i = 0; i < 80; i++) {
      element.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true,
        deltaY: i % 20 < 10 ? -23 : 23, clientX: rect.left + rect.width * .5, clientY: rect.top + rect.height * .5 }))
      const next = await frame()
      samples.push(next - last)
      last = next
    }
    return samples
  })
  if (mode !== 'current') await page.waitForFunction(() => ((window as StudyWindow).liveBattlefield?.().cameraCommits ?? 0) >= 1)
  await button(page, 'Restaurar zoom').click()
  for (let i = 0; i < 3; i++) await button(page, 'Aumentar zoom').click()
  const pan = await viewport.evaluate(async element => {
    const frames: number[] = []
    const frame = () => new Promise<number>(requestAnimationFrame)
    const start = [element.scrollLeft, element.scrollTop]
    let maximum = 0
    let last = await frame()
    for (let i = 0; i < 72; i++) {
      element.scrollTo(start[0] + Math.sin(i / 12) * 55, start[1] + Math.sin(i / 8) * 28)
      maximum = Math.max(maximum, Math.abs(element.scrollLeft - start[0]), Math.abs(element.scrollTop - start[1]))
      const next = await frame()
      frames.push(next - last)
      last = next
    }
    return { frames, maximum }
  })
  if (pan.maximum < 5) throw Error('Camera pan did not move')
  await button(page, 'Restaurar zoom').click()
  return { zoom: frameSummary(zoom), pan: frameSummary(pan.frames), panPixels: pan.maximum }
}

async function observeFrames(page: Page, duration: number) {
  return page.evaluate(ms => new Promise<number[]>(resolve => {
    const values: number[] = []
    requestAnimationFrame(start => {
      let last = start
      function draw(now: number) {
        values.push(now - last)
        last = now
        if (now - start < ms) requestAnimationFrame(draw)
        else resolve(values)
      }
      requestAnimationFrame(draw)
    })
  }), duration).then(frameSummary)
}

async function framesDuring<Result>(page: Page, workload: () => Promise<Result>) {
  await page.evaluate(() => {
    const sample = { frames: [] as number[], request: 0 }
    let previous = performance.now()
    function record(time: number) {
      sample.frames.push(time - previous)
      previous = time
      sample.request = requestAnimationFrame(record)
    }
    ;(window as StudyWindow).pilotFrameSample = sample
    sample.request = requestAnimationFrame(record)
  })
  const start = now()
  const value = await workload()
  const workloadMs = now() - start
  const frames = await page.evaluate(() => {
    const sample = (window as StudyWindow).pilotFrameSample!
    cancelAnimationFrame(sample.request)
    return sample.frames.slice(1)
  })
  return { value, workloadMs, frames: frameSummary(frames) }
}

async function moveParty(gm: Page, player: Page, f: Trial, cycles: number) {
  const durations: number[] = []
  for (let i = 0; i < cycles; i++) for (const path of f.paths) {
    for (const side of ['out', 'back'] as const) {
      const start = now()
      await marker(gm, path.id).press(side === 'out' ? path.key : path.reverse)
      const point = side === 'out' ? path.to : path
      await waitPosition(marker(player, path.id), point)
      durations.push(now() - start)
    }
  }
  return durations
}

async function cell(page: Page, point: Point, columns: number, rows: number) {
  const grid = page.locator('.gm-grid').first()
  const rect = await grid.boundingBox()
  if (!rect) throw Error('Missing battlefield')
  await page.mouse.click(rect.x + rect.width * (point.x + .5) / columns, rect.y + rect.height * (point.y + .5) / rows)
}

async function menu(page: Page, id: number, item: string) {
  await marker(page, id).press('Shift+F10')
  await page.getByRole('menuitem', { name: item, exact: true }).click()
}

async function changeDoor(gm: Page, player: Page, f: Trial, status: 'open' | 'closed') {
  await menu(gm, f.door.id, 'Editar marcador')
  const dialog = gm.getByRole('dialog').last()
  await selectChoice(dialog.getByRole('combobox', { name: 'Porta' }), status)
  const start = now()
  await dialog.getByRole('button', { name: 'Salvar', exact: true }).click()
  const doorway = marker(player, f.door.id).locator('.gm-doorway')
  await expect(doorway).toHaveCount(1)
  await expect.poll(() => doorway.getAttribute('data-open')).toBe(status === 'open' ? 'true' : null)
  return now() - start
}

async function setupEnvironment(page: Page) {
  const ambient = page.getByLabel('Luz de fundo', { exact: true }).first()
  if (!await ambient.isVisible()) await page.locator('summary').filter({ hasText: /^Ambiente$/ }).click()
  return ambient
}

async function ambientEdit(gm: Page, player: Page, value: string) {
  const ambient = await setupEnvironment(gm)
  const start = now()
  await ambient.selectOption(value)
  await expect(player.locator('.gm-atmosphere').first()).toHaveAttribute('data-ambient', value)
  return now() - start
}

async function prepareArea(gm: Page, player: Page, f: Trial) {
  const area = button(gm, 'Esfera')
  if (!await area.isVisible()) await button(gm, 'Ferramentas do mapa').click()
  await area.click()
  const target = f.board.tokens.find(t => t.kind === 'enemy' && t.id !== f.privateId)!
  await cell(gm, target, f.board.columns, f.board.rows)
  await expect(player.locator('.gm-map-area[data-tool=sphere]')).toBeVisible()
  const isCovered = gmAreaCoverage({ tool:'sphere', origin:target, steps:0, widthSteps:0, heightSteps:0 })
  if (!isCovered) throw Error('Sphere geometry unavailable')
  const cells = Array.from({ length: f.board.columns * f.board.rows }, (_, i) =>
    ({ x: i % f.board.columns, y: Math.floor(i / f.board.columns) })).filter(isCovered)
  const occupied = new Set(f.board.tokens.filter(t => t.kind !== 'object').flatMap(t => gmFootprintCells(t)).map(p => p.x + ',' + p.y))
  return { target: target.id, occupied: cells.filter(p => occupied.has(p.x + ',' + p.y)).length, empty: cells.filter(p => !occupied.has(p.x + ',' + p.y)).length }
}

async function areaPlayback(gm: Page, player: Page, mode: Mode, kind: string) {
  await gm.getByLabel('Efeito visual').selectOption(kind)
  const captured = observeFrames(player, 1600)
  const start = now()
  await button(gm, 'Reproduzir efeito').click()
  const wave = player.locator('.gm-wave[data-hit="' + kind + '"]')
  await wave.waitFor({ state: 'attached' })
  const delay = now() - start
  const cells = Number(await wave.getAttribute('data-cells'))
  if (mode === 'pixi') await player.waitForFunction(() => ((window as StudyWindow).liveBattlefield?.().effects ?? 0) > 0)
  await player.waitForFunction(hit => {
    const canvas = document.querySelector<HTMLCanvasElement>('.gm-wave[data-hit="' + hit + '"]')
    return canvas?.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height).data.some((value, i) => i % 4 === 3 && value >= 20)
  }, kind, { timeout: 5000 })
  return { delay, cells, frames: await captured }
}

async function memory(session: Awaited<ReturnType<BrowserContext['newCDPSession']>>) {
  const data = Object.fromEntries((await session.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]))
  return { heapBytes: data.JSHeapUsedSize, nodes: data.Nodes, layouts: data.LayoutCount, taskMs: data.TaskDuration * 1000 }
}

async function mainTrial(mode: Mode) {
  const f = fixture()
  const result = await setup(mode, f)
  const { context, gm, player, gmCdp, playerCdp } = result
  const report: Record<string, unknown> = {}
  evidence[mode] = report
  try {
    await expect(marker(player, f.privateId)).toHaveCount(0)
    report.gmStartup = result.gmStartup
    report.gmDioramaMs = result.gmDioramaMs
    report.playerStartup = result.playerStartup
    report.publicBoard = await readBoard(player)
    await screen(gm, mode + '-gm')
    await screen(player, mode + '-player')
    report.camera = await camera(gm, mode)
    const movementFrames = observeFrames(player, 2200)
    report.movement = { latency: await moveParty(gm, player, f, 2), frames: await movementFrames }
    await setupEnvironment(gm)
    report.lighting = [await ambientEdit(gm, player, 'dark'), await ambientEdit(gm, player, 'lit'), await ambientEdit(gm, player, 'dim')]
    report.door = [await changeDoor(gm, player, f, f.door.door === 'open' ? 'closed' : 'open'),
      await changeDoor(gm, player, f, f.door.door === 'open' ? 'open' : 'closed')]
    report.edits = await furnitureAndParticipants(gm, player, f)
    report.area = await prepareArea(gm, player, f)
    report.combat = []
    for (const type of ['fire', 'shock', 'slash']) {
      const value = await areaPlayback(gm, player, mode, type)
      ;(report.combat as unknown[]).push({ type, ...value })
    }
    const beforeIdle = await probe(player)
    await player.waitForTimeout(1000)
    report.idle = { beforeIdle, afterIdle: await probe(player) }
    report.memory = { gm: await memory(gmCdp), player: await memory(playerCdp) }
    report.gmProbe = await probe(gm)
    report.playerProbe = await probe(player)
  } finally {
    await context.close()
  }
  console.log(mode, JSON.stringify({ startup: report.gmStartup, camera: report.camera, lighting: report.lighting, door: report.door, probe: report.playerProbe }))
}
 
async function publicObserver(player: Page, privateId: number) {
  await player.evaluate(secret => {
    const id = window.name.replace('vagabond-player-view-', '')
    const channel = new BroadcastChannel('vagabond-gm-presentation/v1/' + id)
    const log = { scenes: 0, patches: 0, impacts: 0, leaked: false }
    Object.defineProperty(window, 'pilotMessages', { value: log })
    channel.onmessage = ({ data }) => {
      const { type } = data
      if (type === 'scene') log.scenes++
      if (type === 'patch') log.patches++
      if (type === 'impact') log.impacts++
      if (JSON.stringify(data).includes('Private archer pilot') ||
        data.scene?.tokens?.some((t: { id: number }) => t.id === secret) ||
        data.targets?.includes(secret)) log.leaked = true
    }
    channel.postMessage({ type: 'request', revision: -1 })
  }, privateId)
}

async function furnitureAndParticipants(gm: Page, player: Page, f: Trial) {
  const publicEnemy = f.board.tokens.find(t => t.kind === 'enemy' && t.id !== f.privateId)!
  const ids = await player.locator('.gm-grid > [data-token]').evaluateAll(markers => markers.map(marker => Number((marker as HTMLElement).dataset.token)))
  const first = now()
  await menu(gm, publicEnemy.id, 'Duplicar marcador')
  await expect.poll(() => player.locator('.gm-grid > [data-token]').count()).toBe(ids.length + 1)
  const duplicate = await player.locator('.gm-grid > [data-token]').evaluateAll((markers, previous) =>
    markers.map(marker => Number((marker as HTMLElement).dataset.token)).find(id => !previous.includes(id)), ids)
  if (!duplicate) throw Error('Duplicated participant absent')
  const participantAddMs = now() - first
  const begin = now()
  gm.once('dialog', dialog => dialog.accept())
  await menu(gm, duplicate, 'Retirar marcador')
  await expect(marker(player, duplicate)).toHaveCount(0)
  const participantRemoveMs = now() - begin

  await button(gm, 'Objetos do mapa').click()
  const catalog = gm.getByRole('dialog', { name: 'Objetos do mapa' })
  await catalog.getByLabel('Buscar objeto').fill('barril')
  await catalog.locator('button:has(img[src$="/barrel.png"])').click()
  const free = new Set(f.free.map(p => p.x + ',' + p.y))
  const point = f.free
    .filter(p => free.has((p.x + 1) + ',' + p.y))
    .sort((a, b) => Math.hypot(a.x - 6, a.y - 6) - Math.hypot(b.x - 6, b.y - 6))[0]
  if (!point) throw Error('No furniture test cell')
  const place = now()
  await cell(gm, point, f.board.columns, f.board.rows)
  const barrel = player.locator('.gm-grid > [data-prop=barrel][data-x="' + point.x + '"][data-y="' + point.y + '"]')
  await expect(barrel).toHaveCount(1)
  const furnitureAddMs = now() - place
  const propId = Number(await barrel.getAttribute('data-token'))
  const moving = now()
  await marker(gm, propId).press('ArrowRight')
  await waitPosition(marker(player, propId), { x: point.x + 1, y: point.y })
  const furnitureMoveMs = now() - moving
  const removing = now()
  gm.once('dialog', dialog => dialog.accept())
  await menu(gm, propId, 'Retirar marcador')
  await expect(marker(player, propId)).toHaveCount(0)
  return { participantAddMs, participantRemoveMs, furnitureAddMs, furnitureMoveMs, furnitureRemoveMs: now() - removing }
}

async function changeEquipment(gm: Page, player: Page, id: number) {
  const sprite = marker(player, id).locator('canvas.pixel-sprite')
  const before = await sprite.evaluate(canvas => (canvas as HTMLCanvasElement).toDataURL())
  await marker(gm, id).press('Enter')
  const inspector = gm.getByRole('region', { name: 'Participante selecionado' })
  await inspector.getByRole('tab', { name: 'Tático' }).click()
  await inspector.getByRole('button', { name: 'Equipar', exact: true }).click()
  const dialog = gm.getByRole('dialog', { name: /^Equipar/ })
  await dialog.getByLabel('Mão direita').selectOption('')
  await dialog.getByLabel('Adicionar ao inventário da mesa').selectOption('heavy-armor')
  await dialog.getByRole('button', { name: 'Adicionar', exact: true }).click()
  await dialog.getByLabel('Armadura', { exact: true }).selectOption('heavy-armor')
  const start = now()
  await dialog.getByRole('button', { name: 'Aplicar na mesa' }).click()
  await expect.poll(() => sprite.evaluate(canvas => (canvas as HTMLCanvasElement).toDataURL())).not.toBe(before)
  const time = now() - start
  await expect(marker(player, id).locator('[data-imbued-hand]')).toHaveCount(0)
  return time
}

async function interactionTrial() {
  const f = fixture(106)
  const { context, gm, player } = await setup('pixi', f, { video: process.env.LIVE_VIDEO === '1' })
  try {
    await publicObserver(player, f.privateId)
    await expect(marker(player, f.privateId)).toHaveCount(0)
    const gel = f.board.tokens.find(t => f.board.enemies.find(enemy => enemy.id === t.enemyId)?.profileId === 'gelatinous-cube')!
    const fire = f.board.tokens.find(t => f.board.enemies.find(enemy => enemy.id === t.enemyId)?.profileId === 'elemental-fire')!
    await expect(player.locator('.gm-ember-light[data-carrier="' + fire.id + '"]')).toHaveCount(1)
    await expect(marker(player, f.paths[0].id).locator('[data-imbued-hand]')).toHaveCount(1)
    await marker(gm, gel.id).press('Enter')
    await button(gm, 'Girar à direita').click()
    const ink = marker(player, gel.id).locator('canvas[data-live-gel]')
    await expect(ink).toHaveCount(1)
    await expect.poll(() => ink.evaluate(node => {
      const c = node as HTMLCanvasElement
      return c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data.some((value, i) => i % 4 === 3 && value > 205 && value < 221)
    })).toBe(true)
    await ambientEdit(gm, player, 'dark')
    await screen(player, 'pixi-materials-and-light')
    const lightingMotion = player.evaluate(ms => new Promise<number[]>(resolve => {
      const observed = new Set<number>()
      const end = performance.now() + ms
      function check() {
        for (const effect of document.getAnimations()) {
          if (effect.id !== 'gm-traversal') continue
          const target = (effect.effect as KeyframeEffect | null)?.target as HTMLElement | null
          if (target?.dataset.carrier || target?.dataset.cast) observed.add(Number(target.dataset.carrier ?? target.dataset.cast))
        }
        if (performance.now() < end) requestAnimationFrame(check)
        else resolve([...observed])
      }
      requestAnimationFrame(check)
    }), 6000)
    await moveParty(gm, player, f, 1)
    const attached = await lightingMotion
    for (const path of f.paths) expect(attached).toContain(path.id)
    const guide = await prepareArea(gm, player, f)
    await screen(player, 'pixi-tactical-guide')
    await gm.getByLabel('Efeito visual').selectOption('fire')
    await button(gm, 'Reproduzir efeito').click()
    await player.locator('.gm-wave[data-hit=fire]').waitFor()
    await player.waitForTimeout(170)
    await screen(player, 'pixi-live-fire')
    await button(gm, 'Mover').click()
    await ambientEdit(gm, player, 'dim')
    const reports = await furnitureAndParticipants(gm, player, f)
    const equipmentMs = await changeEquipment(gm, player, f.paths[0].id)
    await button(player, 'Inspecionar mapa').click()
    await marker(player, gel.id).click()
    await expect(marker(player, gel.id)).toHaveAttribute('data-map-inspected', 'true')
    if (!f.foreground || !f.foregroundId || !f.foregroundSteps.length) throw Error('Expected a legal route behind a tall object')
    const torch = marker(gm, f.paths[0].id)
    await torch.press('Enter')
    for (const step of f.foregroundSteps) {
      await torch.press(step.key)
      await waitPosition(marker(player, f.paths[0].id), step)
    }
    const foregroundArt = marker(player, f.foregroundId).locator('.gm-prop-art').first()
    await expect.poll(() => foregroundArt.evaluate(node => (node as HTMLElement).style.maskImage)).toMatch(/radial-gradient/)
    const foreground = await player.locator('.gm-public-map .gm-prop-art').evaluateAll(nodes =>
      nodes.filter(node => (node as HTMLElement).style.maskImage).map(node => (node.closest('[data-prop]') as HTMLElement).dataset.prop))
    await screen(player, 'pixi-foreground')
    const visibility = gm.locator('summary[aria-label="Visibilidade da apresentação"]')
    await visibility.click()
    await gm.getByRole('checkbox', { name: 'Acompanhar a câmera do mestre' }).check()
    await expect(player.locator('.gm-public-viewport')).toHaveAttribute('data-follow', 'true')
    await visibility.click()
    const scale = () => player.locator('.gm-public-map').evaluate(element =>
      Number.parseFloat((element as HTMLElement).style.getPropertyValue('--gm-cell')))
    const followedCell = await scale()
    await button(gm, 'Aumentar zoom').press('Enter')
    await button(gm, 'Aumentar zoom').press('Enter')
    await expect.poll(scale).toBeGreaterThan(followedCell * 1.03)
    const message = await player.evaluate(() => (window as unknown as { pilotMessages: { scenes: number; patches: number; leaked: boolean } }).pilotMessages)
    if (message.leaked || message.scenes + message.patches < 2) throw Error('Public projection did not remain isolated')
    evidence.interactions = { ...reports, equipmentMs, foreground, point: f.foreground, attached, guide,
      cameraCell: { before: followedCell, after: await scale() }, message, gpu: await probe(player) }
  } finally {
    const video = player.video()
    await context.close()
    if (video) {
      await video.saveAs(join(output, 'live-tavern-edits.webm'))
      await video.delete()
      await gm.video()?.delete()
    }
  }
}

async function sustainedTrial(mode: Mode) {
  const f = fixture(32, true)
  const { gm, player, context, playerCdp } = await setup(mode, f)
  try {
    const before = await memory(playerCdp)
    const timing = await framesDuring(player, async () => {
      const start = now()
      const latency: number[] = []
      for (let i = 0; i < 10; i++) {
        const delay = Math.max(0, i * 1450 - (now() - start))
        if (delay) await new Promise(resolve => setTimeout(resolve, delay))
        latency.push(...await moveParty(gm, player, f, 1))
      }
      return latency
    })
    evidence['dense-' + mode] = { participants: f.board.tokens.filter(t => t.kind !== 'object').length,
      moves: timing.value.length, workloadMs: timing.workloadMs, latency: timing.value, sustained: timing.frames,
      memoryBefore: before, memoryAfter: await memory(playerCdp),
      probe: await probe(player) }
  } finally { await context.close() }
}

async function mobileTrial(mode: Mode) {
  const f = fixture()
  const { gm, player, context, playerStartup, gmStartup, playerCdp } = await setup(mode, f, { mobile: true })
  try {
    const timing = await framesDuring(player, () => moveParty(gm, player, f, 1))
    await screen(player, 'mobile-' + mode)
    evidence['mobile-' + mode] = { playerStartup, gmStartup, moves: timing.value, frames: timing.frames,
      workloadMs: timing.workloadMs, memory: await memory(playerCdp) }
  } finally { await context.close() }
}

async function seededTrial() {
  const states = []
  for (const seed of [7, 19, 49, 81, 106]) {
    const f = fixture(seed)
    const { player, context } = await setup('pixi', f)
    try {
      await expect(marker(player, f.privateId)).toHaveCount(0)
      const placed = await readBoard(player)
      states.push({ seed, columns: f.board.columns, rows: f.board.rows, placed: placed.length, mode: await probe(player) })
      await screen(player, 'seed-' + seed)
    } finally { await context.close() }
  }
  evidence.seeds = states
}

const suite = process.env.LIVE_SUITE ?? 'all'
try {
  if (suite === 'all' || suite === 'main') for (const mode of filter as Mode[]) await mainTrial(mode)
  if (suite === 'all' || suite === 'interactions') await interactionTrial()
  if (suite === 'all' || suite === 'dense') for (const mode of filter as Mode[]) await sustainedTrial(mode)
  if (suite === 'all' || suite === 'mobile') for (const mode of filter as Mode[]) await mobileTrial(mode)
  if (suite === 'all' || suite === 'seeds') await seededTrial()
} finally {
  const suffix = suite === 'all' && !process.env.LIVE_MODES ? '' : '-' + suite + (process.env.LIVE_MODES ? '-' + filter.join('-') : '')
  await writeFile(join(output, 'live-measurements' + suffix + '.json'), JSON.stringify({ browser: browser.version(), gpu: gpu?.glRenderer, viewport, errors, evidence }, null, 2))
  await browser.close()
}
if (errors.length) throw Error(errors.join('\n'))
