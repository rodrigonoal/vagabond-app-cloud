import { chromium, expect, type Page } from '@playwright/test'
import { gmStorageKey, gmBackup, readGmBackup } from '@vagabond/domain/gm-table'
import { savedMimicBattle } from '../../tests/fixtures/league-exploration'
import { selectChoice } from '../../tests/e2e/selection'
import { fixture } from './fixture'
const url = process.env.URL ?? 'http://127.0.0.1:5232'
const out = 'docs/pixi/native/'
const browser = await chromium.launch({ args: ['--enable-gpu'] })
const errors: string[] = []
const stage = (page: Page) => page.locator('canvas[data-battlefield=ready]')
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).first()
const capture = async (page: Page, name: string) => {
  await page.waitForTimeout(330)
  await page.screenshot({ path: out + name + '.jpg', quality: 94 })
}
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 960 }, hasTouch: true })
  context.on('page', (p) =>
    p
      .on('pageerror', (e) => {
        errors.push(e.message)
        console.error(e.message)
      })
      .on('console', (m) => {
        if (m.text().includes('Battlefield unavailable')) console.error(m.text())
      }),
  )
  await context.addInitScript({ content: 'window.__name=fn=>fn' })
  await context.addInitScript(() => {
    const probe = { ready: false, frames: 0, drafts: 0 }
    Object.assign(window, { lightProbe: probe })
    window.Worker = class extends Worker {
      constructor(url: URL | string, options?: WorkerOptions) {
        super(url, options)
        if (String(url).includes('gm-generation.worker')) {
          this.addEventListener('message', ({data}) => {
            if (data.status === 'ready' && data.board) probe.drafts++
          })
        }
        if (!String(url).includes('light-film.worker')) return
        this.addEventListener('message', ({ data }) => {
          if (data === null) probe.ready = true
          else if (data.pixels instanceof Uint8ClampedArray && data.pixels.length) probe.frames++
        })
      }
    }
  })
  const f = fixture()
  const gm = await context.newPage()
  await gm.goto(url + '/sobre')
  await gm.evaluate(
    ([k, v, save]) => {
      localStorage.setItem(k, v)
      localStorage.setItem('vagabond-ruinous-league', save)
    },
    [gmStorageKey, f.stored, JSON.stringify(savedMimicBattle())],
  )
  await button(gm, 'Instalar mesa offline').click()
  const launch = gm.getByRole('link', { name: 'Abrir mesa local offline' })
  await launch.waitFor({ timeout: 100000 })
  context.on('requestfailed', (r) => {
    if (r.failure()?.errorText !== 'net::ERR_ABORTED') errors.push(r.url().slice(0, 120))
  })
  context.on('request', (r) => {
    if (new URL(r.url()).pathname.startsWith('/api/')) errors.push(r.url())
  })
  await context.setOffline(true)
  await launch.click()
  await button(gm, 'Diorama').click()
  await stage(gm).waitFor()
  console.log('installed and started offline')
  const [player] = await Promise.all([context.waitForEvent('page'), button(gm, 'Exibir aos jogadores').click()])
  const verify = async () => {
    await stage(player).waitFor()
    expect((await stage(player).getAttribute('data-actor-ids'))?.split(',').map(Number)).not.toContain(f.privateId)
    await expect(player.locator('body')).not.toContainText('Private archer')
    await expect(player.locator('.gm-workspace, .gm-marker > canvas.pixel-sprite')).toHaveCount(0)
    await expect(stage(player)).toHaveAttribute('aria-hidden', 'true')
  }
  await verify()
  await player.reload()
  await verify()
  await button(player, 'Inspecionar mapa').click()
  const view = player.locator('.gm-public-viewport')
  await view.press('ArrowRight')
  await view.press('Enter')
  await expect(player.getByRole('region', { name: 'Inspetor do mapa' })).toBeVisible()
  await capture(player, 'inspect')
  await player.reload()
  await verify()
  const trip = f.paths[0]
  const token = '.gm-grid > [data-token="' + trip.id + '"]'
  await expect(gm.locator(token)).toHaveAccessibleName(/Bran/)
  const windows = [gm, player]
  const frames = (page: Page) => page.evaluate(() => Reflect.get(window, 'lightProbe').frames as number)
  for (const page of windows) await page.waitForFunction(() => Reflect.get(window, 'lightProbe').ready)
  const initial = await Promise.all(windows.map(frames))
  await gm.locator(token).press(trip.key)
  for (const field of ['x', 'y'] as const)
    await expect(player.locator(token)).toHaveAttribute('data-' + field, String(trip.to[field]))
  for (const [index, page] of windows.entries()) await expect.poll(() => frames(page)).toBeGreaterThan(initial[index])
  console.log('offline light films received by GM and reloaded player')
  await player.waitForTimeout(800)
  const before = await stage(player).getAttribute('data-draws')
  const restored = await stage(player).evaluate(async (node) => {
    const gl = (node as HTMLCanvasElement).getContext('webgl2') ?? (node as HTMLCanvasElement).getContext('webgl')
    const extension = gl?.getExtension('WEBGL_lose_context')
    if (!extension) return false
    return new Promise<boolean>((resolve) => {
      node.addEventListener('webglcontextlost', () => setTimeout(() => extension.restoreContext(), 250), { once: true })
      node.addEventListener('webglcontextrestored', () => resolve(true), { once: true })
      extension.loseContext()
      setTimeout(() => resolve(false), 5000)
    })
  })
  expect(restored).toBe(true)
  await expect.poll(() => stage(player).getAttribute('data-draws')).not.toBe(before)
  await capture(player, 'restored')
  await verify()
  console.log('offline reload, keyboard inspection, public move and WebGL recovery')
  await player.close()
  await button(gm, 'Gerar encontro tático').click()
  const generator = gm.getByRole('dialog', { name: /Gerar encontro tático/i })
  await selectChoice(generator.getByLabel('Ambiente', { exact: true }), 'tavern')
  await generator.getByText('Semente e reprodução', { exact: true }).click()
  await generator.getByLabel('Semente', { exact: true }).fill('19')
  await generator.getByLabel('Orçamento máximo de ameaça (TL)').fill('3,6')
  await generator.getByRole('button', { name: 'Gerar prévia' }).click()
  await expect(generator.getByRole('button', { name: /^Lareira ·/ })).toBeVisible({ timeout: 15000 })
  expect(await gm.evaluate(() => Reflect.get(window, 'lightProbe').drafts)).toBe(1)
  await generator.getByRole('button', { name: 'Fechar', exact: true }).click()
  await expect(generator).toBeHidden()
  console.log('offline generation worker returned a furnished draft')
  const saved = await gm.evaluate((k) => localStorage.getItem(k), gmStorageKey)
  const table = readGmBackup(saved!)!
  const src = await gm.evaluate(async () => {
    const blob = await (await fetch('/environment/wood.png')).blob()
    return new Promise<string>((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.readAsDataURL(blob)
    })
  })
  const board = table.sessions[0].encounters[0]
  board.underlay = { src, width: board.columns, height: board.rows, scale: 100, x: 0, y: 0 }
  const underlay = gmBackup(table)
  expect(!!readGmBackup(underlay)).toBe(true)
  await gm.evaluate(([key, value]) => localStorage.setItem(key, value), [gmStorageKey, underlay])
  await gm.reload()
  await button(gm, 'Diorama').click()
  await stage(gm).waitFor()
  await expect(gm.locator('.gm-grid')).toHaveAttribute('data-has-underlay', 'true')
  await expect(gm.locator('.gm-map-underlay')).toHaveCount(0)
  await capture(gm, 'underlay')
  await gm.close()
  const fallback = await context.newPage()
  await fallback.setViewportSize({ width: 390, height: 900 })
  await fallback.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = new Proxy(get, {
      apply(fn, canvas, args) {
        return args[0].includes('webgl') ? null : Reflect.apply(fn, canvas, args)
      },
    })
  })
  await fallback.goto(url + '/liga-ruinosa/index.html?local=1')
  await fallback.locator('.gm-grid canvas.pixel-sprite').first().waitFor()
  await expect(fallback.locator('[data-battlefield]')).toHaveCount(0)
  await fallback.getByLabel('Luz ambiente', { exact: true }).selectOption('dark')
  await fallback.locator('.gm-map-scroll').scrollIntoViewIfNeeded()
  await capture(fallback, '../legacy/league')
  await fallback.close()
  const page = await context.newPage()
  await page.setViewportSize({ width: 390, height: 900 })
  await page.goto(url + '/liga-ruinosa/index.html?local=1')
  await stage(page).waitFor()
  await expect(stage(page)).toHaveAttribute('data-actor-ids', '1,2')
  await page.getByLabel('Luz ambiente', { exact: true }).selectOption('dark')
  await expect(stage(page)).toHaveAttribute('data-ambient', 'dark')
  await stage(page).scrollIntoViewIfNeeded()
  await capture(page, 'league')
  await button(page, 'Encerrar turno dos heróis').click()
  const defense = page.getByRole('region', { name: 'Resistência pendente' })
  for (const name of ['Rolar Resistência', 'Confirmar Resistência', 'Aplicar ataque'])
    await defense.getByRole('button', { name }).click()
  const escape = page.getByRole('region', { name: 'Soltar-se · 1 Ação' })
  await escape.getByRole('button', { name: 'Rolar Resistência' }).click()
  await page.reload()
  await expect(escape.locator('.quick-dice-result-die').first()).toHaveText('20')
  await escape.getByRole('button', { name: 'Confirmar e ganhar 1 Sorte' }).click()
  await expect(stage(page)).toHaveAttribute('data-reach', /^[1-9]/)
  await page.reload()
  await stage(page).waitFor()
  await expect(escape).toHaveCount(0)
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-ruinous-league')!))
  expect(save.heroes[0].choices.tracking.luck).toBe(4)
  expect(save.battle.encounter.acted.heroIds).toEqual([1])
  console.log('League persisted one confirmed resistance, movement and Luck offline')
  expect(errors).toEqual([])
} finally {
  await browser.close()
}
