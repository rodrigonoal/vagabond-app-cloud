import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { pickMapArea } from '../tests/e2e/gm-workspace-navigation'
import { gmRepresentativeHeroes } from '@vagabond/domain/gm-generation-party'
import { gmBackup, gmStorageKey, initialGmTable } from '@vagabond/domain/gm-table'
import type { GmHero, GmUnderlay } from '@vagabond/domain/gm-table'
import type { GmTacticalDraftResult } from '@vagabond/domain/gm-tactical-draft'

type Fixture = { seed: number; environment: string; score: number; fixture: GmTacticalDraftResult }
const output = process.argv[2] ?? 'test-results-tactical-corpus'
const host = process.env.VAGABOND_TACTICAL_URL ?? 'http://127.0.0.1:5191'
const fixturePath = process.env.VAGABOND_TACTICAL_UNDERLAY ?? '../Vagabond - vtt/tests/fixtures/live-table-courtyard.png'
const fixtures = JSON.parse(readFileSync(join(output, 'gallery-input.json'), 'utf8')) as Fixture[]
const gallery = join(output, 'gallery')
mkdirSync(gallery, { recursive: true })
const browser = await chromium.launch()
const bases = gmRepresentativeHeroes()
const underlay = (columns: number, rows: number): GmUnderlay | undefined => existsSync(fixturePath) ? {
  src: 'data:image/png;base64,' + readFileSync(fixturePath).toString('base64'),
  width: columns, height: rows, scale: 100, x: 0, y: 0,
} : undefined
type Entry = { seed: number; environment: string; status: string; score: number; theme: string; zoom: number; background: boolean;
  overlay: string; renderMs: number; overlayMs?: number; selectionMs?: number; file: string }
const entries: Entry[] = []

try {
  const batches = Array.from({ length: Math.ceil(fixtures.length / 5) }, (_, index) =>
    fixtures.slice(index * 5, index * 5 + 5))
  for (let cursor = 0; cursor < batches.length; cursor += 3) {
    await Promise.all(batches.slice(cursor, cursor + 3).map(async (batch, worker) => {
      const index = cursor + worker
      const theme = index % 2 ? 'dark' : 'light'
      const table = initialGmTable()
      const seen: GmHero[] = []
      const session = table.sessions[0]
      session.encounters = batch.map(({ fixture, seed, environment }, slot) => {
        const board = fixture.board!
        const ids = new Map<number, number>()
        const tokens = board.tokens.map((token) => {
          if (token.kind !== 'hero' || token.heroId === undefined) return token
          const hero = bases.find((entry) => token.name.startsWith(entry.name)) ?? bases[0]
          const id = seen.length + 1
          seen.push({ ...hero, id, name: token.name || hero.name })
          ids.set(token.heroId, id)
          return { ...token, heroId: id }
        })
        return { ...board, id: slot + 1, name: seed + ' · ' + environment, tokens,
          heroIds: [...ids.values()], underlay: index % 3 === 1 ? underlay(board.columns, board.rows) : undefined }
      })
      session.nextEncounterId = session.encounters.length + 1
      table.heroes = seen
      const context = await browser.newContext({ viewport: { width: 1440, height: 980 } })
      const page = await context.newPage()
      try {
        await page.addInitScript(({ key, value, theme }) => {
          if (!localStorage.getItem(key)) localStorage.setItem(key, value)
          localStorage.setItem('vagabond-color-mode', theme)
        }, { key: gmStorageKey, value: gmBackup(table), theme })
        await page.goto(host + '/#gm')
        const grid = page.locator('.gm-board .gm-grid').first()
        await grid.waitFor()
        const selector = page.getByLabel('Encontro', { exact: true })
        for (const [slot, record] of batch.entries()) {
          const board = session.encounters[slot]
          const start = Date.now()
          if (slot) {
            await selector.click()
            await page.getByRole('option', { name: board.name, exact: true }).click()
          }
          await grid.locator('.gm-marker').first().waitFor()
          await page.getByRole('region', { name: 'Mapa', exact: true }).waitFor()
          const renderMs = Date.now() - start
          const panel = page.getByRole('region', { name: 'Mapa', exact: true })
          if (index % 4 === 1 || index % 4 === 2) await panel.getByRole('button', { name: 'Aumentar zoom', exact: true }).click()
          const zoom = Number((await panel.getByLabel('Zoom', { exact: true }).textContent())?.replace('%', '')) || 100
          let overlay = 'none'
          let overlayMs: number | undefined
          let selectionMs: number | undefined
          if (slot % 3 === 1) {
            const pawn = grid.locator('.gm-marker[data-kind="enemy"]').first()
            const startOverlay = Date.now()
            await pawn.click()
            if (await grid.locator('[data-tactical="movement"]').count()) overlay = 'movement'
            overlayMs = Date.now() - startOverlay
          } else if (slot % 3 === 2) {
            await pickMapArea(page, 'Aura')
            const rect = await grid.boundingBox()
            if (rect) {
              const startOverlay = Date.now()
              await grid.click({ position: { x: rect.width / 2, y: rect.height / 2 } })
              if (await grid.locator('.gm-map-area').count()) overlay = 'spell'
              overlayMs = Date.now() - startOverlay
            }
          } else if (board.tokens.some((token) => token.terrain)) {
            const tile = grid.locator('.gm-marker[data-terrain]').first()
            const startSelect = Date.now()
            const type = await tile.getAttribute('data-semantic')
            const legend = panel.getByText('Legenda do mapa', { exact: true })
            if (!(await legend.evaluate((node) => (node.parentElement as HTMLDetailsElement).open))) await legend.click()
            await panel.locator('.gm-map-legend button:has([data-semantic="' + type + '"])').click()
            await panel.getByRole('region', { name: 'Inspetor do mapa' }).waitFor()
            selectionMs = Date.now() - startSelect
          }
          const file = record.seed + '.png'
          await panel.screenshot({ path: join(gallery, file) })
          entries.push({ seed: record.seed, environment: record.environment, status: record.fixture.status, score: record.score,
            theme, zoom, background: !!board.underlay, overlay, renderMs, overlayMs, selectionMs, file })
        }
      } finally { await context.close() }
    }))
    console.log(entries.length, '/', fixtures.length, 'rendered')
  }

  entries.sort((a, b) => a.environment.localeCompare(b.environment) || a.score - b.score)
  writeFileSync(join(gallery, 'browser-results.json'), JSON.stringify(entries, null, 2) + '\n')
  const style = 'body{font:16px system-ui;margin:1.5rem;background:#efede7;color:#251e1a}main{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}figure{padding:8px;margin:0;background:#fff;border:1px solid #bbb}img{width:100%;height:220px;object-fit:contain;background:#efeeea}figcaption{font-size:.875rem}'
  const html = (rows: Entry[]) => '<!doctype html><meta charset="utf-8"><title>Galeria da geração tática</title><style>' + style +
    '</style><h1>Galeria da geração tática</h1><main>' + rows.map((row) =>
      '<figure><a href="' + row.file + '"><img src="' + row.file + '" alt="Planta ' + row.seed +
        '"></a><figcaption>' + [row.environment, row.seed, row.status, row.theme, row.zoom + '%',
        row.background ? 'com fundo' : 'sem fundo', row.overlay, row.score.toFixed(2)].join(' · ') + '</figcaption></figure>').join('') + '</main>'
  writeFileSync(join(gallery, 'index.html'), html(entries))
  const baseline = 'test-results-tactical-baseline'
  if (existsSync(baseline)) {
    const previous = readdirSync(baseline, { recursive: true }).filter((file): file is string => typeof file === 'string')
    const comparisons = [
      ['previa-e-movimento.png', 'room', 'Sala e movimento'],
      ['passagem-estreita.png', 'choke', 'Passagem estreita'],
      ['mapa-alagado.png', 'flooded', 'Área alagada'],
    ]
    const groups = comparisons.flatMap(([filename, environment, verb], i) => {
      const first = previous.find((file) => file.endsWith(filename))
      const next = entries.find((entry) => entry.environment === environment && entry.overlay === 'movement')
        ?? entries.find((entry) => entry.environment === environment)
      if (!first || !next) return []
      const file = 'baseline-' + i + '.png'
      copyFileSync(join(baseline, first), join(gallery, file))
      return ['<h2>' + verb + '</h2><main class="pairs"><figure><a href="' + file + '"><img src="' + file +
        '" alt="Revisão de referência"></a><figcaption>Referência · 45abefb</figcaption></figure><figure><a href="' + next.file +
        '"><img src="' + next.file + '" alt="Renderer semântico"></a><figcaption>Renderer semântico · seed ' + next.seed +
        '</figcaption></figure></main>']
    })
    writeFileSync(join(gallery, 'comparacoes.html'), '<!doctype html><meta charset="utf-8"><title>Comparações</title><style>' + style +
      '.pairs{grid-template-columns:repeat(2,minmax(0,1fr))}.pairs img{height:410px}</style><h1>Antes e depois</h1>' + groups.join(''))
  }
  const sheet = await browser.newPage({ viewport: { width: 1460, height: 1000 } })
  for (let start = 0; start < entries.length; start += 24) {
    const file = join(gallery, 'prancha-' + (start / 24 + 1) + '.html')
    writeFileSync(file, html(entries.slice(start, start + 24)))
    const { pathToFileURL } = await import('node:url')
    await sheet.goto(pathToFileURL(file).href)
    await sheet.screenshot({ path: file.replace('.html', '.png'), fullPage: true })
  }
  await sheet.close()
} finally {
  await browser.close()
}
