// The two columns of each Laurewind master are complete, separately
// illustrated bodies. All contour and silhouette information comes from
// the RGBA source. Identify the material before shrinking to sprite size.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync as read, writeFileSync as write } from 'node:fs'
import { PNG } from 'pngjs'
import { ancestryIds, sha } from './archive.mjs'
import { extract } from './index-atlas.mjs'
import { alphabet, check } from './indices.mjs'
import { raster } from './view.mjs'

const [id, mode] = process.argv.slice(2)
assert.ok(ancestryIds.includes(id))
const base = 'docs/sprite-studies/production/illustrated/' + id + '-laurewind'
const recipe = JSON.parse(read(base + '.json'))
const dir = 'test-results-art/laurewind/' + id + '/'
mkdirSync(dir, {recursive:true})
const file = 'apps/web/src/art/atlas/laurewind.json'
const bank = JSON.parse(read(file))
const hashes = {}
const files = []

// Teal cloth, cobalt secondary cloth, orange trim, peach fists.
// In the game the three reserved cobalt keys are decoded into a separate
// swatch bank only for these two plates. Metal and leather stay fixed.
function pigment(i,u,v,r,g,b) {
  if (r < 50 && g < 51 && b < 84) return '0'
  if (id === 'fiend' && u > .54 && r > 100 && r > g * 2.45 && b > g * .63)
    return r < 164 ? '!' : '@'
  if (id === 'harpy' && v > .59 && g > 110 && r > 165 && b < 122)
    return g > 180 ? 'F' : g > 140 ? 'E' : 'D'
  if ((id === 'golem' || id === 'goblin' || id === 'grimalkin') && g > b * 1.28 && g > 46 && g >= r * .89)
    return g > 212 ? 'v' : g > 152 ? 'u' : 't'
  if (id === 'kobold') {
    if (g > b * 1.28 && g > 58 && g > r * .93) return g > 222 ? 'v' : g > 146 ? 'u' : 't'
    if ((i === 2 || u > .55) && r > 79 && r > g * 1.7 && b > g * 1.2 && b > r * .4)
      return r > 218 ? '@' : '!'
  }
  // A lime underpaint isolates the translucent hands and bare feet.
  if (id === 'acid-kindled' && g > b * 1.28 && g > 52 && g >= r * .96)
    return g > 230 ? 'v' : g > 156 ? 'u' : 't'
  if (id === 'water-kindled' && g > 49 && g > b * 1.33 && g >= r * .93)
    return g > 224 && r > 220 ? 'v' : g > 146 ? 'u' : 't'
  if (g > 46 && g > r * 1.18 && b > r * 1.1 && g > b * .71)
    return g < 80 ? 'o' : g < 115 ? 'p' : g < 151 ? 'q' : 'r'
  // The purple coat and tail follow the mane. Keep the cobalt stole separate.
  if (id === 'centaur' && r > 46 && r > g * 1.15 && b > r * .8 && b < r * 1.58 && b > 53)
    return r < 75 ? 'w' : r < 111 ? 'x' : r < 154 ? 'y' : 'z'
  if (b > 77 && b > r * 1.43 && b > g * 1.35)
    return b < 155 ? 'A' : b < 219 ? 'B' : 'C'
  if (r > 145 && g > 65 && g < r * .9 && b < 90 && b < g * .72)
    return g < 93 ? 'D' : g < 143 ? 'E' : 'F'
  if (r > 163 && g > 110 && g < r * .855 && b > 83 && g > b * 1.08)
    // The flat peach on the orchard cloak paws varies around 197.
    return g > (id === 'lepus' ? 210 : 197) ? 'v' : g > 141 ? 'u' : 't'
  if (r > 142 && g > r * .81 && b > r * .68)
    return g > 212 ? 'K' : g > 167 ? 'J' : 'I'
  if (r > 73 && r > g * 1.19 && g > b * .98)
    return r < 111 ? '5' : r < 144 ? 'f' : r < 182 ? 'g' : 'h'
  return r < 56 && g < 57 ? '0' : null
}

for(const part of recipe.sources ?? [{name:id+'-laurewind',slots:[0,1]}]){
  const source = 'docs/sprite-studies/production/illustrated/'+part.name
  const master = read(source+'.png')
  hashes[part.name] = [sha(master),sha(read(source+'.md','utf8').replaceAll('\r',''))]
  const slot = i=>part.slots[i]
  const plates = extract(master,{
    columns:part.columns ?? part.slots.length, rows:part.rows ?? 1,
    ratio(i,w,h){
      const size=recipe.sizes[slot(i)??0]
      return size>0?size/w:-size/h
    },
    material:(i,...args)=>pigment(slot(i),...args),
    color:(i,x,y,w,h,r,g,b,n)=>alphabet[n],
  })
  for(const [i,tile] of plates.entries()) if(slot(i)!==null) files[slot(i)] = tile
}
for(const [i,runs] of Object.entries(recipe.keys??{})){
  const rows=files[i].split('\n')
  for(const [x,y,a,b] of runs){
    assert.equal(a.length,b.length)
    assert.equal(rows[y].slice(x,x+a.length),a,[id,i,x,y].join(' '))
    rows[y]=rows[y].slice(0,x)+b+rows[y].slice(x+a.length)
  }
  files[i]=rows.join('\n')
}
assert.equal(files.length, id === 'kobold' ? 3 : id === 'fiend' ? 4 : 2)
check(files)
const board=new PNG({width:192,height:84})
board.data.fill(0)
for(const [i,tile] of files.slice(0,2).entries()){
  const pic=raster(tile)
  assert.ok(pic.width<=94 && pic.height<=84)
  PNG.bitblt(pic,board,0,0,pic.width,pic.height,i*96+Math.floor((96-pic.width)/2),84-pic.height-2)
  const count=group=>[...tile].filter(k=>group.includes(k)).length
  console.log(id,i,pic.width+'x'+pic.height, 'fabric / secondary / trim / skin', ...['opqr','ABC','DEF','tuv'].map(count))
}
write(dir+'raw.png',PNG.sync.write(board))
write(dir+'plates.json',JSON.stringify(files))
write(dir+'masters.json',JSON.stringify(hashes,null,2)+'\n')
if(mode){
  const {suits}=recipe
  assert.equal(suits.length,2)
  const entry={suits,plates:files.join('\n\n')}
  if(mode==='--install'){
    bank[id]=entry
    write(file,'{\n'+Object.entries(bank).map(([k,v])=>'  "'+k+'": '+JSON.stringify(v)).join(',\n')+'\n}\n')
  }else{
    assert.equal(mode,'--check')
    assert.deepEqual(entry,bank[id])
  }
}
