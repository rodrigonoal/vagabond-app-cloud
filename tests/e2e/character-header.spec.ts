import { expect, test } from '@playwright/test'
import type { Decisions } from '@vagabond/domain/choices'
import { nightRpgLightPalette, nightRpgPalette } from '../../apps/web/src/sheet/theme-colors'
import { advancedPlayClass } from '../fixtures/class-play'
import { catalogTrigger } from './catalog'

const paladin = advancedPlayClass('revelator', 1)
const profiles: { id: string; identity: string; markers: string[]; portrait: boolean; state: Decisions }[] = [
  {
    id: 'pugilista', identity: 'Draconato (Ácido) · Pugilista', markers: ['ancestry', 'class-identity'],
    portrait: false, state: { ...advancedPlayClass('pugilist', 1), name: 'Ivo' },
  },
  {
    id: 'paladina', identity: 'Infernal · Paladina', markers: ['ancestry', 'class-identity'],
    portrait: true, state: { ...paladin, ancestry: 'fiend', gender: 'feminine',
      ancestryCastSkill: 'medicine', spells: { ...paladin.spells, ancestry: 'gas' }, name: 'Aurélia das Sete Pontes do Vale da Centelha' },
  },
  {
    id: 'mercadora', identity: 'Ondina · Mercadora', markers: ['ancestry', 'class-identity'],
    portrait: false, state: { ...advancedPlayClass('vanguard', 1), ancestry: 'water-kindled', heroClass: 'merchant',
      ancestryCastSkill: 'arcana', gender: 'feminine', name: 'Nina da Maré' },
  },
]

test('padroniza a moldura e o título da Ficha, do Guia, da Referência e do Sobre', async ({ page }) => {
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
  }, profiles[0].state)
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 900 })
    const styles = []
    const heights = []
    for (const [route, title] of [
      ['ficha', profiles[0].state.name!], ['guia', 'Guia do Jogador'], ['referencia', 'Feitiços'], ['sobre', 'Sobre o Vagabond Codex'],
    ]) {
      await page.goto('/#' + route)
      const heading = page.getByRole('heading', { name: title, level: 1, exact: true })
      await expect(heading).toBeVisible()
      const header = heading.locator('xpath=ancestor::header[1]')
      styles.push(await header.evaluate((element) => {
        const frame = getComputedStyle(element)
        const title = getComputedStyle(element.querySelector('h1')!)
        return [frame.borderTop, frame.borderBottom, frame.paddingBlock, frame.marginBlockEnd,
          title.fontFamily, title.fontSize, title.fontWeight, title.lineHeight, getComputedStyle(element, '::before').content]
      }))
      heights.push((await header.boundingBox())!.height)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
    for (const style of styles.slice(1)) expect(style).toEqual(styles[0])
    expect(heights[1]).toBe(heights[3])
    if (width === 1440) expect(Math.abs(heights[2] - heights[1])).toBeLessThan(1)
  }
})

for (const profile of profiles) {
  const layouts = profile.portrait
    ? [{ width: 1440, theme: 'dark' }, { width: 320, theme: 'light' }] as const
    : [{ width: 1440, theme: 'light' }, { width: 320, theme: 'dark' }] as const
  for (const { width, theme } of layouts) {
    test(`cabeçalho alinhado para ${profile.id} · ${width} px · ${theme}`, async ({ page }, info) => {
      await page.setViewportSize({ width, height: 900 })
      await page.addInitScript(({ state, portrait, theme }) => {
        localStorage.setItem('vagabond-color-mode', theme)
        localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices: state }))
        if (portrait) {
          const canvas = document.createElement('canvas')
          canvas.width = canvas.height = 64
          const context = canvas.getContext('2d')!
          context.fillStyle = '#7a3148'
          context.fillRect(0, 0, 64, 64)
          context.fillStyle = '#f1bb82'
          context.beginPath()
          context.arc(32, 30, 21, 0, Math.PI * 2)
          context.fill()
          const url = canvas.toDataURL('image/jpeg')
          localStorage.setItem('vagabond-local-portrait', JSON.stringify({
            source: { url, width: 64, height: 64 }, frame: { zoom: 1, x: 0, y: 0 }, preview: url,
          }))
        }
      }, { state: profile.state, portrait: profile.portrait, theme })
      await page.goto('/#ficha')
      await expect(page.locator('html')).toHaveCSS('color-scheme', theme)
      await expect(page.locator('body')).toHaveCSS('background-color', await page.evaluate((color) => {
        const sample = document.createElement('span')
        sample.style.color = color
        document.body.append(sample)
        const rendered = getComputedStyle(sample).color
        sample.remove()
        return rendered
      }, (theme === 'dark' ? nightRpgPalette : nightRpgLightPalette).background))
      const header = page.locator('.character-heading')
      const edit = header.locator('.sheet-mode button').filter({ hasText: /^Editar$/ })
      const play = header.locator('.sheet-mode button').filter({ hasText: /^(Jogar|Salvar e jogar)$/ })
      if (width === 320) {
        await expect(edit).toBeVisible()
        await expect(play).toBeHidden()
      }
      await expect(play).toHaveAttribute('aria-pressed', 'true')
      await expect(header.getByRole('heading', { name: profile.state.name, exact: true })).toBeVisible()
      await expect(header.locator('.character-identity-line')).toHaveText(profile.identity)
      await expect(header.locator('.character-identity-icons .reference-marker')).toHaveCount(profile.markers.length)
      await expect(header.locator('.character-identity-icons .class-difficulty, .character-identity-icons svg.lucide-book-open')).toHaveCount(0)
      await expect(header.locator('.hero-portrait img')).toHaveCount(profile.portrait ? 1 : 0)
      await page.evaluate(() => document.fonts.ready.then(() => undefined))

      const permanent = ['.character-portrait-display', '#hero-title', '.character-identity-icons', '.character-identity-line',
        '.character-edition', '.character-xp', '.sheet-mode', '.sheet-files-trigger']
      const layout = () => header.evaluate((element, selectors) => {
        const rect = (node: Element) => {
          const { x, y, width, height } = node.getBoundingClientRect()
          return [x, y + window.scrollY, width, height].map((value) => Math.round(value * 2) / 2)
        }
        return [rect(element), ...selectors.map((selector) => rect(element.querySelector(selector)!))]
      }, permanent)
      const marks = () => header.locator('.character-identity-icons .reference-marker').evaluateAll((items) => items.map((item) => ({
        tone: [...item.classList].find((name) => name.startsWith('reference-marker-'))?.slice('reference-marker-'.length),
        color: getComputedStyle(item).color,
        svg: item.querySelector('svg')?.innerHTML,
      })))
      const expectHeaderAligned = async (selector: string) => {
        const headerBox = (await header.boundingBox())!
        const bodyBox = (await page.locator(selector).boundingBox())!
        expect(headerBox.x).toBeCloseTo(bodyBox.x)
        expect(headerBox.width).toBeCloseTo(bodyBox.width)
      }
      await expectHeaderAligned('.play-board')
      const playing = await layout()
      const playingWidth = playing[0][2]
      let editLayout: typeof playing | undefined
      const playingMarkers = await marks()
      expect(playingMarkers.map(({ tone }) => tone)).toEqual(profile.markers)
      if (process.env.UI_THEME_REVIEW === '1') await header.screenshot({ path: info.outputPath('jogar.png'), animations: 'disabled' })
      for (let attempt = 0; attempt < 2; attempt++) {
        await edit.click()
        await expect(edit).toHaveAttribute('aria-pressed', 'true')
        await expect(play).toHaveAttribute('aria-pressed', 'false')
        await page.mouse.move(0, 0)
        await expectHeaderAligned('.editor-grid')
        const editing = await layout()
        if (width === 1440) {
          expect(editing[0][2]).toBe(1216)
          expect(editing[0][2]).toBeLessThan(playingWidth)
        } else {
          await expect(edit).toBeHidden()
          await expect(play).toBeVisible()
          expect(editing[0][2]).toBe(playingWidth)
        }
        if (editLayout) expect(editing).toEqual(editLayout)
        editLayout = editing
        const ancestry = catalogTrigger(page, 'ancestry')
        const ancestryIcon = ancestry.locator('.reference-marker-ancestry')
        await expect(ancestryIcon).toBeVisible()
        const name = (await ancestry.locator('strong').boundingBox())!
        expect((await ancestryIcon.boundingBox())!.x).toBeLessThan(name.x)
        expect(await ancestryIcon.locator('svg').innerHTML()).toBe(playingMarkers[0].svg)
        await expect(ancestryIcon).toHaveCSS('color', playingMarkers[0].color)
        await expect(ancestry.locator('svg.lucide-book-open')).toHaveCount(0)
        expect(await marks()).toEqual(playingMarkers)
        if (attempt === 0 && process.env.UI_THEME_REVIEW === '1') await header.screenshot({ path: info.outputPath('editar.png'), animations: 'disabled' })
        await play.click()
        await expect(play).toHaveAttribute('aria-pressed', 'true')
        expect(await layout()).toEqual(playing)
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    })
  }
}
