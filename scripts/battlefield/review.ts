import { edits } from './edits'
import { selectChoice } from '../../tests/e2e/selection'
import { chromium, expect } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { gmPresentationSettingsKey } from '@vagabond/domain/gm-presentation'
import { gmStorageKey } from '@vagabond/domain/gm-table'
import { fixture } from './fixture'

const url = process.env.URL ?? 'http://127.0.0.1:5221'
const editing = process.argv.includes('--edits')
const combat = process.argv.includes('--combat')
const motion = process.argv.includes('--travel')
const native = process.argv.includes('--native')
const out = 'docs/pixi/' + (native ? 'native' : 'legacy')
await mkdir(out, { recursive: true })
const browser = await chromium.launch({ args: ['--enable-gpu'] })
try {
  for (const seed of (process.env.SEEDS ?? '7,19,32,49,81,106').split(',').map(Number)) {
    const west = process.argv.includes('--west')
    const materials = process.argv.includes('--materials')
    const f = fixture(seed, false, west, materials)
    const context = await browser.newContext({
      ...(process.env.GM_RECORD && (motion || combat) ? { recordVideo: { dir: 'test-results/travel', size: { width: 1440, height: 960 } } } : {}),
      viewport: { width: 1440, height: 960 },
      hasTouch: true,
    })
    context.on('page', (p) =>
      p
        .on('pageerror', (e) => console.error(e.message))
        .on('console', (m) => {
          if (m.type() === 'error' || m.text().includes('Battlefield unavailable'))
            console.error(m.text().slice(0, 200))
        }),
    )
    await context.addInitScript({ content: 'window.__name = fn => fn' })
    await context.addInitScript(
      (entries) => {
        if (location.protocol !== 'http:' || window !== window.top) return
        for (const [key, value] of entries) if (!localStorage.getItem(key)) localStorage.setItem(key, value)
      },
      [
        [gmStorageKey, f.stored],
        [gmPresentationSettingsKey, JSON.stringify(f.settings)],
      ],
    )
    const gm = await context.newPage()
    await gm.goto(url + '/mesa-local/gm?battlefield=' + (native ? '3d' : 'legacy'))
    const button = (name: string) => gm.getByRole('button', { name, exact: true }).first()
    await gm.locator('.gm-grid > [data-token]').first().waitFor()
    if ((await button('Diorama').getAttribute('aria-pressed')) !== 'true') await button('Diorama').click()
    const [player] = await Promise.all([context.waitForEvent('page'), button('Exibir aos jogadores').click()])
    await player.locator('.gm-public-map > [data-token]').first().waitFor()
    await expect(player.locator('[data-token="' + f.privateId + '"]')).toHaveCount(0)
    for (const [name, page] of [
      ['gm', gm],
      ['player', player],
    ] as const) {
      console.log(name, page.url(), await page.locator('[data-battlefield]').count())
      if (native) {
        const canvas = page.locator('canvas[data-battlefield="ready"]')
        await canvas.waitFor()
        const ids = (await canvas.getAttribute('data-actor-ids'))?.split(',').map(Number) ?? []
        expect(ids.length).toBeGreaterThan(0)
        if (name === 'player') expect(ids).not.toContain(f.privateId)
        await expect(
          page.locator('.gm-grid .gm-marker > canvas.pixel-sprite, .gm-grid .gm-timber, .gm-grid .gm-prop-art'),
        ).toHaveCount(0)
      }
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all([...document.images].map((i) => i.decode().catch(() => {})))
      })
      await page.waitForTimeout(500)
      if (!process.argv.includes('--lights') && !combat && !motion && !editing)
        await page.screenshot({
          path: out + '/' + (materials ? 'materials-' : west ? 'west-' : '') + seed + '-' + name + '.png',
        })
    }
    if (editing) await edits(gm, player, f, out)
    else if (combat) {
      await gm.locator('summary[aria-label="Visibilidade da apresentação"]').click()
      const picker = gm.locator('.gm-impact-picker')
      await picker.locator('summary').click()
      await expect(picker).not.toContainText('Private archer')
      await picker.getByLabel('Atacante').selectOption(String(f.paths[0].id))
      await picker.getByRole('checkbox', { name: /Bandido/ }).check()
      await picker.getByRole('checkbox', { name: /Cubo/ }).check()
      const active = player.locator(native ? 'canvas[data-effects]' : '.gm-impact').first()
      const kinds = ['fire', 'cold', 'shock', 'acid', 'magic', 'slash', 'blunt', 'pierce', 'poison']
      for (const [i, kind] of kinds.entries()) {
        await picker.getByLabel('Tipo de dano').selectOption(kind)
        await picker
          .getByLabel('Resultado')
          .selectOption(['damage', 'damage', 'weak', 'damage', 'absorb', 'resist', 'immune', 'miss', 'contact'][i])
        await picker.getByRole('button', { name: 'Exibir efeito' }).click()
        await active.waitFor({ state: 'attached', timeout: 5000 })
        if (native)
          for (const page of [gm, player])
            await expect(page.locator('.gm-impact,.gm-wave,.gm-vfx-plane')).toHaveCount(0)
        if (i < 4) {
          await player.waitForTimeout(kind === 'shock' ? 70 : 170)
          await player.screenshot({ path: out + '/hit-' + kind + '.png' })
        }
        await active.waitFor({ state: 'detached' })
      }
      // Additional cases with no manual attack control. Exercise the same
      // public effect subscriber with already-visible ids.
      const id = f.board.tokens.find(
        (t) => t.kind === 'enemy' && t.enemyId === f.board.enemies.find((e) => e.profileId === 'bandit')?.id,
      )!
      for (const area of [true, false]) {
        await player.evaluate(
          async ({ area, attacker, id, native }) => {
            const url = '/src/sheet/GmCombatEffects.tsx'
            const showImpact = native
              ? (detail: unknown) => document.querySelector('.gm-public-map')!.dispatchEvent(
                  new CustomEvent('battlefield-impact', { cancelable: true, detail }),
                )
              : (await import(url)).showImpact
            showImpact(
              area
                ? {
                    attacker: 0,
                    targets: [],
                    damageType: 'fire',
                    result: 'contact',
                    field: {
                      shape: 'sphere',
                      origin: id,
                      cells: [
                        id,
                        { x: id.x + 1, y: id.y },
                        { x: id.x - 1, y: id.y },
                        { x: id.x, y: id.y + 1 },
                        { x: id.x, y: id.y - 1 },
                      ],
                    },
                  }
                : {
                    attacker,
                    targets: [id.id],
                    damageType: 'untyped',
                    result: 'damage',
                    flight: { prop: 'knife', element: 'fire', hand: 'right', returning: true },
                  },
            )
          },
          { area, native, attacker: f.paths[0].id, id: { id: id.id, x: id.x, y: id.y } },
        )
        const playing = player.locator(native ? 'canvas[data-effects]' : area ? '.gm-wave' : '.gm-projectile')
        await playing.waitFor({ state: 'attached' })
        await player.waitForTimeout(260)
        await player.screenshot({ path: out + (area ? '/burst.png' : '/blade.png') })
        await playing.waitFor({ state: 'detached' })
      }
      const video = player.video()
      await context.close()
      await video?.saveAs(out + '/combat.webm')
      console.log('combat ok')
      continue
    }
    if (process.argv.includes('--lights')) {
      const canvas = player.locator('canvas[data-battlefield]')
      const ambient = gm.getByLabel('Luz de fundo', { exact: true }).first()
      const menu = gm.locator('summary').filter({ hasText: /^Ambiente$/ })
      if (!(await ambient.isVisible())) await menu.click()
      for (const value of ['dark', 'lit', 'dim']) {
        await ambient.selectOption(value)
        if (native) await expect(canvas).toHaveAttribute('data-ambient', value)
        else await expect(player.locator('.gm-atmosphere')).toHaveAttribute('data-ambient', value)
        await player.waitForTimeout(320)
        await player.screenshot({ path: out + '/light-' + value + '.png' })
      }
      await menu.click()
      const lock = gm.locator('.gm-scenery-lock[aria-pressed="true"]')
      if (await lock.isVisible()) await lock.click()
      const door = gm.locator('.gm-grid > [data-token="' + f.door.id + '"]')
      for (const option of f.door.door === 'open' ? ['closed', 'open'] : ['open', 'closed']) {
        await door.press('Shift+F10')
        await gm.getByRole('menuitem', { name: 'Editar marcador', exact: true }).click()
        const dialog = gm.getByRole('dialog').last()
        await selectChoice(dialog.getByRole('combobox', { name: 'Porta' }), option)
        await dialog.getByRole('button', { name: 'Salvar', exact: true }).click()
        if (native)
          await expect(canvas).toHaveAttribute(
            'data-doors',
            new RegExp(f.door.id + '=' + (option === 'open' ? 'arch' : 'door')),
          )
        else
          await expect
            .poll(() => player.locator('.gm-doorway').first().getAttribute('data-open'))
            .toBe(option === 'open' ? 'true' : null)
        await player.waitForTimeout(300)
        await player.screenshot({ path: out + '/door-' + option + '.png' })
      }
      console.log(
        'light state',
        (await canvas.count()) ? await canvas.evaluate((e) => ({ ...(e as HTMLElement).dataset })) : null,
      )
      await context.close()
      continue
    }
    if (native && motion) {
      const actor = (page: typeof gm, id: number) => page.locator('.gm-grid > [data-token="' + id + '"]')
      const canvas = player.locator('canvas[data-battlefield]')
      const wait = async (id: number, p: { x: number; y: number }) => {
        await expect(actor(player, id)).toHaveAttribute('data-x', String(p.x))
        await expect(actor(player, id)).toHaveAttribute('data-y', String(p.y))
      }
      for (const page of [gm, player])
        await page.evaluate(() => {
          document.documentElement.style.setProperty('--gm-tempo', '4')
        })
      const first = f.paths[0]
      const handle = actor(gm, first.id)
      await handle.scrollIntoViewIfNeeded()
      const box = (await handle.boundingBox())!
      const size = await gm
        .locator('.gm-grid[data-diorama]')
        .first()
        .evaluate((e) => parseFloat((e as HTMLElement).style.getPropertyValue('--gm-cell')))
      const x = box.x + box.width / 2,
        y = box.y + box.height / 2
      await gm.mouse.move(x, y)
      await gm.mouse.down()
      await gm.mouse.move(x + size * (first.to.x - first.x), y + 0.58 * size * (first.to.y - first.y), { steps: 7 })
      await expect
        .poll(async () => {
          const p = (await handle.boundingBox())!
          return Math.hypot(p.x - box.x, p.y - box.y)
        })
        .toBeGreaterThan(size * 0.4)
      await expect(handle).toHaveAttribute('data-x', String(first.x))
      await expect(handle).toHaveAttribute('data-y', String(first.y))
      await wait(first.id, first)
      await gm.mouse.up()
      await wait(first.id, first.to)
      await handle.press(first.reverse)
      await wait(first.id, first)
      await player.waitForTimeout(600)
      for (const path of f.paths) {
        await actor(gm, path.id).press(path.key)
        await wait(path.id, path.to)
        await expect(canvas).toHaveAttribute('data-moving', String(path.id))
        await expect(canvas).not.toHaveAttribute('data-moving', /./)
        await actor(gm, path.id).press(path.reverse)
        await wait(path.id, path)
        await player.waitForTimeout(600)
      }
      const torch = actor(gm, f.paths[0].id)
      await torch.press('Enter')
      if (!f.foregroundSteps.length) throw Error('Missing legal approach')
      for (const step of f.foregroundSteps) {
        await torch.press(step.key)
        await wait(f.paths[0].id, step)
        await player.waitForTimeout(340)
      }
      await expect(canvas).not.toHaveAttribute('data-moving', /./)
      await expect.poll(async () => Number(await canvas.getAttribute('data-apertures'))).toBeGreaterThan(0)
      await player.screenshot({ path: out + '/behind.png' })
      const visibility = gm.locator('summary[aria-label="Visibilidade da apresentação"]')
      await visibility.click()
      await gm.getByRole('checkbox', { name: 'Acompanhar a câmera do mestre' }).check()
      await expect(player.locator('.gm-public-viewport')).toHaveAttribute('data-follow', 'true')
      await visibility.click()
      const scale = () => player.locator('.gm-public-map').evaluate((e) => e.getBoundingClientRect().width)
      const width = await scale()
      await button('Aumentar zoom').press('Enter')
      await button('Aumentar zoom').press('Enter')
      await expect.poll(scale).toBeGreaterThan(width * 1.03)
      await player.waitForTimeout(500)
      const delta = await canvas.evaluate((c) => {
        const board = c.closest('.gm-public-viewport')!.getBoundingClientRect()
        const frame = c.getBoundingClientRect()
        return Math.max(Math.abs(frame.x - board.x), Math.abs(frame.y - board.y))
      })
      expect(delta).toBeLessThan(2)
      await player.screenshot({ path: out + '/follow.png' })
      const video = player.video()
      console.log({ steps: f.foregroundSteps.length, scale: await scale(), width })
      await context.close()
      await video?.saveAs(out + '/travel.webm')
      continue
    }
    if (native && !editing && !materials && seed === 32 && !west) {
      const canvas = gm.locator('canvas[data-battlefield]')
      const before = await canvas.getAttribute('data-draws')
      await gm.waitForTimeout(1000)
      expect(await canvas.getAttribute('data-draws')).toBe(before)
      const board = gm.locator('.gm-grid[data-diorama]').first()
      const width = async () => (await board.boundingBox())!.width
      const start = await width()
      await button('Deslocar vista').click()
      const view = gm.locator('.gm-map-scroll').first()
      await view.scrollIntoViewIfNeeded()
      const box = (await view.boundingBox())!
      const x = box.x + box.width * 0.55,
        y = box.y + box.height * 0.52
      await gm.mouse.move(x, y)
      await gm.mouse.wheel(0, -100)
      await expect.poll(width).toBeGreaterThan(start)
      const afterWheel = await width()
      const cdp = await context.newCDPSession(gm)
      for (const d of [50, 70, 90]) {
        await cdp.send('Input.dispatchTouchEvent', {
          type: d === 50 ? 'touchStart' : 'touchMove',
          touchPoints: [
            { x: x - d, y, id: 1 },
            { x: x + d, y, id: 2 },
          ],
        })
        await gm.waitForTimeout(110)
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await expect.poll(width).toBeGreaterThan(afterWheel)
      await gm.mouse.down()
      await gm.mouse.move(x - 100, y - 30, { steps: 10 })
      await gm.mouse.up()
      expect(await view.evaluate((v) => v.scrollLeft)).toBeGreaterThan(0)
      await gm.waitForTimeout(300)
      await gm.screenshot({ path: out + '/pan.png' })
      await player.setViewportSize({ width: 390, height: 844 })
      await expect
        .poll(() => player.locator('canvas[data-battlefield]').evaluate((c) => c.clientWidth))
        .toBeLessThanOrEqual(390)
      await player.waitForTimeout(400)
      await player.screenshot({ path: out + '/narrow.png' })
      console.log({ start, afterWheel, afterPinch: await width(), idleDraws: 0 })
    }
    console.log(seed, 'ok')
    await context.close()
  }
} finally {
  await browser.close()
}
