import { expect, test } from '@playwright/test'
import {
  gmPresentationChannel,
  initialGmPresentationSettings,
  isPresentationMessage,
  projectGmScene,
} from '@vagabond/domain/gm-presentation'
import { battleFixture } from '../fixtures/gm-battle'

test('a walker crosses a lantern and a moving torch re-lights stationary silhouettes', async ({ page }, info) => {
  test.setTimeout(80000)
  const { encounter, hero } = battleFixture()
  const key = 'f'.repeat(24),
    channel = gmPresentationChannel(key)
  await page.setViewportSize({ width: 1320, height: 760 })
  await page.addInitScript((k) => {
    window.name = 'vagabond-player-view-' + k
  }, key)
  await page.goto('/gm-apresentacao')
  await page.evaluate(() => document.documentElement.style.setProperty('--gm-tempo', '3'))
  encounter.columns = 14
  encounter.rows = 10
  encounter.heroIds = [hero.id]
  hero.combat!.sprite = { ancestry: 'orc', gender: 'feminine', left: 'axe', right: 'axe' }
  encounter.lighting = { profile: 'tavern', level: 'atmospheric', ambient: 'dark' }
  const prop = {
    kind: 'object',
    name: '',
    color: 'ink',
    symbol: 'box',
    publication: { visible: true, showTerrain: true },
  } as const
  encounter.tokens = encounter.tokens.filter((t) => [1, 2, 4, 5].includes(t.id))
  const actor = encounter.tokens[0]
  Object.assign(actor, { x: 2, y: 6, facing: 'east' })
  for (const t of encounter.tokens.slice(1)) {
    Object.assign(t, { x: t.id === 2 ? 3 : t.id === 4 ? 6 : 9, y: 3, publication: { visible: true } })
    if (t.id === 5) Object.assign(t, { width: 2, height: 2 })
  }
  encounter.tokens.push(
    { ...prop, id: 50, x: 5, y: 5, scenery: 'pierLamp', lights: [{ id: 'fixture', on: true, squares: 3 }] },
    { ...prop, id: 51, x: 8, y: 5, scenery: 'barrel' },
    { ...prop, id: 52, x: 11, y: 5, scenery: 'crate' },
    {
      ...prop,
      id: 53,
      x: 10,
      y: 7,
      scenery: 'pierLamp',
      lights: [{ id: 'fixture', on: false, squares: 4, color: '#78bcff' }],
    },
  )
  encounter.relief = [9, 10, 11].flatMap((x) =>
    [7, 8].map((y) => ({ x, y, level: 1, rim: 'climb' as const, material: 'rock' as const, walkable: true })),
  )
  let revision = 0
  const send = async (path?: { x: number; y: number }[]) => {
    const scene = projectGmScene(
      { encounter, heroes: [hero] },
      { ...initialGmPresentationSettings, grid: false, names: false, heroHealth: false, healthBars: false },
      'pt',
    )
    const packet = { type: 'scene', scene, revision: ++revision, ...(path && { travel: [{ id: actor.id, path }] }) }
    expect(isPresentationMessage(packet)).toBe(true)
    await page.evaluate(
      ({ channel, packet }) => {
        const bc = new BroadcastChannel(channel)
        bc.postMessage(packet)
        bc.close()
      },
      { channel, packet },
    )
  }
  const grid = page.locator('.gm-public-map')
  const texture = (id: number) => grid.locator('filter[data-surface-lit="' + id + '"] feImage')
  await expect(async () => {
    await send()
    await expect(texture(51)).toHaveAttribute('href', /^data:image\/png/, { timeout: 550 })
  }).toPass({ timeout: 30000 })
  const snap = async (name: string) => page.screenshot({ path: info.outputPath(name + '.png') })
  await grid.locator('img').evaluateAll((imgs: HTMLImageElement[]) => Promise.all(imgs.map((el) => el.decode())))
  await snap('lantern')
  // Render the actual barrel twice over a known background. Compare the
  // browser's composited pixels, including transparent corners and gaps.
  await grid.locator('[data-token="51"] .gm-prop-art').evaluate((art) => {
    const pair = document.createElement('div')
    pair.id = 'barrel-probe'
    pair.style.cssText = 'position:fixed;left:0;top:0;z-index:9999;background:#ff00ff;display:flex'
    for (const filter of ['none', getComputedStyle(art).filter]) {
      const img = art.cloneNode() as HTMLImageElement
      img.removeAttribute('class')
      img.style.cssText = 'display:block;width:96px;height:96px;image-rendering:pixelated'
      img.style.filter = filter
      pair.append(img)
    }
    document.body.append(pair)
  })
  const pair = page.locator('#barrel-probe')
  const png = await pair.screenshot()
  const check = await pair.evaluate(async (el, encoded) => {
    const image = new Image()
    image.src = 'data:image/png;base64,' + encoded
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(image, 0, 0)
    const { data } = ctx.getImageData(0, 0, image.width, image.height)
    let empty = 0,
      bleed = 0,
      changed = 0
    const gain = [0, 0],
      count = [0, 0]
    const w = canvas.width / 2
    for (let i = 0; i < data.length; i += 4) {
      const x = (i / 4) % canvas.width
      if (x >= w) continue
      const j = i + 4 * w
      const different = [0, 1, 2].some((k) => data[i + k] !== data[j + k])
      if (data[i] === 255 && data[i + 1] === 0 && data[i + 2] === 255) {
        empty++
        if (different) bleed++
      } else if (different) {
        changed++
        if (data[i] > 60) {
          const side = Number(x >= w / 2)
          gain[side] += data[j] / data[i]
          count[side]++
        }
      }
    }
    el.remove()
    return { empty, bleed, changed, left: gain[0] / count[0], right: gain[1] / count[1] }
  }, png.toString('base64'))
  expect(check.empty).toBeGreaterThan(200)
  expect(check.bleed).toBe(0)
  expect(check.changed).toBeGreaterThan(500)
  expect(check.left).toBeGreaterThan(check.right)
  encounter.tokens.find((t) => t.id === 53)!.lights![0].on = true
  await send()
  await page.waitForTimeout(300)
  await snap('overlap')
  for (const torch of [false, true]) {
    const target = torch ? 4 : 1
    if (torch) {
      hero.combat!.sprite = { ancestry: 'orc', gender: 'feminine', right: 'torch', left: 'axe' }
      hero.combat!.heldLights = [{ id: 'torch-basic', slot: 'right' }]
      actor.facing = 'west'
      await send()
      await expect(grid.locator('[data-token="1"] .gm-hand-emission').first()).toBeVisible()
    }
    const before = await texture(target).getAttribute('href')
    const path = Array.from({ length: 10 }, (_, i) => ({ x: torch ? 11 - i : i + 2, y: 6 }))
    actor.x = path.at(-1)!.x
    await send(path)
    const marker = grid.locator('[data-token="1"]')
    await expect
      .poll(() => marker.evaluate((el) => el.getAnimations().some((a) => a.id === 'gm-traversal')))
      .toBe(true)
    // Freeze the real Web Animation at successive points along the path.
    const seek = async (progress: number) => {
      await grid.evaluate((el, p) => {
        for (const travel of el.getAnimations({ subtree: true }).filter((a) => a.id === 'gm-traversal')) {
          travel.pause()
          travel.currentTime = Number(travel.effect!.getTiming().duration) * p
        }
      }, progress)
      await page.waitForTimeout(210)
    }
    await seek(0.08)
    const start = await texture(target).getAttribute('href')
    await seek(torch ? 0.58 : 0.36)
    const middle = await texture(target).getAttribute('href')
    expect(middle).not.toBe(start)
    expect(middle).not.toBe(before)
    await snap(torch ? 'torch-mid' : 'walker-mid')
    await seek(0.96)
    expect(await texture(target).getAttribute('href')).not.toBe(middle)
    await grid.evaluate((el) =>
      el
        .getAnimations({ subtree: true })
        .filter((a) => a.id === 'gm-traversal')
        .forEach((a) => a.finish()),
    )
    await page.waitForTimeout(230)
    await snap(torch ? 'torch-end' : 'walker-end')
  }
})
