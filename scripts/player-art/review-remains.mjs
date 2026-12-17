// Start the normal web dev server (REVIEW_URL). Capture the real public map,
// including the original footprint, floor projection, light and canvas scaling.
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { remainsByProfile } from '../../packages/domain/src/gm-remains.ts'
import { gmCreatureFootprint } from '../../packages/domain/src/gm-size.ts'
import { initialGmTable } from '../../packages/domain/src/gm-table.ts'
import { projectGmScene, initialGmPresentationSettings } from '../../packages/domain/src/gm-presentation.ts'
import { gmReferenceProfileById } from '../../packages/rulebook/src/gm-reference-profiles.ts'
import { gmEncounterCreatureById, creatureVariants } from '../../packages/rulebook/src/gm-creatures.ts'

const folder = process.argv[2] ?? 'test-results/remains'
mkdirSync(folder, { recursive: true })
const old = (file) => execFileSync('git', ['show', '3244d4d1:' + file], { maxBuffer: 2e6 })
const atlas = 'data:image/png;base64,' + old('apps/web/src/assets/remains.png').toString('base64')
const source = old('packages/domain/src/gm-remains.ts').toString()
const plates = source.split('remainsPlates = [')[1].split(']')[0].match(/\w+/g)
const previous = new Map()
for (const match of source.matchAll(/^  (\w+): '([^']+)'/gm))
  for (const id of match[2].split(' ')) previous.set(id, match[1])
const items = [...gmReferenceProfileById.keys()].flatMap((profileId) => {
  const profile = gmEncounterCreatureById.get(profileId)
  const plate = remainsByProfile.get(profileId)
  if (!plate || !profile || !previous.has(profileId)) throw Error('Missing ' + profileId)
  return creatureVariants(profile).map(({ size }, variant) => {
    const geometry = gmCreatureFootprint({ profileId, variant }) ?? { width: 1, height: 1 }
    return {
      profileId,
      variant,
      plate,
      size,
      geometry,
      old: previous.get(profileId),
      name: profile.name,
      id: profileId + (variant ? '/' + variant : ''),
    }
  })
})
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1350 } })
  page.on('pageerror', console.error)
  await page.goto(process.env.REVIEW_URL ?? 'http://127.0.0.1:4818/')
  await page.evaluate(async (items) => {
    const query = (await (await fetch('/src/main.tsx')).text()).match(/react-dom_client.js(\?v=\w+)/)[1]
    const [
      { default: React },
      {
        default: { createRoot },
      },
      { default: CreatureSprite },
      { GmRemains },
      { PublicMap },
    ] = await Promise.all(
      [
        '/node_modules/.vite/deps/react.js' + query,
        '/node_modules/.vite/deps/react-dom_client.js' + query,
        '/src/art/CreatureSprite.tsx',
        '/src/sheet/GmRemains.tsx',
        '/src/sheet/GmPresentation.tsx',
      ].map((s) => import(s)),
    )
    const root = document.createElement('div')
    root.hidden = true
    const map = document.createElement('main')
    map.className = 'gm-presentation'
    map.style.cssText = 'position:fixed;inset:0;display:grid;grid-template-rows:1fr;z-index:9999'
    document.body.append(root, map)
    const h = React.createElement
    const board = createRoot(map)
    window.showScene = (scene) =>
      board.render(h(PublicMap, { scene, zoom: 1, centerRequest: 0, key: scene.tokens[0].id }))
    createRoot(root).render(
      items.map(({ id, profileId, variant, plate }) =>
        h(
          'div',
          { key: id, 'data-pair': id },
          h(CreatureSprite, { id: profileId, variant, east: false }),
          h(GmRemains, { plate }),
        ),
      ),
    )
  }, items)
  await page.waitForFunction(
    (count) => document.querySelectorAll('[data-pair] canvas[data-art]:not([data-art=fallback])').length === count,
    items.length,
  )
  const images = await page.evaluate(() =>
    [...document.querySelectorAll('[data-pair]')].map((e) => {
      const [living, fallen] = e.querySelectorAll('canvas')
      return { art: living.dataset.art, living: living.toDataURL(), fallen: fallen.toDataURL() }
    }),
  )
  for (const [i, item] of items.entries()) Object.assign(item, images[i])
  const encounter = initialGmTable().sessions[0].encounters[0]
  Object.assign(encounter, {
    columns: 23,
    rows: 23,
    surface: 'stone',
    gridStyle: { color: '#b78452', opacity: 0.45, visible: true },
  })
  for (let i = 0; i < items.length;) {
    const batch = []
    encounter.tokens = []
    encounter.enemies = []
    let x = 1,
      y = 1,
      height = 0
    for (; i < items.length; i++) {
      const item = items[i]
      const { profileId, variant, name, geometry } = item
      if (x + geometry.width >= encounter.columns) {
        x = 1
        y += height + 1
        height = 0
      }
      if (y + geometry.height >= encounter.rows) break
      const id = i + 1
      encounter.tokens.push({ id, x, y, name, enemyId: id, kind: 'enemy', symbol: 'skull', color: 'red', ...geometry })
      encounter.enemies.push({ id, name, profileId, variant, hp: 0, conditions: [], remains: 'natural' })
      batch.push(item)
      height = Math.max(height, geometry.height)
      x += geometry.width + 1
    }
    if (!batch.length) throw Error('oversize')
    const scene = projectGmScene({ encounter, heroes: [] }, { ...initialGmPresentationSettings, names: false }, 'pt')
    if (scene.tokens.some((v, i) => v.remains !== batch[i].plate) || scene.tokens.length !== batch.length)
      throw Error('projection')
    await page.evaluate((scene) => window.showScene(scene), scene)
    await page.waitForFunction(
      ({ id, n }) =>
        document.querySelector('.gm-public-map [data-token="' + id + '"]') &&
        document.querySelectorAll('.gm-public-map canvas[data-remains]').length === n,
      { id: scene.tokens[0].id, n: batch.length },
    )
    await page.waitForTimeout(500)
    const shot = 'data:image/png;base64,' + (await page.screenshot()).toString('base64')
    const cells = await page.evaluate(async (shot) => {
      const img = new Image()
      img.src = shot
      await img.decode()
      return [...document.querySelectorAll('.gm-public-map canvas[data-remains]')].map((el) => {
        const rect = el.closest('[data-token]').getBoundingClientRect()
        const box = el.getBoundingClientRect()
        if (!box.width || box.right > img.width || box.bottom > img.height || box.left < 0 || box.top < 0)
          throw Error('clipped ' + el.dataset.remains)
        const canvas = document.createElement('canvas'),
          ctx = canvas.getContext('2d')
        canvas.width = 100
        canvas.height = 80
        const scale = Math.min(1.3, 90 / rect.width, 72 / rect.height, 90 / box.width, 75 / box.height)
        ctx.imageSmoothingEnabled = false
        ctx.drawImage(
          img,
          50 - (rect.x + rect.width / 2) * scale,
          40 - (rect.y + rect.height / 2) * scale,
          img.width * scale,
          img.height * scale,
        )
        return canvas.toDataURL()
      })
    }, shot)
    batch.forEach((v, j) => (v.cell = cells[j]))
    console.log('Diorama', i)
  }
  writeFileSync(
    folder + '/list.json',
    JSON.stringify(
      items.map(({ living, fallen, cell, ...rest }) => rest),
      null,
      2,
    ),
  )
  for (let i = 0; i < items.length; i += 40) {
    const data = await page.evaluate(
      async ({ batch, atlas, plates }) => {
        const c = document.createElement('canvas'),
          ctx = c.getContext('2d')
        const decode = async (url) => {
          const img = new Image()
          img.src = url
          await img.decode()
          return img
        }
        const previous = await decode(atlas)
        c.width = 1560
        c.height = Math.ceil(batch.length / 4) * 112 + 32
        ctx.fillStyle = '#242937'
        ctx.fillRect(0, 0, c.width, c.height)
        ctx.fillStyle = 'white'
        ctx.font = 'bold 12px Arial'
        ctx.imageSmoothingEnabled = false
        for (let j = 0; j < 4; j++)
          ['Living', 'Before', 'Current', 'Diorama'].forEach((label, k) =>
            ctx.fillText(label, j * 390 + 24 + k * 96, 21),
          )
        for (const [j, item] of batch.entries()) {
          const x = (j % 4) * 390,
            y = 32 + Math.floor(j / 4) * 112
          ctx.fillStyle = '#d5cec2'
          ctx.fillRect(x, y, 389, 111)
          ctx.fillStyle = '#18132b'
          ctx.font = 'bold 12px Arial'
          ctx.fillText(item.name + '  ·  ' + item.id, x + 6, y + 100, 316)
          ctx.fillText(item.geometry.width + '×' + item.geometry.height, x + 343, y + 100)
          const living = await decode(item.living)
          const scale = Math.min(95 / living.width, 80 / living.height)
          ctx.drawImage(
            living,
            x + 48 - (living.width * scale) / 2,
            y + 81 - living.height * scale,
            living.width * scale,
            living.height * scale,
          )
          ctx.drawImage(previous, 0, plates.indexOf(item.old) * 48, 80, 48, x + 98, y + 19, 94, 56)
          ctx.drawImage(await decode(item.fallen), x + 193, y + 19, 94, 56)
          ctx.drawImage(await decode(item.cell), x + 288, y + 2)
        }
        return c.toDataURL()
      },
      { batch: items.slice(i, i + 40), atlas, plates },
    )
    writeFileSync(folder + '/review-' + i + '.png', Buffer.from(data.split(',')[1], 'base64'))
  }
} finally {
  await browser.close()
}
