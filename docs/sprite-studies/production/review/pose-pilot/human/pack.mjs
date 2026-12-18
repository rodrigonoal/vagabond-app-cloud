// Human scarf study. Run from the repository root with Node 24.
import { readFileSync as read, writeFileSync as write } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { extract } from '../../../../../../scripts/player-art/index-atlas.mjs'
import { alphabet } from '../../../../../../scripts/player-art/indices.mjs'

const source = read(new URL('master.png', import.meta.url))
const atlas = 'apps/web/src/art/atlas/'
const original = read(atlas + 'human.txt','utf8').replaceAll('\r','').split('\n\n')[8]
const digest = data => createHash('sha256').update(data).digest('hex')
assert.equal(digest(source),'6806887f81a5c978be8ac3b7c42ce853911559e8dbde3f6f5bce014b49c02abd')
assert.equal(digest(original),'aed8d0bae08273146da35bd771734f099d208ab9e38f5ad8515f7efda3f1765a')
const digits = alphabet + '{}?<>:;,'
const look = { ancestry: 'human', gender: 'masculine', appearance: {
  skin: 'honey', hair: 'crop', dye: 'umber', eyes: 'jade', detail: 'plain',
  beard: 'none', outfit: 'scarf', fabric: 'teal', trimColor: 'crimson',
} }
function material(_slot, _x, _y, r, g, b) {
  if (g < 52 && r < 66) return '0'
  if (r > g * 1.94 && b > g * .92) return r > 218 ? '?' : r >= 160 ? '}' : '{'
  if (b > r * 1.3 && g > r * 1.24) return g > 128 ? 'r' : g > 85 ? 'q' : 'o'
  if (r > 204 && g > 145 && b < 107) return g > 185 ? 'F' : 'E'
  if (r >= 154 && g > 115 && r < g*1.35) return g > 178 ? 'G' : 'J'
  if (r > 148 && r > g*1.28) return g > 185 ? 'v' : g > 139 ? 'u' : 't'
  if (r > 78 && r > g*1.17) return r > 106 ? '5' : 'f'
  return '0'
}
const slots = [
// pose, upper-left source crop, center of belt, grip anchor L, grip anchor R
  ['relax',   [66,136],  [214,340], [103,355], [322,355]],
  ['single',  [500,136], [658,340], [539,249], [766,355]],
  ['dual',    [946,136], [1101,340],[981,289], [1210,288]],
  ['both',    [1373,136],[1541,340],[1416,246],[1528,328]],
  ['strike',  [32,580],  [250,784], [72,672],  [339,774]],
  ['cast',    [468,521], [658,784], [529,592], [766,801]],
  ['brace',   [973,580], [1101,784],[1097,708],[1214,791]],
  ['offhand', [1373,580],[1530,784],[1413,796],[1691,641]],
]
const scale = 0.184
const parts = extract(source,{columns:4,rows:2,material,ratio:() => scale})
// Keep the fitted feet and hem from the original 64 x 56 traveler source.
// These two spans separate the hem from the last pixels of the resting hands.
const old = original.split('\n')
const legs = Array.from({length:15},(_,j) => {
  const sy = Math.floor((j+29.5)*56/44)
  const [l,r] = [[13,44],[12,45],[11,46],[10,47],[10,47],[9,48]][sy-37] ?? [0,63]
  return Array.from({length:62},(_,i) => {
    const sx = Math.floor((i+.5)*64/62)
    return sx < l || sx > r ? '.' : old[sy][sx]
  }).join('')
})
function indexRows(rows) {
  const width = rows[0].length
  for (const row of rows) {
    assert.equal(row.length,width)
    for (const c of row) assert.ok(c === '.' || digits.includes(c), c)
  }
}
function runs(rows, x, y, bounds, fingers = false) {
  const result = []
  function owns(i,j) {
    const key = rows[j-y]?.[i-x]
    if (!key || key === '.') return false
    if (!fingers || 'tuv'.includes(key)) return true
    if (key !== '0') return false
    // Keep only the illustrated contour touching the hand. A folded
    // sleeve, belt rivet or tunic hem never receives the caestus dye.
    for (const [a,b] of [[0,1],[0,-1],[-1,0],[1,0]])
      if ('tuv'.includes(rows[j-y+b]?.[i-x+a])) return true
    return false
  }
  for (const [top,bottom,l,r] of bounds) for (let j=top;j<=bottom;j++) {
    let start
    for (let i=l;i<=r+1;i++) {
      const covered = i<=r && owns(i,j)
      if (covered) start ??= i
      else if (start !== undefined) { result.push([j,start,i-1]); start = undefined }
    }
  }
  return result
}
const masks = {
  relax: [[73,82,17,33],[73,82,58,74]],
  single: [[49,64,15,32],[73,82,58,74]],
  dual: [[57,71,15,31],[57,71,58,73]],
  both: [[48,63,14,30],[64,79,35,49]],
  strike: [[47,60,4,19],[65,79,55,69]],
  cast: [[25,43,9,34],[73,82,58,74]],
  brace: [[58,68,37,52],[72,81,59,74]],
  offhand: [[70,82,16,31],[40,54,67,84]],
}
// The traveling scarf is a loose layer. Register its original contour
// against the portrait's neck while leaving each sleeve and hand in place.
function lowerScarf(rows, x, y, pose) {
  const scarf = []
  const red = (u,v) => '{}?'.includes(rows[v]?.[u])
  for (const [v,row] of rows.entries()) for (const [u,key] of row.entries()) {
    if (v+y > 61 || key === '.') continue
    let selected = red(u,v)
    if (!selected && key === '0') for(let j=v-3;j<=v+3 && !selected;j++)
      for (let i=u-3;i<=u+3;i++) if (red(i,j)) { selected = true; break }
    if (selected) scarf.push([u,v,key])
  }
  const arms = rows.map(row=>row.slice())
  for(const [u,v] of scarf) if (v+y<50 || rows[v][u] !== '0') rows[v][u] = '.'
  // Top rim of the neck opening belongs to the scarf, including its
  // shadow above the darkest fold.
  for(let j=40;j<=43;j++) for(let i=37;i<=50;i++)
    if(rows[j-y][i-x]==='0') rows[j-y][i-x]='.'
  for(const [u,v,key] of scarf) {
    const target = v+6
    // Rolled sleeves, gloves and arms sit in front of the loose fabric.
    const under = arms[target][u]
    const sleeve = u+x>=56 || u+x<=33 || (pose==='brace' && target+y>=54)
    const tip = u+x>=56 && (pose !== 'offhand' || target+y<48)
    if (sleeve && under !== '.' && !'{}?'.includes(under) &&
        !(under === '0' && tip && (target+y<=51 || u+x>68))) {
      rows[target][u] = under
      continue
    }
    rows[target][u] = key
  }
}
function assemble([pose, sourceTop, buckle, left, right],slot) {
  const tile = parts[slot].split('\n')
  indexRows(tile)
  const local = pair => pair.map((p,i) => Math.round((p-sourceTop[i])*scale))
  const [bx,by] = local(buckle), ox = 45-bx, y = 74-by
  const x = Math.min(ox,18)
  const rows = Array.from({length:91-y},()=>Array(Math.max(ox+tile[0].length,80)-x).fill('.'))
  function lay(plate,l,top) {
    plate.forEach((row,v)=>[...row].forEach((value,u)=>{
      if (value !== '.') rows[top+v-y][l+u-x] = value
    }))
  }
  lay(legs,18,76)
  lay(tile,ox,y)
  // The shadow on the undershirt at the V shares the peach shadow key.
  // Only the defensive pose has a hand over these shirt pixels.
  if (pose !== 'brace') for (let j=58;j<=61;j++) for (let i=39;i<=49;i++)
    if (rows[j-y][i-x] === 't') rows[j-y][i-x] = 'I'
  // Isolated alpha samples along the straight upper edge of the punch.
  if (pose === 'strike') for (const i of [9,11,13,20,22]) {
    assert.equal(rows[45-y][i-x],'0')
    rows[45-y][i-x] = '.'
  }
  const at = point => {
    const [u,v] = local(point)
    return [ox+u,y+v]
  }
  const near=at(left), far=at(right)
  lowerScarf(rows,x,y,pose)
  const fingers=runs(rows,x,y,masks[pose],true)
  const front=runs(rows,x,y,pose==='cast'?[[26,42,10,34],[43,54,14,31]]:[])
  const frame={ x,y,near,far,front,fingers,rows:rows.map(row=>row.join('')) }
  indexRows(frame.rows)
  for(const [gx,gy] of [near,far]){
    assert.ok(fingers.some(([j,l,r])=>j===gy&&l<=gx&&gx<=r),pose)
    assert.ok('tuv'.includes(frame.rows[gy-y][gx-x]),pose)
  }
  if (process.argv.includes('--inspect')) {
    console.log(pose, x, y, near, far)
    if (process.argv.includes(pose)) frame.rows.forEach((row,v)=>console.log(v+y,row))
  }
  return [pose, frame]
}
const poses = Object.fromEntries(slots.map(assemble))
for (const frame of Object.values(poses)) assert.deepEqual(frame.rows.slice(-8).map(row =>
  row.slice(18-frame.x,80-frame.x)), legs.slice(-8))
const encoded = JSON.stringify({look, poses}) + '\n'
if (process.argv.includes('--write')) write(atlas + 'pose-human.json', encoded)
if (process.argv.includes('--check')) assert.equal(read(atlas+'pose-human.json','utf8').replaceAll('\r',''), encoded)
export { look, poses }
