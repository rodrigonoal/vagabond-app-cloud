import { expect, test } from '@playwright/test'
import { advancedPlayClass } from '../fixtures/class-play'
import { buyer } from '../fixtures/purchases'
import { enableGmAccount, openNavigation } from './account-navigation'

test('skip links retain the current route and language survives reload', async ({page}) => {
  for (const [path, id] of [['/', 'ficha'], ['/mesa-local/gm-guia', 'guia']]) {
    await page.goto(path)
    const main = page.locator('#' + id)
    await expect(main).toBeVisible()
    const before = page.url()
    await page.locator('.skip-link').focus()
    await page.keyboard.press('Enter')
    await expect(main).toBeFocused()
    expect(page.url()).toBe(before)
  }
  await page.goto('/sobre')
  await page.getByRole('button', {name:'EN — English'}).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await page.goto('/mesa-local/sobre?lang=en')
  await page.getByRole('button', {name:'PT — Português'}).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR')
})

const widths = [320, 375, 430, 768, 1024, 1280, 1440, 1920]

test('clean routes preserve editor state, history, legacy bookmarks and nested reloads', async ({ context, page }) => {
  await enableGmAccount(context)
  await page.goto('/')
  await expect(page.locator('.character-heading')).toBeVisible()
  await expect(page).toHaveURL(/\/$/)
  const nav = page.locator('.main-nav')
  await expect(nav.locator('a[href^="#"]')).toHaveCount(0)
  const origin = await page.evaluate(() => performance.timeOrigin)
  await nav.getByRole('button', { name: 'Biblioteca' }).click()
  await nav.locator('a[href="/sobre"]').click()
  await expect(page.locator('#sobre')).toBeVisible()
  await page.goBack()
  await expect(page.locator('.character-heading')).toBeVisible()
  await page.goForward()
  await expect(page.locator('#sobre')).toBeVisible()
  await nav.locator('a[href="/ficha"]').click()
  await expect(page).toHaveURL(/\/ficha$/)
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(origin)
  await page.goto('/#gm-guia/aventuras')
  await expect(page).toHaveURL(/\/gm-guia\/aventuras$/)
  await page.reload()
  await expect(page.locator('[id="gm-guia/aventuras"]').first()).toBeVisible()
  await nav.locator('a[href="/gm"]').click()
  await page.locator('.gm-workspace').waitFor({ state: 'visible' })
  await expect(page).toHaveURL(/\/gm$/)
})

for (const gm of [false, true]) {
  test(`mantém a navegação legível de 320 a 1920 px ${gm ? 'com acesso de mestre' : 'sem conta'}`, async ({ context, page }) => {
    test.slow()
    if (gm) {
      await enableGmAccount(context)
      await page.addInitScript(() => localStorage.setItem('vagabond-color-mode', 'dark'))
    } else {
      const choices = advancedPlayClass('wizard', 4)
      await page.addInitScript((choices) => localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices })), choices)
    }
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/#ficha')
    const navigation = page.getByRole('navigation', { name: /Navegação principal|Main navigation/ })
    if (gm) {
      await navigation.getByRole('button', { name: 'Biblioteca' }).click()
      await navigation.getByRole('link', { name: 'Referência do Mestre', exact: true }).click()
      await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark')
    } else {
      await expect(page.getByRole('button', { name: 'Jogar', exact: true })).toHaveAttribute('aria-pressed', 'true')
    }
    const menu = page.getByRole('dialog', { name: /Menu do site|Site menu/ })
    const toggle = page.locator('.masthead-toggle')
    const files = page.getByRole('button', { name: /Arquivos da ficha|Sheet files/ })
    for (const [index, width] of widths.entries()) {
      await page.setViewportSize({ width, height: 800 })
      const compact = gm ? width <= 768 : width <= 430
      if (compact) {
        await expect(toggle).toBeVisible()
        await expect(navigation).toBeHidden()
        await openNavigation(page)
        await expect(menu).toBeVisible()
      } else {
        await expect(toggle).toBeHidden()
      }
      const english = index % 2 === 1
      await page.getByRole('button', { name: english ? 'EN — English' : 'PT — Português' }).click()
      const library = navigation.locator('.nav-library > button')
      if (!compact) {
        if (gm) await expect(library).toHaveAttribute('data-active', 'true')
        await library.press('Enter')
        await expect(library).toHaveAttribute('aria-expanded', 'true')
      }
      await expect(navigation.locator('[aria-current=page]')).toHaveText(gm ? (english ? 'GM Reference' : 'Referência do Mestre') : (english ? 'Sheet' : 'Ficha'))
      const labels = gm
        ? (english
          ? ['Sheet', 'GM Table', 'Heroes', 'GM Guide', 'Reference', 'GM Reference', 'About']
          : ['Ficha', 'Mesa', 'Heróis', 'Guia do Mestre', 'Referência', 'Referência do Mestre', 'Sobre'])
        : (english ? ['Sheet', 'Player Guide', 'Reference', 'About'] : ['Ficha', 'Guia do Jogador', 'Referência', 'Sobre'])
      await expect(navigation.getByRole('link')).toHaveText(labels)
      await expect((compact ? menu : page.locator('.masthead')).getByRole('button', { name: /Arquivos da ficha|Sheet files/ })).toHaveCount(0)
      const layout = await navigation.getByRole('link').evaluateAll((links) => links.map((link) => {
        const box = link.getBoundingClientRect()
        const content = document.createRange()
        content.selectNodeContents(link)
        const text = content.getBoundingClientRect()
        return { x: box.x, y: box.y, width: box.width, height: box.height,
          fits: text.left >= box.left && text.right <= box.right && text.bottom <= box.bottom }
      }))
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      expect(layout.every((link) => link.fits && link.x >= 0 && link.x + link.width <= width)).toBe(true)
      if (compact) {
        expect(layout.every((link) => link.height >= 44 && link.width >= 44)).toBe(true)
        expect(new Set(layout.map(({ x }) => x)).size).toBe(1)
        expect(await menu.evaluate((panel) => panel.scrollHeight)).toBe(800)
        await page.keyboard.press('Escape')
        await expect(menu).toBeHidden()
        await expect(toggle).toBeFocused()
      } else {
        expect(new Set(layout.slice(0, gm ? 3 : 1).map(({ y }) => y)).size).toBe(1)
        await page.keyboard.press('Escape')
        await expect(library).toBeFocused()
        await expect(library).toHaveAttribute('aria-expanded', 'false')
        const top = await page.locator('.masthead .brand').boundingBox()
        expect(top).not.toBeNull()
        expect(layout[0].y > (top?.y ?? 0) + (top?.height ?? 0)).toBe(false)
      }
      if (gm) await expect(files).toHaveCount(0)
      else await expect(files).toBeVisible()
    }
  })
}

test('abre o painel sem mover a ficha, contém o foco e o devolve ao fechar', async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 800 })
  await page.goto('/#ficha')
  const toggle = page.getByRole('button', { name: 'Abrir menu', exact: true })
  const close = page.getByRole('button', { name: 'Fechar menu', exact: true })
  const menu = page.getByRole('dialog', { name: 'Menu do site' })
  const sheet = page.locator('#ficha')
  await expect(sheet).toBeVisible()
  const baseline = await sheet.boundingBox()
  await toggle.press('Enter')
  await expect(close).toBeFocused()
  expect(await sheet.boundingBox()).toEqual(baseline)
  await page.keyboard.press('Shift+Tab')
  await expect(menu.getByRole('button', { name: 'Entrar na conta' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(close).toBeFocused()
  await page.mouse.click(10, 200)
  await expect(menu).toBeHidden()
  await expect(toggle).toBeFocused()
  await toggle.press('Enter')
  await menu.getByRole('link', { name: 'Sobre', exact: true }).press('Enter')
  await expect(menu).toBeHidden()
  await expect(page).toHaveURL(/\/sobre$/)
  await expect(page.locator('#sobre')).toBeFocused()
})

test('mantém a miniatura inteira e os arquivos na faixa de ações no celular', async ({ page }) => {
  await page.addInitScript((choices) => localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices })),
    { ...buyer, name: 'Hazel' })
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/#ficha')
  const header = page.locator('.character-heading')
  const files = header.getByRole('button', { name: 'Arquivos da ficha', exact: true })
  for (const [width, from, to] of [[320, 'Jogar', 'Editar'], [430, 'Editar', 'Jogar']] as const) {
    await page.setViewportSize({ width, height: 800 })
    const mode = header.getByRole('button', { name: from, exact: true })
    await expect(files.getByText('Arquivos', { exact: true })).toBeVisible()
    await expect(mode).toBeVisible()
    const [portrait, action, toggle, progress] = await Promise.all([
      header.locator('.character-portrait-display canvas').boundingBox(), files.boundingBox(), mode.boundingBox(),
      header.locator('.character-progress').boundingBox(),
    ])
    if (!portrait || !action || !toggle || !progress) throw new Error('Controls, progress or portrait are not rendered')
    expect(portrait.height).toBeCloseTo(portrait.width * 1.25, 0)
    expect(portrait.width).toBeGreaterThanOrEqual(68)
    expect(action.height).toBeGreaterThanOrEqual(44)
    expect(action.y).toBeCloseTo(toggle.y)
    expect(progress.height).toBeLessThanOrEqual(44)
    expect(action.x + action.width).toBeLessThanOrEqual(width)
    await mode.click()
    await expect(header.getByRole('button', { name: to, exact: true })).toBeVisible()
  }
})
