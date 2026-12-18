import { build } from 'esbuild'
import { api, sheet, out } from '../../../../../scripts/sprite-render.mjs'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const {outputFiles} = await build({
  stdin: {resolveDir:process.cwd(),contents:`
    export { pairs } from './scripts/player-art/arm-matrix'
    export { raster, probe } from './scripts/player-art/arm-contact'`},
  format:'esm',platform:'node',bundle:true,write:false,loader:{'.txt':'text','.png':'dataurl'},
})
const {raster,probe,pairs}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'))
const slots = [...pairs.values()]
const report=[]
const examples=[]
const w=128
const wide=(p,east=false)=>{
  const sprite=raster(p), grid=east?sprite.east:sprite.west
  const dst=new Uint32Array(w*api.portraitHeight)
  for(let y=0;y<api.portraitHeight;y++) dst.set(grid.subarray(y*sprite.w,(y+1)*sprite.w),y*w+(w-sprite.w)/2)
  return dst
}
for(const gender of ['masculine','feminine']){
  const base={ancestry:'lepus',gender}
  const {defaults,options:o}=api.catalog(base)
  const hood={...defaults,hair:'hood'}
  assert.equal(o.hair.at(-1),hood.hair)
  for(const east of [false,true]) {
    const faces=[defaults,...o.detail.map(detail=>({...hood,detail}))]
    examples.push(faces.map(appearance=>wide({...base,appearance},east)))
    const rows=o.outfit.map((outfit,j)=>{
      const appearance={...hood,outfit,skin:o.skin[j%o.skin.length],fabric:o.fabric[j%o.fabric.length]}
      return [
        {...base,appearance:{...appearance,hair:defaults.hair}},
        ...o.detail.map(detail=>({...base,appearance:{...appearance,detail}})),
        {...base,appearance,right:'sword',left:'shield'},
        {...base,appearance,right:'bow',both:true},
        {...base,appearance,left:'torch',right:'lantern'},
      ].map(p=>wide(p,east))
    })
    sheet(gender+'-'+(east?'east':'west'),rows,1,w)
  }
  if(process.argv.includes('--preview'))continue
  let direct=0, gear=0
  function check(p){
    const {seams,outside}=probe(p)
    if(outside||seams.some(s=>!s.overlap&&!s.edge))throw Error('Grip '+JSON.stringify(p))
    const {west,w}=raster(p)
    if(west.some((c,i)=>c&&(i<w||i%w===0||i%w===w-1||i>=west.length-w)))throw Error('Canvas '+JSON.stringify(p))
    return west
  }
  for(const outfit of o.outfit){
    for(const slot of slots){
      check({...base,...slot,appearance:{...hood,outfit}})
      gear++
    }
    for(const skin of o.skin)for(const fabric of o.fabric) {
      const marks=o.detail.map(detail=>check({...base,appearance:{...hood,outfit,skin,fabric,detail}}))
      for(let i=1;i<marks.length;i++)assert.notDeepEqual(marks[i],marks[0])
      direct+=marks.length
    }
  }
  for(let i=0;i<256;i++)check({...base,...slots[(47*i)%slots.length],appearance:{...api.randomAppearance(base,i),hair:'hood'}})
  report.push({gender,direct,gear,seeds:256})
}
sheet('proof',examples,2,w)
if(report.length)writeFileSync(out+'/checks.json',JSON.stringify(report,null,2)+'\n')
console.log(report)
