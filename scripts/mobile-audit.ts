import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium, webkit } from 'playwright'
import type { BrowserContext, Page } from 'playwright'
import { gmBackup } from '@vagabond/domain/gm-table'
import { referencePages, creatureReferencePages, gmLibraryPages } from '../apps/web/src/sheet/reference-routes'
import { advancedPlayClass } from '../tests/fixtures/class-play'
import { presentationFixture } from '../tests/fixtures/gm-presentation'

const origin = process.env.VAGABOND_AUDIT_URL ?? 'http://127.0.0.1:4191'
const phase = process.argv[2] ?? 'before'
const directory = join('docs', 'ui-review', 'mobile', phase)
const browserTypes = { chromium, webkit }
const widths = [320, 360, 375, 390, 414, 430, 480, 600, 768, 1024]
const requestedWidths = process.env.VAGABOND_AUDIT_WIDTHS?.split(',').map(Number)
const requestedAreas = process.env.VAGABOND_AUDIT_AREAS?.split(',')
const modes = ['light', 'dark'] as const
const languages = ['pt', 'en'] as const
const userId = '00000000-0000-4000-8000-000000000001'
const heroId = '00000000-0000-4000-8000-000000000011'
const date = '2026-12-11T00:00:00.000Z'
const heroChoices = {
  ...advancedPlayClass('wizard', 4),
  name: 'Aurélia das Sete Pontes do Vale da Centelha',
}
const hero = {
  id: heroId, name: heroChoices.name, level: 4, ancestry: heroChoices.ancestry, heroClass: heroChoices.heroClass,
  estado: heroChoices, rulesetVersion: 'Vagabond Core Rulebook v3 Alpha 5', schemaVersion: 1,
  revision: 1, createdAt: date, updatedAt: date, deletedAt: null,
}
const routeGroups = {
  guest: [
    { name: 'create', hash: 'ficha', content: '.editor-grid' },
    { name: 'player-guide', hash: 'guia', content: '#guia' },
    ...[...new Set([...Object.values(referencePages), ...Object.values(creatureReferencePages)])].map((hash) => ({
      name: hash, hash, content: hash.startsWith(referencePages.bestiary) ? `#${referencePages.bestiary}` : `#${hash}`,
    })),
    { name: 'about', hash: 'sobre', content: '#sobre' },
  ],
  player: [
    { name: 'play', hash: 'ficha', content: '.play-board' },
    { name: 'heroes', hash: 'herois', content: '#herois .hero-card' },
  ],
  gm: [
    { name: 'gm-desk', hash: 'gm', content: '.gm-desk-stage' },
    { name: 'gm-guide', hash: 'guia', content: '#guia [id^="gm-guia/"]' },
    ...Object.values(gmLibraryPages).filter((hash) => hash !== gmLibraryPages.guide)
      .map((hash) => ({ name: hash, hash, content: `#${hash}` })),
  ],
}
type Role = keyof typeof routeGroups
type Capture = [name: string, open: (page: Page) => Promise<unknown>, visible?: string]
type SurfaceMetrics = {
  surface: 'dialog' | 'page'
  title?: string
  pageWidth: number
  overflow: number
  surfaceBounds: number[]
  controls: number
  compactControls: number
  compactExamples: string[]
  scrollRegions: string[]
  headings: string[]
}

async function seed(context: BrowserContext, role: Role, theme: typeof modes[number]) {
  await context.addInitScript(({ role, theme, heroChoices, table }) => {
    localStorage.setItem('vagabond-color-mode', theme)
    if (role === 'player' && !localStorage.getItem('vagabond-character-draft')) {
      localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices: heroChoices }))
    }
    if (role === 'gm' && !localStorage.getItem('vagabond-gm-table')) {
      localStorage.setItem('vagabond-gm-table', table)
    }
  }, { role, theme, heroChoices, table: gmBackup(presentationFixture().table) })
  await context.route('**/api/v1/**', (route) => {
    const { pathname } = new URL(route.request().url())
    if (pathname === '/api/v1/auth/config') return route.fulfill({ json: { enabled: true } })
    if (pathname === '/api/v1/auth/get-session') {
      return route.fulfill({ json: role === 'guest' ? null : { user: { id: userId, username: 'audit' } } })
    }
    if (pathname === '/api/v1/account/hero-directory') {
      return route.fulfill({ json: { canReadAllHeroes: role === 'gm', canUseGmTools: role === 'gm' } })
    }
    if (pathname === '/api/v1/heroes') return route.fulfill({ json: { items: [hero], total: 1, limit: 20, offset: 0 } })
    if (pathname === `/api/v1/heroes/${heroId}`) return route.fulfill({ json: hero })
    if (pathname === '/api/v1/campaigns') return route.fulfill({ json: { items: [], total: 0 } })
    return route.fulfill({ json: { items: [], total: 0 } })
  })
}

async function showMenu(page: Page) {
  const toggle = page.locator('.masthead-toggle')
  if (await toggle.isVisible() && await toggle.getAttribute('aria-expanded') === 'false') await toggle.click()
}

const overlayTimeout = 8000
const openFiles = (page: Page) => page.locator('.sheet-files-trigger').click({ timeout: overlayTimeout })
const openCalculator = (page: Page) => page.locator('#magia-jogo .play-magic-calculator').first().click({ timeout: overlayTimeout })
const openReference = (page: Page) => page.locator('.reference-page .reference-card-action:visible').first().click({ timeout: overlayTimeout })
const overlays: Partial<Record<Role, Record<string, Capture[]>>> = {
  guest: {
    create: [
      ['navigation', async (page) => showMenu(page)],
      ['login', async (page) => {
        await showMenu(page)
        await page.getByRole('button', { name: /^(Entrar na conta|Sign in)$/i }).click({ timeout: overlayTimeout })
      }],
      ['ancestry-picker', (page) => page.locator('#ancestry .catalog-chooser-empty').click({ timeout: overlayTimeout })],
      ['class-picker', (page) => page.locator('#heroClass .catalog-chooser-empty').click({ timeout: overlayTimeout })],
      ['sheet-files', openFiles],
      ['import-backup', async (page) => {
        await openFiles(page)
        await page.getByRole('button', { name: /^(Importar ficha|Import sheet)$/i }).click({ timeout: overlayTimeout })
      }, '.backup-fields'],
      ['portrait-editor', (page) => page.locator('.character-portrait-button').click({ timeout: overlayTimeout })],
    ],
    referencia: [['spell-detail', openReference]],
  },
  player: {
    play: [
      ['dice', (page) => page.locator('.quick-dice-launcher').click({ timeout: overlayTimeout }), '.quick-dice-panel'],
      ['shop', (page) => page.locator('#inventario-jogo').getByRole('button', { name: /^(Loja|Shop)$/ }).click({ timeout: overlayTimeout }), '.inventory-shop-toolbar'],
      ['add-inventory', (page) => page.locator('#inventario-jogo').getByRole('button', { name: '+ Item', exact: true }).click({ timeout: overlayTimeout })],
      ['spell-calculator', openCalculator],
      ['adjust-mana', async (page) => {
        await openCalculator(page)
        await page.getByRole('button', { name: /^(Ajustar Mana|Adjust Mana)$/i }).click({ timeout: overlayTimeout })
      }],
      ['conditions', (page) => page.locator('.play-condition-add').click({ timeout: overlayTimeout })],
      ['level-advance', (page) => page.locator('.character-edition').click({ timeout: overlayTimeout })],
      ['edit-established', (page) => page.locator('.sheet-mode').getByRole('button', { name: /^(Editar|Edit)$/ }).click({ timeout: overlayTimeout }), '.editor-grid'],
    ],
  },
  gm: {
    'gm-desk': [
      ['campaigns', async (page) => {
        await showMenu(page)
        await page.getByRole('button', { name: /^(Campanhas na nuvem|Cloud campaigns)$/i }).click({ timeout: overlayTimeout })
      }],
      ['session-tools', (page) => page.getByRole('button', { name: /^(Ferramentas da sessão|Session tools)$/i }).click({ timeout: overlayTimeout })],
    ],
    [gmLibraryPages.bestiary]: [['gm-bestiary-reader', openReference]],
    [gmLibraryPages.tables]: [['gm-table-reader', openReference]],
    [gmLibraryPages.magicItems]: [['gm-item-reader', openReference]],
  },
}

async function measure(page: Page) {
  return page.evaluate<SurfaceMetrics>(String.raw`(() => {
    const viewport = document.documentElement.clientWidth
    const dialog = [...document.querySelectorAll('[role="dialog"]')].find((item) =>
      item.getClientRects().length && !item.closest('[aria-hidden="true"]') && getComputedStyle(item).visibility === 'visible')
    const surface = dialog ?? document.querySelector('main:not([hidden])') ?? document.body
    const rect = surface.getBoundingClientRect()
    const visible = (item) => {
      const box = item.getBoundingClientRect()
      return box.width > 0 && box.height > 0 && getComputedStyle(item).visibility === 'visible'
    }
    const controls = [...surface.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), summary')]
      .filter(visible)
    const compactControls = controls.filter((item) => {
      const box = item.getBoundingClientRect()
      return box.width < 40 || box.height < 40
    })
    const scrolling = [...surface.querySelectorAll('*')].filter((item) =>
      item.clientHeight > 0 && item.scrollHeight - item.clientHeight > 3
      && /^(auto|scroll)$/.test(getComputedStyle(item).overflowY))
    const label = (item) => (item.getAttribute('aria-label') || item.getAttribute('title')
      || item.textContent?.trim().replace(/\s+/g, ' ') || item.className.toString()).slice(0, 100)
    return {
      surface: dialog ? 'dialog' : 'page',
      title: (dialog?.querySelector('h2, h1') ?? surface.querySelector('h1'))?.textContent?.trim()
        ?? dialog?.getAttribute('aria-label') ?? undefined,
      pageWidth: document.documentElement.scrollWidth,
      overflow: Math.max(0, document.documentElement.scrollWidth - viewport),
      surfaceBounds: [rect.x, rect.y, rect.width, rect.height].map(Math.round),
      controls: controls.length,
      compactControls: compactControls.length,
      compactExamples: [...new Set(compactControls.map(label))].slice(0, 12),
      scrollRegions: scrolling.map((item) => item.className.toString()).slice(0, 15),
      headings: [...surface.querySelectorAll('h2')].filter(visible).slice(0, 16).map(label),
    }
  })()`)
}

async function run(browserName: keyof typeof browserTypes) {
  const browser = await browserTypes[browserName].launch()
  const mobile = widths.map((width, index) => ({
    width, height: [600, 640, 667, 844, 736, 932, 640, 900, 1024, 768][index],
    theme: modes[index % 2], language: languages[Math.floor(index / 2) % 2], touch: true,
  }))
  const profiles = [
    ...mobile,
    ...modes.flatMap((theme) => languages.map((language) => ({ width: 390, height: 844, theme, language, touch: true }))),
    { width: 844, height: 390, theme: 'dark', language: 'en', touch: true },
    { width: 1440, height: 900, theme: 'light', language: 'pt', touch: false },
    { width: 1440, height: 900, theme: 'dark', language: 'en', touch: false },
  ] as const
  const selected = profiles.filter((sample, index) => (!requestedWidths || requestedWidths.includes(sample.width))
    && profiles.findIndex((other) => JSON.stringify(other) === JSON.stringify(sample)) === index)
  const report = join(directory, `${browserName}.json`)
  const rows: Record<string, unknown>[] = process.env.VAGABOND_AUDIT_RESUME
    ? JSON.parse(await readFile(report, 'utf8')) : []
  async function visit(profile: typeof profiles[number], role: Role) {
    if (requestedAreas && !routeGroups[role].some((route) => requestedAreas.includes(route.name)
      || overlays[role]?.[route.name]?.some(([area]) => requestedAreas.includes(area)))) return
    const { width, height, theme, language, touch } = profile
    const capture = width === 320 || width === 390 || width === 844 || width === 1440
    const profileId = `${browserName}-${width}x${height}-${theme}-${language}-${role}`
    const context = await browser.newContext({
      viewport: { width, height }, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce', deviceScaleFactor: 1,
    })
    await seed(context, role, theme)
    const page = await context.newPage()
    async function record(area: string, dialog = false) {
      const state = await measure(page)
      if (dialog && state.surface !== 'dialog') throw new Error(`The ${area} overlay closed before it could be measured`)
      const screenshot = capture ? `${profileId}-${area}.png` : undefined
      if (screenshot) await page.screenshot({ path: join(directory, screenshot), animations: 'disabled', scale: 'device' })
      rows.push({ browserName, ...profile, role, area, screenshot, ...state })
    }
    try {
      await page.goto(`${origin}/?odyssey=night#ficha`)
      await page.locator('html[data-night-rpg]').waitFor({ state: 'attached' })
      if (role !== 'guest') {
        await page.locator(`a[href="#${role === 'gm' ? 'gm' : 'herois'}"]`).first().waitFor({ state: 'attached' })
        await showMenu(page)
      }
      if (language === 'en') {
        await showMenu(page)
        await page.getByRole('button', { name: 'EN — English' }).click()
      }
      if (await page.locator('.masthead-toggle[aria-expanded="true"]').isVisible()) await page.keyboard.press('Escape')
      for (const route of routeGroups[role]) {
        const captures = (overlays[role]?.[route.name] ?? []).filter(([area]) => !requestedAreas || requestedAreas.includes(area))
        const captureRoute = !requestedAreas || requestedAreas.includes(route.name)
        if (!captureRoute && !captures.length) continue
        try {
          await page.evaluate((hash) => { window.location.hash = hash }, route.hash)
          await page.locator(route.content).first().waitFor({ state: 'visible', timeout: 15_000 })
          await page.evaluate('document.fonts.ready.then(() => new Promise(resolve => requestAnimationFrame(() => { window.scrollTo(0, 0); requestAnimationFrame(resolve) })))')
          if (captureRoute) await record(route.name)
          if (capture) for (const [label, open, selector] of captures) {
            if (label === 'navigation' && !await page.locator('.masthead-toggle').isVisible()) continue
            try {
              await open(page)
              const content = selector ? page.locator(selector).last() : page.getByRole('dialog').last()
              await content.waitFor({ state: 'visible', timeout: overlayTimeout })
              await record(label, label !== 'edit-established')
            } catch (error) {
              rows.push({ browserName, ...profile, role, area: label, error: String(error) })
            } finally {
              // Account and campaign dialogs can reveal the drawer when dismissed.
              for (let attempt = 0; attempt < 3 && await page.getByRole('dialog').last().isVisible(); attempt++) {
                const top = page.getByRole('dialog').last()
                const close = top.getByRole('button', { name: /^(Fechar|Close)( do menu| menu| descrição| description| rolador| dice roller)?$/i }).first()
                if (await close.isVisible()) {
                  await close.evaluate((element) => (element as HTMLButtonElement).click(), undefined, { timeout: 1000 })
                    .catch(() => page.keyboard.press('Escape'))
                } else await page.keyboard.press('Escape')
                await page.waitForTimeout(220)
              }
            }
          }
        } catch (error) {
          rows.push({ browserName, ...profile, role, area: route.name, error: String(error) })
        }
      }
    } catch (error) {
      rows.push({ browserName, ...profile, role, area: 'setup', error: String(error) })
    } finally {
      await context.close()
    }
  }
  try {
    for (const profile of selected) {
      const { width, height, theme, language } = profile
      if (rows.some((row) => row.width === width && row.height === height && row.theme === theme && row.language === language)) continue
      await Promise.all((Object.keys(routeGroups) as Role[]).map((role) => visit(profile, role)))
      console.log(`${browserName} ${profile.width}x${profile.height} ${profile.theme} ${profile.language}`)
      await writeFile(report, JSON.stringify(rows, null, 2))
    }
  } finally {
    await browser.close()
  }
}

await mkdir(directory, { recursive: true })
for (const name of (process.argv.slice(3).length ? process.argv.slice(3) : Object.keys(browserTypes))) {
  if (name !== 'chromium' && name !== 'webkit') throw new Error(`Unknown browser: ${name}`)
  await run(name)
}
