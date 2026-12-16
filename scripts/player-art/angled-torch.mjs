import { readFileSync as read, writeFileSync as write } from 'node:fs'
import assert from 'node:assert/strict'
import { extract } from './index-atlas.mjs'
import { alphabet, check } from './indices.mjs'
import { sha } from './archive.mjs'

const src = 'docs/sprite-studies/production/illustrated/kobold-torch'
const file = 'apps/web/src/art/atlas/angled-torch.txt'
const master = read(src + '.png')
const [lit] = extract(master, {
  columns: 1, rows: 1,
  ratio: (i, w, h) => 40 / h,
  material: (i,u,v,r,g,b) => r < 49 && g < 48 && b < 82 ? '0' : null,
  color: (i,x,y,w,h,r,g,b,key) => alphabet[key],
})
// At native resolution the dark top of the wound fabric starts inside
// the last two rows of the painted flame. It belongs to both states.
const rows = lit.split('\n')
assert.equal(rows[14], '00BEEFFW000B00..........')
assert.equal(rows[15], '.00DEE0000000...........')
assert.equal(rows[16], '..00600MM43300..........')
const cold = rows.map((row,i) => {
  if (i < 14) return '.'.repeat(row.length)
  if (i === 14) return '........' + row.slice(8,11) + '.'.repeat(13)
  if (i === 15) return '......' + row.slice(6)
  if (i === 16) return '...00' + row.slice(5)
  return row
}).join('\n')
check([lit,cold])
const data = lit+'\n\n'+cold+'\n'
if (process.argv.includes('--install')) write(file,data)
else assert.equal(read(file,'utf8').replaceAll('\r',''),data)
console.log(JSON.stringify({source:sha(master),brief:sha(read(src+'.md','utf8').replaceAll('\r','')),plate:sha(data)}))
