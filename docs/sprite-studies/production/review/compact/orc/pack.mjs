// Run from the repository root with Node 24. No equipment enters the body atlas.
import { readFileSync as read, writeFileSync as write } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { extract } from '../../../../../../scripts/player-art/index-atlas.mjs'
import { check, alphabet } from '../../../../../../scripts/player-art/indices.mjs'
process.env.ART_REVIEW=fileURLToPath(new URL('.',import.meta.url))
const {api,sheet}=await import('../../../../../../scripts/sprite-render.mjs')
const atlas='apps/web/src/art/atlas/'
const source=read(new URL('master.png',import.meta.url))
const original=read(atlas+'orc.txt','utf8').replaceAll('\r','').split('\n\n')[13]
const digest = value=>createHash('sha256').update(value).digest('hex')
assert.equal(digest(source),'e57ca5293b23f7f4e43a48e626503475397b37ffcc129528b42f734367746c16')
assert.equal(digest(original),'8eb7b51312e67a5728a49746b21cb6a226867c8c5351222f591ed970290c2f15')
check([original])
const digits=alphabet+'{}?<>:;,'
const base=api.plate(original)[0]
api.registerAccent(base,'orc',5,alphabet)
const body=api.accented(base).map(row=>Array.from(row,k=>k===255?'.':digits[k]).join(''))
const parts=extract(source,{
  columns:3,rows:2,
  ratio:i=>i<3?.18:.20,
  material:(i,x,y,r,g,b)=>g>r*.9&&g>b*1.6?(g<149?'t':'u'):r<45&&g<56?'0':'5',
})
check(parts)
// Source ranges include just the newly illustrated arm and hand pigments.
// Original ink along the outer silhouette and between wrist and thumb stays
// with each piece. Slots 0–2 are the first row and 3–5 the shorter row.
const cuts=[
  [[21,38,2,15],[21,38,39,53]],
  [[21,35,2,15],[21,38,39,52]],
  [[18,34,2,14],[16,38,30,46]],
  [[18,30,3,13],[18,30,40,52]],
  [[18,28,3,16],[18,30,43,56]],
  [[18,27,3,15],[18,34,34,51]],
]
function arm(slot,side) {
  const tile=parts[slot].split('\n')
  const [y0,y1,x0,x1]=cuts[slot][side]
  const skin=(x,y)=>x>=x0 && x<=x1 && y>=y0 && y<=y1 && 'tu'.includes(tile[y]?.[x])
  const pixels=[]
  for(let y=y0;y<=y1+2;y++) for(let x=x0-2;x<=x1+2;x++){
    let keep=skin(x,y)
    if(tile[y]?.[x]==='0') for(let j=y-2;j<=y+2&&!keep;j++) for(let i=x-2;i<=x+2;i++)
      if(skin(i,j)){keep=true;break}
    if(keep) pixels.push([x,y,tile[y][x]])
  }
  return pixels
}
const placements=[
  // x, y of the crop and absolute x,y of the illustrated grip
  [[16,33,21,68],[23,33,72,68]],
  [[15,33,20,65],[23,33,72,68]],
  [[20,33,25,64],[17,36,50,71]],
  [[18,41,23,69],[22,41,72,69]],
  [[15,41,21,66],[19,41,72,69]],
  [[20,41,26,65],[12,41,49,72]],
]
// Whole original upper torso seats farther behind the original belt on
// shorter options. The sash, buckle, kilt and boot positions remain locked.
function frame(slot,drop) {
  const start=44+drop
  const rows=Array.from({length:91-start},()=>Array(69).fill('.'))
  function place(x,y,value) {
    if(value==='.')return
    assert.ok(x>=13&&x<=81&&y>=start&&y<91,slot+' at '+x+','+y)
    rows[y-start][x-13]=value
  }
  function keep(y,l,r,dy=0) {
    for(let i=l;i<=r;i++)place(13+i,y+dy,body[y-44][i])
  }
  // Shoulders and central torso from the original illustrated costume.
  for(let y=44;y<63-drop;y++) {
    if(y<57)keep(y,0,slot%3===2 && y>=54 ? 51 : 68,drop)
    else keep(y,18,y<59?41:44,drop)
  }
  // The original lowered hands end on the same scanlines as the skirt.
  const skirt=[[22,44],[22,45],[22,46],[21,47],[19,49],[17,50],[16,51],[15,53],[13,54]]
  for(let y=63;y<91;y++)keep(y,...(skirt[y-63]??[0,68]))
  const fingers=[]
  for (const [side,[x,y,gx,gy]] of placements[slot].entries()) {
    for(const [u,v,key] of arm(slot,side)) {
      if(y+v<55+drop) continue
      place(x+u,y+v,key)
    }
    // A few painted knuckle pixels in front of the handle are enough.
    for(let j=gy-2;j<=gy+2;j++) {
      const row=rows[j-start]
      const visible=[]
      for(let i=gx-2;i<=gx+2;i++) if('tu'.includes(row[i-13]))visible.push(i)
      if(visible.length) fingers.push([j,visible[0],visible.at(-1)])
    }
  }
  const [near,far]=placements[slot].map(p=>p.slice(2))
  for (const [x,y] of [near,far]) assert.ok('tu'.includes(rows[y-start][x-13]))
  const result={x:13,y:start,near,far,front:[],fingers,rows:rows.map(row=>row.join(''))}
  for(const row of result.rows)for(const key of row)assert.ok(key==='.'||digits.includes(key))
  assert.deepEqual(result.rows.slice(-12),body.slice(-12))
  return result
}
const wardrobe=(i,drop)=>({relax:frame(i,drop),single:frame(i+1,drop),both:frame(i+2,drop)})
const options={a:{both:frame(2,0)},b:wardrobe(0,2),c:wardrobe(3,4)}
const encoded=JSON.stringify(options)+'\n'
if(process.argv.includes('--rows')) for(const id of process.argv.slice(3)){
  const [v,s]=id.split('.'),f=options[v][s]
  console.log(id,Array.from({length:69},(_,i)=>(i+13)%10).join(''))
  for(let y=51;y<=72;y++)console.log(y,f.rows[y-f.y])
}
if (process.argv.includes('--write')) write(atlas+'compact-orc.json',encoded)
if (process.argv.includes('--check')) assert.equal(read(atlas+'compact-orc.json','utf8').replaceAll('\r',''),encoded)
if (process.argv.includes('--inspect')) {
  const {look}=JSON.parse(read(atlas+'pose-orc.json'))
  const {skin,fabric,trimColor}=look.appearance
  const {palette}=api,cloth=palette[fabric]
  const colors=[...api.fixed,cloth[0],cloth[1],cloth[1],cloth[2],'',...palette[skin]]
  const preview=(frame,head,drop)=>{
    const grid=new Uint32Array(96*120)
    const brush=api.pixels({
      canvas:{width:96,height:120},clearRect(){},
      fillRect(x,y){grid[y*96+x]=parseInt(this.fillStyle.slice(1),16)}
    })
    const offer=()=>{
      for(const [v,row] of frame.rows.entries())for(const [u,c] of [...row].entries()){
        const idx=digits.indexOf(c)
        if(idx>=0)brush.box(frame.x+u,frame.y+v,1,1,colors[idx]??palette[trimColor][idx-73])
      }
      return ()=>{}
    }
    if(head) {
      let layer='body'
      api.miniature({...brush,layer:key=>{layer=key},box:(x,y,w,h,color)=>
        brush.box(x,y+(['head','eye','beard','detail'].includes(layer)?drop:0),w,h,color)
      },look,false,false,offer)
    } else offer()
    brush.finish(false)
    return grid
  }
  const originalFrame={x:13,y:44,rows:body}
  for(const [file,head,size] of [['isolated',false,3],['native',true,1],['enlarged',true,3]]) {
    sheet(file,Object.values(options).map((w,j)=>[w.relax??originalFrame,w.single??originalFrame,w.both]
      .map(f=>preview(f,head,j*2))),size,96)
  }
}
