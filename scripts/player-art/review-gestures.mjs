// Run from the repository root with Node 24 and a running Vite server.
// node scripts/player-art/review-gestures.mjs test-results/gestures [ancestry] [--all]
import { chromium } from 'playwright'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'

const out = process.argv[2] || 'test-results/gestures'
const filter = new RegExp(process.argv[3] || '.')
const all = process.argv.includes('--all')
const ids = Object.keys(JSON.parse(readFileSync('apps/web/src/art/atlas/arms.json'))).filter((id) =>
  filter.test(id)
)
const browser = await chromium.launch()
mkdirSync(out, { recursive: true })
const record = []
const image = (name, src) => writeFileSync(out + '/' + name + '.png', Buffer.from(src.split(',')[1], 'base64'))
try {
  const page = await browser.newPage()
  // Use the real renderer and DOM transforms, without initializing a saved character.
  await page.route('**/gestures-review', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><body style="margin:0">' })
  )
  await page.goto((process.env.STUDY_URL || 'http://127.0.0.1:5192') + '/gestures-review')
  const labels = await page.evaluate(async (pattern) => {
    const { miniature, nativeSize } = await import('/src/art/miniature.ts')
    const { pixels, portraitHeight } = await import('/src/art/pixels.ts')
    const src = await (await fetch('/src/sheet/gm-gesture.ts')).text()
    const { gestureLayers, registerGesture } = await import(src.match(/from "([^"]+\/gesture\.ts[^"]*)"/)[1])
    const { performGesture } = await import('/src/sheet/gm-gesture.ts')
    const path = await (await fetch('/src/art/miniature.ts')).text()
    const { catalog } = await import(path.match(/from "([^"]+\/appearance\.ts[^"]*)"/)[1])
    const cases = [
      ['fist'],
      ['fist', null, 'left'],
      ['fist', 'fist', 'right', 'knife'],
      ['fist', 'fist', 'left', 'torch'],
      ['fist', 'fist', 'right', 'fist'],
      ['fist', 'fist', 'left', 'fist'],
      ['swing', 'knife', 'left', 'torch'],
      ['swing', 'knife', 'right', 'lantern'],
      ['swing', 'sword', 'right', 'shield'],
      ['swing', 'sword', 'left', 'knife'],
      ['swing', 'axe'],
      ['swing', 'hammer', 'left'],
      ['swing', 'club'],
      ['swing', 'spear', 'left'],
      ['two', 'sword', 'both'],
      ['two', 'axe', 'both'],
      ['two', 'hammer', 'both'],
      ['two', 'club', 'both'],
      ['two', 'staff', 'both'],
      ['two', 'spear', 'both'],
      ['block', 'shield', 'right', 'sword'],
      ['block', 'shield', 'left', 'sword'],
      ['bash', 'shield', 'left'],
      ['bash', 'shield', 'both'],
      ['bow', 'bow', 'both'],
      ['bolt', 'crossbow', 'both'],
      ['bullet', 'gun', 'right', 'knife'],
      ['bullet', 'gun', 'left'],
      ['bullet', 'gun', 'both'],
      ['cast', 'staff'],
      ['missile', 'focus', 'left', 'knife'],
      ['cast', 'instrument', 'both'],
      ['cast', 'focus', 'right', 'sword'],
      ['cast', 'staff', 'left'],
      ['throw', 'knife', 'right', 'shield'],
      ['throw', 'spear', 'left'],
      ['card', 'cards', 'left', 'knife'],
      ['card', 'cards', 'right', 'knife'],
      ['cast', 'cards', 'left', 'knife'],
      ['missile', 'cards', 'right', 'knife'],
      ['swing', 'whip'],
      ['swing', 'sling', 'both'],
      ['throw', 'bottle', 'left'],
      ['breath'],
      ['cast', 'wand', 'right', 'knife'],
      ['missile', 'wand', 'left', 'knife'],
      ['cast', 'focus', 'both'],
      ['cast', 'staff', 'both'],
      ['cast', 'instrument', 'left'],
      ['swing', 'knife', 'right', 'torch'],
      ['throw', 'axe', 'right'],
      ['fist', 'fist', 'left', 'shield'],
    ].filter(row => !pattern || new RegExp(pattern).test(row.join(' ')))
    if (!cases.length) throw Error('No matching gesture cases')
    const canvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height })
    const brush = (c) => c.getContext('2d', { willReadFrequently: true })
    const data = (c) => new Uint32Array(brush(c).getImageData(0, 0, c.width, c.height).data.buffer)
    const grid = document.body.appendChild(document.createElement('div'))
    const marker = grid.appendChild(document.createElement('div'))
    marker.dataset.kind = 'hero'
    const labels = cases.map(([action, item, side = 'right', other]) =>
      [action, side, item || '-', other || '-'].join(' ')
    )
    const width = 128
    const render = (portrait, east) => {
      const sprite = canvas(nativeSize(portrait), portraitHeight)
      sprite.dataset.grounded = 'true'
      sprite.dataset.mirrored = String(east)
      const b = pixels(brush(sprite))
      const light = { litHands: { right: 0, left: 1 }, handLight: { left: 'warm', right: 'warm' } }
      miniature({ ...b, ...light }, portrait)
      b.finish(east)
      registerGesture(sprite, { portrait, east, ...light })
      return sprite
    }
    const project = (sprite, part, join) => {
      const frame = canvas(width, portraitHeight)
      const ctx = brush(frame)
      ctx.imageSmoothingEnabled = false
      ctx.translate((width - sprite.width) / 2, 0)
      if (join) {
        ctx.drawImage(join.base, 0, 0)
        ctx.drawImage(join.arm, 0, 0)
      } else if (!part) ctx.drawImage(sprite, 0, 0)
      else
        for (const plane of marker.querySelectorAll('canvas[class^="gm-gesture-"]')) {
          ctx.save()
          if (plane.style.transform) {
            const { a, b, c, d, e, f } = new DOMMatrix(plane.style.transform)
            ctx.transform(a, b, c, d, e, f)
          }
          ctx.drawImage(plane, 0, 0)
          ctx.restore()
        }
      return frame
    }
    const same = (a, b) => {
      const A = data(a),
        B = data(b)
      if (A.length !== B.length) return false
      for (let i = 0; i < A.length; i++) if (A[i] !== B[i]) return false
      return true
    }
    // A disconnected weapon, glove or sleeve forms a second body of ink.
    const fragments = (c) => {
      const pixel = data(c),
        stack = new Uint32Array(pixel.length)
      const regions = []
      const steps = [-1, 1, -c.width, c.width, 1 - c.width, -1 - c.width, 1 + c.width, -1 + c.width]
      for (let i = 0; i < pixel.length; i++)
        if (pixel[i]) {
          let count = 0,
            length = 1
          stack[0] = i
          pixel[i] = 0
          while (length) {
            const p = stack[--length]
            count++
            for (let j = 0; j < 8; j++) {
              const k = p + steps[j]
              if (pixel[k]) {
                stack[length++] = k
                pixel[k] = 0
              }
            }
          }
          if (count > 7) regions.push(count)
        }
      return regions.sort((a, b) => b - a)[1] || 0
    }
    const sheet = (columns, rows) => {
      const result = canvas(columns * width, rows * portraitHeight)
      const ctx = brush(result)
      ctx.fillStyle = '#dfe3e6'
      ctx.fillRect(0, 0, result.width, result.height)
      return result
    }
    window.review = {
      outfits: (ancestry, gender) => catalog({ ancestry, gender }).options.outfit,
      collect(ancestry, gender, outfit, east, detail) {
        const issues = []
        const summary = sheet(13, Math.ceil(cases.length / 13))
        const full = detail ? sheet(12, Math.ceil(cases.length / 2)) : null
        const failure = (index, reason) => issues.push([index, reason])
        for (const [i, [gesture, item, side = 'right', other]] of cases.entries()) {
          const hand = side === 'both' ? 'right' : side
          const opposite = hand === 'right' ? 'left' : 'right'
          const identity = { ancestry, gender, appearance: outfit ? { outfit } : undefined }
          const portrait = { ...identity, [hand]: item || undefined, [opposite]: other, both: side === 'both' }
          const sprite = render(portrait, east)
          marker.replaceChildren(sprite)
          const still = project(sprite)
          const g = gestureLayers(sprite, hand, gesture === 'fist')
          if (!g || g.item !== (item || 'fist')) failure(i, 'wrong hand or absent grip')
          if (g && !same(still, project(sprite, false, g))) failure(i, 'split changed idle')
          if (
            gesture === 'fist' &&
            item &&
            !same(sprite, render({ ...identity, [opposite]: other === 'fist' ? undefined : other }, east))
          )
            failure(i, 'brawl changed idle')
          const pose = { sprite, marker, box: sprite.getBoundingClientRect() }
          // Inspect the actual discrete steps at the exact times scheduled by performGesture.
          const tasks = []
          const timer = window.setTimeout
          try {
            window.setTimeout = (fn, time) => {
              tasks.push({ fn, time })
              return 0
            }
            performGesture(grid, pose, { gesture, hand }, gesture === 'block' ? 100 : undefined)
          } finally {
            window.setTimeout = timer
          }
          const take = () => project(sprite, marker.dataset.gesture)
          const prepared = detail || marker.dataset.gesture ? take() : null
          if (prepared && marker.dataset.gesture && fragments(prepared) > Math.max(14, fragments(still)))
            failure(i, 'prep fragment ' + fragments(prepared))
          const advance = (t) => {
            while (tasks.length && tasks[0].time <= t) tasks.shift().fn()
          }
          advance(100)
          const decisive = take()
          if (fragments(decisive) > Math.max(14, fragments(still))) failure(i, 'fragment ' + fragments(decisive))
          if (gesture !== 'breath' && same(still, decisive)) failure(i, 'invisible action')
          if (!Number.isFinite(pose.cast?.x) || !Number.isFinite(pose.cast?.y)) failure(i, 'missing contact')
          advance(155)
          const contact = detail ? take() : null
          advance(259)
          const end = detail ? take() : null
          advance(260)
          if (marker.dataset.gesture || marker.childElementCount !== 1 || !same(still, take()))
            failure(i, 'failed recovery')
          brush(summary).drawImage(decisive, (i % 13) * width, Math.floor(i / 13) * portraitHeight)
          if (full)
            [still, prepared, decisive, contact, end, take()].forEach((frame, k) =>
              brush(full).drawImage(frame, ((i % 2) * 6 + k) * width, Math.floor(i / 2) * portraitHeight)
            )
        }
        return { summary: summary.toDataURL(), full: full?.toDataURL(), issues }
      },
    }
    return labels
  }, process.env.GESTURE_FILTER)
  writeFileSync(out + '/cases.json', JSON.stringify(labels, null, 2))
  for (const ancestry of ids)
    for (const gender of ['feminine', 'masculine']) {
      const outfits = all ? await page.evaluate(([a, g]) => window.review.outfits(a, g), [ancestry, gender]) : []
      for (const outfit of ['default', ...outfits])
        for (const facing of ['west', 'east']) {
          const key = [ancestry, gender, outfit, facing].join('-')
          const detail = outfit === 'default'
          const row = await page.evaluate(
            (args) => window.review.collect(...args),
            [ancestry, gender, detail ? null : outfit, facing === 'east', detail]
          )
          image(key, row.summary)
          if (row.full) image(key + '-frames', row.full)
          record.push({ ancestry, gender, outfit, facing, cases: labels.length, issues: row.issues })
          if (row.issues.length) console.warn(key, JSON.stringify(row.issues.slice(0, 6)))
        }
      console.log(ancestry, gender, 2 * (outfits.length + 1) * labels.length)
      writeFileSync(out + '/matrix.json', JSON.stringify(record))
    }
  if (record.some((caseRow) => caseRow.issues.length)) process.exitCode = 1
} finally {
  await browser.close()
}
