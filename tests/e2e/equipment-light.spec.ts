import { test, expect, type Page, type TestInfo } from '@playwright/test'
import { enableGmAccount } from './account-navigation'
import { ancestries } from '@vagabond/rulebook/people'
import type { Portrait } from '@vagabond/domain/sprite'
import { gmStorageKey, gmBackup, initialGmTable } from '@vagabond/domain/gm-table'
import { party } from '../fixtures/gm-expedition'

function room(columns = 15, rows = 15) {
  const table = initialGmTable()
  const board = table.sessions[0].encounters[0]
  Object.assign(board, {
    heroIds: [],
    columns,
    rows,
    surface: 'stone',
    lighting: { profile: 'cavern', level: 'atmospheric', ambient: 'dark' },
  })
  const template = party()[0]
  table.heroes = []
  function carrier(sprite: Portrait, x: number, y: number, facing: 'east' | 'west') {
    const id = table.heroes.length + 1
    const heldLights = (['left', 'right'] as const).flatMap((slot) => {
      const item = sprite[slot]
      if (item !== 'torch' && item !== 'lantern') return []
      return [{ id: item === 'torch' ? ('torch-basic' as const) : ('hooded-lantern' as const), slot }]
    })
    table.heroes.push({ ...template, id, combat: { ...template.combat!, sprite, heldLights } })
    board.heroIds.push(id)
    board.tokens.push({
      id,
      heroId: id,
      x,
      y,
      name: '',
      facing,
      kind: 'hero',
      color: 'blue',
      symbol: 'initials',
      lights: heldLights.map((l) => ({ ...l, on: true })),
    })
    return id
  }
  return { table, board, carrier }
}

const prop = {
  kind: 'object' as const,
  symbol: 'box' as const,
  name: '',
  color: 'ink' as const,
  publication: { visible: true },
}
async function open(page: Page, table: ReturnType<typeof initialGmTable>) {
  const context = page.context()
  await enableGmAccount(context)
  await context.addInitScript(
    ([key, value]) => {
      if (location.hash === '#gm') localStorage.setItem(key, value)
      localStorage.setItem('vagabond-gm-map-labels', JSON.stringify({ health: false, conditions: false, names: false }))
      localStorage.setItem(
        'vagabond-gm-presentation-settings',
        JSON.stringify({ names: false, heroHealth: false, healthBars: false }),
      )
    },
    [gmStorageKey, gmBackup(table)],
  )
  await page.setViewportSize({ width: 1780, height: 1220 })
  await page.goto('/#gm')
  await expect(page.locator('.gm-grid [data-emitter]').first()).toBeAttached({ timeout: 20000 })
  const opening = context.waitForEvent('page')
  await page.getByRole('button', { name: 'Exibir aos jogadores', exact: true }).click()
  const pub = await opening
  await pub.setViewportSize({ width: 1530, height: 1020 })
  await page.getByRole('button', { name: 'Diorama', exact: true }).click()
  await page.mouse.move(0, 0)
  return pub
}

const map = (p: Page) => p.locator('.gm-grid[data-diorama]')
async function measure(page: Page, columns: number, rows: number) {
  return map(page).evaluate(
    (grid, { columns, rows }) => {
      const g = grid.getBoundingClientRect()
      const seen = new Map<string, number>()
      return [...grid.querySelectorAll<SVGGElement>('[data-emitter]')].map((e) => {
        const id = e.dataset.emitter!
        const marker = grid.querySelector('[data-token="' + id + '"]')!
        const hero = marker.querySelector('canvas.pixel-sprite')
        const index = seen.get(id) ?? 0
        seen.set(id, index + 1)
        const mask =
          marker.querySelectorAll<HTMLCanvasElement>('.gm-hand-emission')[index] ??
          grid.querySelector<HTMLCanvasElement>('[data-carrier="' + id + '"] canvas[data-emission]') ??
          marker.querySelector<HTMLCanvasElement>('.gm-light-mask')!
        if (!mask) throw Error('Missing emission mask on ' + id)
        const a = mask.getBoundingClientRect()
        const x = +e.dataset.sourceX!,
          y = +e.dataset.sourceY!
        const u = ((g.x + (g.width * x) / columns - a.x) * mask.width) / a.width
        const v = ((g.y + (g.height * y) / rows - a.y) * mask.height) / a.height
        const data = mask.getContext('2d')!.getImageData(0, 0, mask.width, mask.height).data
        let nearest = Infinity,
          count = 0,
          hash = 0
        for (let i = 0; i < data.length; i += 4)
          if (data[i + 3]) {
            count++
            hash = (hash * 31 + (i + data[i] * 5 + data[i + 1] * 7 + data[i + 2])) | 0
            nearest = Math.min(
              nearest,
              Math.hypot(((i / 4) % mask.width) + 0.5 - u, Math.floor(i / 4 / mask.width) + 0.5 - v),
            )
          }
        const b = hero?.getBoundingClientRect()
        const aligned =
          !b ||
          Math.max(
            Math.abs(a.x - b.x),
            Math.abs(a.y - b.y),
            Math.abs(a.width - b.width),
            Math.abs(a.height - b.height),
          ) < 0.1
        return {
          id,
          x,
          y,
          hash,
          count,
          nearest,
          aligned,
          hand: e.hasAttribute('data-hand-x'),
          radius: e.dataset.radius,
          cells: e.dataset.cells,
          filter: getComputedStyle(mask).filter,
        }
      })
    },
    { columns, rows },
  )
}

async function compare(page: Page, pub: Page, columns: number, rows: number, n: number, info?: TestInfo) {
  const results = []
  for (const [view, p] of [page, pub].entries()) {
    const grid = map(p)
    await expect(grid.locator('[data-source-x]')).toHaveCount(n, { timeout: 10000 })
    if (info) await grid.screenshot({ path: info.outputPath(view ? 'public.png' : 'gm.png') })
    const values = await measure(p, columns, rows)
    const errors = values.filter(
      (m) => !m.aligned || m.nearest > 1.8 || m.count < 4 || !m.filter.includes('drop-shadow'),
    )
    expect(errors.map(({ cells, ...m }) => m)).toEqual([])
    results.push(values.map(({ nearest, filter, ...m }) => m))
  }
  expect(results[0]).toEqual(results[1])
  return results[0]
}

test('glass and open flames beside carried items in total darkness', async ({ page }, info) => {
  const { table, board, carrier } = room()
  for (const [j, kind] of (['lantern', 'torch'] as const).entries()) {
    const item = kind === 'torch' ? 'torch-basic' : 'hooded-lantern'
    const y = 4 + j * 6
    for (const [i, slot] of (['left', 'right'] as const).entries()) {
      carrier({ ancestry: 'harpy', gender: 'masculine', [slot]: kind }, i ? 9 : 5, y, i ? 'east' : 'west')
    }
    board.tokens.push(
      { ...prop, y, id: 50 + j, x: 7, scenery: 'crate', lights: [{ id: item, on: true }] },
      {
        ...prop,
        y,
        id: 60 + j,
        x: 3,
        scenery: j ? 'fire' : 'pierLamp',
        lights: [{ id: 'fixture', on: true, band: 'near' }],
      },
      { ...prop, y, id: 70 + j, x: 11, scenery: 'barrel' },
    )
  }
  const pub = await open(page, table)
  const result = await compare(page, pub, 15, 15, 8, info)
  expect(result.filter((s) => s.hand)).toHaveLength(4)
  expect(new Set(result.map((s) => s.radius))).toEqual(new Set(['30']))
  for (const p of [page, pub]) {
    await expect(map(p).locator('[data-light-icon]')).toHaveCount(2)
    await expect(map(p).locator('[data-cast="70"]')).toHaveCount(1)
    await expect(map(p).locator('[data-cast="71"]')).toHaveCount(1)
  }
})

// The full release matrix is opt-in. The angled torch runs on every pass.
for (const { id: ancestry } of ancestries.filter((a) => process.env.VAGABOND_LIGHTS === 'all' || a.id === 'kobold')) {
  test('matches each stationary portable light and both hands on ' + ancestry, async ({ page }, info) => {
    const { table, board, carrier } = room(25, 18)
    const moves: number[] = []
    for (const [g, gender] of (['masculine', 'feminine'] as const).entries()) {
      for (const [k, kind] of (['lantern', 'torch'] as const).entries()) {
        const y = 3 + g * 8 + k * 4
        const item = kind === 'torch' ? 'torch-basic' : 'hooded-lantern'
        const opposite = kind === 'torch' ? 'lantern' : 'torch'
        board.tokens.push({ ...prop, id: 100 + y, x: 12, y, scenery: 'crate', lights: [{ id: item, on: true }] })
        for (const [f, facing] of (['west', 'east'] as const).entries()) {
          const start = f ? 14 : 2
          for (const [h, slot] of (['left', 'right'] as const).entries()) {
            const other = h ? 'left' : 'right'
            const base = { ancestry, gender, [slot]: kind }
            const id = carrier(base, start + 4 * h, y, facing)
            if (!f && h === g) moves.push(id)
            carrier(
              { ...base, [other]: h ? 'sword' : 'shield', armor: k ? 'light' : 'heavy' },
              start + 4 * h + 2,
              y,
              facing,
            )
          }
          carrier({ ancestry, gender, left: kind, right: opposite }, start + 8, y, facing)
        }
      }
    }
    const pub = await open(page, table)
    const before = await compare(page, pub, 25, 18, 52, info)
    for (const p of [page, pub]) {
      await expect(map(p).locator('.gm-hand-emission')).toHaveCount(48)
      await expect(map(p).locator('[data-light-icon]')).toHaveCount(4)
    }
    for (const id of moves) {
      const token = map(page).locator('[data-token="' + id + '"]')
      const at = before.find((m) => m.id === String(id))!
      await token.press('ArrowRight')
      const moved = map(pub).locator('[data-emitter="' + id + '"]')
      await expect.poll(() => moved.getAttribute('data-hand-x')).not.toBe(String(at.x))
      const marker = map(pub).locator('[data-token="' + id + '"]')
      const x = Number(await marker.getAttribute('data-x'))
      const after = Number(await moved.getAttribute('data-hand-x'))
      expect(after + at.x).toBeCloseTo(2 * x, 4)
    }
    await compare(page, pub, 25, 18, 52)
  })
}

for (const kind of ['torch', 'lantern'] as const) {
  test('compares isolated ' + kind + ' light across a partition and on a raised tile', async ({ page }, info) => {
    const { table, board, carrier } = room(17, 14)
    board.surface = 'wood'
    board.lighting!.profile = 'tavern'
    board.relief = [
      { x: 11, y: 7, level: 1, walkable: true, material: 'timber', rim: 'climb', edges: { east: 'stairs' } },
    ]
    const item = kind === 'torch' ? 'torch-basic' : 'hooded-lantern'
    carrier({ ancestry: 'human', gender: 'feminine', left: kind }, 12, 7, 'west')
    board.tokens.push(
      { ...prop, id: 50, x: 4, y: 7, scenery: 'crate', facing: 'east', lights: [{ id: item, on: true }] },
      {
        ...prop,
        id: 60,
        x: 8,
        y: 0,
        symbol: 'wall',
        terrain: 'wall',
        height: 14,
        publication: { visible: true, showTerrain: true },
      },
    )
    for (const n of [0, 8]) {
      board.tokens.push(
        { ...prop, id: 100 + n, x: 2 + n, y: 8, scenery: 'barrel' },
        { ...prop, id: 101 + n, x: 6 + n, y: 5, scenery: 'pillar' },
        { ...prop, id: 102 + n, x: 5 + n, y: 10, scenery: 'table', width: 2 },
        { ...prop, id: 103 + n, x: 2 + n, y: 3, scenery: 'chest' },
      )
    }
    const pub = await open(page, table)
    const result = await compare(page, pub, 17, 14, 2, info)
    for (const p of [page, pub]) {
      await expect(map(p).locator('[data-cast="100"][data-from="50"]')).toHaveCount(1)
      // The stair at (11,7) blocks the barrel immediately behind it.
      await expect(map(p).locator('[data-cast="108"][data-from="1"]')).toHaveCount(0)
      await expect(map(p).locator('[data-cast="109"][data-from="1"]')).toHaveCount(1)
      await expect(map(p).locator('[data-cast="101"][data-from="50"]')).toHaveCount(1)
      await expect(map(p).locator('[data-cast="1"][data-from="1"]')).toHaveCount(1)
    }
    const held = result.find((s) => s.hand)!
    const fixed = result.find((s) => !s.hand)!
    expect(held.radius).toBe(fixed.radius)
    expect(held.cells!.split(',').every((i) => +i % 17 >= 8)).toBe(true)
    expect(fixed.cells!.split(',').every((i) => +i % 17 <= 8)).toBe(true)
    const token = map(page).locator('[data-token="1"]')
    await token.press('ArrowLeft')
    await expect(map(pub).locator('[data-token="1"]')).toHaveAttribute('data-x', '11')
    const after = await compare(page, pub, 17, 14, 2)
    const raised = after.find((s) => s.hand)!
    expect(raised.y - held.y).toBeCloseTo(-0.275)
    expect(raised.x - held.x).toBeCloseTo(-1)
    await page.getByLabel('Iluminação', { exact: true }).selectOption('off')
    for (const p of [page, pub]) {
      await expect(map(p).locator('.gm-hand-emission,[data-light-icon],.gm-light-falloff')).toHaveCount(0)
      await expect(map(p).locator('[data-emitter="1"]')).toHaveAttribute('data-cells', raised.cells!)
    }
  })
}

test('unlinked and cold lights only brighten the correct painted item', async ({ page }, info) => {
  const { table, board, carrier } = room()
  carrier({ ancestry: 'kobold', gender: 'masculine', left: 'torch', right: 'torch' }, 4, 7, 'west')
  carrier({ ancestry: 'kobold', gender: 'masculine', left: 'torch', right: 'torch' }, 10, 7, 'west')
  // An unlinked light binds to just one matching prop, even with two identical torches.
  table.heroes[0].combat!.heldLights = []
  board.tokens[0].lights = [{ id: 'torch-basic', on: true }]
  board.tokens[1].lights = [
    { id: 'torch-basic', slot: 'left', on: true },
    { id: 'torch-frigidflame', slot: 'right', on: true },
  ]
  table.heroes[1].combat!.heldLights = [
    { id: 'torch-basic', slot: 'left' },
    { id: 'torch-frigidflame', slot: 'right' },
  ]
  const pub = await open(page, table)
  const ids = await compare(page, pub, 15, 15, 3, info)
  expect(ids.every((s) => s.hand)).toBe(true)
  for (const p of [page, pub]) {
    await expect(map(p).locator('[data-light-icon]')).toHaveCount(0)
    await expect(map(p).locator('.gm-hand-emission[data-emission=warm]')).toHaveCount(2)
    await expect(map(p).locator('.gm-hand-emission[data-emission=cold]')).toHaveCount(1)
    const tones = await map(p)
      .locator('.gm-hand-emission')
      .evaluateAll((nodes) =>
        nodes.map((n) => {
          const c = n as HTMLCanvasElement
          const data = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
          let warm = 0
          for (let i = 0; i < data.length; i += 4) warm += data[i] - data[i + 2]
          return Math.sign(warm)
        }),
      )
    expect(tones).toEqual([1, 1, -1])
  }
})

test('equipped lights default on while an explicit off switch survives publication', async ({ page }) => {
  const { table, board, carrier } = room()
  const sprite = { ancestry: 'human', gender: 'feminine', left: 'lantern', right: 'torch' } as const
  carrier(sprite, 4, 6, 'west')
  carrier(sprite, 10, 6, 'east')
  delete board.tokens[0].lights
  board.tokens[1].lights = [{ id: 'torch-basic', slot: 'right', on: false }]
  const pub = await open(page, table)
  const sources = await compare(page, pub, 15, 15, 3)
  expect(sources.map((s) => s.id)).toEqual(['1', '1', '2'])
  for (const p of [page, pub]) {
    await expect(map(p).locator('[data-token="1"] .gm-hand-emission')).toHaveCount(2)
    await expect(map(p).locator('[data-token="2"] .gm-hand-emission')).toHaveCount(1)
    await expect(map(p).locator('[data-light-icon]')).toHaveCount(0)
  }
})
