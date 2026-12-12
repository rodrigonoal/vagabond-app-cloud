import { expectChoice, selectChoice } from './selection'
import { expect, test } from '@playwright/test'
import type { Locator, Page, TestInfo } from '@playwright/test'
import type { Decisions } from '@vagabond/domain/choices'
import { advancedPlayClass } from '../fixtures/class-play'
import { buyer } from '../fixtures/purchases'
import { switchNavigationLanguage } from './account-navigation'
import { chooseReferenceCategory } from './reference-navigation'

const wizard: Decisions = {
  ...advancedPlayClass('wizard', 3),
  spells: { 'class-1': 'freeze', 'class-2': 'ward', 'class-3': 'sleep', 'class-4': 'light' },
  purchases: [{ id: 'dagger', quantity: 1 }, { id: 'rations', quantity: 2 }, { id: 'trinket', quantity: 1 }],
  weapons: [{ item: 'dagger', copy: 1, grip: '1h', hand: 'left' }],
  heldFocus: 'trinket', focusHand: 'right',
  tracking: { hp: 4, mana: 1, luck: 4, fatigue: 1, currency: 100_000, counters: { study: 2 } },
}

async function openThemedSheet(page: Page, choices?: Decisions, theme: 'light' | 'herbarium' = 'light') {
  await page.addInitScript(({ draft, theme }) => {
    if (theme === 'herbarium') localStorage.setItem('vagabond-color-mode', theme)
    if (draft && !localStorage.getItem('vagabond-character-draft')) {
      localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices: draft }))
    }
  }, { draft: choices, theme })
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-sheet-theme', theme)
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')
}

async function capture(page: Page, info: TestInfo, name: string) {
  if (process.env.UI_THEME_REVIEW === '1') {
    await page.screenshot({ path: info.outputPath(`${name}.png`), animations: 'disabled' })
  }
}

// Composes a transparent color over the real background, including portaled menus and dialogs.
async function expectContrast(target: Locator, property: 'color' | 'backgroundColor' | 'borderTopColor' | 'outlineColor' = 'color') {
  await expect(target).toBeVisible()
  const ratio = () => target.evaluate((element, source) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const context = canvas.getContext('2d', { willReadFrequently: true })!
    const paint = (color: string) => {
      context.fillStyle = color
      context.fillRect(0, 0, 1, 1)
    }
    const luminance = () => {
      const channels = Array.from(context.getImageData(0, 0, 1, 1).data).slice(0, 3).map((value) => {
        const channel = value / 255
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
    }
    const backgrounds: string[] = []
    for (let layer: Element | null = source === 'color' ? element : element.parentElement; layer; layer = layer.parentElement) {
      backgrounds.push(getComputedStyle(layer).backgroundColor)
    }
    paint('#fff')
    backgrounds.reverse().forEach(paint)
    const background = luminance()
    paint(getComputedStyle(element)[source])
    const text = luminance()
    return (Math.max(background, text) + 0.05) / (Math.min(background, text) + 0.05)
  }, property)
  await expect.poll(ratio, { message: `${target} (${property})` }).toBeGreaterThanOrEqual(property === 'color' ? 4.5 : 3)
}

const layouts = [
  { width: 1440, height: 900, touch: false },
  { width: 320, height: 800, touch: true },
]

for (const mode of ['light', 'dark', 'herbarium'] as const) test(`mantém a leitura, o foco e os controles da referência em ${mode}`, async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#referencia')
  if (mode === 'dark') await page.getByRole('button', { name: 'Tema escuro', exact: true }).press('Enter')

  if (mode === 'herbarium') await page.getByRole('button', { name: 'Tema Herbarium', exact: true }).press('Enter')

  const search = page.getByRole('searchbox', { name: 'Buscar feitiços' })
  await expectContrast(search, 'borderTopColor')
  await expectContrast(page.locator('.reference-preview').first())
  const active = page.getByRole('navigation', { name: 'Catálogos de regras' }).getByRole('link', { name: 'Feitiços', exact: true })
  await expect(active).toHaveAttribute('aria-current', 'page')
  await expectContrast(active)
  await expect(active).not.toHaveCSS('box-shadow', 'none')
  await active.press('Tab')
  const next = page.getByRole('navigation', { name: 'Catálogos de regras' }).getByRole('link', { name: 'Bestiário' })
  await expect(next).toBeFocused()
  await expect(next).toHaveCSS('outline-style', 'solid')
  await expectContrast(next, 'outlineColor')

  const card = page.locator('.reference-card').first()
  await card.hover()
  await expectContrast(card.locator('.reference-preview'))
  await card.getByRole('button').click()
  const dialog = page.getByRole('dialog')
  await expectContrast(dialog.getByRole('heading', { level: 2 }).first())
})

for (const mode of ['light', 'dark', 'herbarium'] as const) test(`anuncia e mantém legível o erro de acesso em ${mode}`, async ({ page }) => {
  await page.addInitScript((mode) => localStorage.setItem('vagabond-color-mode', mode), mode)
  await page.route('**/api/v1/auth/**', (route) => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/config')) return route.fulfill({ json: { enabled: true } })
    if (path.endsWith('/get-session')) return route.fulfill({ json: { user: null } })
    return route.fulfill({ status: 401, json: { error: { code: 'UNAUTHORIZED' } } })
  })
  await page.goto('/#ficha')
  await page.getByRole('button', { name: 'Entrar na conta', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: /Entrar na Conta/i })
  const username = dialog.getByLabel('Usuário')
  await username.fill('demo-player')
  await dialog.getByLabel('Senha', { exact: true }).fill('test-password')
  const submit = dialog.getByRole('button', { name: 'Entrar', exact: true })
  await submit.press('Enter')
  const alert = dialog.getByRole('alert')
  await expect(alert).toContainText('Confira o usuário e a senha.')
  await expectContrast(alert)
  await expectContrast(alert.locator('.MuiAlert-icon'))
  await expectContrast(submit)
  await expect(username).toHaveValue('demo-player')
  await expect(submit).toBeEnabled()
})

for (const mode of ['light', 'herbarium'] as const) for (const { width, height, touch } of layouts) {
  test.describe(`revisão em ${mode} a ${width} px`, () => {
    test.use({ viewport: { width, height }, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce', actionTimeout: 8000 })

    test('ficha de criação, listas de seleção, exportação e confirmação', async ({ page }, info) => {
      await openThemedSheet(page, buyer, mode)
      await expectContrast(page.locator('#creation-status'))
      await capture(page, info, 'criacao')

      const classSelect = page.locator('#heroClass')
      await classSelect.focus()
      await classSelect.press('Enter')
      await expect(classSelect).toHaveAttribute('aria-expanded', 'true')
      const options = page.getByRole('listbox')
      await expectContrast(options.getByRole('option', { selected: true }))
      await capture(page, info, 'catalogo-aberto')
      await page.keyboard.press('Escape')
      await expect(options).toBeHidden()
      await expect(classSelect).toBeFocused()
      const focusRing = page.locator('.select-with-indicators').filter({ has: classSelect }).locator('fieldset')
      await expect(focusRing).toHaveCSS('border-top-width', '2px')
      await expectContrast(focusRing, 'borderTopColor')

      await page.locator('#compras').getByRole('button', { name: 'Loja', exact: true }).click()
      const gear = page.getByRole('dialog', { name: 'Loja', exact: true })
      const gearSearch = gear.getByRole('searchbox')
      await expectContrast(gearSearch)
      await expectContrast(gearSearch, 'borderTopColor')
      await capture(page, info, 'compras-na-criacao')
      await gear.getByRole('button', { name: 'Concluir' }).click()

      await page.getByRole('button', { name: 'Arquivos da ficha', exact: true }).click()
      const exportButton = page.getByRole('button', { name: 'Exportar ficha', exact: true })
      await expect(exportButton).toBeEnabled()
      await expectContrast(exportButton)
      await exportButton.click()
      const formats = page.getByRole('menu', { name: 'Formatos de exportação' })
      await expect(formats.getByRole('menuitem')).toHaveCount(3)
      await expectContrast(formats.getByRole('menuitem', { name: 'PDF (.pdf)' }))
      await capture(page, info, 'menu-exportacao')
      await page.keyboard.press('Escape')
      await expect(exportButton).toBeFocused()

      await page.getByRole('button', { name: 'Resetar ficha' }).click()
      const reset = page.getByRole('dialog', { name: 'Apagar a Ficha?' })
      await expectContrast(reset.getByRole('button', { name: 'Apagar ficha' }))
      await capture(page, info, 'confirmacao-destrutiva')
      await reset.getByRole('button', { name: 'Apagar ficha' }).click()
      await page.getByRole('button', { name: 'Arquivos da ficha', exact: true }).click()
      await expect(exportButton).toBeDisabled()
      await page.getByRole('dialog', { name: /Arquivos da Ficha/i }).getByRole('button', { name: 'Fechar' }).click()
      await expectContrast(page.locator('#creation-status'))
      await capture(page, info, 'ficha-vazia-e-pendencias')
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    })

    test('jogo, recursos, descrições, progressão, calculadora e loja', async ({ page }, info) => {
      await openThemedSheet(page, wizard, mode)
      await expect(page.locator('.character-heading-play')).toBeVisible()
      await expectContrast(page.locator('.metric-mana dd'))
      await expectContrast(page.locator('.speed-grid dt').first())
      await capture(page, info, 'jogo-recursos-e-resistencias')

      const save = page.locator('.tip-trigger').first()
      await expect(save).not.toHaveCSS('cursor', 'help')
      await save.focus()
      await page.keyboard.press('Enter')
      const saveHelp = page.getByRole('tooltip')
      await expectContrast(saveHelp)
      await capture(page, info, 'ajuda-de-resistencia')
      await page.keyboard.press('Escape')
      await expect(saveHelp).toBeHidden()

      const decreaseHp = page.getByRole('button', { name: 'Diminuir · Pontos de Vida', exact: true })
      await expectContrast(decreaseHp)
      await decreaseHp.focus()
      await expect(decreaseHp).toBeFocused()
      await capture(page, info, 'recursos-ajuste-direto')

      await page.getByRole('button', { name: /^Editar XP/ }).click()
      const xp = page.getByRole('dialog', { name: 'Editar XP' })
      await expectContrast(xp.getByRole('spinbutton'))
      await capture(page, info, 'editar-xp')
      await page.keyboard.press('Escape')
      await page.getByRole('button', { name: 'Nível 3', exact: true }).click()
      const advance = page.getByRole('dialog', { name: 'Avançar para o Nível 4' })
      await selectChoice(advance.getByRole('combobox', { name: 'Atributo a aumentar' }), 'might')
      const confirm = advance.getByRole('button', { name: 'Confirmar avanço' })
      await expect(confirm).toBeEnabled()
      await expectContrast(confirm)
      await capture(page, info, 'avancar-de-nivel')
      await advance.getByRole('button', { name: 'Cancelar' }).click()

      const attackDetails = page.getByRole('button', { name: 'Detalhes de Adaga', exact: true })
      await attackDetails.click()
      const attackRule = page.locator('#combate .play-attack-details:visible p').filter({ hasText: /^Arremessável ·/ })
      await expectContrast(attackRule)
      await capture(page, info, 'detalhes-de-ataque')
      await attackDetails.click()

      await page.locator('#habilidades-jogo summary').first().click()
      await expectContrast(page.locator('#habilidades-jogo details[open] .mechanics').first())
      await capture(page, info, 'habilidades-e-tracos')
      if (touch) await page.getByText('Todas as perícias', { exact: true }).click()
      await expectContrast(page.locator('.play-skill-help').first())
      await capture(page, info, 'pericias')
      await page.locator('#atributos-jogo > summary').click()
      await expectContrast(page.locator('#atributos-jogo dd').first())
      await capture(page, info, 'atributos')

      await page.locator('#magia-jogo').getByText('Congelar', { exact: true }).click()
      await expectContrast(page.locator('#magia-jogo details[open] .mechanics').first())
      await capture(page, info, 'feitico-expandido')

      await page.getByRole('button', { name: 'Abrir calculadora de magia' }).click()
      const calculator = page.getByRole('dialog', { name: 'Calculadora de Magia' })
      await selectChoice(calculator.getByRole('combobox', { name: 'Feitiço' }), 'freeze')
      const delivery = calculator.getByRole('combobox', { name: 'Forma de Entrega' })
      await selectChoice(delivery, 'line')
      await expect(calculator.getByText('12 m × 2 m × 4 m', { exact: true })).toBeVisible()
      await selectChoice(calculator.getByRole('combobox', { name: 'Forma de Entrega' }), 'cone')
      await expect(calculator.getByText('6 m · 3 quadrados', { exact: true })).toBeVisible()
      const warning = calculator.getByRole('alert')
      await expect(warning).toContainText('Mana disponível')
      await expectContrast(warning)
      await capture(page, info, 'calculadora-com-aviso')
      await calculator.getByText('Descrição do feitiço', { exact: true }).click()
      await expect(calculator.locator('.spell-text')).toContainText('4 metros')
      await calculator.getByRole('button', { name: 'Ajustar Mana' }).click()
      await page.getByRole('dialog', { name: 'Mana', exact: true }).getByRole('button', { name: 'Diminuir · Valor' }).click()
      await page.getByRole('dialog', { name: 'Mana', exact: true }).getByRole('button', { name: 'Fechar', exact: true }).click()
      await expect(calculator.locator('.spell-calculator-pool')).toContainText('0 / 12')
      await expectChoice(delivery, 'cone')
      await calculator.getByText('Diagrama da entrega base', { exact: true }).click()
      await expect(calculator.getByRole('img', { name: 'A área se abre à frente do conjurador.' })).toBeVisible()
      await page.keyboard.press('Escape')

      const inventory = page.locator('#equipamento-jogo')
      await inventory.locator(':scope > summary').click()
      await inventory.locator('.manual-entry-details > summary').filter({ hasText: /Rações de Viagem/ }).click()
      await expectContrast(inventory.getByRole('spinbutton').first())
      await capture(page, info, 'inventario')

      await page.getByRole('button', { name: 'Loja', exact: true }).click()
      const shop = page.getByRole('dialog', { name: 'Loja', exact: true })
      const search = shop.getByRole('searchbox', { name: 'Buscar itens' })
      const weapons = shop.getByRole('button', { name: 'Armas', exact: true })
      await weapons.click()
      await search.fill('adaga')
      await shop.locator('.inventory-shop-item').filter({ has: page.getByText('Adaga', { exact: true }) }).click()
      await expectContrast(weapons)
      const quantity = shop.getByRole('spinbutton', { name: 'Quantidade' })
      const buy = shop.getByRole('button', { name: 'Comprar Adaga', exact: true })
      await quantity.fill('999')
      await expect(buy).toBeDisabled()
      await quantity.fill('50')
      await buy.click()
      const feedback = shop.getByRole('status').filter({ hasText: /insuficiente/i })
      await expect(feedback).toHaveAttribute('data-tone', 'error')
      await expectContrast(feedback)
      await capture(page, info, 'loja-item-expandido-e-erro')
      await search.fill('item-inexistente-zzzz')
      await expectContrast(shop.getByText('Nenhum item encontrado.', { exact: true }))
      await capture(page, info, 'loja-sem-resultados')
      await shop.getByRole('button', { name: 'Concluir' }).click()
      await expect(shop).toBeHidden()
      await page.getByRole('button', { name: 'Rolador de dados', exact: true }).click()
      const roller = page.getByRole('dialog', { name: 'Rolar dados' })
      await expectContrast(roller.getByRole('button', { name: 'Rolar dados' }))
      await capture(page, info, 'rolador')
      await page.keyboard.press('Escape')

      await page.evaluate((choices) => {
        localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
      }, advancedPlayClass('alchemist', 4))
      await page.reload()
      const alchemy = page.locator('#alquimia-jogo')
      await alchemy.getByText('Ácido Básico', { exact: true }).click()
      await expectContrast(alchemy.locator('details[open] .spell-text .quiet').first())
      await capture(page, info, 'formulas-alquimicas-em-jogo')
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    })

    test('guia, seis catálogos, filtros, ajuda de regras e página sobre', async ({ page }, info) => {
      await openThemedSheet(page, undefined, mode)
      const go = async (name: string) => {
        if (touch) await page.getByRole('button', { name: /^(Abrir menu|Open menu)$/ }).click()
        const navigation = page.getByRole('navigation', { name: /^(Navegação principal|Main navigation)$/ })
        await navigation.getByRole('link', { name, exact: true }).click()
      }
      await go('Guia do Jogador')
      const guide = page.getByRole('main')
      const guideSearch = guide.getByRole('searchbox')
      await expectContrast(guide.getByRole('heading', { level: 1 }))
      await capture(page, info, 'guia-indice-e-topicos')
      await guideSearch.fill('Formas de Entrega')
      const diagrams = guide.locator('.guide-diagram')
      await expect(diagrams).toHaveCount(9)
      await diagrams.first().scrollIntoViewIfNeeded()
      await expect(diagrams.first()).toHaveJSProperty('naturalWidth', 1860)
      await expectContrast(guide.locator('.guide-delivery-title span').first())
      await capture(page, info, 'guia-diagramas')
      const cone = guide.locator('.guide-diagram[data-delivery="cone"]')
      await cone.scrollIntoViewIfNeeded()
      await expect(cone).toHaveJSProperty('naturalHeight', 846)
      await capture(page, info, 'guia-cone')
      await guideSearch.fill('velocidade base')
      const table = guide.getByRole('table', { name: 'Velocidade base' })
      await table.scrollIntoViewIfNeeded()
      await expectContrast(table.getByRole('columnheader').first())
      await capture(page, info, 'guia-tabela')
      await guideSearch.fill('regra-inexistente-zzzz')
      await expectContrast(guide.getByText('Nenhuma regra encontrada.', { exact: true }))
      await capture(page, info, 'guia-sem-resultados')

      await go('Referência')
      const catalogs = page.getByRole('navigation', { name: 'Catálogos de regras' })
      const sections = [
        ['Ancestralidades', 'Elfo', 'ancestralidades'], ['Classes', 'Mago', 'classes'],
        ['Habilidades Gerais', 'Adaga Ritual', 'talentos'], ['Alquimia', 'Ácido Básico', 'alquimia'],
        ['Feitiços', 'Congelar', 'feiticos'], ['Bestiário', 'Coruja', 'bestiario'],
      ]
      const reference = page.getByRole('main')
      for (const [section, title, filename] of sections) {
        await chooseReferenceCategory(page, section)
        if (await catalogs.isVisible()) {
          const tab = catalogs.getByRole('link', { name: section, exact: true })
          await expect(tab).toHaveAttribute('aria-current', 'page')
          await expectContrast(tab)
        } else {
          const trigger = page.getByRole('button', { name: /^Categorias / })
          await expect(trigger).toHaveAccessibleName(new RegExp(section, 'i'))
          await expectContrast(trigger)
        }
        const card = reference.getByRole('listitem').filter({ has: page.getByRole('heading', { name: title, exact: true }) })
        await card.scrollIntoViewIfNeeded()
        await expectContrast(card.locator('.reference-preview'))
        await capture(page, info, `${filename}-catalogo`)
        const action = card.getByRole('button')
        await action.click()
        const detail = page.getByRole('dialog', { name: title, exact: true })
        await expectContrast(detail.getByRole('heading', { name: title, exact: true }))
        await capture(page, info, `${filename}-detalhe`)
        if (section === 'Feitiços') {
          await detail.locator('.mechanic-help').first().click()
          const help = page.getByRole('tooltip')
          await expectContrast(help)
          await capture(page, info, 'glossario-de-feitico')
          await page.keyboard.press('Escape')
          await expect(help).toBeHidden()
        }
        await page.keyboard.press('Escape')
        await expect(action).toBeFocused()
      }

      await chooseReferenceCategory(page, 'Feitiços')
      const filters = reference.getByRole('button', { name: 'Filtros', exact: true })
      if (await filters.isVisible()) await filters.click()
      const damage = reference.getByRole('combobox', { name: 'Tipo de dano' })
      await selectChoice(damage, 'Frio')
      await expectContrast(damage)
      await expectContrast(reference.getByRole('button', { name: 'Limpar filtros' }))
      await capture(page, info, 'referencia-filtros')
      await reference.getByRole('searchbox').fill('feitico-inexistente-zzzz')
      await expectContrast(reference.getByText('Nenhum resultado encontrado.', { exact: true }))
      await capture(page, info, 'referencia-sem-resultados')

      await switchNavigationLanguage(page)
      await expectContrast(page.getByRole('heading', { name: 'Spells', level: 1 }))
      await go('About')
      await expectContrast(page.getByRole('heading', { name: 'About Vagabond Codex' }))
      await expectContrast(page.getByRole('main').locator('p').first())
      await capture(page, info, 'sobre-em-ingles')
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    })
  })
}
