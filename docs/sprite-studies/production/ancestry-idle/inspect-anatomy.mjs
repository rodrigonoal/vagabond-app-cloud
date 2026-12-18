// Read-only analysis of the comparison sheets at native resolution. Run under Node 24.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const {PNG} = createRequire(new URL('../../../../scripts/player-art/package.json',import.meta.url))('pngjs')
const folder = process.argv[2] ?? 'before'
const file = name=>readFileSync(new URL('./'+folder+'/'+name, import.meta.url))
const data = JSON.parse(file('anatomy.json'))
const w=128, h=120
const sets = [...new Set(data.map(row=>row.ancestry))]
function decode(png,x0,y0,east=false) {
  const arr = new Uint32Array((w+2)*(h+2))
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const offset=((y+y0*h)*png.width+x0*w+(east?w-1-x:x))*4
    const code=png.data.readUIntBE(offset,3)
    if(code!==0x70858f && code!==0xa9bbc0) arr[(y+1)*(w+2)+x+1]=code
  }
  return arr
}
function components(pixels) {
  const parts=[]
  for(let i=0;i<pixels.length;i++) if(pixels[i]) {
    const stack=[i]
    let n=0
    while(stack.length){
      const k=stack.pop()
      if(!pixels[k])continue
      pixels[k]=0
      n++
      for(const delta of [-w-3,-w-2,-w-1,-1,1,w+1,w+2,w+3]) if(pixels[k+delta])stack.push(k+delta)
    }
    parts.push(n)
  }
  return parts.sort((a,b)=>b-a)
}
const failures=[]
let pairs=0
for(const id of sets) {
  const counts=[]
  for(const gender of ['masculine','feminine']){
    const rows=data.filter(row=>row.ancestry===id && row.gender===gender)
    const read=side=>PNG.sync.read(file(id+'-'+gender+'-'+side+'.png'))
    const west=read('west'), east=read('east')
    if(west.width!==east.width || west.height!==east.height || west.height!==h*rows.length || west.width%w)throw Error(id)
    let largest=0
    for(let i=0;i<rows.length;i++)for(let j=0;j<west.width/w;j++){
      const label=[id,gender,rows[i].outfit,j].join('/')
      const left = decode(west,j,i)
      const right = decode(east,j,i,true)
      if(!left.every((v,k)=>v===right[k])) failures.push(label+' asymmetry')
      const parts=components(left)
      if(!parts.length) failures.push(label+' empty')
      if(parts[1]>300) failures.push(label+' secondary mass '+parts[1])
      largest=Math.max(largest,parts[1]??0)
      pairs++
    }
    const a=rows[0]
    const range = fn=>[...new Set([Math.min(...rows.map(fn)),Math.max(...rows.map(fn))])].join('–')
    counts.push([rows.length+'×'+(west.width/w),a.skullWidth+'×'+a.skullHeight,range(r=>r.foot-r.chin),range(r=>r.foot-r.skullTop),range(r=>Math.round(r.ratio*100)),range(r=>r.far.x-r.near.x),largest].join(' '))
  }
  console.log(id,counts.join(' | '))
}
console.log(pairs+' paired looks. '+failures.length+' flags.')
if(failures.length)console.log(failures.join('\n'))
