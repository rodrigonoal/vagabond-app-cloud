import { expect, test, type Page } from '@playwright/test'
import { enableGmAccount } from './account-navigation'
import { openSessionTool } from './gm-workspace-navigation'
import { buyer } from '../fixtures/purchases'
import { readCharacterBackup, rulesetVersion, schemaVersion } from '@vagabond/domain/backup'
import example from '../fixtures/example-hazel.json' with { type: 'json' }

test.use({
  viewport: { width: 360, height: 780 },
  hasTouch: true,
  launchOptions: { channel: 'chromium', args: ['--enable-gpu'] },
})
if (process.env.DICE_DEMO) test.use({ video: { mode: 'on', size: { width: 360, height: 780 } } })
test.setTimeout(90000)

async function open(page: Page, authenticated = false) {
  if (!authenticated) {
    await page.route('**/api/v1/auth/config', (route) => route.fulfill({ json: { enabled: false } }))
  }
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
  }, buyer)
  await page.goto('/')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Jogar').click()
  await button('Rolador de dados').click()
  await button('d20').click()
  await button('d6').click()
  return button
}

test('d6 lands once in the existing player roller', async ({ page }, info) => {
  await page.addInitScript(() => {
    localStorage.setItem('vagabond:dice-3d:sound', 'on')
    const audio = { attempts: 0 }
    Object.assign(window, { audioProbe: audio })
    window.AudioContext = new Proxy(window.AudioContext, {
      construct(target, args) {
        audio.attempts++
        return Reflect.construct(target, args)
      },
    })
  })
  const button = await open(page)
  await button('Dados 3D').click()
  await expect(page.locator('.dice-felt')).toHaveAttribute('data-ready', 'true', { timeout: 15000 })
  await page.evaluate(() => {
    Math.random = () => 0.51
  })
  await button('Rolar').click()
  await expect(button('Pular animação')).toBeVisible()
  await expect(page.locator('.dice-order li')).toHaveText('d6 · 4')
  await expect(page.locator('.dice-sums')).toHaveCount(0)
  expect(await page.evaluate(() => Reflect.get(window, 'audioProbe').attempts)).toBe(0)
  await page.locator('.quick-dice-panel').screenshot({ path: info.outputPath('d6.png') })
})

test('3D separates the check and damage sums without adding independent dice', async ({ page }, info) => {
  const button = await open(page)
  await button('Dados 3D').click()
  await expect(page.locator('.dice-felt')).toHaveAttribute('data-ready', 'true', { timeout: 15000 })
  await page.evaluate(() => {
    const damage = { fixed: 0, perDie: 0 }
    const pool = [{ sides: 4, count: 1, damage }, { sides: 4, count: 1, damage }, { sides: 20, count: 1, edge: 'favor' }]
    window.dispatchEvent(new CustomEvent('vagabond-quick-dice-prefill', { detail: { pool } }))
    const sequence = [0.01, 0.99, 0.79, 0.99]
    Math.random = () => sequence.shift() ?? 0
  })
  await button('Rolar').click()
  const sums = page.locator('.dice-sum')
  await expect(page.locator('.dice-order li')).toHaveText(['d4 · 1', 'd4 · 4', 'd20 · 16', '+d6 · 6'])
  await expect(sums).toHaveText([/Teste\s*16 \+ 6 = 22/, /Dano\s*1 \+ 4 = 5/])
  await page.locator('.quick-dice-panel').screenshot({ path: info.outputPath('sums.png') })
  await page.setViewportSize({ width: 320, height: 740 })
  await expect.poll(() => page.locator('.dice-output').evaluate(el =>
    el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)).toBe(true)
  await expect(button('Vantagem')).toBeInViewport({ ratio: 1 })
  await page.locator('.quick-dice-panel').screenshot({ path: info.outputPath('narrow.png') })
  await button('Desvantagem').click()
  await button('Rolar').click()
  await expect(button('Pular animação')).toBeVisible()
  await expect(sums).toHaveText([/Teste\s*1 − 1 = 0/, /Dano\s*1 \+ 1 = 2/])
  await button('Limpar dados').click()
  await expect(sums).toHaveCount(0)
  await button('d6').click()
  await button('Rolar').click()
  await expect(page.locator('.dice-order li')).toHaveText(['d6 · 1', 'd20 · 1'])
  await expect(sums).toHaveCount(0)
})

test('a settled mobile roll follows the sheet theme without rerolling', async ({ context, page }, info) => {
  const button = await open(page)
  await button('Dados 3D').click()
  await button('Aumentar quantidade de d6').click()
  await button('d8').click()
  const felt = page.locator('.dice-felt')
  await expect(felt).toHaveAttribute('data-ready', 'true', { timeout: 15000 })
  await page.evaluate(() => {
    const sequence = [0.51, 0.18, 0.8]
    Math.random = () => sequence.shift() ?? 0
  })
  await button('Rolar').click()
  const result = page.locator('.dice-order li')
  await expect(result).toHaveText(['d6 · 4', 'd6 · 2', 'd8 · 7'])
  const panel = page.locator('.quick-dice-panel')
  const canvas = await felt.locator('canvas').elementHandle()
  const background = () => felt.evaluate((node) => getComputedStyle(node).backgroundImage)
  const light = await background()
  await panel.screenshot({ path: info.outputPath('light.png') })
  const other = await context.newPage()
  await other.goto('/sobre')
  await other.evaluate(() => localStorage.setItem('vagabond-color-mode', 'dark'))
  await page.bringToFront()
  await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark')
  await expect.poll(background).not.toEqual(light)
  await expect(felt).toHaveAttribute('data-rolling', 'false')
  expect(await canvas.evaluate((node) => node.isConnected)).toBe(true)
  await expect(result).toHaveText(['d6 · 4', 'd6 · 2', 'd8 · 7'])
  await panel.screenshot({ path: info.outputPath('dark.png') })
  await other.close()
})

test('quick baseline single and mixed', async ({ page }, info) => {
  const button = await open(page)
  const values = page.locator('.quick-dice-result-die')
  await page.evaluate(() => {
    Math.random = () => 0.51
  })
  await button('Rolar dados').click()
  await expect(values).toHaveText(['4'])
  await button('Aumentar quantidade de d6').click()
  await button('d8').click()
  await page.evaluate(() => {
    const sequence = [0.51, 0.18, 0.8]
    Math.random = () => sequence.shift() ?? 0
  })
  await button('Rolar dados').click()
  await expect(values).toHaveText(['4', '2', '7'])
  await page.locator('.quick-dice-panel').screenshot({ path: info.outputPath('quick.png') })
})

test('reads every face at phone size and samples three motion profiles', async ({ page }, info) => {
  await page.setViewportSize({ width: 840, height: 780 })
  await page.goto('/sobre')
  const metrics = await page.evaluate(async () => {
    const source = '/src/dice/tray.ts'
    const { tray } = await import(source)
    const panel = document.createElement('main')
    panel.style.cssText = 'position:fixed;inset:0;background:var(--selection);z-index:9999;overflow:auto'
    document.body.replaceChildren(panel)
    const view = document.createElement('canvas')
    view.style.cssText = 'width:278px;height:148px;display:block'
    panel.append(view)
    const sheet = document.createElement('canvas')
    sheet.width = 800
    sheet.height = 1100
    sheet.id = 'review'
    sheet.style.background = 'var(--selection)'
    panel.prepend(sheet)
    const ctx = sheet.getContext('2d')!
    ctx.fillStyle = getComputedStyle(panel).getPropertyValue('--ink')
    ctx.font = '14px sans-serif'
    const timings = []
    for (const [index, finish] of [
      { tilt: 0.32, duration: 800 },
      { tilt: 0.64, duration: 940, bounce: 1.55 },
      { tilt: 0.37, duration: 650, bounce: 0.75 },
    ].entries()) {
      const renderer = tray(view, finish)
      if (!index) {
        let k = 0
        for (const sides of [3, 4, 6, 8, 10, 12, 20])
          for (let value = 1; value <= sides; value++) {
            const x = (k % 8) * 100,
              y = Math.floor(k / 8) * 110
            renderer.play(
              [{ sides, value }],
              7,
              () => {},
              () => {
                throw Error('graphics')
              },
              true,
            )
            ctx.drawImage(view, view.width * 0.24, 0, view.width * 0.52, view.height, x, y, 98, 98)
            ctx.fillText('d' + sides + ' · ' + value, x + 22, y + 107)
            k++
          }
      }
      const start = performance.now()
      const frames: number[] = []
      let last = start
      let raf = 0
      const frame = () => {
        const now = performance.now()
        frames.push(now - last)
        last = now
        raf = requestAnimationFrame(frame)
      }
      frame()
      await new Promise((resolve, reject) =>
        renderer.play(
          [
            { sides: 6, value: 4 },
            { sides: 6, value: 2 },
            { sides: 8, value: 7 },
          ],
          42,
          () => {
            ctx.drawImage(view, index * 266, 900, 265, 143)
            resolve(true)
          },
          reject,
        ),
      )
      cancelAnimationFrame(raf)
      timings.push({ finish, ms: performance.now() - start, frames, stats: renderer.stats() })
      renderer.dispose()
    }
    panel.style.position = 'static'
    return timings
  })
  console.log(
    'motion',
    metrics.map(({ ms, stats, frames }) => ({
      ms,
      stats,
      n: frames.length,
      p95: frames.sort((a, b) => a - b)[Math.floor(frames.length * 0.95)],
    })),
  )
  await page.locator('#review').screenshot({ path: info.outputPath('faces.png') })
})

test('100 authenticated activations, interruptions and retry with the original identity', async ({ context, page }) => {
  test.setTimeout(180000)
  await enableGmAccount(context)
  const ids = new Map<string, number>()
  let attempts = 0
  await page.route('**/api/v1/dice/roll', async (route) => {
    const key = route.request().headers()['idempotency-key']
    expect(route.request().postDataJSON().pool).toEqual([{ sides: 6, count: 1 }])
    const face = ids.get(key) ?? (ids.size % 6) + 1
    ids.set(key, face)
    attempts++
    if (attempts === 1) return route.abort()
    if (attempts === 3) await new Promise((resolve) => setTimeout(resolve, 750))
    return route.fulfill({
      json: { result: { groups: [{ sides: 6, dice: [[face]] }], capped: false }, createdAt: new Date().toISOString() },
    })
  })
  const button = await open(page, true)
  await button('Dados 3D').click()
  const felt = page.locator('.dice-felt')
  await expect(felt).toHaveAttribute('data-ready', 'true', { timeout: 15000 })
  const roll = button('Rolar')
  const result = page.locator('.dice-order li')
  await roll.focus()
  await page.keyboard.press('Enter')
  await expect(button('Conferir rolagem')).toBeVisible()
  await expect(result).toHaveCount(0)
  await button('Conferir rolagem').click()
  await expect(result).toHaveText('d6 · 1')
  expect(ids.size).toBe(1)
  const bounds = (await roll.boundingBox())!
  await roll.click()
  // Locator.click waits for aria-disabled to clear. A real second press arrives immediately.
  await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
  await button('Fechar rolador').click()
  await page.waitForTimeout(900)
  await button('Rolador de dados').click()
  await expect(result).toHaveText('d6 · 2')
  expect(ids.size).toBe(2)
  for (let i = 2; i < 100; i++) {
    if (i === 14) await page.emulateMedia({ reducedMotion: 'reduce' })
    if (i === 65) await page.emulateMedia({ reducedMotion: 'no-preference' })
    await roll.click()
    await expect.poll(() => ids.size).toBe(i + 1)
    await expect(roll).not.toHaveAttribute('aria-disabled', 'true')
    if (i === 65) {
      await page.setViewportSize({ width: 320, height: 740 })
    } else if (i === 66) {
      await page.evaluate(() => window.dispatchEvent(new Event('blur')))
    } else if (i === 67) {
      await button('Rápida').click()
      await button('Dados 3D').click()
    } else if (i === 68) {
      await button('Fechar rolador').click()
      await button('Rolador de dados').click()
    } else if (i > 68 && i < 80) continue
    else if (await button('Pular animação').isVisible()) await button('Pular animação').click()
    await expect(result).toHaveText('d6 · ' + ((i % 6) + 1))
  }
  await expect(result).toHaveText('d6 · 4')
  expect(ids.size).toBe(100)
  expect(attempts).toBe(101)
  await expect(page.locator('.dice-felt canvas')).toHaveCount(1)
})

test('unsupported graphics gives the same visible value without a second draw', async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type.startsWith('webgl') ? null : Reflect.apply(get, this, [type, ...args])
    } as typeof get
  })
  const button = await open(page)
  await button('Dados 3D').click()
  await expect(button('Usar rolagem rápida')).toBeVisible({ timeout: 15000 })
  await page.evaluate(() => {
    Math.random = () => 0.51
  })
  await button('Rolar').click()
  await expect(page.locator('.dice-order li')).toHaveText('d6 · 4')
  await button('Usar rolagem rápida').click()
  await expect(page.locator('.quick-dice-result-die')).toHaveText('4')
})

test.describe('demonstration', () => {
  test('mixed roll, skip and graphics loss with manual GM refresh', async ({ context, page }, info) => {
    await enableGmAccount(context)
    const gm = await context.newPage()
    await gm.setViewportSize({ width: 1440, height: 960 })
    const entries: unknown[] = []
    const draws = [
      [4, 2, 7],
      [1, 1, 6],
      [3, 6, 8],
    ]
    await page.route('**/api/v1/dice/roll', (route) => {
      const id = route.request().headers()['idempotency-key']
      const [a, b, c] = draws[entries.length]
      const entry = {
        id,
        username: 'Aline',
        userId: '00000000-0000-4000-8000-000000000001',
        heroId: null,
        heroName: null,
        result: {
          groups: [
            { sides: 6, dice: [[a], [b]] },
            { sides: 8, dice: [[c]] },
          ],
          capped: false,
        },
        createdAt: new Date().toISOString(),
      }
      entries.unshift(entry)
      return route.fulfill({ json: entry })
    })
    await gm.route('**/api/v1/dice/rolls*', (route) =>
      route.fulfill({ json: { players: [], heroes: [], entries, asOf: new Date().toISOString(), next: null } }),
    )
    await gm.goto('/gm')
    await expect(gm.locator('.gm-grid canvas[data-engine=three3d]').first()).toBeVisible({ timeout: 25000 })
    const tools = await openSessionTool(gm, 'Rolagens')
    await tools.getByRole('button', { name: 'Rolagens', exact: true }).click()
    await page.addInitScript(() => localStorage.setItem('vagabond-color-mode', 'dark'))
    const assets: string[] = []
    page.on('request', (req) => assets.push(new URL(req.url()).pathname))
    const button = await open(page, true)
    expect(assets.filter((path) => /\/(?:world-|tray-|three\.module-|battlefield3d\/)/.test(path))).toEqual([])
    await button('Dados 3D').click()
    await button('Aumentar quantidade de d6').click()
    await button('d8').click()
    await expect(page.locator('.dice-felt')).toHaveAttribute('data-ready', 'true', { timeout: 15000 })
    const roll = button('Rolar')
    for (let i = 0; i < 3; i++) {
      await roll.tap()
      await expect(button('Pular animação')).toBeVisible()
      if (i === 1) await button('Pular animação').tap()
      if (i === 2)
        await page.locator('.dice-felt canvas').evaluate((node: HTMLCanvasElement) => {
          node.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext()
        })
      const [a, b, c] = draws[i]
      await expect(page.locator('.dice-order li')).toHaveText(['d6 · ' + a, 'd6 · ' + b, 'd8 · ' + c])
      await expect(page.locator('[data-battlefield]')).toHaveCount(0)
      await page.locator('.quick-dice-panel').screenshot({ path: info.outputPath('mobile-' + i + '.png') })
      await tools.getByRole('button', { name: 'Atualizar rolagens' }).click()
      await expect(tools.locator('.gm-dice-list li')).toHaveCount(i + 1)
      await expect(tools.locator('.gm-dice-list li').first().locator('.quick-dice-result-die')).toHaveText(
        draws[i].map(String),
      )
      await page.waitForTimeout(650)
    }
    await button('Tentar 3D novamente').tap()
    await expect(page.locator('.dice-felt')).toHaveAttribute('data-ready', 'true')
    await expect(page.locator('.dice-order li')).toHaveText(['d6 · 3', 'd6 · 6', 'd8 · 8'])
    expect(assets.filter((path) => /\/(?:world-|battlefield3d\/|light-film.worker)/.test(path))).toEqual([])
    expect(entries).toHaveLength(3)
    await gm.close()
  })
})

test('retains the device preference, supports d66 and every type with reduced motion', async ({ page }, info) => {
  const button = await open(page)
  await expect(button('Rápida')).toHaveAttribute('aria-pressed', 'true')
  await button('Dados 3D').click()
  await expect(page.locator('.dice-felt')).toHaveAttribute('data-ready', 'true', { timeout: 15000 })
  await expect(button('Som dos dados')).toHaveCount(0)
  await button('Rolar').click()
  await button('Fechar rolador').click()
  await button('Rolador de dados').click()
  await expect(page.locator('.dice-order li')).toHaveCount(1)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await button('d6').click()
  for (const n of [3, 4, 6, 8, 10, 12, 20, 66]) {
    await button('d' + n).click()
    await page.evaluate(() => {
      Math.random = () => 0.999
    })
    await button('Rolar').click()
    await expect(button('Pular animação')).toHaveCount(0)
    await expect(page.locator('.dice-order li')).toHaveText('d' + n + ' · ' + n)
    await button('d' + n).click()
  }
  for (const n of [3, 4, 6, 8, 10, 12, 20, 66]) await button('d' + n).click()
  await button('Rolar').click()
  await expect(page.locator('.dice-order li')).toHaveCount(8)
  await page.locator('.quick-dice-panel').screenshot({ path: info.outputPath('large.png') })
  await page.reload()
  const play = button('Jogar')
  await play.or(button('Rolador de dados')).first().waitFor()
  if (await play.isVisible()) await play.click()
  await button('Rolador de dados').click()
  await expect(button('Dados 3D')).toHaveAttribute('aria-pressed', 'true')
  await expect(button('Som dos dados')).toHaveCount(0)
})

test('steady GPU resources, idle scheduler and listener cleanup', async ({ page }) => {
  await page.addInitScript(() => {
    const list = new Set<EventListenerOrEventListenerObject>()
    const add = window.addEventListener.bind(window)
    const remove = window.removeEventListener.bind(window)
    window.addEventListener = (
      type: string,
      listener: EventListenerOrEventListenerObject,
      options?: AddEventListenerOptions | boolean,
    ) => {
      if (type === 'blur') list.add(listener)
      add(type, listener, options)
    }
    window.removeEventListener = (
      type: string,
      listener: EventListenerOrEventListenerObject,
      options?: EventListenerOptions | boolean,
    ) => {
      if (type === 'blur') list.delete(listener)
      remove(type, listener, options)
    }
    Object.assign(window, { blurCount: () => list.size })
  })
  const button = await open(page)
  const count = () => page.evaluate(() => Reflect.get(window, 'blurCount')())
  const base = await count()
  const cold = performance.now()
  await button('Dados 3D').click()
  await expect(page.locator('.dice-felt')).toHaveAttribute('data-ready', 'true', { timeout: 15000 })
  console.log('cold tray to ready (including Playwright polling)', performance.now() - cold)
  await button('Rápida').click()
  await expect.poll(count).toBe(base)
  const stats = await page.evaluate(async () => {
    const source = '/src/dice/tray.ts'
    const { tray } = await import(source)
    const canvas = document.createElement('canvas')
    canvas.style.cssText = 'width:278px;height:148px;position:fixed;top:0;left:0'
    document.body.append(canvas)
    const display = tray(canvas)
    const stats = []
    for (let i = 0; i < 60; i++) {
      display.play(
        [4, 6, 8, 10, 12, 20].map((sides) => ({ sides, value: 1 + (i % sides) })),
        i,
        () => {},
        () => {
          throw Error('graphics')
        },
        true,
      )
      if (i % 20 === 19) stats.push(display.stats())
      await new Promise((resolve) => requestAnimationFrame(resolve))
    }
    display.dispose()
    canvas.remove()
    return stats
  })
  console.log('20/40/60, blur listeners', stats, base)
  expect(stats[0]).toEqual(stats[2])
  expect(stats[0].scheduled).toBe(false)
})

test('a late response stays with its original hero after switching sheets', async ({ context, page }) => {
  const validated = readCharacterBackup(JSON.stringify(example))
  if (!('backup' in validated)) throw Error('Invalid baseline hero fixture')
  const { state, character } = validated.backup
  const now = new Date().toISOString()
  const items = ['Hazel', 'Bran'].map((name, i) => ({
    id: '00000000-0000-4000-8000-00000000001' + i,
    name,
    level: character.level,
    ancestry: state.ancestry,
    heroClass: state.heroClass,
    estado: { ...state, name },
    rulesetVersion,
    schemaVersion,
    revision: 1,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  }))
  await context.route('**/api/v1/**', (route) => route.fulfill({ status: 404, json: {} }))
  await enableGmAccount(context)
  await page.route('**/api/v1/heroes*', (route) => route.fulfill({ json: { items, total: 2, limit: 20, offset: 0 } }))
  for (const hero of items) {
    await page.route('**/api/v1/heroes/' + hero.id, (route) => route.fulfill({ json: hero }))
  }
  let release!: () => void
  const pending = new Promise<void>((resolve) => {
    release = resolve
  })
  const owners: string[] = []
  await page.route('**/api/v1/dice/roll', async (route) => {
    const { heroId } = route.request().postDataJSON()
    owners.push(heroId)
    if (heroId === items[0].id) await pending
    return route.fulfill({
      json: {
        result: { groups: [{ sides: 6, dice: [[heroId === items[0].id ? 4 : 2]] }], capped: false },
        createdAt: now,
      },
    })
  })
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#ficha')
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click({ timeout: 7500 })
  const openHero = async (name: string) => {
    await page.getByRole('link', { name: 'Heróis', exact: true }).click({ timeout: 10000 })
    await click('Abrir ficha de ' + name)
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
    await click('Rolador de dados')
  }
  const roll = async () => {
    await click('d20')
    await click('d6')
    await click('Rolar')
  }
  const result = page.locator('.dice-order li')
  await openHero('Hazel')
  await click('Dados 3D')
  await roll()
  await expect.poll(() => owners.length).toBe(1)
  await click('Fechar rolador')
  await openHero('Bran')
  await expect(result).toHaveCount(0)
  await roll()
  await expect(result).toHaveText('d6 · 2')
  const delivered = page.waitForResponse('**/api/v1/dice/roll', { timeout: 5000 })
  release()
  await delivered
  await expect(result).toHaveText('d6 · 2')
  await click('Fechar rolador')
  await openHero('Hazel')
  await expect(result).toHaveText('d6 · 4')
  expect(owners).toEqual(items.map((hero) => hero.id))
})
