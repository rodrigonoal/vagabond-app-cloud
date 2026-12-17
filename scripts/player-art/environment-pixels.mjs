// Run from the repository root with node --import tsx and the art dependencies.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { PNG } from 'pngjs'
import { gmScenery } from '../../packages/domain/src/gm-scenery.ts'
import { naturalFlames } from '../../packages/domain/src/gm-lights.ts'
import { masks, magical, lamps, facades, glazing, maskPixels } from '../../apps/web/src/sheet/gm-emission.ts'
import { surfaces, material, reflective, castsShadow } from '../../apps/web/src/sheet/gm-environment-materials.ts'
const m = JSON.parse(fs.readFileSync('apps/web/public/environment/manifest.json'))
const rows = []
const fixes =
  'breach butte colossus cottage crypt horseLine ironGate monolith ridge tracks trapeze vardo windfall'.split(' ')
const furniture = {
  feast: 'table',
  'feast-end': 'table',
  'bar-end': 'counter',
  'seat-back': 'chair',
  'seat-side': 'chair',
}
const mounted = new Set(['sconce', 'lantern', 'ale-sign'])

for (const [src, { plates }] of Object.entries(m))
  for (const [id, p] of Object.entries(plates)) {
    const { width: w, height: h, data } = PNG.sync.read(fs.readFileSync('apps/web/public/environment/' + id + '.png'))
    const n = w * h,
      solid = (i) => data[4 * i + 3] > 0,
      seen = new Uint8Array(n),
      cc = [],
      holes = []
    let opaque = 0,
      partial = 0,
      ink = 0,
      outline = 0
    for (let i = 0; i < n; i++) {
      const x = i % w,
        y = Math.floor(i / w),
        s = solid(i)
      if (s) {
        opaque++
        if (data[i * 4 + 3] < 255) partial++
        if (
          !x ||
          !y ||
          x === w - 1 ||
          y === h - 1 ||
          !solid(i + 1) ||
          !solid(i - 1) ||
          !solid(i + w) ||
          !solid(i - w)
        ) {
          if (data[i * 4] < 75 && data[i * 4 + 1] < 70) ink++
          outline++
        }
      }
      if (seen[i]) continue
      let queue = [i],
        outside = false
      seen[i] = 1
      for (const a of queue) {
        let u = a % w,
          v = Math.floor(a / w)
        if (u === 0 || v === 0 || u === w - 1 || v === h - 1) outside = true
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            if ((!s && dx && dy) || u + dx < 0 || u + dx >= w || v + dy < 0 || v + dy >= h) continue
            let j = a + dy * w + dx
            if (!seen[j] && solid(j) === s) {
              seen[j] = 1
              queue.push(j)
            }
          }
      }
      if (s || !outside) (s ? cc : holes).push([x, y, queue.length])
    }

    assert.deepEqual([w, h], [p.width, p.height], id)
    assert.equal(partial, 0, id)
    const feathered = src === 'underprints' || ['ruts', 'puddle', 'slush', 'drift', 'setts'].includes(id)
    assert(opaque > 0 && (feathered || opaque === w * h || ink / outline > 0.65), id + ' outline')
    assert.equal(cc.length, { windfall: 4, floes: 11, fallenSail: 2, oldRoots:6, crackedSetts:4, ivyBed:3, trampled:6,
      stoneChips:5, cinders:4, snowSkirt:4, wornBoards:4, seepage:5 }[id] ?? 1, id + ' silhouette')
    assert(
      cc.every((a) => a[2] > 1),
      id + ' isolated pixel',
    )
    const gaps = holes.filter(([, , n]) => n <= 2).length
    assert(gaps <= (id==='ivyBed' ? 6 : 3), id + ' repeated holes')
    const boxes = masks[id] ?? []
    for (const [x0, y0, x1, y1] of boxes) {
      assert(x0 >= 0 && x1 < w && y0 >= 0 && y1 < h, id + ' mask bounds')
      const lit = maskPixels(id, [magical.has(id) ? 'magic' : 'warm'], w, data)
      const off = maskPixels(id, ['closed'], w, data)
      let pixels = 0
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const i = (y * w + x) * 4
          if (lit[i + 3] && lit[i] > off[i]) pixels++
        }
      assert(pixels, id + ' blank aperture')
    }
    const parent = furniture[id] ?? (src === 'aspect' || src === 'orthographic' ? id.replace(/-(end|side|back)$/, '') : id)
    const art = gmScenery[id] ?? gmScenery[parent]
    const contact = src === 'underprints' ? 'wear' : src === 'fractures' ? 'relief face' : art
      ? (art.layer ?? 'base ' + art.anchor.join(',') + ' / ' + art.contact)
      : mounted.has(id)
        ? 'host'
        : src === 'inn' || ['surfaces', 'meadow', 'masonry', 'northgrounds', 'bedrock', 'fieldwork'].includes(src)
          ? 'tile'
          : 'masonry'
    const roles = [reflective(id) ? 'reflective' : 'ordinary']
    if (naturalFlames.has(id)) roles.push(id === 'altar' ? 'source Close' : 'source Near')
    else if (facades[id] || glazing[id] || id === 'beacon') roles.push('architectural')
    else if (magical.has(id)) roles.push('decorative, GM power')
    else if (lamps[id] || id === 'lantern' || id === 'sconce') roles.push('local lamp')
    if (art && castsShadow(art.layer)) roles.push('cast')
    if (contact === 'masonry' || (art && !art.layer)) roles.push('solid test')
    rows.push(
      '| ' +
        [
          id,
          fixes.includes(id) ? 'Minor defect fixed' : 'Approved',
          material.get(id),
          roles.join(', '),
          boxes.map((b) => b.join(',')).join(' / ') || '—',
          contact,
          opaque + ' / ' + cc.length + ' / ' + gaps,
        ].join(' | ') +
        ' |',
    )
  }
assert.equal(rows.length, material.size)
assert.equal(Object.values(surfaces).join(' ').split(' ').length, material.size)
for (const name of material.keys())
  assert(
    rows.some((row) => row.startsWith('| ' + name + ' | ')),
    name,
  )
const output = [
  '# Installed environmental plates',
  '',
  'These decisions follow the [perspective corrections and directional additions](../perspective/catalog.md). The minor defects here were losses of opaque ink in conversion. All other installed pixels were retained.',
  '',
  'Boxes are inclusive native x0,y0,x1,y1 bounds. The keyed flame, pane or crystal within each box supplies the luminous pixels. The center is the visual anchor. The grid origin stays inside the occupied footprint. Local lamps and architectural spill are visual unless given an explicit source. Only active sources affect tactical coverage.',
  '',
  'The base gives the normalized root and nominal contact width in squares. Directional views inherit the parent footprint and use the registered span in gm-furnishing.ts. Cast indicates an eligible upright silhouette. Solid test means that the current wall or closed door state determines occlusion. Doors clear when opened. Ground layers and attached trim inherit support from their tile or host.',
  '',
  'Counts give opaque pixels, eight-connected components and enclosed one- or two-pixel gaps. Reviewed separations include drift ice, torn canvas, fallen branches and the loose chips of ground wear. Compare the inventory after any change.',
  '',
  '| Plate | Review | Surface | Light and shadow | Regions | Support | Counts |',
  '| --- | --- | --- | --- | --- | --- | --- |',
  ...rows.sort(),
  '',
].join('\n')
const report = 'docs/sprite-studies/production/environment/consolidation/plates.md'
if (process.argv.includes('--write')) fs.writeFileSync(report, output)
else assert.equal(fs.readFileSync(report, 'utf8').replaceAll('\r', ''), output, 'Check changed pixels and materials')
console.log(rows.length + ' plates checked, ' + Object.keys(masks).length + ' masked sources')
