import { chromium, expect } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'
import { gmEnvironments, type GmEnvironment } from '@vagabond/domain/gm-encounter-layout'
import { gmRepresentativeHeroes } from '@vagabond/domain/gm-generation-party'
import { gmPresentationSettingsKey, initialGmPresentationSettings } from '@vagabond/domain/gm-presentation'
import { generateGmTacticalDraft } from '@vagabond/domain/gm-tactical-draft'
import { gmBackup, gmStorageKey, initialGmTable, readGmBackup } from '@vagabond/domain/gm-table'

export function generate(environment: GmEnvironment, seed: number) {
  const table = initialGmTable()
  const heroes = (table.heroes = gmRepresentativeHeroes())
  heroes.forEach((hero, i) => (hero.name = ['Bran', 'Fia', 'Nim'][i]))
  const generated = generateGmTacticalDraft(
    {
      seed,
      heroes,
      size: 'medium',
      distance: 'standard',
      mode: 'full',
      layout: { environment, ...(process.argv.includes('--fishing') ? { variant: 'fishing' as const } : {}) },
      manual: ['archer', 'thug', 'wolf'].map((profileId) => ({ profileId, copies: 1, variant: 0 })),
    },
    gmAreaCoverage,
  )
  if (!generated.board) return
  const board = { ...generated.board, id: 1, name: environment, notes: '' }
  if (process.argv.includes('--pit')) {
    const cx = Math.floor(board.columns / 2),
      cy = Math.floor(board.rows / 2)
    for (const [x, y] of [
      [cx - 1, cy],
      [cx, cy],
      [cx + 1, cy],
      [cx, cy + 1],
      [cx + 1, cy + 1],
      [cx - 1, cy - 1],
    ]) {
      if (!board.relief?.some((c) => c.x === x && c.y === y))
        (board.relief ??= []).push({ x, y, level: -2, rim: 'blocked', walkable: false, material: 'gap' })
    }
  }
  table.sessions[0].encounters = [board]
  table.sessions[0].nextEncounterId = 2
  const stored = gmBackup(table)
  if (!readGmBackup(stored)) throw Error('Invalid generated ' + environment)
  return { stored, board }
}

const ford = process.argv.includes('--ford')
const native = process.argv.includes('--native')
const base = process.env.URL ?? 'http://127.0.0.1:5221'
const full = !!process.env.MAPS
const folder = (full ? 'docs/pixi/' : 'test-results/maps/') + (native ? 'native' : 'legacy')
await mkdir(folder, { recursive: true })
const browser = await chromium.launch({ args: ['--enable-gpu'] })
const catalog = []
try {
  for (const name of (process.env.MAPS?.split(',') ?? gmEnvironments) as GmEnvironment[]) {
    let seed = Number(process.env.SEED ?? 32)
    let f = generate(name, seed)
    for (let i = 0; !f && i < 12; i++) f = generate(name, ++seed)
    if (!f) throw Error('no layout for ' + name)
    const { board } = f
    const context = await browser.newContext({
      ...(ford && process.env.GM_RECORD ? { recordVideo: { dir: 'test-results/ford', size: { width: 1440, height: 960 } } } : {}),
      viewport: { width: 1440, height: 960 },
    })
    const errors: string[] = []
    context.on('page', (p) =>
      p
        .on('pageerror', (e) => errors.push(e.message))
        .on('console', (m) => {
          if (m.type() === 'error' || m.text().includes('Battlefield unavailable')) {
            errors.push(m.text())
            console.error(m.text().slice(0, 250))
          }
        })
        .on('response', (r) => {
          if (r.status() >= 400) console.error(r.status(), r.url())
        }),
    )
    await context.addInitScript({ content: 'window.__name=fn=>fn' })
    await context.addInitScript(
      (entries) => {
        if (window === window.top && location.protocol === 'http:')
          for (const [k, v] of entries) if (!localStorage.getItem(k)) localStorage.setItem(k, v)
      },
      [
        [gmStorageKey, f.stored],
        [gmPresentationSettingsKey, JSON.stringify(initialGmPresentationSettings)],
      ],
    )
    const gm = await context.newPage()
    await gm.goto(base + '/mesa-local/gm?battlefield=' + (native ? '3d' : 'legacy'))
    const button = (name: string) => gm.getByRole('button', { name, exact: true }).first()
    await gm.locator('.gm-grid > [data-token]').first().waitFor()
    if ((await button('Diorama').getAttribute('aria-pressed')) !== 'true') await button('Diorama').click()
    const [player] = await Promise.all([context.waitForEvent('page'), button('Exibir aos jogadores').click()])
    await player.locator('.gm-public-map > [data-token]').first().waitFor()
    for (const p of [gm, player]) {
      if (native) await p.locator('canvas[data-battlefield=ready]').waitFor({ timeout: 15000 })
      await p.evaluate(async () => {
        await document.fonts.ready
        await Promise.all([...document.images].map((i) => i.decode().catch(() => {})))
      })
    }
    await player.waitForTimeout(500)
    const data = await player.locator('.gm-public-map').evaluate((e) => {
      const canvas = e.querySelector<HTMLCanvasElement>('canvas[data-battlefield]')
      return {
        width: e.clientWidth,
        actors: canvas?.dataset.actorIds?.split(',').length,
        uploads: Number(canvas?.dataset.uploads) || undefined,
        bytes: Number(canvas?.dataset.textureBytes) || undefined,
      }
    })
    const summary = {
      name,
      seed,
      surface: board.surface,
      columns: board.columns,
      rows: board.rows,
      relief: board.relief?.length ?? 0,
      scenery: [...new Set(board.tokens.map((t) => t.scenery).filter(Boolean))],
      ...data,
      errors,
    }
    catalog.push(summary)
    console.log(name, seed, board.surface, summary.scenery.join(','), data.actors, errors.length)
    const picture = process.argv.includes('--pit') ? 'pit' : process.argv.includes('--fishing') ? 'fishing' : name
    await player.screenshot({ path: folder + '/' + picture + '.jpg', quality: 94 })
    if (full) await gm.screenshot({ path: folder + '/' + picture + '-gm.jpg', quality: 93 })
    if (ford) {
      const actor = board.tokens.find((t) => t.heroId === 2)!
      const marker = '.gm-grid > [data-token="' + actor.id + '"]'
      const move = async (key: string, x: number, y: number) => {
        await gm.locator(marker).press(key)
        await expect(player.locator(marker)).toHaveAttribute('data-x', String(x))
        await expect(player.locator(marker)).toHaveAttribute('data-y', String(y))
        await player.waitForTimeout(300)
      }
      for (let x = actor.x - 1; x >= 3; x--) {
        await move('ArrowLeft', x, 5)
        if (x === 6) {
          await expect(player.locator(marker)).not.toHaveAttribute('data-immersed', /.+/)
          await player.screenshot({ path: folder + '/bridge.jpg', quality: 94 })
        }
      }
      await move('ArrowDown', 3, 6)
      await move('ArrowRight', 4, 6)
      await expect(player.locator(marker)).toHaveAttribute('data-immersed', /.+/)
      await move('ArrowRight', 5, 6)
      await player.screenshot({ path: folder + '/water.jpg', quality: 94 })
      await move('ArrowUp', 5, 5)
      await expect(player.locator(marker)).not.toHaveAttribute('data-immersed', /.+/)
      await player.waitForTimeout(800)
      const video = player.video()
      await context.close()
      await video?.saveAs(folder + '/ford.webm')
    } else await context.close()
    if (full) expect(errors).toEqual([])
    if (!full) await writeFile(folder + '/catalog.json', JSON.stringify(catalog, null, 2))
  }
} finally {
  await browser.close()
}
