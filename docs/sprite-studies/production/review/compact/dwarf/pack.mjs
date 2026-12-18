import { createHash } from 'node:crypto'
import { readFileSync as read, writeFileSync as write } from 'node:fs'
import { extract } from '../../../../../../scripts/player-art/index-atlas.mjs'
import { check, alphabet } from '../../../../../../scripts/player-art/indices.mjs'
import assert from 'node:assert/strict'

const local = file => new URL(file, import.meta.url)
const root = file => local('../../../../../../apps/web/src/art/atlas/' + file)
const hash = data => createHash('sha256').update(data).digest('hex')
const source = read(local('master.png'))
assert.equal(hash(source), 'd94f2842b02f09429d9d944c26d53f6f02961fc50556ed8282ea8f59ba034145')
const original = read(root('armored.txt'),'utf8').replaceAll('\r','').split('\n\n')[8]
assert.equal(hash(original),'41eabdbcb31edf2789ad82a6a738eaba4e5d3d9f732c181c81bb3797cb45cac5')
check([original])
const originalRows=original.split('\n')
// The original armor is stamped at (0,30). Keep the same accents as
// garment-accents.ts, Dwarf slot 10. Only the pauldrons take crimson.
const plateBoxes=[[0,21,30,34],[31,21,35,29],[55,21,95,32],[56,33,95,35]]
function old(x,y) {
  const c=originalRows[y-30]?.[x]
  const shoulder=plateBoxes.some(([l,t,r,b])=>x>=l && x<=r && y-30>=t && y-30<=b)
  if(shoulder && 'LMNOJK'.includes(c)) return c==='L'?'{':c==='M'?'}':'?'
  return c
}
const keys=alphabet+'{}?<>:;,'
function material(_slot,_u,_v,r,g,b) {
  if(r<42 && g<42 && b<78) return '0'
  if(r>125 && r>g*1.12 && r>b*1.18) return r<180||g<130?'t':'u'
  if(g>r*1.25 && b>r*1.1) return g<86?'o':'q'
  if(r>219 && g>218 && b>216) return 'K'
  if(b-r>4 && b>102) return r>178?'O':r>142?'N':r>107?'M':'L'
  if(r>65 && r>g) return '3'
  return '2'
}
const scale=0.17
const parts=extract(source,{columns:3,rows:3,material,ratio:()=>scale})
check(parts)
const cells=parts.map(plate=>plate.split('\n'))
if(process.argv.includes('--raw')) for(const [i,tile] of cells.entries()) {
  console.log(i,tile[0].length,tile.length)
  tile.forEach((row,v)=>console.log(v.toString().padStart(2),row))
}
if(process.argv.includes('--measure')) for(const [i,tile] of cells.entries()) {
  console.log(i,tile[0].length,tile.length)
  for(const [v,row] of tile.entries()) {
    const runs=[...row.matchAll(/[tu]+/g)].map(m=>[m.index,m.index+m[0].length-1].join('-'))
    if(runs.length)console.log(v,runs.join(' '))
  }
}
