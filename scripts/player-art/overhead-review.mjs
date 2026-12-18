// Run from the repository root with the web Vite server running.
import { chromium } from 'playwright'
import { join } from 'node:path'
import { root } from './archive.mjs'

const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.route('**/raised-arms', route => route.fulfill({ contentType: 'text/html', body: '<main></main>' }))
  await page.goto((process.env.VITE_URL ?? 'http://localhost:5173') + '/raised-arms')
  const result = await page.evaluate(async ({ domain, stress }) => {
    const { miniature, nativeSize } = await import('/src/art/miniature.ts')
    const { pixels, portraitHeight, headroom } = await import('/src/art/pixels.ts')
    const { collections, randomAppearance, catalog } = await import(domain)
    const stage = document.querySelector('main')
    stage.style = 'background:#b4c3c4;display:grid;grid-template-columns:repeat(6,96px);width:max-content;gap:4px;padding:4px'
    const outfit = { right: 'sword', left: 'shield' }
    let count = 0
    const render = (portrait, lift = true, east = false) => {
      const canvas = document.createElement('canvas')
      canvas.width = nativeSize(portrait, lift)
      canvas.height = portraitHeight
      canvas.style.background = '#a4b3b5'
      const brush = pixels(canvas.getContext('2d'))
      miniature({ ...brush, overhead: lift ? () => {} : undefined }, portrait)
      brush.finish(east)
      return canvas
    }
    const fail = (issue, portrait) => { throw Error(issue + ' ' + JSON.stringify(portrait)) }
    function check(portrait) {
      let layer, grip
      const palms = []
      const brush = {
        rise: headroom,
        layer: name => { layer = name },
        box(x, y) {
          if (layer === 'sleeve') {
            if (x < 0 || x >= 96 || y < -headroom || y >= 96) fail('Clipped arm', portrait)
            palms.push([x, y])
          }
        },
        emitter: () => fail('Light from hidden weapon', portrait),
        overhead: point => { grip = point },
      }
      miniature(brush, portrait)
      for (const sign of [-1, 1]) {
        const x = 48 + grip.x + sign * grip.span / 2
        const y = 92 + grip.y
        if (!palms.some(([i, j]) => Math.abs(i - x) <= 6 && Math.abs(j - y) <= 4)) fail('Grip misses palm', portrait)
      }
      count++
    }
    for (const ancestry of Object.keys(collections)) {
      const actor = Object.freeze({ ancestry, gender: 'masculine', ...outfit })
      const before = render(actor, false)
      const raised = render(actor)
      const lady = { ...actor, gender: 'feminine' }
      stage.append(before, raised, render(actor, true, true), render(lady),
        render({ ...actor, appearance: { outfit: 'heavy-armor' } }),
        render({ ...lady, appearance: { outfit: 'medium-armor' } }, true, true))
      const empty = render({ ancestry, gender: 'masculine' })
      if (empty.toDataURL() !== raised.toDataURL()) fail('Equipment changes the lift', actor)
      if (before.toDataURL() !== render(actor, false).toDataURL()) fail('Equipment lost on release', actor)
      for (const gender of ['masculine', 'feminine']) {
        const id = { ancestry, gender }
        const { options } = catalog(id)
        for (const hair of options.hair)
          for (const outfit of options.outfit)
            for (const beard of options.beard)
              for (const hornShape of options.hornShape ?? [undefined])
                check({ ...id, appearance: { hair, outfit, beard, hornShape }, right: 'torch', both: true })
        if (stress) for (let i = 0; i < 256; i++)
          check({ ...id, ...outfit, appearance: randomAppearance(id, i) })
      }
    }
    return { rows: Object.keys(collections), count }
  }, {
    domain: '/@fs/' + join(root, 'packages/domain/src/appearance.ts').replaceAll('\\', '/'),
    stress: process.argv.includes('--stress'),
  })
  console.log(result)
  await page.locator('main').screenshot({ path: join(root, 'test-results-art/bully/poses.png') })
} finally {
  await browser.close()
}
