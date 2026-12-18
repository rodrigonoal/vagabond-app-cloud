// Run from the repository root with Node 24. All positions are in the
// unpadded 96 x 96 body frame, positive to the right and down.
import { readFileSync as read, writeFileSync as write } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { extract } from '../../../../../../scripts/player-art/index-atlas.mjs'
import { check } from '../../../../../../scripts/player-art/indices.mjs'

const source = read(new URL('master.png', import.meta.url))
const atlas = 'apps/web/src/art/atlas/'
assert.equal(createHash('sha256').update(source).digest('hex'),
  '037607b7e5c87f658c0d6574900bce134650f86650f89d930c02d89c0169806e')
const look = { ancestry: 'orc', gender: 'feminine', appearance: {
  skin: 'stone', hair: 'crest', dye: 'copper', eyes: 'umber', detail: 'plain',
  beard: 'none', outfit: 'vest', fabric: 'walnut', trimColor: 'coal',
} }
function material(_slot, _x, _y, r, g, b) {
  if (g < 52 && r < 58) return '0'
  if (r > 200 && r > g * 1.08 && b < 125) return g > 202 ? 'F' : 'E'
  if (g > b * 1.43 && g > r * .93) return g > 203 ? 'v' : g > 161 ? 'u' : 't'
  if (b > r * 1.32 && g > r * 1.3) return g >= 112 ? 'r' : g > 86 ? 'q' : 'o'
  if (r > 146) return g > 232 ? 'K' : g > 196 ? 'G' : 'J'
  if (r > 75 && r > g * 1.08) return r > 115 ? '5' : 'f'
  return '0'
}
const slots = [
// pose, upper-left source crop, center of belt, grip anchor L, grip anchor R
  ['relax',   [56,127],   [220,309],  [98,327],  [344,326]],
  ['single',  [493,127],  [664,309],  [537,221], [789,325]],
  ['dual',    [933,127],  [1108,309], [978,232], [1233,229]],
  ['both',    [1377,126], [1552,309], [1427,221],[1555,305]],
  ['strike',  [19,573],   [284,753],  [70,644],  [376,743]],
  ['cast',    [463,501],  [688,753],  [542,576], [804,759]],
  ['brace',   [966,573],  [1103,753], [1110,668],[1223,755]],
  ['offhand', [1357,559], [1542,753], [1411,764],[1698,612]],
]
const scale = 0.18
const parts = extract(source, { columns: 4, rows: 2, material, ratio: () => scale })
check(parts)
// Vest at female slot 5. Preserve every pixel of the planted kilt and boots.
// The top four rows of the kilt share a scanline with the original lowered wrists.
const original = read(atlas + 'orc.txt','utf8').replaceAll('\r','').split('\n\n')[13]
assert.equal(createHash('sha256').update(original).digest('hex'),
  '8eb7b51312e67a5728a49746b21cb6a226867c8c5351222f591ed970290c2f15')
const legs = original.split('\n').slice(24).map((row, i) => {
    const span = [[17,50], [16,51], [15,53], [13,54]][i]
    return span ? '.'.repeat(span[0]) + row.slice(span[0], span[1]+1).padEnd(69-span[0], '.') : row
  })
check([legs.join('\n')])
// Horizontal limits for painted foreground material. These masks retain
// only authored pixels. front is in front of hair, fingers in front of gear.
// Ranges use the same absolute origin as the grip centers.
const forward = {
  relax: [[52,62,18,33], [37,45,57,73],[46,61,56,76]],
  single: [[42,44,13,28],[45,51,13,31],[52,62,13,35],[37,45,57,73],[46,61,56,76]],
  dual: [[42,44,13,27],[45,51,13,31],[52,61,13,34],[43,45,63,76],[46,61,58,77]],
  both: [[42,44,13,29],[45,52,13,32],[53,60,13,35],[37,45,57,74],[46,52,55,72],[53,55,52,71],[56,61,48,70]],
  strike: [[38,52,-2,26],[53,54,-2,32],[41,52,60,74],[53,61,57,72]],
  cast: [[21,36,5,33],[37,39,5,26],[40,49,12,29],[50,53,14,28],[38,44,58,74],[45,61,56,75]],
  brace: [[43,47,38,53],[48,61,21,54],[38,45,57,74],[46,61,56,76]],
  offhand: [[51,61,13,33],[31,40,65,84],[41,43,63,84],[44,56,60,84]],
}
const overgrip = {
  relax: [[63,74,16,31],[64,75,60,75]],
  single: [[42,51,14,31],[52,57,14,27],[63,74,61,75]],
  dual: [[43,51,14,31],[52,58,14,27],[44,53,59,76],[54,59,62,74]],
  both: [[42,49,13,31],[50,53,14,29],[54,57,15,26],[57,60,40,50],[61,70,37,54],[71,72,41,50]],
  strike: [[38,53,-2,15],[59,70,55,69]],
  cast: [[22,36,5,33],[37,40,5,26],[60,74,59,74]],
  brace: [[43,57,40,53],[61,74,58,74]],
  offhand: [[61,74,15,31],[31,43,66,85],[44,48,70,84]],
}
function runs(rows, x, y, bounds) {
  const result = []
  for (const [top,bottom,l,r] of bounds) for (let j=top;j<=bottom;j++) {
    let start
    for (let i=l;i<=r+1;i++) {
      const covered = i<=r && rows[j-y]?.[i-x] && rows[j-y][i-x] !== '.'
      if (covered) start ??= i
      else if (start !== undefined) { result.push([j,start,i-1]); start = undefined }
    }
  }
  return result
}
function assemble([pose, sourceTop, buckle, left, right], slot) {
  const tile = parts[slot].split('\n')
  const local = pair => pair.map((p, i) => Math.round((p - sourceTop[i]) * scale))
  const [bx, by] = local(buckle), ox = 46 - bx, y = 66 - by
  const x = Math.min(ox, 13)
  const rows = Array.from({length: 91-y}, () => Array(Math.max(ox+tile[0].length,82)-x).fill('.'))
  function lay(plate, l, top) {
    plate.forEach((row, v) => [...row].forEach((value, u) => {
      if (value !== '.') rows[top+v-y][l+u-x] = value
    }))
  }
  lay(legs, 13, 68)
  lay(tile, ox, y)
  const at = point => {
    const [u,v] = local(point)
    return [ox+u, y+v]
  }
  const near = at(left), far = at(right)
  // Follow the inside edges of each thumb on the diagonal grip.
  if (pose === 'both') { near[0]++; near[1]++; far[0]-- }
  // Work around the exposed skin and jaw where the mane curves behind
  // the shoulder. The forearm in the defensive brace passes in front.
  const front = runs(rows, x, y, forward[pose]).map(([j,l,r]) => {
    if (l < 55 || pose === 'dual' || pose === 'offhand') return [j,l,r]
    const lock = j < 43 ? 63 : j < 48 ? 106-j : 55
    return [j,Math.max(l,lock),r]
  }).filter(([,l,r]) => l <= r)
  const fingers = runs(rows, x, y, overgrip[pose])
  const frame = { x, y, near, far, front, fingers, rows: rows.map(row => row.join('')) }
  check([frame.rows.join('\n')])
  for (const [gx,gy] of [near, far]) {
    assert.ok(fingers.some(([j,l,r]) => j === gy && l <= gx && gx <= r), pose)
    assert.notEqual(frame.rows[gy-y][gx-x], '.', pose)
  }
  assert.ok(x > -56 && x + rows[0].length < 152 && y > -48 && y + rows.length === 91, pose)
  if (pose === 'both') {
    const gap = Math.hypot(far[0]-near[0], far[1]-near[1])
    assert.ok(gap > 22 && gap < 26)
  }
  if (process.argv.includes('--inspect')) {
    console.log(pose, x, y, near, far)
    if (process.argv.includes(pose)) frame.rows.forEach((row,v) => console.log(v+y,row))
  }
  return [pose, frame]
}
const poses = Object.fromEntries(slots.map(assemble))
for (const frame of Object.values(poses)) assert.deepEqual(frame.rows.slice(-9).map(row =>
  row.slice(13 - frame.x, 82 - frame.x)), legs.slice(-9))
const encoded = JSON.stringify({look, poses}) + '\n'
if (process.argv.includes('--write')) write(atlas + 'pose-orc.json', encoded)
if (process.argv.includes('--check')) assert.equal(read(atlas+'pose-orc.json','utf8').replaceAll('\r',''), encoded)
export { look, poses }
