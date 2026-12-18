import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { gmBackup, gmStorageKey, initialGmTable, isGmEncounter } from '../../packages/domain/src/gm-table'
import { gmCreatureFootprint } from '../../packages/domain/src/gm-size'
import { monsterPlate, monsterPose, mountedHeight } from '../../apps/web/src/art/monster-render'
import { enableGmAccount } from './account-navigation'

type Row = {
  id: string
  name: string
  batch: string
  variants?: unknown[]
  native?: number[]
  fit: { key?: string }
}
const inventory: Row[] = JSON.parse(readFileSync('tests/fixtures/bestiary-manifest.json', 'utf8'))
const dark = process.env.ART_DARK === '1'
const filter = process.env.ART_BATCH?.split(',') ?? []
const groups = [...new Set(inventory.map((r) => r.batch))].filter((b) => filter.includes('all') || filter.includes(b))
function formation(batch: string) {
  const table = initialGmTable(),
    map = table.sessions[0].encounters[0]
  const rows = inventory
    .filter((r) => r.batch === batch)
    .flatMap((row) =>
      [0, ...(row.variants ?? []).map((_, i) => i + 1)].map((variant) => {
        const footprint = gmCreatureFootprint({ profileId: row.id, variant })!
        const west = monsterPlate(row.id, 'west')
        const pose = monsterPose(row.id, 'west', footprint.height, 1)
        if (!west) return { row, variant, footprint, pose, shoulder: mountedHeight(row.id) }
        // Side plates are lossless WebP. Verify the canvas against the packed dimensions.
        const file = readFileSync('apps/web/public/miniatures/' + west + '.webp')
        expect(file.toString('ascii', 12, 16)).toBe('VP8L')
        const bits = file.readUInt32LE(21)
        const native = [1 + (bits & 16383), 1 + ((bits >>> 14) & 16383)]
        return { row: { ...row, native, fit: { key: west } }, variant, footprint, pose }
      }),
    )
    .sort((a, b) => b.footprint.height - a.footprint.height || b.footprint.width - a.footprint.width)
  map.columns = 16
  let x = 0,
    y = 0,
    h = 0
  for (const { row, variant, footprint } of rows) {
    const { width, height } = footprint
    if (x + 2 * width > map.columns) {
      x = 0
      y += h
      h = 0
    }
    h = Math.max(h, height)
    for (const facing of ['west', 'east'] as const) {
      const id = map.tokens.length + 1
      map.enemies.push({
        id,
        name: row.name,
        profileId: row.id,
        variant,
        hp: 3,
        maxHp: 5,
        armor: 0,
        morale: 8,
        attacks: '',
        conditions: [],
      })
      map.tokens.push({
        id,
        enemyId: id,
        x,
        y,
        ...footprint,
        facing,
        name: '',
        kind: 'enemy',
        symbol: 'skull',
        color: 'red',
      })
      x += width
    }
  }
  map.rows = Math.max(4, y + h)
  expect(isGmEncounter(map)).toBe(true)
  return { rows, table }
}
for (const batch of groups)
  test('GM miniatures ' + batch, async ({ page, context }, info) => {
    await enableGmAccount(context)
    const { rows, table } = formation(batch)
    await page.addInitScript(
      ({ key, value, dark }) => {
        localStorage.setItem(key, value)
        localStorage.setItem('vagabond-color-mode', dark ? 'dark' : 'light')
        localStorage.setItem('vagabond-gm-map-labels', JSON.stringify({ health: dark }))
      },
      {
        key: gmStorageKey,
        value: gmBackup(table),
        dark,
      },
    )
    await page.setViewportSize({ width: 1720, height: 3400 })
    await page.goto('/#gm')
    await expect(page.locator('html')).toHaveCSS('color-scheme', dark ? 'dark' : 'light')
    const grid = page.locator('.gm-grid')
    await expect(grid.locator('canvas[data-art]:not([data-art=fallback])')).toHaveCount(rows.length * 2, {
      timeout: 20000,
    })
    const reset = page.getByRole('button', { name: 'Restaurar zoom', exact: true }).first()
    await reset.evaluate((el: HTMLElement) => el.click())
    for (const zoom of [100, 50]) {
      if (zoom === 50)
        for (let i = 0; i < 2; i++)
          await page
            .getByRole('button', { name: 'Diminuir zoom', exact: true })
            .first()
            .evaluate((el: HTMLElement) => el.click())
      await expect(reset).toContainText(zoom + '%')
      if (dark) {
        const bars = grid.locator('.gm-marker-health')
        await expect(bars).toHaveCount(rows.length * 2)
        expect(
          await bars.evaluateAll((els) =>
            els.every(
              (bar) =>
                Math.abs(bar.getBoundingClientRect().top - bar.closest('.gm-marker')!.getBoundingClientRect().top) < 1,
            ),
          ),
        ).toBe(true)
      }
      const issues = await grid.evaluate((el, items) => {
        const problems: string[] = []
        const cell = parseFloat((el as HTMLElement).style.getPropertyValue('--gm-cell'))
        items.forEach(({ row, footprint, pose, shoulder }, index) => {
          const sides = [1, 2].map((n) => {
            const m = el.querySelector<HTMLElement>('[data-token="' + (index * 2 + n) + '"]')!
            const c = m.querySelector('canvas')!,
              box = m.getBoundingClientRect(),
              r = c.getBoundingClientRect()
            const check = (ok: boolean, why: string) => {
              if (!ok) problems.push(row.id + ' ' + why)
            }
            check(c.dataset.art === (row.fit.key ?? 'indexed'), 'source ' + c.dataset.art)
            check(!row.native || (c.width === row.native[0] && c.height === row.native[1]), 'resolution')
            check(Math.abs(r.width - (r.height * c.width) / c.height) < 0.15, 'distortion')
            check(getComputedStyle(m).backgroundColor === 'rgba(0, 0, 0, 0)', 'background')
            check(
              Math.abs(box.width - footprint.width * cell) < 1 && Math.abs(box.height - footprint.height * cell) < 1,
              'geometry',
            )
            if (footprint.footprint)
              check(m.querySelectorAll('.gm-footprint-cell').length === footprint.footprint.count, 'cells')
            const data = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
            let left = c.width,
              right = 0,
              top = c.height,
              bottom = 0
            for (let i = 3; i < data.length; i += 4)
              if (data[i] > 64) {
                const p = i >> 2,
                  x = p % c.width,
                  y = Math.floor(p / c.width)
                left = Math.min(x, left)
                right = Math.max(x + 1, right)
                top = Math.min(top, y)
                bottom = Math.max(bottom, y + 1)
              }
            check(left > 0 && right < c.width && top > 0 && bottom < c.height && right > left, 'clipped/blank')
            const dx = r.width / c.width,
              dy = r.height / c.height
            const grounded = c.dataset.grounded === 'true'
            if (grounded) {
              check(Math.abs(r.y + 116 * dy - (box.top + 0.98 * box.height)) < 1, 'foot baseline')
              check(Math.abs(r.width - 1.06 * Math.min(box.width, box.height)) < 1, 'anatomical scale')
            }
            if (shoulder) {
              check(Math.abs((bottom - top) * dy - cell * shoulder) < 1.6, 'shoulder height')
              check(Math.abs(r.y + ((top + bottom) * dy) / 2 - box.top - box.height / 2) < 1, 'mounted midpoint')
            } else if (pose) {
              check(Math.abs((bottom - top) * dy - cell * pose.span) < 1.6, 'registered height')
              check(Math.abs(r.x + ((right + left) * dx) / 2 - (box.left + box.width / 2)) < 1, 'registered center')
              check(Math.abs(r.y + bottom * dy - box.top - pose.bottom * cell) < 1.6, 'contact')
            } else {
              check(
                r.x + left * dx >= box.left - (grounded ? box.width * 0.03 : 0) - 1 &&
                  r.y + top * dy >= box.top - (grounded ? box.height * 0.3 : 0) - 1 &&
                  r.x + right * dx <= box.right + (grounded ? box.width * 0.03 : 0) + 1 &&
                  r.y + bottom * dy <= box.bottom + 1,
                'spill',
              )
              check(
                Math.max((dx * (right - left)) / box.width, (dy * (bottom - top)) / box.height) > 0.58,
                'undersized',
              )
              if (footprint.width > 1 && footprint.height > 1) {
                check(
                  Math.min((dx * (right - left)) / box.width, (dy * (bottom - top)) / box.height) > 0.4,
                  'disproportionate',
                )
              }
            }
            const label = m.querySelector('.gm-marker-caption')?.getBoundingClientRect()
            if (label?.width)
              check(label.bottom <= box.bottom + 1 && label.top >= box.top - 1, 'caption outside marker')
            return { data, w: c.width }
          })
          const [a, b] = sides
          for (let i = 0; i < a.data.length; i++) {
            if (a.data[i] !== b.data[i + 4 * (a.w - 1 - 2 * ((i >> 2) % a.w))]) {
              problems.push(row.id + ' reflection')
              break
            }
          }
        })
        return problems
      }, rows)
      expect(issues).toEqual([])
      const path =
        process.env.ART_SAVE && zoom === 100
          ? 'test-results-art/bestiary/' + batch + '.png'
          : info.outputPath(batch + '-' + zoom + '.png')
      await grid.screenshot({ path })
    }
  })
