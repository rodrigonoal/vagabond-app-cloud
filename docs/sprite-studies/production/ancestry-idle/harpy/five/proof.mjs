import { build } from 'esbuild'
import { api, sheet } from '../../../../../../scripts/sprite-render.mjs'
import assert from 'node:assert/strict'
const {outputFiles} = await build({
  stdin: {resolveDir:process.cwd(),contents:`
    export { harpyBeat } from './apps/web/src/art/harpy-beats'
    export { watchAnatomy } from './apps/web/src/art/idle-frames'`},
  format:'esm',bundle:true,write:false,
})
const {harpyBeat, watchAnatomy} = await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'))
globalThis.ImageData = class {
  constructor(width,height){Object.assign(this,{data:new Uint8ClampedArray(width*height*4),width,height})}
}
const h = api.portraitHeight, w = api.flightWidth
const gears = [{},{right:'sword',left:'shield'},{right:'bow',both:true},{right:'staff',both:true},{right:'axe'},{left:'lantern'},
  {left:'axe',right:'axe'},{left:'torch',right:'lantern'},{left:'knife',right:'cards'},{right:'spear',left:'shield'}]
let count=0
function draw(p, east) {
  assert.equal(api.nativeSize(p),w)
  const source = new ImageData(w,h)
  const {data} = source
  const pen=api.pixels({canvas:{width:w,height:h},clearRect(){},fillRect(x,y){
    const c=parseInt(this.fillStyle.slice(1),16)
    data.set([c>>16,c>>8&255,c&255,255],(y*w+x)*4)
  }})
  const {brush,anatomy:{wings,gear}}=watchAnatomy(pen,w,h,east,true)
  api.miniature(brush,p)
  pen.finish(east)
  assert.ok(!gear.some(Boolean))
  const copy = data.slice()
  const frames = [0,1,2,3,4].map(position=>harpyBeat(source,east,position,wings))
  assert.deepEqual(data,copy)
  count++
  const ramp = api.palette[p.appearance.wingColor ?? p.appearance.dye].map(c=>parseInt(c.slice(1),16))
  const rendered = frames.map(frame=>{
    const grid=new Uint32Array(w*h)
    for (let i=0;i<w*h;i++) {
      const col=i%w
      const j=4*i
      const value=frame.data[j]<<16 | frame.data[j+1]<<8 | frame.data[j+2]
      const before=data[j]<<16 | data[j+1]<<8 | data[j+2]
      if(before && before!==0x241c32 && !wings[i]) assert.equal(value,before)
      if(!col || col===w-1 || i<w || i>=w*(h-1))assert.equal(value,0)
      grid[i] = value
    }
    for (const color of ramp) assert.ok(grid.includes(color), JSON.stringify(p))
    assert.ok(grid.includes(0xffd460), 'Talons')
    return grid
  })
  for(let i=0;i<5;i++) assert.notDeepEqual(rendered[i],rendered[(i+1)%5])
  return rendered
}
function inspect(p) {
  const west=draw(p,false),east=draw(p,true)
  for (let k=0;k<5;k++) for(let i=0;i<w*h;i++)
    if(west[k][i]!==east[k][i+w-1-2*(i%w)]) throw Error('Reflection '+JSON.stringify(p))
  return {west,east}
}
const examples=[]
for(const gender of ['masculine','feminine']){
  const base={ancestry:'harpy',gender,airborne:true}
  const {defaults,options}=api.catalog(base)
  const gallery=[]
  for(const [j,outfit] of options.outfit.entries()){
    const appearance={...defaults,outfit,hair:options.hair[j%options.hair.length],wingColor:['pearl','sun','jade','crimson','coal','azure'][j%6]}
    const p={...base,...gears[j],appearance}
    const {west,east}=inspect(p)
    gallery.push([...west,...east])
    if(j===0 || j===6)examples.push(gender==='masculine'?west:east)
    if(!process.argv.includes('--preview')) {
      for (const [k,hair] of options.hair.entries()) {
        for (const [n,wingColor] of options.wingColor.entries()) {
          inspect({...base,...gears[(j+k+n)%gears.length],appearance:{...appearance,hair,wingColor}})
        }
      }
    }
  }
  if(!process.argv.includes('--preview')) for(let i=0;i<256;i++)
    inspect({...base,...gears[i%gears.length],appearance:api.randomAppearance(base,i)})
  sheet(gender,gallery,1,w)
}
sheet('proof',examples,2,w)
console.log(count,'airborne portraits checked on all five strokes')
