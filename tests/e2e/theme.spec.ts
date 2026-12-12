import { selectChoice } from './selection'
import { expect, test } from '@playwright/test'
import { buyCreationItem, chooseCatalog, reasonTraining } from './catalog'
import { expectSheetExport, openSheetFiles } from './export'
import { enableGmAccount } from './account-navigation'
import { herbariumPalette } from '../../apps/web/src/sheet/herbarium'
import { paletteByMode } from '../../apps/web/src/sheet/theme-colors'

test('mantém o tema claro por padrão e sincroniza a escolha da ficha em outra aba', async ({ context, page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'light')
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR')
  await expect(page.getByRole('button', { name: 'PT — Português' })).toHaveAttribute('aria-pressed', 'true')
  const theme = page.getByRole('group', { name: 'Tema', exact: true })
  const light = theme.getByRole('button', { name: 'Tema claro', exact: true })
  const dark = theme.getByRole('button', { name: 'Tema escuro', exact: true })
  await expect(light).toHaveAttribute('aria-pressed', 'true')
  await expect(dark).toHaveAttribute('aria-pressed', 'false')
  const herbarium = theme.getByRole('button', { name: 'Tema Herbarium' })
  await expect(herbarium).toHaveAttribute('aria-pressed', 'false')
  const other = await context.newPage()
  await other.goto('/#referencia')
  await expect(other.getByRole('heading', { name: 'Feitiços', level: 1 })).toBeVisible()
  await dark.press('Enter')
  await expect(dark).toBeFocused()
  await expect(dark).toHaveAttribute('aria-pressed', 'true')
  await expect(light).toHaveAttribute('aria-pressed', 'false')
  await expect(other.locator('html')).toHaveCSS('color-scheme', 'dark')
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', paletteByMode.dark.background)
  await page.reload()
  await expect(dark).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'EN — English', exact: true }).click()
  await page.getByRole('button', { name: 'Dark mode', exact: true }).click()
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
  await page.getByRole('button', { name: 'Light mode', exact: true }).click()
  await expect(other.locator('html')).toHaveCSS('color-scheme', 'light')
  await page.getByRole('button', { name: 'Herbarium mode', exact: true }).press('Enter')
  await expect(other.locator('html')).toHaveAttribute('data-sheet-theme', 'herbarium')
  await page.reload()
  await expect(herbarium).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', herbariumPalette.background)
  await light.click()
  await expect(other.locator('html')).toHaveAttribute('data-sheet-theme', 'light')
  await page.reload()
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')
})

test('aplica a preferência antes do JavaScript da aplicação e aceita a configuração antiga da Mesa', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('vagabond-gm-color-mode', 'dark'))
  await page.route(/\/(?:src\/main\.tsx|assets\/index-[^/]+\.js)(?:\?.*)?$/, route => route.abort())
  await page.goto('/')
  await expect(page.locator('.masthead')).toHaveCount(0)
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', paletteByMode.dark.background)
  await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'dark')
})

test('alternância no menu móvel persiste na Referência, na Mesa e na apresentação', async ({ context, page }) => {
  await enableGmAccount(context)
  await page.goto('/#gm')
  await expect(page.getByRole('link', { name: 'Referência do Mestre', exact: true })).toBeVisible()
  await page.setViewportSize({ width: 320, height: 800 })
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click()
  const drawer = page.getByRole('dialog', { name: 'Menu do site' })
  await expect(drawer.getByRole('button', { name: 'PT — Português' })).toHaveAttribute('aria-pressed', 'true')
  const light = drawer.getByRole('button', { name: 'Tema claro', exact: true })
  const dark = drawer.getByRole('button', { name: 'Tema escuro', exact: true })
  await expect(light).toHaveAttribute('aria-pressed', 'true')
  await dark.click()
  await expect(dark).toHaveAttribute('aria-pressed', 'true')
  await expect(dark).toBeFocused()
  const herbarium = drawer.getByRole('button', { name: 'Tema Herbarium' })
  for (const option of [light, dark, herbarium]) {
    const box = (await option.boundingBox())!
    expect(box.height).toBeGreaterThanOrEqual(44)
    expect(box.width).toBeGreaterThanOrEqual(44)
  }
  await herbarium.click()
  await expect(herbarium).toHaveAttribute('aria-pressed', 'true')
  await drawer.getByRole('link', { name: 'Referência', exact: true }).click()
  await expect(drawer).toBeHidden()
  await expect(page.locator('html')).toHaveAttribute('data-sheet-theme', 'herbarium')
  await page.goto('/#gm-apresentacao/00112233445566778899aabb')
  const presentationToggle = page.getByRole('button', { name: 'Tema Herbarium', exact: true })
  await expect(presentationToggle).toHaveAttribute('aria-pressed', 'true')
  const selectedBackground = await page.locator('html').evaluate(root => getComputedStyle(root).backgroundColor)
  await expect(page.locator('.gm-presentation')).toHaveCSS('background-color', selectedBackground)
  await page.getByRole('button', { name: 'Tema claro', exact: true }).click()
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')
})

test('mostra o foco do teclado nos botões do diálogo', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Nome do personagem').fill('Hazel')
  await openSheetFiles(page)
  const reset = page.getByRole('button', { name: 'Resetar ficha', exact: true })
  const dialog = page.getByRole('dialog', { name: 'Apagar a Ficha?' })
  const cancel = dialog.getByRole('button', { name: 'Cancelar', exact: true })
  const confirm = dialog.getByRole('button', { name: 'Apagar ficha', exact: true })

  await reset.click()
  await expect(cancel).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(confirm).toBeFocused()
  await expect(confirm).toHaveCSS('outline-style', 'solid')
  const focusColor = await page.locator('html').evaluate((root, focus) => {
    const probe = document.createElement('span')
    probe.style.color = focus
    root.append(probe)
    const color = getComputedStyle(probe).color
    probe.remove()
    return color
  }, paletteByMode.light.focus)
  await expect(confirm).toHaveCSS('outline-color', focusColor)
  await page.keyboard.press('Shift+Tab')
  await expect(cancel).toHaveCSS('outline-width', '2px')
  await page.keyboard.press('Escape')
  await expect(reset).toBeFocused()
})

const reviewCycle = process.env.UI_REVIEW_CYCLE
for (const [layout, width, height] of [['desktop', 1440, 940], ['mobile', 390, 844]] as const) {
  test(`revisão visual ${layout} em tema claro`, async ({ page }) => {
    test.skip(!reviewCycle, 'Execute com UI_REVIEW_CYCLE para registrar os screenshots.')
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
    await page.goto('/')
    await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')
    await chooseCatalog(page, 'ancestry', 'dwarf')
    await chooseCatalog(page, 'heroClass', 'rogue')
    await page.getByLabel('Nome do personagem').fill('Hazel')
    await selectChoice(page.locator('#array'), '2')
    for (const [id, score] of Object.entries({ might: 4, dexterity: 6, awareness: 6, reason: 3, presence: 3, luck: 4 })) {
      await selectChoice(page.locator(`#${id}`), String(score))
    }
    await reasonTraining(page, 'detect').check()
    await reasonTraining(page, 'survival').check()
    await chooseCatalog(page, 'perk-initial', 'ambusher')
    await buyCreationItem(page, 'light-armor', 'armadura leve')
    await buyCreationItem(page, 'dagger', 'adaga')
    await expectSheetExport(page)
    const metrics = page.locator('.editor-summary-metrics')
    if (layout === 'desktop') await expect(metrics).toBeVisible()
    else await expect(metrics).toBeHidden()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); window.scrollTo(0, 0) })
    await page.screenshot({ path: `docs/ui-review/${reviewCycle}-${layout}-light.png`, animations: 'disabled' })
  })
}

test('pinta Herbarium antes de montar a interface', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('vagabond-color-mode', 'herbarium'))
  await page.route(/\/(?:src\/main\.tsx|assets\/index-[^/]+\.js)(?:\?.*)?$/, route => route.abort())
  await page.goto('/')
  await expect(page.locator('.masthead')).toHaveCount(0)
  await expect(page.locator('html')).toHaveAttribute('data-sheet-theme', 'herbarium')
  await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(201, 193, 179)')
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', herbariumPalette.background)
  await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'light')
})