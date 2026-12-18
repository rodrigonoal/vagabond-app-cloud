import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { extract } from '../../../../../../scripts/player-art/index-atlas.mjs'
import { alphabet } from '../../../../../../scripts/player-art/indices.mjs'
import assert from 'node:assert/strict'
const local = file => new URL(file, import.meta.url)
const root = file => local('../../../../../../apps/web/src/art/atlas/' + file)
const bodyBook = JSON.parse(readFileSync(root('harpy-poses.json')))
const old = bodyBook.bodies.mantle.plates.split('\n\n')[2].split('\n')
const look = {
  ancestry: 'harpy', gender: 'masculine',
  appearance: {
    skin: 'umber', hair: 'crest', dye: 'plum', wingColor: 'plum', eyes: 'teal',
    beard: 'none', detail: 'plain', outfit: 'mantle', fabric: 'teal', trimColor: 'pearl',
  },
}
const keys = alphabet + '{}?<>:;,'
function material(i,u,v,r,g,b) {
  if (r<42 && g<42 && b<78) return '0'
  if (b>g*1.17 && r>g*1.1 && b>r*0.92 && b>76) return r<91?'w':r<132?'x':r<178?'y':'z'
  if (r>156 && g>143 && b>126 && Math.max(r,g,b)-Math.min(r,g,b)<65) return g>212?'K':g>182?'J':'I'
  if (r>141 && g>88 && b<g*.65) return g<134?'{':g<180?'}':'?'
  if (g>r*1.25 && b>r*1.15 && b<g*1.42) return g<80?'o':g<113?'p':g<153?'q':'r'
  if (r>136 && r>g*1.25 && r>b*1.16 && b>g*.58) return r<208 || g<134?'t':g<184?'u':'v'
  if (r>73 && r>g && r>b) return r<110?'f':r<151?'g':'h'
  return '0'
}
const slots = ['relax','single','dual','brace','strike','cast','guard','both']
const scale = 0.172
const source = readFileSync(local('master.png'))
assert.equal(createHash('sha256').update(source).digest('hex'),
  '4360559b5fe9dfce2db614ca3736565d37b8b3b7963d4d254590db99cb632e62')
const cells = extract(source, {
  columns:2,rows:4,
  ratio:()=>scale,
  material, color:()=>'0',
}).map(cell=>cell.split('\n'))
for (const rows of cells) {
  assert.ok(rows.every(row=>row.length===rows[0].length))
  for (const c of rows.join('')) assert.ok(c==='.'||keys.includes(c),'Unknown pigment '+c)
}
if (process.argv.includes('--raw')) {
  for (const [i,rows] of cells.entries()) {
    console.log(i,slots[i],rows[0].length,rows.length)
    console.log(rows.map((r,y)=>String(y).padStart(2)+' '+r).join('\n'))
  }
}
// Each pivot and hand center refers to a sampled cell. The belt buckle
// stays at (45,63). Edges delimit the individual overlapping feather tips.
// Cell-local bounds isolate the skin pigments and their original ink edges.
const cuffs = {
  relax:  [[11,22,19,31],[37,22,46,31]],
  single: [[11,9,19,18],[39,22,47,31]],
  dual:   [[10,14,19,23],[43,17,52,26]],
  brace:  [[11,16,20,23],[15,23,25,31]],
  strike: [[0,7,10,18],[52,20,60,28]],
  cast:   [[0,0,18,15],[41,26,50,34]],
  both:   [[12,20,23,29],[37,9,47,18]],
}
const guides = {
  //          belt     near     far      left/right wing limits   last wing row
  relax:  [[28,23],[15,26],[42,26],14,44,41],
  single: [[30,23],[15,13],[43,26],11,48,40],
  dual:   [[32,23],[15,18],[48,21],13,51,39],
  brace:  [[26,22],[16,20],[20,27],12,40,36],
  strike: [[42,22],[ 5,13],[57,24],20,57,40],
  cast:   [[33,28],[ 9, 9],[46,30],8,50,45],
  both:   [[32,23],[18,25],[42,13],13,50,39],
}
function assemble([pose, [[bx,by],a,b,left,right,end]]) {
  const tile = cells[slots.indexOf(pose)]
  const x = 45-bx, y = 63-by
  const toFrame = ([u,v]) => [x+u,y+v]
  const near = toFrame(a), far = toFrame(b)
  const rows = Array.from({length:91-y},()=>Array(tile[0].length).fill('.'))
  // Plant the exact original legs and golden talons below the overskirt.
  for(let j=75;j<=90;j++) for(let i=28;i<64;i++)
    rows[j-y][i-x] = old[j-44][i-28]
  const fingers = [], front = []
  tile.forEach((row,v)=>{
    let start
    for (let u=0;u<=row.length;u++) {
      const i=x+u,j=y+v
      const wrist = cuffs[pose].some(([l,t,r,b])=> u>=l && v>=t && u<=r && v<=b)
      const primary = pose==='relax' && j>=80 ? u<=10 || u>=47 : u<=left || u>=right
      const wing = primary && v<=end
      const crossed = pose==='brace' && v<=38 && u>=(v<36?22:26) && u<=(v<36?37:33)
      const keep = row[u] && row[u]!=='.' && (j<75 || wing || crossed)
      if (keep) {
        let c=row[u]
        if(!wrist && 'tuv'.includes(c)) c = Math.abs(v-by)<2?'g':'J'
        if(wrist && 'fgh'.includes(c)) c = 't'
        rows[v][u] = c
      }
      const edge = wrist && keep && (row[u]==='0' || 'tuvfgh'.includes(row[u]))
      if(edge) start ??= i
      else if(start!==undefined) {
        fingers.push([j,start,i-1])
        if(j<=56) front.push([j,start,i-1])
        start = undefined
      }
    }
  })
  const frame = {x,y,near,far,front,fingers,rows:rows.map(r=>r.join(''))}
  for (const [gx,gy] of [near, far]) {
    assert.ok(fingers.some(([j,l,r]) => j===gy && l<=gx && gx<=r),pose)
    assert.ok('tuv'.includes(frame.rows[gy-y][gx-x]),pose)
  }
  // Protect the complete planted talon silhouettes and their inter-toe gaps.
  for(let j=79;j<=90;j++) for(let i=28;i<64;i++) {
    const key = old[j-44][i-28]
    if(j>=82 || 'DEF'.includes(key)) assert.equal(rows[j-y][i-x],key)
  }
  if(pose==='both') {
    const gap = Math.hypot(far[0]-near[0],far[1]-near[1])
    assert.ok(gap>=21 && gap<=27)
  }
  for(const row of frame.rows) for (const key of row) assert.ok(key==='.'||keys.includes(key))
  if (process.argv.includes('--inspect')) {
    console.log(pose, x, y, near, far)
    if (process.argv.includes(pose)) frame.rows.forEach((row,v) => console.log(v+y,row))
  }
  return [pose,frame]
}
const poses = Object.fromEntries(Object.entries(guides).map(assemble))
const encoded = JSON.stringify({look,poses}) + '\n'
if (process.argv.includes('--write')) writeFileSync(root('pose-harpy.json'), encoded)
if (process.argv.includes('--check')) assert.equal(readFileSync(root('pose-harpy.json'),'utf8').replaceAll('\r',''), encoded)
export { look, poses }

