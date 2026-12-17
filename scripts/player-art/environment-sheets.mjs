// Contact sheets for the offline paired survey. No change to installed assets.
import { chromium } from 'playwright'
import { mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const out = 'docs/sprite-studies/production/environment/hillclimb'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch()
const page = await browser.newPage()
const dir = 'apps/web/public/environment'
const link = (file) => pathToFileURL(resolve(file)).href
const base = process.argv[2] || 'hill-before'
const compare = process.argv[3]
const root = 'test-results-art/' + base
const files = readdirSync(root)
  .filter((f) => f.endsWith('.json'))
  .sort()
const sheet = async (rows, cols, w, h, file) => {
  await page.setViewportSize({
    width: cols * w,
    height: Math.ceil(rows.length / cols) * h,
  })
  await page.goto(link(dir + '/manifest.json'))
  await page.evaluate(
    async ({ rows, w, h }) => {
      document.body.replaceChildren()
      document.body.style.cssText =
        'display:flex;flex-wrap:wrap;margin:0;background:#292535;color:#f8eaca;font:12px monospace'
      for (const row of rows) {
        const el = document.body.appendChild(document.createElement('section'))
        el.style.cssText = 'width:' + w + 'px;height:' + h + 'px;text-align:center;overflow:hidden'
        const im = el.appendChild(new Image())
        im.src = row.path
        im.style.cssText = 'display:block;object-position:left;object-fit:cover;width:100%;height:' + (h - 18) + 'px'
        await im.decode()
        if (row.plate) {
          im.style.cssText =
            'display:block;margin:auto;object-fit:scale-down;image-rendering:pixelated;width:100%;height:' +
            (h - 18) +
            'px;background:#716674'
        }
        el.appendChild(document.createTextNode(row.id))
      }
    },
    { rows, w, h },
  )
  await page.screenshot({
    path: out + '/' + file,
    ...(file.endsWith('.jpg') ? { quality: 90 } : {}),
  })
}

try {
  if (base === 'hill-final' && !compare) {
    const ids =
      'basalt dripstone fault lode mossSlab overhang rockLip spires talus cutStone cutRock cutEarth cutIce cutSand cutTimber'.split(
        ' ',
      )
    await sheet(
      ids.map((id) => ({ path: link(dir + '/' + id + '.png'), id, plate: true })),
      3,
      300,
      240,
      'additions.png',
    )
    const marks = 'clay crackedSetts heartwood oldRoots oldSetts pasture seepage snowSkirt stoneChips trampled wornBoards cinders ivyBed'
    await sheet(
      marks.split(' ').map((id) => ({ path: link(dir + '/' + id + '.png'), id, plate: true })),
      4,
      200,
      162,
      'wear.png',
    )
  } else if (!compare && process.env.PLATE_SURVEY) {
    const plates = readdirSync(dir)
      .filter((f) => f.endsWith('.png'))
      .sort()
    for (let i = 0; i < plates.length; i += 60)
      await sheet(
        plates.slice(i, i + 60).map((f) => ({
          path: link(dir + '/' + f),
          id: f.slice(0, -4),
          plate: true,
        })),
        8,
        150,
        151,
        'catalog-' + i + '.png',
      )
  }
  const names = files.flatMap((f) =>
    JSON.parse(readFileSync(root + '/' + f))
      .slice(0, 1)
      .map((r) => r.name + '-' + r.seed),
  )
  if (base === 'hill-final' && !compare && process.env.GM_MATRIX) {
    const row = (study, id) => ({ path: link('test-results-art/' + study + '/' + id + '.jpg'), id: id + ' / ' + study })
    const studies = (items, variants) => items.flatMap((name) => variants.map((study) => row(study, name + '-32')))
    await sheet(
      studies(['collapse', 'shoreCut', 'terraces'], ['hill-base', 'hill-cuts', 'hill-final']),
      3,
      540,
      330,
      'relief.jpg',
    )
    await sheet(
      studies(['flooded', 'crossing', 'snowStreet', 'shoals'], ['hill-base', 'hill-final']),
      2,
      640,
      388,
      'contact.jpg',
    )
    await sheet(studies(['torchlight', 'iceCave', 'tavern'], ['hill-base', 'hill-final']), 2, 640, 388, 'light.jpg')
    const names =
      'cave iceCave shoreCut clearing woods crossing snowStreet sailingShip tavern dungeon ruinedKeep shopWorkshop terraces collapse torchlight shoals'.split(
        ' ',
      )
    const cameras = ['50-bare', '65-grid', '100-grid', '175-bare']
    for (let i = 0; i < 16; i += 4) {
      const pairs = names.slice(i, i + 4).map((name, j) => row('hill-final', name + '-' + [32, 49, 106][(i + j) % 3]))
      await sheet(pairs, 1, 1350, 408, 'windows-' + i + '.jpg')
      const phones = names
        .slice(i, i + 4)
        .map((name, j) => row('hill-phone', name + '-' + [32, 49, 106][(i + j) % 3] + '-' + cameras[j]))
      await sheet(phones, 2, 690, 629, 'phone-' + i + '.jpg')
    }
    await sheet(
      names.map((name, i) => row('hill-desktop', name + '-' + [32, 49, 106][i % 3] + '-' + cameras[i % 4])),
      4,
      400,
      249,
      'zoom.jpg',
    )
  }
  const batch = compare ? 8 : 15
  for (let i = 0; i < names.length; i += batch) {
    const rows = names.slice(i, i + batch).flatMap((id) =>
      [base, compare].filter(Boolean).map((study) => ({
        path: link(
          'test-results-art/' +
            (process.env.VERIFIED_BASE && ['hill-before', 'hill-check'].includes(study) ? 'hill-base' : study) +
            '/' +
            id +
            '.jpg',
        ),
        id: id + ' / ' + study,
      })),
    )
    await sheet(
      rows,
      compare ? 4 : 3,
      compare ? 384 : 360,
      compare ? 240 : 226,
      (compare ? 'compare-' + base : base) + '-' + i + '.jpg',
    )
  }
} finally {
  await browser.close()
}
