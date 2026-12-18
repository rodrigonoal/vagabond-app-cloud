// Run from the repository root with the local GM preview running.
// node --import tsx scripts/bestiary/review-directions.ts
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { chromium } from 'playwright'
import { enableGmAccount } from '../../tests/e2e/account-navigation'
import { gmEncounterCreatures, creatureVariants } from '@vagabond/rulebook/gm-creatures'
import { gmPlaceSizedParticipant } from '@vagabond/domain/gm-size'
import { initialGmTable, gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { gmTurnToken } from '@vagabond/domain/gm-facing'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { addProfileEnemies } from '@vagabond/domain/gm-enemy-factory'
import { monsterAnatomy, monsterPlate, monsterPose } from '../../apps/web/src/art/monster-render'
import fits from '../../apps/web/src/art/creature-fit.json'
import extra from '../../apps/web/src/art/titio-fit.json'
import type { GmToken, GmSurface } from '@vagabond/domain/gm-table'
const root = process.env.GM_REVIEW_URL ?? 'http://127.0.0.1:4689/'
const dest = 'test-results-directions/'
fs.mkdirSync(dest, { recursive: true })
const plates: Record<string, { key?: string }> = { ...fits, ...extra }
const all = gmEncounterCreatures.flatMap((p) =>
  creatureVariants(p).map((_, variant) => {
    const a = initialGmTable().sessions[0].encounters[0]
    a.columns = 30
    a.rows = 30
    const { id, name } = p
    const e = addProfileEnemies(a, id, name, 1, variant, { summonerHp: 10 })
    const t = gmPlaceSizedParticipant(e, { type: 'creature', id: 1 }, { x: 14, y: 14 }).tokens[0]
    assert(t, id)
    const turns = [t]
    for (let n = 1; n < 4; n++) turns.push(gmTurnToken(a, turns[n - 1], 1))
    const fit = plates[id + '/' + variant] ?? plates[id]
    const centered =
      (t.width ?? 1) * (t.height ?? 1) > 1 &&
      !(t.width === t.height && t.footprint?.archetype === 'compact' && t.footprint.count === t.width! * t.height!)
    return { id, name, variant, turns, fit, centered, profile: monsterAnatomy(id) }
  }),
)
type Item = (typeof all)[number]
type Spot = { p: Item; t: GmToken; check?: boolean }
type Batch = { name: string; spots: Spot[]; surface: GmSurface; rows: number; cols: number; props?: GmToken[] }
const batches: Batch[] = []
const important = all.filter((p) => p.centered || p.id === 'dragon-hatchling')
const space = (p: Item) => Math.max(p.turns[0].width ?? 1, p.turns[0].height ?? 1)
function catalog() {
  let x = 0,
    y = 0,
    h = 0,
    spots: Spot[] = []
  function flush() {
    if (spots.length)
      batches.push({
        name: 'roster-' + String(batches.length + 1).padStart(2, '0'),
        spots,
        rows: Math.min(30, y + h + 1),
        cols: 30,
        surface: ['grass', 'snow', 'wood', 'stone'][batches.length % 4] as GmSurface,
      })
    x = y = h = 0
    spots = []
  }
  for (const p of [...all].sort((a, b) => space(b) - space(a))) {
    const size = space(p)
    const stride = Math.min(9, size + (size >= 3 ? 2 : 1))
    const row = size + (size >= 3 ? 5 : 2)
    for (const t of p.turns) {
      if (x + stride > 30) {
        x = 0
        y += h
        h = 0
      }
      if (y + row > 30 || spots.length >= 144) flush()
      h = Math.max(h, row)
      spots.push({ p, t: { ...t, x: x + Math.floor((stride - (t.width ?? 1)) / 2), y: y + row - 1 - (t.height ?? 1) } })
      x += stride
    }
  }
  flush()
}
function dragons() {
  for (const surface of ['grass', 'snow', 'stone'] as const) {
    const spots: Spot[] = []
    const ids = ['dragon-hatchling', 'dragon-young', 'dragon-elder', 'dragon-ancient', 'zombie-dragon']
    for (const [col, id] of ids.entries()) {
      const p = all.find((p) => p.id === id)!
      for (const [r, t] of p.turns.entries()) {
        spots.push({
          p,
          t: {
            ...t,
            x: [2, 5, 10, 17, 25][col] - Math.floor((t.width ?? 1) / 2),
            y: [6, 15, 21, 30][r] - (t.height ?? 1),
          },
        })
      }
    }
    batches.push({ name: 'dragons-' + surface, spots, surface, cols: 29, rows: 30 })
  }
}
function neighbors() {
  const skeleton = all.find((p) => p.id === 'skeleton')!
  for (const p of important) {
    const spots: Spot[] = []
    for (const [n, turn] of p.turns.entries()) {
      const t = {
        ...turn,
        x: 7 + (n % 2) * 14 - Math.floor((turn.width ?? 1) / 2),
        y: 8 + Math.floor(n / 2) * 14 - Math.floor((turn.height ?? 1) / 2),
      }
      spots.push({ p, t })
      const used = gmFootprintCells(t)
      const ring = new Set<string>()
      for (const { x, y } of used)
        for (let i = x - 1; i <= x + 1; i++)
          for (let j = y - 1; j <= y + 1; j++) {
            if (used.some((c) => c.x === i && c.y === j) || ring.has(i + ',' + j)) continue
            ring.add(i + ',' + j)
            spots.push({ p: skeleton, t: { ...skeleton.turns[0], x: i, y: j }, check: true })
          }
    }
    const props = [7, 21]
      .map((x) => ({
        x,
        y: Math.max(...spots.filter((s) => s.t.x === x && (x === 7 ? s.t.y < 15 : true)).map((s) => s.t.y)) + 1,
      }))
      .map(({ x, y }, i) => ({
        id: spots.length + 1 + i,
        kind: 'object' as const,
        symbol: 'wall' as const,
        color: 'ink' as const,
        name: '',
        scenery: 'oak' as const,
        x,
        y,
        publication: { visible: true },
      }))
    batches.push({ name: 'ring-' + p.id, spots, surface: 'grass', rows: 29, cols: 29, props })
  }
}
catalog()
dragons()
neighbors()
const filter = new RegExp(process.argv[2] ?? '.')
async function main() {
  const areas = new Map<string, number[]>()
  const browser = await chromium.launch()
  try {
    for (const batch of batches.filter((b) => filter.test(b.name))) {
      const table = initialGmTable()
      let board = table.sessions[0].encounters[0]
      Object.assign(board, { columns: batch.cols, rows: batch.rows, surface: batch.surface })
      const spec = batch.spots.map(({ p, t, check }, i) => {
        board = addProfileEnemies(board, p.id, p.name, 1, p.variant, { summonerHp: 10 })
        board.tokens.push({ ...t, id: i + 1, enemyId: i + 1 })
        const pose = monsterPose(p.id, t.facing, t.height ?? 1, 0.58)
        return {
          id: p.id,
          variant: p.variant,
          facing: t.facing,
          profile: p.profile,
          check,
          pose,
          key: monsterPlate(p.id, t.facing) ?? p.fit?.key ?? 'indexed',
          x: t.x,
          y: t.y,
          w: t.width ?? 1,
          h: t.height ?? 1,
          cellCount: gmFootprintCells(t).length,
        }
      })
      if (batch.props) board.tokens.push(...batch.props)
      table.sessions[0].encounters[0] = board
      const context = await browser.newContext({ viewport: { width: 2320, height: 1550 }, reducedMotion: 'reduce' })
      if (['localhost', '127.0.0.1'].includes(new URL(root).hostname)) await enableGmAccount(context)
      // tsx annotates local functions in page.evaluate with this esbuild helper.
      await context.addInitScript('window.__name = fn => fn')
      const desk = await context.newPage()
      await desk.addInitScript(
        ([k, v]) => {
          if (location.hash !== '#gm') return
          localStorage.setItem(k, v)
          localStorage.setItem('vagabond-gm-map-labels', JSON.stringify({ names: false, health: false }))
          localStorage.setItem('vagabond-gm-presentation-settings', JSON.stringify({ names: false, healthBars: false }))
        },
        [gmStorageKey, gmBackup(table)],
      )
      await desk.goto(root + '#gm')
      await desk.getByRole('button', { name: 'Diorama', exact: true }).click({ timeout: 15000 })
      const popup = context.waitForEvent('page')
      await desk.getByRole('button', { name: 'Exibir aos jogadores' }).click()
      const pub = await popup
      await desk.getByRole('button', { name: 'Ampliar mapa', exact: true }).click()
      const results = await Promise.all(
        [desk, pub].map(async (page, idx) => {
          const tag = idx ? 'players' : 'desk'
          await page
            .waitForFunction(
              (rows) =>
                document.querySelector('.gm-grid[data-diorama]') &&
                rows.every(
                  (r, i) =>
                    document.querySelector<HTMLCanvasElement>('.gm-grid [data-token="' + (i + 1) + '"] canvas')?.dataset
                      .art === r.key,
                ),
              spec,
              { timeout: 40000 },
            )
            .catch(async (e) => {
              const keys = await page
                .locator('.gm-grid [data-token]')
                .evaluateAll((ms) => ms.map((m) => m.querySelector('canvas')?.dataset.art))
              console.log(batch.name, tag, keys.length, spec.filter((r, i) => keys[i] !== r.key).slice(0, 2))
              throw e
            })
          const grid = page.locator('.gm-grid')
          if (batch.props) {
            await page.waitForFunction(() => document.querySelectorAll('.gm-grid [data-prop="oak"] img').length >= 2)
          }
          const stats = []
          for (const cell of [28, 48]) {
            const style = await page.addStyleTag({ content: '.gm-grid{--gm-cell:' + cell + 'px!important;}' })
            await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
            const sample = await grid.evaluate(
              (el, { spec, cell, tag }) => {
                const out = []
                const refs = new Map<string, number[]>()
                const board = el.getBoundingClientRect()
                for (const [i, r] of spec.entries()) {
                  const m = el.querySelector<HTMLElement>('[data-token="' + (i + 1) + '"]')!
                  const c = m.querySelector('canvas')!
                  const a = c.getBoundingClientRect(),
                    box = m.getBoundingClientRect()
                  const w = c.width,
                    h = c.height
                  const fail = (msg: string) => {
                    throw Error([r.id, r.facing, cell, tag, msg].join(' '))
                  }
                  if (
                    Math.abs(box.width - r.w * cell) > 0.1 ||
                    Math.abs(box.height - r.h * cell * 0.58) > 0.1 ||
                    Math.abs(box.left - board.left - r.x * cell) > 2 ||
                    Math.abs(box.top - board.top - r.y * cell * 0.58) > 2
                  )
                    fail('geometry ' + JSON.stringify({ width: box.width, height: box.height,
                      x: box.left - board.left, y: box.top - board.top, expected: [r.w, r.h, r.x, r.y] }))
                  if (!a.width || Math.abs(a.height - (a.width * h) / w) > 0.12) fail('distortion')
                  const key = r.key === 'indexed' ? r.id + '/' + r.variant : r.key
                  if (!refs.has(key)) {
                    const data = c.getContext('2d')!.getImageData(0, 0, w, h).data
                    let l = w,
                      t = h,
                      right = 0,
                      b = 0,
                      count = 0
                    for (let p = 0; p < w * h; p++)
                      if (data[p * 4 + 3] > 127) {
                        count++
                        const x = p % w,
                          y = Math.floor(p / w)
                        l = Math.min(l, x)
                        t = Math.min(t, y)
                        right = Math.max(right, x + 1)
                        b = Math.max(b, y + 1)
                      }
                    refs.set(key, [l, t, right, b, count])
                  }
                  const [l, t, right, b, count] = refs.get(key)!
                  if (!count) fail('blank')
                  // Snow and mud shift and clip the body by the same amount.
                  // Compare the support before immersion, not the buried pixels.
                  const sink = Number(m.dataset.immersed || 0) * cell
                  const top = a.top - box.top + (t * a.height) / h - sink,
                    bottom = a.top - box.top + (b * a.height) / h - sink
                  const shadow = getComputedStyle(m, '::before')
                  const ground = parseFloat(shadow.top)
                  if ((r.profile === 'aquatic' || r.id === 'sea-serpent') && !c.hasAttribute('data-waterline'))
                    fail('missing waterline')
                  if (r.pose) {
                    const at = top + (bottom - top) * (r.pose.long ? 0.5 : r.pose.support)
                    if (
                      !Number.isFinite(ground) ||
                      Math.abs(ground - at) > 1.5 ||
                      ground < 0 ||
                      ground > box.height + 0.1 ||
                      shadow.content === 'none'
                    )
                      fail('shadow ' + [ground, at, shadow.content])
                    if (Math.abs(bottom - top - cell * r.pose.span) > 1.5)
                      fail('height ' + [bottom - top, cell * r.pose.span])
                    if (!['serpentine', 'aquatic'].includes(r.profile) && bottom - box.height > 1)
                      fail('feet ' + (bottom - box.height))
                  }
                  if (r.check && tag === 'desk') {
                    const hit = document
                      .elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
                      ?.closest('[data-token]')
                    if (hit !== m) fail('neighbour hit ' + [i + 1, hit?.getAttribute('data-token'), box.x, box.y])
                  }
                  out.push({
                    id: r.id,
                    variant: r.variant,
                    facing: r.facing,
                    cell,
                    key: r.key,
                    profile: r.profile,
                    cols: r.w,
                    rows: r.h,
                    cells: r.cellCount,
                    x: a.x - box.x,
                    y: a.y - box.y,
                    width: a.width,
                    height: a.height,
                    inkW: ((right - l) * a.width) / w,
                    inkH: bottom - top,
                    area: (count * a.width * a.height) / w / h,
                    ground,
                    top,
                    bottom,
                    protected: !!m.dataset.obscuredActor,
                  })
                }
                return out
              },
              { spec, cell, tag },
            )
            stats.push(...sample)
            if (cell === 48) await grid.screenshot({ path: dest + batch.name + '-' + tag + '.png' })
            await style.evaluate((node) => node.remove())
          }
          return stats
        }),
      )
      for (const [i, row] of results[0].entries()) {
        const match = results[1][i]
        if (batch.name.startsWith('roster-')) {
          const key = [row.id, row.variant, row.cell].join('/')
          const turns = areas.get(key) ?? []
          turns.push(row.area)
          areas.set(key, turns)
        }
        for (const key of ['x', 'y', 'width', 'height', 'ground', 'area'] as const)
          assert(
            Math.abs(row[key] - match[key]) < 0.2,
            [batch.name, row.id, row.facing, key, row[key], match[key]].join(' '),
          )
      }
      fs.writeFileSync(
        dest + batch.name + '.json',
        JSON.stringify(results[0], (_, v) => (typeof v === 'number' ? +v.toFixed(3) : v)),
      )
      console.log(batch.name, spec.length, 'x 2 windows x 2 zoom levels')
      await context.close()
    }
    // A long profile may span two catalog pages. Compare after the last page.
    for (const [key, turns] of areas) {
      if (turns.length !== 4 && process.argv[2]) continue
      assert.equal(turns.length, 4, key)
      const ratio = Math.min(...turns) / Math.max(...turns)
      assert(ratio >= 0.7, key + ' silhouette area dropped to ' + Math.round(100 * ratio) + '%')
    }
    if (!process.argv[2]) assert.equal(areas.size, all.length * 2)
  } finally {
    await browser.close()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
