import { createHash } from 'node:crypto'
import { readFileSync as read, writeFileSync as write } from 'node:fs'
import { extract } from '../../../../../../scripts/player-art/index-atlas.mjs'
import { check, alphabet } from '../../../../../../scripts/player-art/indices.mjs'
import assert from 'node:assert/strict'

const local = file => new URL(file, import.meta.url)
const root = file => local('../../../../../../apps/web/src/art/atlas/' + file)
const hash = data => createHash('sha256').update(data).digest('hex')
const source = read(local('master.png'))
assert.equal(hash(source), '5572e2a05353145093b20d84b6332ec7edb56fa79c624d5e0ae4882cad6b6976')
const original = read(root('armored.txt'),'utf8').replaceAll('\r','').split('\n\n')[8]
assert.equal(hash(original),'41eabdbcb31edf2789ad82a6a738eaba4e5d3d9f732c181c81bb3797cb45cac5')
const look = {
  ancestry:'dwarf', gender:'masculine',
  appearance:{
    hair:'braids', skin:'sand', dye:'copper', eyes:'moss', beard:'forked',
    detail:'plain', outfit:'heavy-armor', fabric:'crimson', trimColor:'crimson',
  },
}
// Existing armor occupies a 96 × 62 frame stamped at (0,30).
// Follow the hip plates around the planted wrists, keep the full boots.
const knees = original.split('\n').slice(46,-1).map((row, i) => {
  const range = [[24,66],[23,66],[21,68],[20,70]][i]
  const [left,right] = range ?? [0,95]
  return '.'.repeat(left) + row.slice(left,right+1).padEnd(96-left,'.')
})
check([knees.join('\n')])
assert.equal(knees.length,15)
assert.ok(!/[tuv]/.test(knees.join('')))
const keys = alphabet + '{}?<>:;,'
function material(_slot,_u,_v,r,g,b) {
  if (r<43 && g<42 && b<78) return '0'
  if (r>125 && r>g*1.12 && r>b*1.18) return r<179 || g<128 ? 't' : g<178?'u':'v'
  if (r>219 && g>218 && b>216) return 'K'
  if (b-r>4 && b>102) return r>178?'O':r>142?'N':r>107?'M':'L'
  if (r>65 && r>g) return '3'
  return '2'
}
const scale = 0.222
const parts = extract(source,{ columns:4, rows:2, material, ratio:()=>scale })
check(parts)
const cells = parts.map(plate=>plate.split('\n'))
if(process.argv.includes('--raw')) for(const [i,tile] of cells.entries()) {
  console.log(i,tile[0].length,tile.length)
  tile.forEach((row,v)=>console.log(v.toString().padStart(2),row))
}

// Each entry is registered in the reduced cell before facing is applied.
// Slot, buckle, hands, shoulder seeds, forearm depth and hand coverage.
const anchors = {
  relax: [0,[35,37],[12,37],[57,37],[[17,9],[52,10]],[[23,46,0,20],[22,46,48,70]],[[31,45,3,20],[31,45,48,64]]],
  single: [7,[36,43],[10,43],[68,9],[[20,16],[46,16]],[[28,52,0,19],[0,30,57,78]],[[37,51,2,18],[2,16,60,76]],true],
  dual: [2,[36,37],[9,15],[65,14],[[21,10],[49,11]],[[6,33,0,19],[6,32,57,75]],[[7,22,1,18],[6,22,57,74]]],
  both: [3,[31,43],[28,36],[48,10],[[14,14],[38,14]],[[23,24,0,18],[25,26,0,21],[27,28,0,25],[29,30,0,32],[31,32,0,34],[33,38,0,37],[39,45,0,34],[0,15,38,64],[16,21,44,64],[22,25,46,64],[26,30,48,64]],[[28,45,19,37],[1,16,39,56]]],
  strike: [4,[46,35],[7,15],[64,33],[[35,7],[63,9]],[[6,24,0,29],[25,26,17,29],[20,43,56,80]],[[7,23,1,15],[27,42,56,71]]],
  cast: [5,[44,46],[14,12],[69,47],[[36,19],[65,20]],[[0,14,0,28],[15,26,0,29],[27,30,10,26],[31,55,60,81]],[[0,23,2,26],[40,54,60,77]]],
  brace: [6,[27,36],[28,20],[53,36],[[15,7],[48,10]],[[13,26,0,36],[27,31,0,30],[21,44,46,64]],[[13,27,21,35],[29,43,44,61]],true],
  offhand: [1,[35,42],[12,42],[62,9],[[17,12],[48,14]],[[28,51,0,19],[0,30,53,72]],[[37,50,3,20],[1,16,52,68]]],
}
const inRanges = (x,y,ranges) => ranges.some(([t,b,l,r])=>y>=t && y<=b && x>=l && x<=r)
function tint(rows,seeds) {
  // Select connected silver regions of each pauldron. Cuirass, buckle
  // and vambraces retain their fixed metal inks under every accent.
  for(const [x,y] of seeds) {
    const queue=[[x,y]]
    for(const [u,v] of queue) {
      const c=rows[v]?.[u]
      if (!'MNOK'.includes(c)) continue
      rows[v][u] = c==='M' ? '{' : c==='N' ? '}' : '?'
      queue.push([u+1,v],[u-1,v],[u,v+1],[u,v-1])
    }
    assert.ok(queue.length>33, 'Missing shoulder at '+x+','+y)
  }
}
function assemble([pose,[slot,[bx,by],a,b,seeds,arms,palms,reverse]]) {
  const tile = cells[slot].map(row=>[...row])
  tint(tile,seeds)
  const coordinate = u=>reverse ? bx-u+45 : u-bx+45
  const x = Math.min(coordinate(reverse?tile[0].length-1:0),16)
  const width = Math.max(coordinate(reverse?0:tile[0].length-1),76)-x+1
  const y=74-by
  const rows = Array.from({length:91-y},()=>Array(width).fill('.'))
  function put(i,j,c) {
    assert.ok(i>=x && i<x+width && j>=y && j<=90)
    rows[j-y][i-x]=c
  }
  knees.forEach((row,v)=>[...row].forEach((c,u)=>{if(c!=='.')put(u,76+v,c)}))
  tile.forEach((row,v)=>row.forEach((c,u)=>{if(c!=='.')put(coordinate(u),y+v,c)}))
  const point=([u,v])=>[coordinate(u),y+v]
  const near=point(reverse?b:a), far=point(reverse?a:b)
  const skin=(i,j)=>'tuv'.includes(tile[j]?.[i])
  function runs(bounds) {
    const result=[]
    tile.forEach((row,v)=>{
      let start
      for(let u=0;u<=row.length;u++) {
        const c=row[u]
        const onFist=skin(u,v)||skin(u-1,v)||skin(u+1,v)||skin(u,v-1)||skin(u,v+1)
        if(c && c!=='.' && !'{}?'.includes(c) && inRanges(u,v,bounds) && (bounds===arms||onFist)) start??=u
        else if(start!==undefined) {
          const left=coordinate(start), right=coordinate(u-1)
          result.push([y+v,Math.min(left,right),Math.max(left,right)])
          start=undefined
        }
      }
    })
    return result
  }
  const front=runs(arms),fingers=runs(palms)
  const frame={x,y,near,far,front,fingers,rows:rows.map(row=>row.join(''))}
  for (const [gx,gy] of [near, far]) {
    assert.ok(fingers.some(([j,l,r]) => j===gy && l<=gx && gx<=r),pose)
    assert.ok('tuv'.includes(frame.rows[gy-y][gx-x]),pose+' '+frame.rows[gy-y][gx-x])
  }
  // Bracers can cover the hip plates. All boot pixels below stay planted.
  for (let j=84;j<=90;j++) {
    assert.equal(frame.rows[j-y],knees[j-76].slice(Math.max(0,x),x+width).padStart(width,'.'),pose)
  }
  for(const row of frame.rows) for (const key of row) assert.ok(key==='.'||keys.includes(key))
  if(process.argv.includes('--inspect')) {
    console.log(pose, x, y, near, far)
    if(process.argv.includes(pose)) frame.rows.forEach((row,v) => console.log(v+y,row))
  }
  return [pose,frame]
}
const poses=Object.fromEntries(Object.entries(anchors).map(assemble))
const encoded=JSON.stringify({look,poses})+'\n'
if(process.argv.includes('--write')) write(root('pose-dwarf.json'),encoded)
if(process.argv.includes('--check')) assert.equal(read(root('pose-dwarf.json'),'utf8').replaceAll('\r',''),encoded)
export { look, poses }

