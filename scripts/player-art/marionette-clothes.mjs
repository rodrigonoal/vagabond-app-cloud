// Human male court and heavy-armor cutouts. The source has four rows of
// five parts. Each pair of rows belongs to a single outfit.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { root, sha } from './archive.mjs'
import { extract, palette } from './index-atlas.mjs'
import { alphabet } from './indices.mjs'

const args = process.argv.slice(2)
assert(args.length === 0 || (args.length === 1 && args[0] === '--write'), 'Expected [--write]')
const dir = join(root, 'docs/sprite-studies/production/illustrated/marionette/human')
const atlas = join(root, 'apps/web/src/art/atlas/marionette-clothes.json')
const source = readFileSync(join(dir,'court-heavy-v1.png'))
assert.equal(sha(source),'bd19e32cb5f6b8f6b56093e4310ee557d3f14b676de68713ac96315e7e6f6c61')
const names = [
  'torso','belt','rightSleeve','leftSleeve','rightForearm',
  'leftForearm','rightThigh','leftThigh','rightBoot','leftBoot',
]
const sizes = [
  [34,30],[35,21],[15,16],[15,16],[12,12],
  [12,12],[15,17],[15,17],[16,13],[16,13],
]
const outfits = ['court','heavy']
// Native vest registration at the time of this plate. Check both ends of
// each joint against the isolated alpha mask. The sole lies on the bottom
// edge of the image, so sample the last pixel just above it.
const pivots={
  torso:[[17,12]],belt:[[17,9]],rightBoot:[[8,13]],leftBoot:[[8,13]],
  rightSleeve:[[9.5,4.5],[5.5,11.5]],leftSleeve:[[5.5,4.5],[9.5,11.5]],
  rightForearm:[[8,3.5],[4,8.5]],leftForearm:[[4,3.5],[8,8.5]],
  rightThigh:[[11,4],[4,12]],leftThigh:[[4,4],[11,12]],
}
const blank = 255
// Slots 73 through 75 are numeric in the JSON atlas. The master has
// single-tone bright edging, matched to the lightest trim shade at 75.
const keys = alphabet + '{}|'
const trimKey = 75
assert.equal(keys.indexOf(keys[trimKey]),trimKey)

function pigment(i, u, v, r, g, b) {
  const part = i % 10
  if (r < 33 && g < 34 && b < 55) return 0
  if (part >= 6) return r < 66 ? 2 : 3
  if (i === 4 || i === 5) return r < 108 ? 0 : r < 230 ? 55 : 56
  if (r > 175 && g > 110 && g > b + 27) {
    // The buttons sit below the central notch of the lapels.
    const button = i === 0 && u > .35 && u < .54 && v > .36
    return button || i === 10 ? (g < 182 ? 14 : 15) : trimKey
  }
  if (g > r + 24 && b > r + 28) return g < 108 ? 50 : 52
  if (i < 10 || i === 11) return g < 52 ? 1 : 50
  if (part === 2 || part === 3) {
    if (g < 52) return 1
    if (v > .49 && r < 107) return 50
    return g < 166 ? 22 : g < 200 ? 23 : 20
  }
  if (part === 4 || part === 5) return g < 62 ? 0 : g < 131 ? 22 : g < 180 ? 23 : 24
  return g < 62 ? 0 : g < 163 ? 22 : g < 199 ? 23 : g < 221 ? 24 : 20
}

// Verify the isolated material masks before any numeric pixel conversion.
const masks = {
  court: {torso:[14,15,50,52,75], Sleeve:[1,50,52], Forearm:[55,56]},
  heavy: {torso:[14,15,20,22,23,24], Sleeve:[1,20,22,23,50,52,75], Forearm:[22,23,24]},
  belt:[52,75], Thigh:[2,3], Boot:[2,3],
}
const measurements = {court:{},heavy:{}}
const set = i => outfits[Math.floor(i/10)]
const cells = extract(source,{
  columns:5,rows:4,preserveOpaque:true,
  span:[...sizes,...sizes].map(([width])=>width),
  ratio(i,w,h){
    const size = sizes[i%10]
    measurements[set(i)][names[i%10]] = {source:[w,h],size}
    return size[1]/h
  },
  material:(i,u,v,r,g,b)=>keys[pigment(i,u,v,r,g,b)],
})

function decode(cell,i){
  const name = names[i%10], outfit = set(i)
  const [width,height] = sizes[i%10]
  const histogram = {}
  const pixels = cell.split('\n').map(row=>{
    assert.equal(row.length,width,name)
    return Array.from(row,key=>{
      const value = key === '.' ? blank : keys.indexOf(key)
      assert(value >= 0,'Unmapped sample in '+name)
      histogram[value] = (histogram[value] ?? 0)+1
      return value
    })
  })
  assert.equal(pixels.length,height,name)
  for (const [x,y] of pivots[name]) {
    const row = y === height ? y - 1 : Math.floor(y)
    assert.notEqual(pixels[row][Math.floor(x)], blank, outfit+' floating pivot on '+name)
  }
  const group = name.replace(/^(left|right)/,'')
  const expected = masks[outfit][group] ?? masks[group]
  assert.deepEqual(Object.keys(histogram).map(Number),[0,...expected,blank],outfit+' '+name)
  measurements[outfit][name].histogram = histogram
  return [name,{pixels}]
}
const entries = cells.map(decode)
const clothing = {version:1,
  court:{parts:Object.fromEntries(entries.slice(0,10))},
  heavy:{parts:Object.fromEntries(entries.slice(10))},
}
const serialized = JSON.stringify(clothing)+'\n'

// Keep the two buttons and one clasp separate from all recolorable trim.
for(const outfit of outfits){
  const rows = clothing[outfit].parts.torso.pixels
  const bands = []
  for(const [y,row] of rows.entries()){
    if(!row.some(k=>k===14 || k===15)) continue
    if(bands.at(-1)?.[1]===y-1) bands.at(-1)[1]=y
    else bands.push([y,y])
  }
  assert.equal(bands.length,outfit==='court'?2:1,outfit+' gold hardware')
  measurements[outfit].torso.hardwareRows = bands
}

process.env.ART_REVIEW = dir
const {api} = await import('../sprite-render.mjs')
assert.deepEqual(palette.map(rgb=>'#'+Buffer.from(rgb).toString('hex')),api.fixed)
const variants = [
  ['teal','sand',null],
  ['teal','sand','jade'],
  ['pearl','ebony','crimson'],
]
const tile = 40
const native = new PNG({width:5*tile,height:4*tile*variants.length})
for(const [v,[fabric,skin,trim]] of variants.entries()){
  const [shadow,mid] = api.palette[fabric]
  const colors = {...api.fixed,50:shadow,52:mid,55:api.palette[skin][0],56:api.palette[skin][1],
    75:trim ? api.palette[trim][2] : api.fixed[15]}
  for(const [i,[name,{pixels}]] of entries.entries()){
    const [w,h] = sizes[i%10]
    for(const east of [false,true]){
      const grid = Array.from({length:h},()=>Array(w).fill(blank))
      let key
      api.painter({
        index(value){ key=value },
        box(x,y,_w,_h,color){
          assert.equal(color,colors[key])
          grid[y][x] = key
          if(east) return
          const X=i%5*tile+Math.floor((tile-w)/2)+x
          const Y=(v*4+Math.floor(i/5))*tile+Math.floor((tile-h)/2)+y
          native.data.writeUInt32BE(parseInt(color.slice(1)+'ff',16),4*(X+Y*native.width))
        },
      },colors)(pixels,0,0,w,h,0,0,0,east)
      assert.deepEqual(grid,pixels.map(row=>east?row.toReversed():row),name)
    }
  }
}

const factor = 5
const enlarged = new PNG({width:native.width*factor,height:native.height*factor})
for(let y=0;y<enlarged.height;y++) for(let x=0;x<enlarged.width;x++){
  const src = Math.floor(y/factor)*native.width+Math.floor(x/factor)
  enlarged.data.writeUInt32BE(native.data.readUInt32BE(src*4),4*(y*enlarged.width+x))
}
const index = {
  source:sha(source),
  prompt:sha(readFileSync(join(dir,'court-heavy-v1.txt'),'utf8').replaceAll('\r','')),
  atlas:sha(serialized),variants,pivots,measurements,
}
const outputs = [
  [atlas,serialized],
  [join(dir,'court-heavy-native.png'),PNG.sync.write(native)],
  [join(dir,'court-heavy-enlarged.png'),PNG.sync.write(enlarged)],
  [join(dir,'court-heavy-index.json'),JSON.stringify(index,null,2)+'\n'],
]
for(const [file,data] of outputs){
  if(args.length) writeFileSync(file,data)
  else if (typeof data === 'string') {
    assert.equal(readFileSync(file,'utf8').replaceAll('\r\n','\n'),data,'Stale artifact '+file)
  } else assert(readFileSync(file).equals(data),'Stale artifact '+file)
}
console.log(args.length?'Wrote':'Verified',entries.length,'indexed pieces in both directions',index.atlas)
