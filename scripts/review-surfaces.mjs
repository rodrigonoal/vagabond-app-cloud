// Capture the same production boards before and after a renderer change.
import { chromium } from '@playwright/test'
import { preview } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { party } from '../tests/fixtures/gm-expedition.ts'
import { gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'
import { generateGmTacticalDraft } from '@vagabond/domain/gm-tactical-draft'
import { initialGmTable, gmStorageKey, gmBackup, readGmBackup } from '@vagabond/domain/gm-table'
import { gmPlaceSizedParticipant } from '@vagabond/domain/gm-size'
import { addProfileEnemies } from '@vagabond/domain/gm-enemy-factory'
import { sceneryDraft } from '@vagabond/domain/gm-scenery'

const directory = process.argv[2] ?? 'test-results/surfaces'
mkdirSync(directory, { recursive: true })
const point = (x, y, color) => ({ x, y, light: { id: 'fixture', on: true, squares: 6, color, appearance: 'orb' } })
const block = (x, y, cols, rows, level, material, access) =>
  Array.from({ length: cols * rows }, (_, i) => ({
    x: x + (i % cols),
    y: y + Math.floor(i / cols),
    material,
    level,
    rim: 'climb',
    walkable: material !== 'gap',
    ...(i === cols * (rows - 1) + 1 && access && { edges: { south: access } }),
  }))
function scene(name, seed) {
  const table = initialGmTable()
  const heroes = (table.heroes = party())
  let board = table.sessions[0].encounters[0]
  if (name === 'castle' || name === 'pit') {
    const pit = name === 'pit'
    Object.assign(board, {
      columns: 16,
      rows: 12,
      surface: 'stone',
      heroIds: [1],
      tokens: [],
      lighting: {
        level: 'atmospheric',
        ambient: 'dim',
        profile: pit ? 'cavern' : 'dungeon',
        points: [point(5, 6, '#ffb043'), point(10, 7, '#63bbff')],
      },
      relief: pit
        ? [
            ...block(2, 4, 4, 4, -2, 'rock', 'ladder'),
            ...block(8, 3, 5, 3, 2, 'rock', 'stairs'),
            ...block(9, 8, 3, 2, -2, 'gap'),
          ]
        : [
            ...block(1, 3, 4, 4, 1, 'stone', 'stairs'),
            ...block(6, 3, 4, 4, 2, 'stone', 'ladder'),
            ...block(11, 3, 4, 4, 3, 'stone', 'ramp'),
          ],
    })
    for (const [x, y] of [
      [3, 5],
      [10, 4],
      [8, 8],
    ]) {
      board = addProfileEnemies(board, 'bandit', 'Bandit', 1)
      board = gmPlaceSizedParticipant(board, { type: 'creature', id: board.enemies.at(-1).id }, { x, y })
    }
    board = gmPlaceSizedParticipant(board, { type: 'hero', id: 1 }, { x: 6, y: 8 })
    for (const [id, x, y] of [
      ['pillar', 7, 5],
      ['barrel', 4, 8],
      [pit ? 'crystal' : 'oak', 5, 8],
    ]) {
      board.tokens.push({ ...sceneryDraft(id), id: 100 + x, x, y, publication: { visible: true } })
    }
  } else {
    board = generateGmTacticalDraft(
      {
        seed,
        heroes,
        mode: 'full',
        size: 'medium',
        distance: 'standard',
        layout: { environment: name, ambient: 'dark' },
        manual: ['bandit', 'archer', 'thug'].map((profileId) => ({ profileId, copies: 1 })),
      },
      gmAreaCoverage,
    ).board
    const fire = board.tokens.find((t) => ['fireplace', 'fire', 'crystal'].includes(t.scenery))
    if (fire) fire.lights = [{ id: 'fixture', band: 'near', on: true }]
    const target = board.tokens.find((t) => ['oak', 'pine', 'table', 'stalagmite'].includes(t.scenery))
    if (target)
      board.lighting.points = [
        point(Math.max(0, target.x - 2), target.y, '#ffb043'),
        point(Math.min(board.columns - 1, target.x + 2), target.y, '#63bbff'),
      ]
    if (name === 'tavern') board.tokens.find((t) => t.heroId === 2).lights = [{ id: 'hooded-lantern', on: true }]
  }
  const bearer = board.tokens.find((t) => t.heroId === 1)
  bearer.lights = [{ id: 'torch-basic', on: true, slot: 'left' }]
  heroes[0].combat.heldLights = [{ id: 'torch-basic', slot: 'left' }]
  table.sessions[0].encounters[0] = { ...board, id: 1, name }
  const save = gmBackup(table)
  if (!readGmBackup(save)) throw Error('Invalid scene ' + name)
  return save
}

const server = await preview({ root: 'apps/web', preview: { host: '127.0.0.1', port: 4786, strictPort: true } })
const browser = await chromium.launch()
const results = []
try {
  for (const name of ['castle', 'pit', 'woodlandCamp', 'tavern', 'cave']) {
    const seed = Number(process.argv[3] ?? 32)
    const save = scene(name, seed)
    const context = await browser.newContext({
      baseURL: 'http://127.0.0.1:4786',
      viewport: { width: 1440, height: 980 },
    })
    const errors = []
    context.on('weberror', (err) => errors.push(err.error().message))
    context.on('response', (r) => {
      if (!r.ok() && r.status() !== 304) errors.push(r.url())
    })
    await context.addInitScript(
      ([k, v]) => {
        if (location.pathname === '/mesa-local/gm') localStorage.setItem(k, v)
      },
      [gmStorageKey, save],
    )
    const gm = await context.newPage()
    await gm.goto('/mesa-local/gm')
    await gm.getByRole('button', { name: 'Diorama', exact: true }).first().click()
    const [player] = await Promise.all([
      context.waitForEvent('page'),
      gm.getByRole('button', { name: 'Exibir aos jogadores' }).click(),
    ])
    const relief = readGmBackup(save).sessions[0].encounters[0].relief ?? []
    for (const [role, page] of [
      ['gm', gm],
      ['player', player],
    ]) {
      const grid = page.locator('.gm-grid').first()
      const canvas = grid.locator('canvas[data-battlefield=ready][data-board=diorama][data-draws][data-sources]')
      await canvas.waitFor()
      await grid.evaluate(async (el) => {
        await Promise.all([...el.querySelectorAll('img')].map((img) => img.decode()))
        await document.fonts.ready
      })
      await page.waitForTimeout(500)
      const info = await grid.evaluate((el) => ({
        cell: getComputedStyle(el).getPropertyValue('--gm-cell'),
        tokens: el.querySelectorAll('[data-token]').length,
        sources: Number(el.querySelector('canvas[data-battlefield=ready]').dataset.sources),
        textureBytes: Number(el.querySelector('canvas[data-battlefield=ready]').dataset.textureBytes),
      }))
      if (!(info.textureBytes > 0)) throw Error(`${name}: empty native ${role} stage`)
      results.push({ name, seed, role, sha: createHash('sha256').update(save).digest('hex'), ...info,
        fixtureTerrain: relief.length, fixtureAccess: relief.filter(cell => cell.edges).length, errors })
      await grid.screenshot({ path: join(directory, name + '-' + role + '.png') })
    }
    await context.close()
    console.log(name, results.at(-1))
    if (errors.length) throw Error(errors.join(', '))
  }
} finally {
  writeFileSync(join(directory, 'surfaces.json'), JSON.stringify(results, null, 2))
  await browser.close()
  server.httpServer.close()
}
