// Compare the same portrait on every garment. All measurements use the
// native 96 px frame. Keep the 24 px headroom outside the y coordinates.
import { readFileSync as read, writeFileSync as write, mkdirSync, existsSync } from 'node:fs'
import { api, renderFrame, out, sheet } from '../sprite-render.mjs'
import { ancestryIds, sha } from './archive.mjs'
import { strict as assert } from 'node:assert'
const withCampaign = process.argv.includes('--laurewind')
const folder = 'docs/sprite-studies/production/proportions/'
const controls = existsSync(folder + 'controls.json') ? JSON.parse(read(folder + 'controls.json')) : {}
const subjects = process.argv.slice(2).filter((s) => !s.startsWith('--'))
const check = process.argv.includes('--check')
const median = (a) => a.sort((a, b) => a - b)[Math.floor(a.length / 2)]
const span = (xs) => (xs.length ? [Math.min(...xs), Math.max(...xs)] : null)
const width = (xs) => (xs.length ? Math.max(...xs) - Math.min(...xs) + 1 : 0)
const ranges = (pixels) => {
  const list = [...new Set(pixels)].sort((a, b) => a - b),
    groups = []
  for (const x of list) {
    const group = groups.at(-1)
    if (!group || group[1] + 1 < x) groups.push([x, x])
    else group[1] = x
  }
  return groups
}
function capture(p) {
  let pose, layer, key
  const body = [],
    front = [],
    skull = [],
    overflow = []
  const stride = api.nativeSize(p)
  const inset = (stride - 96) / 2
  const grid = renderFrame(p, false, {
    pose(v) {
      pose = v
    },
    layer(v) {
      layer = v
    },
    index(v) {
      key = v
    },
    pixel(x, y) {
      if (x < 1 - inset || x > 94 + inset || y < 1 - api.headroom) overflow.push([x, y, key])
      if (layer === 'body') body.push([x, y, key])
      if (layer !== 'head') return
      if (body.length) front.push([x, y, key])
      if (key >= 55 && key <= 57) skull.push([x, y])
    },
  })
  const { near: l, far: r, face: f, anatomy: a, neck, foot } = pose
  const [, ny] = neck
  const hand = (h) => [h.x, h.y]
  const arm = (h) => Number(Math.hypot(h.x - h.sx, h.y - h.sy).toFixed(1))
  // Tucked feet hang above the standing registration line.
  const toes = p.ancestry === 'harpy' && !p.left && !p.right ? foot - 9 : foot
  const sole = body.filter(([, y]) => y >= toes - 3).map(([x]) => x)
  const base = body.filter(([, y]) => y >= toes - 6).map(([x]) => x)
  const opaque = new Set(body.map(([x, y]) => y * stride + x))
  const onBody = front.filter(([x, y, k]) => opaque.has(y * stride + x) && k >= 58 && k <= 61)
  const chin = skull.length ? Math.max(...skull.map(([, y]) => y)) : null
  const jaw = span(skull.filter(([, y]) => y >= chin - 3).map(([x]) => x))
  const shoulder = (y) => width(body.filter(([x, t, k]) => t === y && !(k >= 62 && k <= 72)).map(([x]) => x))
  const chest = [a.shoulderY - 1, a.shoulderY, a.shoulderY + 1].map(shoulder)
  const locks = onBody.filter(([, y]) => y > ny + 5)
  return {
    grid,
    stats: {
      outfit: p.appearance.outfit,
      neck,
      shoulderY: a.shoulderY,
      shoulderSpan: r.sx - l.sx,
      clothedSpan: median(chest),
      wrists: [hand(l), hand(r)],
      armReach: [arm(l), arm(r)],
      foot,
      soles: ranges(sole),
      stance: width(base),
      shoulders: [
        [l.sx, l.sy],
        [r.sx, r.sy],
      ],
      headHeight: a.skullHeight,
      height: foot - ny,
      ratio: Number((a.skullHeight / (foot - ny)).toFixed(2)),
      outline: span(body.map(([x]) => x)),
      visibleJaw: jaw,
      lowestSkin: chin,
      iris: [f.eyeX, f.eyeY],
      mouth: [f.mouthX, f.mouthY],
      locksOnTorso: locks.length,
      deepestLock: locks.length ? Math.max(...locks.map(([, y]) => y)) - ny : 0,
      edgeInk: overflow.filter(([, , k]) => k === 0).length,
      edgeFill: overflow.filter(([, , k]) => k !== 0).length,
      digest: sha(Buffer.from(grid.buffer)).slice(0, 20),
    },
  }
}
for (const ancestry of subjects.length ? subjects : ancestryIds) {
  assert.ok(ancestryIds.includes(ancestry))
  const width = api.nativeSize({ ancestry })
  const rows = [],
    cuts = [],
    records = {}
  for (const gender of ['masculine', 'feminine']) {
    const b = { ancestry, gender }
    const { defaults, options: o, additions } = api.catalog(b)
    const control = controls[ancestry]?.[gender]
    if (check) assert.ok(control?.note && o.outfit.includes(control.outfit) && control.waist)
    const base = api.normalizeAppearance(b, {
      ...defaults,
      beard: 'none',
      detail: 'plain',
      hair: control?.hair ?? defaults.hair,
    })
    const slots = o.outfit.filter((v) => (withCampaign || v !== 'laurewind') && !api.armorStyles.includes(v)).concat(api.armorStyles)
    const look = (hair, outfit, patch = {}) => ({ ...b, appearance: { ...base, hair, outfit, ...patch } })
    const figures = slots.map((t) => capture(look(base.hair, t)))
    const bodies = figures.map((r) => r.stats)
    rows.push(
      figures.map((r) => r.grid),
      slots.map((t) => renderFrame({ ...look(base.hair, t), right: 'bow', both: true }, true, undefined, width))
    )
    const checks = []
    for (const hornShape of o.hornShape ?? [undefined])
      for (const hair of o.hair) {
        const samples = slots.map((t) => capture(look(hair, t, { hornShape })))
        cuts.push(samples.map((t) => t.grid))
        const q = samples.map((t) => t.stats)
        const offsets = (fn) => span(q.map(fn))
        const offset = offsets((t) =>
          t.visibleJaw ? Math.round((t.visibleJaw[0] + t.visibleJaw[1]) / 2) - t.neck[0] : 0
        )
        checks.push({
          hair,
          hornShape,
          offset,
          drop: offsets((t) => (t.lowestSkin ?? t.neck[1]) - t.neck[1]),
          eyeX: offsets((t) => t.iris[0] - t.neck[0]),
          eyeY: offsets((t) => t.iris[1] - t.neck[1]),
          locks: offsets((t) => t.deepestLock),
          edgeFill: Math.max(...q.map((t) => t.edgeFill)),
          edgeInk: Math.max(...q.map((t) => t.edgeInk)),
        })
      }
    const benchmark = bodies.find((q) => q.outfit === (control?.outfit ?? additions[2]))
    const waist = control?.waist,
      hip = control?.hip
    if (check) {
      assert.equal(control.hair, base.hair)
      assert.ok(waist > benchmark.neck[1] && hip >= waist && hip < benchmark.foot)
      for (const row of checks) assert.equal(row.edgeFill, 0, ancestry + ' ' + row.hair)
    }
    const measures = control
      ? { waist, hip, torso: waist - benchmark.neck[1], leg: benchmark.foot - hip - (ancestry === 'harpy' ? 9 : 0) }
      : {}
    records[gender] = { base, benchmark: { ...benchmark, ...measures }, bodies, checks }
    if (!check)
      console.log(
        ancestry,
        gender[0],
        base.hair,
        bodies
          .map(
            (q) =>
              q.outfit + ' ' + q.shoulderSpan + '/' + q.stance + '/' + q.wrists[0][1] + '-' + q.wrists[1][1]
          )
          .join(' | ')
      )
  }
  const pad = (items) => {
    const n = Math.max(...items.map((r) => r.length))
    for (const row of items) while (row.length < n) row.push(new Uint32Array(width * api.portraitHeight))
    return items
  }
  const file = out + '/' + ancestry + '/'
  mkdirSync(file, { recursive: true })
  sheet(ancestry + '/bodies', pad(rows), 2, width)
  sheet(ancestry + '/joins', pad(cuts), 1, width)
  const tests = {
    ...records,
    images: Object.fromEntries(['bodies', 'joins'].map((n) => [n, sha(read(file + n + '.png'))])),
  }
  if (check)
    assert.deepEqual(JSON.parse(JSON.stringify(tests)), JSON.parse(read((withCampaign ? 'docs/sprite-studies/production/laurewind/' : folder) + ancestry + '/survey.json')))
  write(file + 'survey.json', JSON.stringify(tests, null, 2) + '\n')
}
