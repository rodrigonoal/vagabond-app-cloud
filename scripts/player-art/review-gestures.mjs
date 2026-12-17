// Run from the repository root with Node 24 and a running Vite server.
// node scripts/player-art/review-gestures.mjs test-results/gestures [ancestry] [--all]
// Reuse the same output with --pairs to assemble comparisons without Vite.
// The pngjs dependency is installed with npm ci --prefix scripts/player-art.
import { chromium } from 'playwright'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'

const out = process.argv[2] || 'test-results/gestures'
const filter = new RegExp(process.argv[3] || '.')
const all = process.argv.includes('--all')
const checks = process.argv.includes('--check-only')
const ids = Object.keys(JSON.parse(readFileSync('apps/web/src/art/atlas/arms.json'))).filter((id) => filter.test(id))
// Assemble already captured 1:1 gameplay rasters, without scaling or repainting.
// Run a second time with --pairs to archive the side-by-side comparisons.
if (process.argv.includes('--pairs')) {
  const { PNG } = await import('pngjs')
  const dest = process.env.ART_REVIEW || out + '/pairs'
  mkdirSync(dest, { recursive: true })
  const read = (name) => JSON.parse(readFileSync(out + '/' + name + '.json', 'utf8'))
  const cases = read('cases')
  const columns = [
    'fist right - -',
    'swing left axe axe',
    'two both hammer -',
    'two both sword -',
    'bow both bow -',
    'bullet left gun lantern',
  ].map((label) => {
    const index = cases.indexOf(label)
    if (index < 0) throw Error('Missing gesture ' + label)
    return index
  })
  const matrix = read('matrix').filter((row) => ids.includes(row.ancestry))
  if (!matrix.length || matrix.some((row) => row.cases !== cases.length))
    throw Error('Missing or inconsistent gesture matrix')
  const rows = matrix.map(({ ancestry, gender, outfit, facing, airborne, cases, issues }) =>
    [ancestry, gender, outfit, facing, Number(airborne), cases, issues.length].join(',')
  )
  for (const id of ids) {
    for (const flight of id === 'harpy' ? ['', '-flying'] : ['']) {
      const poses = ['west', 'east'].flatMap((facing) =>
        ['feminine', 'masculine'].map((gender) => [id, gender, 'default', facing].join('-') + flight + '-frames.png')
      )
      let pairs
      for (const [row, file] of poses.entries()) {
        const source = PNG.sync.read(readFileSync(out + '/' + file))
        const w = source.width / 12,
          h = source.height / Math.ceil(cases.length / 2)
        pairs ??= new PNG({ width: 2 * columns.length * w, height: poses.length * h })
        for (const [j, i] of columns.entries())
          for (const [k, step] of [0, 2].entries())
            PNG.bitblt(source, pairs, (6 * (i % 2) + step) * w, Math.floor(i / 2) * h, w, h, (2 * j + k) * w, row * h)
      }
      writeFileSync(dest + '/' + id + flight + '.png', PNG.sync.write(pairs))
    }
  }
  writeFileSync(dest + '/matrix.csv', ['ancestry,gender,outfit,facing,airborne,cases,failures', ...rows, ''].join('\n'))
  if (matrix.some((row) => row.issues.length)) throw Error('Review the flagged gestures')
  process.exit(0)
}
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
  const labels = await page.evaluate(async ([pattern, checks]) => {
    const { miniature, nativeSize } = await import('/src/art/miniature.ts')
    const { pixels, portraitHeight, equipmentWidth } = await import('/src/art/pixels.ts')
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
      ['swing', 'sling', 'right'],
      ['throw', 'bottle', 'left'],
      ['breath'],
      ['cast', 'wand', 'right', 'knife'],
      ['missile', 'wand', 'left', 'knife'],
      ['bolt', 'crossbow', 'left', 'knife'],
      ['cast', 'staff', 'both'],
      ['cast', 'instrument', 'left'],
      ['swing', 'knife', 'right', 'torch'],
      ['throw', 'axe', 'right'],
      ['fist', 'fist', 'left', 'shield'],
      ['swing', 'axe', 'left', 'axe'],
      ['swing', 'axe', 'right', 'axe'],
      ['swing', 'hammer', 'left', 'hammer'],
      ['swing', 'hammer', 'right', 'hammer'],
      ['swing', 'spear', 'left', 'hammer'],
      ['swing', 'sword', 'left', 'torch'],
      ['bullet', 'gun', 'left', 'lantern'],
      ['throw', 'spear', 'right', null, 'spent'],
      ['throw', 'axe', 'left', null, 'spent'],
    ].filter((row) => !pattern || new RegExp(pattern).test(row.join(' ')))
    if (!cases.length) throw Error('No matching gesture cases')
    const canvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height })
    const brush = (c) => c.getContext('2d', { willReadFrequently: true })
    const data = (c) => new Uint32Array(brush(c).getImageData(0, 0, c.width, c.height).data.buffer)
    const grid = document.body.appendChild(document.createElement('div'))
    const marker = grid.appendChild(document.createElement('div'))
    marker.dataset.kind = 'hero'
    const labels = cases.map(([action, item, side = 'right', other, spent]) =>
      [action, side, item || '-', other || '-', spent].join(' ').trim()
    )
    // Leave room around the entire moving arm, including the arc beyond
    // the static equipment plate or below the actor's mechanical feet.
    const width = (equipmentWidth || 128) + 32,
      height = portraitHeight + 32
    const faces = new WeakMap()
    const render = (portrait, east) => {
      const sprite = canvas(nativeSize(portrait), portraitHeight)
      sprite.dataset.grounded = 'true'
      sprite.dataset.mirrored = String(east)
      const b = pixels(brush(sprite))
      const light = { litHands: { right: 0, left: 1 }, handLight: { left: 'warm', right: 'warm' } }
      miniature(
        {
          ...b,
          ...light,
          pose({ face }) {
            const x = (n) => (east ? sprite.width - 1 - n - b.inset : n + b.inset)
            faces.set(
              sprite,
              [
                [face.noseX, face.noseY],
                [face.mouthX, face.mouthY],
                [face.eyeX, face.eyeY],
              ].map(([u, v]) => [x(u) + (width - sprite.width) / 2, v + b.rise + 16])
            )
          },
        },
        portrait
      )
      b.finish(east)
      registerGesture(sprite, { portrait, east, ...light })
      return sprite
    }
    const project = (sprite, part, join, armOnly = false) => {
      const frame = canvas(width, height)
      const ctx = brush(frame)
      ctx.imageSmoothingEnabled = false
      ctx.translate((width - sprite.width) / 2, 16)
      if (join) {
        ctx.drawImage(join.base, 0, 0)
        ctx.drawImage(join.arm, (sprite.width - join.arm.width) / 2, 0)
      } else if (!part) ctx.drawImage(sprite, 0, 0)
      else
        for (const plane of marker.querySelectorAll('canvas[class^="gm-gesture-"]')) {
          if (armOnly && !plane.matches('.gm-gesture-arm, .gm-gesture-front')) continue
          ctx.save()
          if (armOnly && plane.matches('.gm-gesture-front')) ctx.globalCompositeOperation = 'destination-out'
          if (plane.style.transform) {
            const { a, b, c, d, e, f } = new DOMMatrix(plane.style.transform)
            ctx.transform(a, b, c, d, e, f)
          }
          ctx.drawImage(plane, (sprite.width - plane.width) / 2, 0)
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
      const result = canvas(columns * width, rows * height)
      const ctx = brush(result)
      ctx.fillStyle = '#dfe3e6'
      ctx.fillRect(0, 0, result.width, result.height)
      return result
    }
    window.review = {
      outfits: (ancestry, gender) => catalog({ ancestry, gender }).options.outfit,
      collect(ancestry, gender, outfit, east, detail, airborne) {
        const issues = []
        const summary = checks ? null : sheet(13, Math.ceil(cases.length / 13))
        const full = detail ? sheet(12, Math.ceil(cases.length / 2)) : null
        const failure = (index, reason) => issues.push([index, reason])
        for (const [i, [gesture, item, side = 'right', other, spent]] of cases.entries()) {
          const hand = side === 'both' ? 'right' : side
          const opposite = hand === 'right' ? 'left' : 'right'
          const identity = { ancestry, gender, airborne, appearance: outfit ? { outfit } : undefined }
          const portrait = {
            ...identity,
            [hand]: spent ? undefined : item || undefined,
            [opposite]: other,
            both: side === 'both',
          }
          const sprite = render(portrait, east)
          marker.replaceChildren(sprite)
          const still = project(sprite)
          const g = gestureLayers(sprite, hand, gesture === 'fist', spent ? item : undefined)
          if (!g || g.item !== (item || 'fist')) failure(i, 'wrong hand or absent grip')
          if (g && !spent && !same(still, project(sprite, false, g))) failure(i, 'split changed idle')
          if (g && spent && g.arm.width < nativeSize({ ...portrait, [hand]: item })) failure(i, 'narrow spent arm')
          if (g && ['bullet', 'bolt', 'bow'].includes(gesture) && (g.tip.x - g.grip.x) * (east ? 1 : -1) <= 0)
            failure(i, 'backwards muzzle')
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
            const flight = spent ? { hand, prop: item, returning: false } : undefined
            performGesture(grid, pose, { gesture, hand, flight }, gesture === 'block' ? 100 : undefined)
          } finally {
            window.setTimeout = timer
          }
          const take = () => project(sprite, marker.dataset.gesture)
          const checkArc = (step) => {
            if (!marker.dataset.gesture) return
            const mask = data(project(sprite, true, null, true))
            for (const [x, y] of faces.get(sprite)) {
              if (mask[y * width + x]) {
                failure(i, step + ' face')
                break
              }
            }
            for (let x = 0; x < width; x++)
              if (mask[x] || mask[mask.length - width + x]) {
                failure(i, step + ' vertical crop')
                break
              }
            for (let y = 0; y < height; y++)
              if (mask[width * y] || mask[width * y + width - 1]) {
                failure(i, step + ' horizontal crop')
                break
              }
          }
          const prepared = detail || marker.dataset.gesture ? take() : null
          const fragmentLimit = Math.max(14, fragments(still))
          checkArc('prep')
          if (prepared && marker.dataset.gesture && fragments(prepared) > fragmentLimit)
            failure(i, 'prep fragment ' + fragments(prepared))
          const advance = (t) => {
            while (tasks.length && tasks[0].time <= t) tasks.shift().fn()
          }
          advance(100)
          const decisive = take()
          checkArc('action')
          if (fragments(decisive) > fragmentLimit) failure(i, 'fragment ' + fragments(decisive))
          if (gesture !== 'breath' && same(still, decisive)) failure(i, 'invisible action')
          if (!Number.isFinite(pose.cast?.x) || !Number.isFinite(pose.cast?.y)) failure(i, 'missing contact')
          advance(155)
          const contact = detail ? take() : null
          advance(259)
          const end = detail ? take() : null
          advance(260)
          if (marker.dataset.gesture || marker.childElementCount !== 1 || !same(still, take()))
            failure(i, 'failed recovery')
          if (summary) brush(summary).drawImage(decisive, (i % 13) * width, Math.floor(i / 13) * height)
          if (full)
            [still, prepared, decisive, contact, end, take()].forEach((frame, k) =>
              brush(full).drawImage(frame, ((i % 2) * 6 + k) * width, Math.floor(i / 2) * height)
            )
        }
        return { summary: summary?.toDataURL(), full: full?.toDataURL(), issues }
      },
    }
    return labels
  }, [process.env.GESTURE_FILTER, checks])
  writeFileSync(out + '/cases.json', JSON.stringify(labels, null, 2))
  for (const ancestry of ids)
    for (const airborne of ancestry === 'harpy' ? [false, true] : [false])
      for (const gender of ['feminine', 'masculine']) {
        const outfits = all ? await page.evaluate(([a, g]) => window.review.outfits(a, g), [ancestry, gender]) : []
        for (const outfit of ['default', ...outfits])
          for (const facing of ['west', 'east']) {
            const key = [ancestry, gender, outfit, facing].join('-') + (airborne ? '-flying' : '')
            const detail = !checks && outfit === 'default'
            const row = await page.evaluate(
              (args) => window.review.collect(...args),
              [ancestry, gender, outfit === 'default' ? null : outfit, facing === 'east', detail, airborne]
            )
            if (row.summary) image(key, row.summary)
            if (row.full) image(key + '-frames', row.full)
            record.push({ ancestry, gender, outfit, facing, airborne, cases: labels.length, issues: row.issues })
            if (row.issues.length) console.warn(key, JSON.stringify(row.issues.slice(0, 6)))
          }
        console.log(ancestry, gender, 2 * (outfits.length + 1) * labels.length)
        writeFileSync(out + '/matrix.json', JSON.stringify(record))
      }
  if (record.some((caseRow) => caseRow.issues.length)) process.exitCode = 1
} finally {
  await browser.close()
}
