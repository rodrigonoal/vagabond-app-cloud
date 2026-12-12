import { expect, test } from '@playwright/test'
import { cardCatalog, cardDeckKey } from '@vagabond/domain/card-draw'
import { buyer } from '../fixtures/purchases'
import { selectChoice } from './selection'
import { closeNavigation, openNavigation, switchNavigationLanguage } from './account-navigation'

for (const width of [1440, 320]) {
  test.describe('Sorteador de cartas · ' + width, () => {
    test.use({ viewport: { width, height: 800 }, hasTouch: width < 500, isMobile: width < 500 })

    test('conserva as pilhas e alterna ferramentas, idioma e tipo de baralho', async ({ page }) => {
      await page.addInitScript((fixture) => {
        if (!localStorage.getItem('vagabond-character-draft')) {
          localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices: fixture }))
        }
      }, { ...buyer, purchases: [{ id: 'playing-cards', quantity: 1 }, { id: 'tarot-cards', quantity: 1 }], tracking: { hp: 4 } })
      await page.goto('/#ficha')
      const launcher = page.getByRole('button', { name: 'Sorteador de cartas' })
      const dice = page.getByRole('button', { name: 'Rolador de dados' })
      const dialog = page.getByRole('dialog', { name: 'Sortear cartas' })
      await launcher.click()
      await expect(dialog.locator('[role=status]')).toContainText('52 / 52')
      await dialog.getByRole('button', { name: 'Aumentar cartas' }).click()
      await dialog.getByRole('button', { name: 'Sortear', exact: true }).click()
      await expect(dialog.locator('[role=status]')).toContainText('50 / 52')
      const drawn = dialog.locator('[aria-live] [data-card-id]')
      const ids = await drawn.evaluateAll((items) => items.map((item) => item.getAttribute('data-card-id')))
      expect(new Set(ids).size).toBe(2)
      await expect(dialog.locator('details[open]')).toHaveCount(0)
      await dice.click()
      await expect(dialog).toBeHidden()
      await expect(page.getByRole('dialog', { name: 'Rolar dados' })).toBeVisible()
      await launcher.click()
      await expect(page.getByRole('dialog', { name: 'Rolar dados' })).toBeHidden()
      const deck = dialog.getByRole('combobox', { name: 'Baralho' })
      await selectChoice(deck, 'tarot-cards')
      const major = dialog.getByRole('checkbox', { name: 'Só Arcanos Maiores' })
      await expect(dialog.locator('[role=status]')).toContainText('78 / 78')
      await dialog.getByRole('button', { name: 'Sortear', exact: true }).click()
      await major.check()
      await expect(dialog.locator('[role=status]')).toContainText('22 / 22')
      await dialog.getByRole('button', { name: 'Sortear', exact: true }).click()
      await major.uncheck()
      await expect(dialog.locator('[role=status]')).toContainText('77 / 78')
      await page.reload()
      await launcher.click()
      await expect(dialog.locator('[role=status]')).toContainText('50 / 52')
      await expect.poll(() => drawn.evaluateAll((items) => items.map((item) => item.getAttribute('data-card-id')))).toEqual(ids)
      await dialog.getByRole('button', { name: 'Embaralhar', exact: true }).click()
      await expect(dialog.locator('[role=status]')).toContainText('52 / 52')
      await expect(drawn).toHaveCount(0)
      await expect(dialog.locator('.card-drawer-history')).toHaveCount(0)
      await dialog.getByRole('button', { name: 'Fechar sorteador' }).click()
      await openNavigation(page)
      await page.getByRole('button', { name: 'Tema escuro' }).click()
      await closeNavigation(page)
      await switchNavigationLanguage(page)
      await page.getByRole('button', { name: 'Card drawer' }).click()
      const english = page.getByRole('dialog', { name: 'Draw cards' })
      await expect(english.locator('[role=status]')).toContainText('52 / 52')
      expect(await page.locator('html').evaluate((root) => root.scrollWidth)).toBe(width)
    })
  })
}

test('retirar um baralho da carga oculta o sorteador e recolocá-lo restaura a pilha', async ({ page }) => {
  await page.addInitScript((fixture) => {
    if (!localStorage.getItem('vagabond-character-draft')) {
      localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices: fixture }))
    }
  }, { ...buyer, purchases: [{ id: 'playing-cards', quantity: 1 }], tracking: { hp: 4 } })
  await page.goto('/#ficha')
  const launcher = page.getByRole('button', { name: 'Sorteador de cartas' })
  const panel = page.getByRole('dialog', { name: 'Sortear cartas' })
  await launcher.click()
  await expect(panel.getByRole('combobox')).toHaveCount(0)
  await panel.getByRole('button', { name: 'Sortear', exact: true }).click()
  await expect(panel.locator('[role=status]')).toContainText('51 / 52')
  await page.keyboard.press('Escape')

  const inventory = page.locator('#equipamento-jogo')
  await inventory.locator(':scope > summary').click()
  const item = inventory.locator('.manual-entry-details').filter({ hasText: 'Baralho comum' }).first()
  await item.locator(':scope > summary').click()
  const carried = item.getByRole('spinbutton', { name: 'Quantidade na carga' })
  await carried.fill('0')
  await expect(launcher).toHaveCount(0)
  await carried.fill('1')
  await launcher.click()
  await expect(panel.locator('[role=status]')).toContainText('51 / 52')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Editar', exact: true }).click()
  await launcher.click()
  await expect(panel.locator('[role=status]')).toContainText('51 / 52')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Jogar', exact: true }).click()
  await launcher.click()
  await expect(panel.locator('[role=status]')).toContainText('51 / 52')
})

for (const width of [1440, 320]) {
  test.describe('Visual das cartas · ' + width, () => {
    test.use({ viewport: { width, height: 760 }, hasTouch: width < 500, isMobile: width < 500 })

    test('distingue cartas novas, histórico e o baralho esgotado', async ({ page }) => {
      const playing = cardCatalog.playing.map(({ id }) => id)
      const firstMinors = ['wands-a', 'cups-a', 'swords-a', 'pentacles-a']
      const tarot = [
        ...cardCatalog.major.map(({ id }) => id),
        ...firstMinors,
        ...cardCatalog.tarot.map(({ id }) => id).filter((id) => !id.startsWith('major-') && !firstMinors.includes(id)),
      ]
      await page.addInitScript((fixture) => {
        if (!localStorage.getItem('vagabond-character-draft')) {
          localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices: fixture }))
        }
      }, {
        ...buyer, purchases: [{ id: 'playing-cards', quantity: 1 }, { id: 'tarot-cards', quantity: 1 }],
        tracking: { hp: 4, cardDecks: {
          [cardDeckKey('playing-cards', 1, 'playing')]: { order: playing, drawn: 51, last: 2 },
          [cardDeckKey('tarot-cards', 1, 'tarot')]: { order: tarot, drawn: 21, last: 1 },
        } },
      })
      await page.goto('/#ficha')
      await page.getByRole('button', { name: 'Sorteador de cartas' }).click()
      const drawer = page.getByRole('dialog', { name: 'Sortear cartas' })
      const stock = drawer.locator('[role=status]')
      const faces = drawer.getByRole('region', { name: 'Último sorteio' }).locator('.drawn-card')
      const history = drawer.locator('.card-drawer-history')
      const tray = drawer.getByRole('region', { name: 'Último sorteio' }).locator('.quick-dice-result')
      const trayColor = await tray.evaluate((node) => getComputedStyle(node).backgroundColor)
      const inkColors = (cards: typeof faces) => cards.evaluateAll((nodes) =>
        Array.from(new Set(nodes.map((card) => getComputedStyle(card).color))))
      await expect(drawer.locator('.card-deck-back')).toBeVisible()
      await expect(faces).toHaveCount(2)
      const box = (await faces.first().boundingBox())!
      expect(box.width / box.height).toBeCloseTo(5 / 7, 1)
      const trayBox = (await tray.boundingBox())!
      const lastBox = (await faces.last().boundingBox())!
      expect(Math.abs((box.x + lastBox.x + lastBox.width) / 2 - (trayBox.x + trayBox.width / 2))).toBeLessThan(2)
      await expect(faces.first().locator('.drawn-card-corner')).toHaveCount(2)
      await expect(history).not.toHaveAttribute('open')
      await history.locator('summary').click()
      await expect(history.locator('[data-compact] .drawn-card')).toHaveCount(49)
      expect(await inkColors(drawer.locator('.drawn-card[data-suit]'))).toHaveLength(4)
      expect(await drawer.locator('.drawn-card').evaluateAll((cards) =>
        new Set(cards.map((card) => card.getAttribute('data-card-id'))).size)).toBe(51)
      await drawer.getByRole('button', { name: 'Sortear', exact: true }).click()
      await expect(stock).toContainText('0 / 52')
      await expect(drawer.getByRole('button', { name: 'Sortear', exact: true })).toBeDisabled()
      await expect(faces).toHaveCount(1)
      await selectChoice(drawer.getByRole('combobox', { name: 'Baralho' }), 'tarot-cards')
      await expect(history).not.toHaveAttribute('open')
      for (const _ of firstMinors) await drawer.getByRole('button', { name: 'Aumentar cartas' }).click()
      await drawer.getByRole('button', { name: 'Sortear', exact: true }).click()
      await expect(faces).toHaveCount(5)
      await expect(faces.first()).toHaveAttribute('data-face', 'major')
      await expect(faces.first()).toContainText('XXI')
      await expect(faces.first().locator('.drawn-card-symbol svg')).toBeVisible()
      await expect(faces.nth(1)).toHaveAttribute('data-face', 'minor')
      await expect(faces.nth(1)).toContainText('Ás de Paus')
      await expect(faces.nth(1).locator('.drawn-card-symbol svg')).toBeVisible()
      await history.locator('summary').click()
      expect(await inkColors(drawer.locator(".drawn-card[data-face='minor']"))).toHaveLength(4)
      expect(await inkColors(drawer.locator(".drawn-card[data-face='major']"))).toHaveLength(22)

      const drawerBounds = (await drawer.boundingBox())!
      await page.getByRole('button', { name: 'Rolador de dados' }).click()
      const dice = page.getByRole('dialog', { name: 'Rolar dados' })
      const diceBounds = (await dice.boundingBox())!
      await dice.getByRole('button', { name: 'Rolar dados', exact: true }).click()
      const diceTray = dice.locator('.quick-dice-result')
      await expect(diceTray).toBeVisible()
      expect(await diceTray.evaluate((node) => getComputedStyle(node).backgroundColor)).toBe(trayColor)
      expect(Math.abs(drawerBounds.width - diceBounds.width)).toBeLessThan(2)
      expect(diceBounds.x + diceBounds.width).toBeLessThanOrEqual(width)
    })
  })
}
