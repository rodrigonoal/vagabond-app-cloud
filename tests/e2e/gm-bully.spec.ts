import { test, expect, type Page } from '@playwright/test'
import { gmStorageKey, gmBackup } from '@vagabond/domain/gm-table'
import { bullyTable } from '../fixtures/gm-bully'
import { selectChoice } from './selection'

test('grappling and wielding keep the exposed arm in its unarmed idle pose', async ({ page }) => {
  await page.goto('/marionette.html')
  const failures = await page.evaluate(async () => {
    const module = '/src/marionette/player.ts'
    const { playerRig } = await import(module) as typeof import('../../apps/web/src/marionette/player')
    const canvas = Object.assign(document.createElement('canvas'), { width: 96, height: 120 })
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!
    const errors: string[] = []
    for (const east of [false, true]) {
      const portrait = { ancestry: 'orc' } as const
      const exposed = () => ctx.getImageData(east ? 0 : 48, 0, 48, canvas.height).data
      playerRig(portrait, east).paint(ctx, 'Rest', 0)
      const idle = exposed()
      for (const carry of ['front', 'grapple'] as const) {
        const actor = playerRig(portrait, east, carry)
        actor.paint(ctx, 'Rest', 0)
        if (exposed().some((value, i) => value !== idle[i])) errors.push(carry + (east ? ' east' : ' west'))
      }
    }
    return errors
  })
  expect(failures).toEqual([])
})

test('the grappling hand stays planted while the free wrist punches or casts', async ({ page }) => {
  await page.goto('/mesa-local/gm')
  const frames = await page.evaluate(async () => {
    const module = '/src/marionette/player.ts'
    const { playerRig } = await import(module) as typeof import('../../apps/web/src/marionette/player')
    const actor = playerRig({ ancestry: 'human' }, false, 'grapple')
    return [actor.rest.sockets, actor.frame('Punch', .52, 'left').rig.sockets, actor.frame('Cast', .52, 'left').rig.sockets]
  })
  const [rest, punch, cast] = frames
  expect(punch).toEqual(cast)
  expect(punch.primary).toEqual(rest.primary)
  expect(punch.secondary[1]).toBeLessThan(rest.secondary[1] - 5)
})

test('Bully keeps the two actors selectable and in sync in both views', async ({ page, context }, info) => {
  test.setTimeout(65000)
  page.setDefaultTimeout(15000)
  await page.setViewportSize({ width: 1550, height: 1010 })
  await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [gmStorageKey, gmBackup(bullyTable())])
  await page.goto('/mesa-local/gm')
  const marker = (id: number, view: Page = page) => view.locator('.gm-grid .gm-marker[data-token="' + id + '"]')
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await page.getByRole('button', { name: 'Diorama', exact: true }).first().click()
  const [publicPage] = await Promise.all([
    context.waitForEvent('page'),
    page.getByRole('button', { name: 'Exibir aos jogadores' }).click(),
  ])
  await marker(1, publicPage).waitFor()
  for (const view of [page, publicPage]) await view.evaluate(() => {
    new MutationObserver(changes => {
      for (const change of changes) for (const el of change.addedNodes) {
        if (el instanceof HTMLElement && el.matches('.gm-impact'))
          document.body.dataset.events = (document.body.dataset.events ?? '') + [el.dataset.target, el.dataset.hit, el.dataset.result].join('/') + ' '
      }
    }).observe(document.body,{childList:true,subtree:true})
  })
  await marker(1).click()
  await inspector.getByRole('button', { name: 'Registrar agarrão' }).click()
  await expect(marker(2)).not.toHaveAttribute('data-held-by')
  for (const view of [page, publicPage]) {
    await expect(marker(2, view)).toHaveAttribute('data-grappled-by','1')
    await expect(marker(1, view).locator('canvas.pixel-sprite')).toHaveAttribute('data-marionette', 'grapple')
    await expect(marker(2, view)).toHaveCSS('transform', /matrix/)
    await expect(marker(1, view)).toHaveAttribute('title', /Agarrando /)
    await expect(marker(2, view)).toHaveAttribute('title', /Agarrado por /)
    await expect(marker(2, view)).toHaveAttribute('data-x','4')
  }
  await marker(2).click()
  await expect(inspector.getByRole('button', {name:'Escapou'})).toBeVisible()
  await marker(1).click()
  await inspector.getByRole('button', { name: 'Empunhar' }).click()
  for (const view of [page, publicPage]) {
    const held = marker(2, view), carrier = marker(1, view)
    await expect(held).toHaveAttribute('data-held-by', '1')
    await expect(carrier).toHaveAttribute('data-carry', 'front')
    await expect(carrier.locator('canvas.pixel-sprite')).toHaveAttribute('data-marionette', 'front')
    await expect(held.locator('.pixel-sprite')).toHaveCount(1)
    await expect.poll(() => held.evaluate(el => (el as HTMLElement).style.getPropertyValue('--hold-left'))).not.toBe('')
    await expect(held).toHaveAttribute('data-x', '4')
    const upper = (await held.boundingBox())!, lower = (await carrier.boundingBox())!
    expect(Math.abs(upper.x - lower.x)).toBeLessThan(lower.width * 1.15)
    expect(Math.abs(upper.y - lower.y)).toBeLessThan(lower.height)
    await expect(held.locator('.gm-carry-grip')).toHaveCount(0)
    await view.screenshot({path: info.outputPath(view === page ? 'gm.png' : 'player.png')})
  }
  await marker(2).click()
  await expect(inspector.getByRole('button', {name:'Escapou'})).toBeVisible()
  await marker(1).click()
  await marker(1).press('ArrowDown')
  for (const view of [page, publicPage]) {
    for (const id of [1, 2]) await expect(marker(id, view)).toHaveAttribute('data-y','4')
  }
  await selectChoice(inspector.getByLabel('Ação para consultar'), 'bully-2')
  const form = inspector.locator('.gm-strike')
  await expect(page.locator('.gm-map-scroll[data-targeting]')).toBeVisible()
  await marker(3).click()
  await form.getByRole('button', { name: 'Acertou', exact: true }).click()
  await form.getByLabel('Dano informado', { exact:true }).fill('4')
  await expect(form.locator('output').filter({ hasText: 'Goblin' })).toContainText('9 → 7')
  for (const view of [page, publicPage]) await view.evaluate(() => document.documentElement.style.setProperty('--gm-tempo','4'))
  await form.getByRole('button', {name:/Confirmar ataque/}).click()
  await expect(marker(2)).toHaveAttribute('data-held-by', '1')
  for (const view of [page, publicPage]) {
    await expect(marker(1,view)).toHaveAttribute('data-gesture','bully')
    await expect(marker(1,view)).toHaveAttribute('data-motion','Great axe')
    await expect.poll(() => marker(2,view).evaluate(element => {
      const matrix = new DOMMatrix(getComputedStyle(element).transform === 'none' ? undefined : getComputedStyle(element).transform)
      return !matrix.isIdentity && Math.abs(matrix.b) > .01
    })).toBe(true)
    await expect(view.locator('body')).toHaveAttribute('data-events', /3\/blunt\/damage/)
    await expect(view.locator('body')).toHaveAttribute('data-events', /2\/blunt\/damage/)
  }
  for (const view of [page, publicPage]) {
    await expect(marker(2,view)).toHaveCSS('transform','none')
    await view.evaluate(() => document.documentElement.style.removeProperty('--gm-tempo'))
  }
  await marker(3).click()
  await inspector.getByRole('button', {name:'Adaga',exact:true}).click()
  await expect(page.locator('.gm-map-scroll[data-targeting]')).toBeVisible()
  await marker(1).click()
  await inspector.getByRole('button', {name:/Defender com Goblin/}).click()
  await inspector.getByRole('button', {name:'Êxito',exact:true}).click()
  await inspector.getByLabel('Dano bruto informado', {exact:true}).fill('4')
  await inspector.getByLabel('Redução informada', {exact:true}).fill('3')
  await inspector.getByRole('button', {name:'Confirmar consequências'}).click()
  for (const view of [page, publicPage]) {
    await expect(view.locator('body')).toHaveAttribute('data-events', /1\/\w+\/resist/)
    await expect(view.locator('body')).toHaveAttribute('data-events', /2\/\w+\/damage.*2\/\w+\/damage/)
  }
  await marker(1).click()
  await inspector.getByRole('button', {name:'Soltar',exact:true}).click()
  for (const view of [page, publicPage]) {
    await expect(marker(2, view)).not.toHaveAttribute('data-held-by')
    await expect(marker(1, view)).not.toHaveAttribute('data-carry')
    await expect(marker(1, view).locator('canvas.pixel-sprite')).toHaveAttribute('data-marionette', 'player')
  }
})
