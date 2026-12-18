// Point at a local Vite server. Render the actual GM gesture at release time.
import { chromium } from 'playwright'
import { readFileSync, writeFileSync } from 'node:fs'
import { deepStrictEqual, strictEqual } from 'node:assert'

const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
  await page.goto(process.argv[2] || 'http://127.0.0.1:5192/mesa-local/ficha')
  const { ancestries, extensions } = JSON.parse(readFileSync('docs/sprite-studies/production/manifest.json'))
  const available = Object.keys(JSON.parse(readFileSync('apps/web/src/art/atlas/arms.json')))
  deepStrictEqual([...available].sort(), Object.keys({ ...ancestries, ...extensions }).sort())
  const ids = available.filter(id => !process.env.ARM_CASE || id === process.env.ARM_CASE)
  strictEqual(ids.length, process.env.ARM_CASE ? 1 : available.length)
  await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'))
  const names = ['west', 'east']
  const samples = await page.evaluate(async () => {
    const { miniature, nativeSize } = await import('/src/art/miniature.ts')
    const { pixels } = await import('/src/art/pixels.ts')
    // Load the exact module instance used by the live GM, including Vite's
    // reload timestamp. Gesture registration belongs to that module's WeakMap.
    const source = await (await fetch('/src/sheet/gm-gesture.ts')).text()
    const { gestureLayers, registerGesture } = await import(source.match(/from "([^"]+\/gesture\.ts[^"]*)"/)[1])
    const { performGesture } = await import('/src/sheet/gm-gesture.ts')
    const cases = [
      ['swing', 'sword'], ['swing', 'sword', 'left'], ['two', 'axe', 'both'],
      ['block', 'shield', 'left'], ['bash', 'shield'], ['bow', 'bow', 'both'],
      ['bolt', 'crossbow', 'both'], ['bullet', 'gun'], ['cast', 'staff'],
      ['missile', 'focus', 'left'], ['throw', 'knife'], ['card'], ['fist'],
    ]
    const canvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height })
    const grid = document.createElement('div')
    document.documentElement.style.setProperty('--gm-tempo', '1')
    document.body.append(grid)
    window.arms = {
      render(ancestry, east) {
        const row = canvas(cases.length * 120, 240)
        const ctx = row.getContext('2d')
        ctx.imageSmoothingEnabled = false
        ctx.fillStyle = '#dfe3e6'
        ctx.fillRect(0, 0, row.width, row.height)
        const check = (v, label) => { if (!v) throw Error([ancestry, east, label].join(' ')) }
        cases.forEach(([gesture, item, side = 'right'], index) => {
          for (const [j, gender] of ['masculine', 'feminine'].entries()) {
            const hand = side === 'both' ? 'right' : side
            const portrait = { ancestry, gender, [hand]: item, both: side === 'both' }
            if (index === 3) portrait.right = 'sword'
            if (index === 7) portrait.appearance = { outfit: 'medium-armor' }
            if (index === 6) portrait.appearance = { outfit: 'heavy-armor' }
            if (index === 1) portrait.appearance = { outfit: 'light-armor' }
            const sprite = canvas(nativeSize(portrait), 120)
            const marker = document.createElement('div')
            marker.dataset.kind = 'hero'
            sprite.dataset.grounded = 'true'
            sprite.dataset.mirrored = String(east)
            grid.append(marker)
            marker.append(sprite)
            const brush = pixels(sprite.getContext('2d'))
            miniature(brush, portrait)
            brush.finish(east)
            registerGesture(sprite, { portrait, east })
            const g = gestureLayers(sprite, hand, !item)
            const label = [gender, gesture, hand].join(' ')
            check(g && g.item === (item ?? 'fist'), label + ' has no grip')
            const joined = canvas(sprite.width, sprite.height)
            const ink = joined.getContext('2d')
            ink.drawImage(g.base, 0, 0)
            ink.drawImage(g.arm, 0, 0)
            check(joined.toDataURL() === sprite.toDataURL(), label + ' idle does not match')
            const pose = { sprite, marker, box: sprite.getBoundingClientRect() }
            const event = { gesture, hand }
            performGesture(grid, pose, event, gesture === 'block' ? 0 : undefined)
            marker.dataset.col = index
            marker.dataset.row = j
          }
        })
        this.row = row
      },
      finish() {
        const ctx = this.row.getContext('2d')
        for (const marker of grid.children) {
          const base = marker.querySelector('.gm-gesture-body')
          const arm = marker.querySelector('.gm-gesture-arm')
          if (!arm || !base) throw Error('Missing gesture ' + marker.outerHTML.slice(0, 250))
          ctx.save()
          ctx.translate(120 * marker.dataset.col + (120 - arm.width) / 2, 120 * marker.dataset.row)
          ctx.drawImage(base, 0, 0)
          const { a, b, c, d, e, f } = new DOMMatrix(arm.style.transform)
          ctx.transform(a, b, c, d, e, f)
          ctx.drawImage(arm, 0, 0)
          ctx.restore()
        }
        grid.replaceChildren()
        return this.row.toDataURL()
      },
    }
    return cases.length
  })
  for (const name of names) {
    const rows = []
    for (const ancestry of ids) {
      await page.evaluate(([id, east]) => window.arms.render(id, east), [ancestry, name === 'east'])
      await page.clock.runFor(101)
      rows.push(await page.evaluate(() => window.arms.finish()))
      await page.clock.runFor(160)
      console.log(name, ancestry, samples * 2)
    }
    strictEqual(rows.length, ids.length)
    if (process.argv.includes('--record')) {
      const sheet = await page.evaluate(async rows => {
        const out = document.createElement('canvas')
        for (const [i, src] of rows.entries()) {
          const img = new Image()
          img.src = src
          await img.decode()
          if (!i) { out.width = img.width; out.height = rows.length * img.height }
          out.getContext('2d').drawImage(img, 0, i * img.height)
        }
        return out.toDataURL()
      }, rows)
      const path = process.env.ARM_REVIEW || (process.env.ARM_CASE
        ? 'docs/sprite-studies/production/review/' + process.env.ARM_CASE
        : 'docs/sprite-studies/production/review/arms')
      writeFileSync(path + '/action-' + name + '.png',
        Buffer.from(sheet.split(',')[1], 'base64'))
    }
  }
} finally {
  await browser.close()
}
