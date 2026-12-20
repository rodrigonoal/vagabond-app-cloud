// Use one set of solved joints per column. Change only the construction
// envelopes, then compare the effect of the heavier stopping motion separately.
import { strict as assert } from 'node:assert'
import { readFileSync,writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const dir='docs/marionette/comparisons/golem/'
const {revision,fits}=JSON.parse(readFileSync('docs/marionette/guides/fits.json'))
const browser=await chromium.launch()
try {
  const page=await browser.newPage()
  await page.goto((process.env.STUDIO_URL||'http://localhost:5173')+'/marionette.html?pose')
  const rows=['feminine','masculine'].map(gender=>({
    gender,golem:fits['golem/'+gender],orc:fits['orc/'+gender],
  }))
  const {images,report}=await page.evaluate(async rows=>{
    const {PoseStage}=await import('/src/marionette/pose-stage.ts')
    const {Puppet}=await import('/src/marionette/puppet.ts')
    const {sampleBody}=await import('/src/marionette/solve.ts')
    const {skeleton}=await import('/src/marionette/body.ts')
    const frames=[['rest',0],['stop',.79],['punch',.52],['axe',.52],['sword',.84],['turn',27/131],['turn',28/131],['turn',.24],['turn',.5]]
    const w=212,h=175
    const canvas=document.createElement('canvas'),stage=new PoseStage(canvas)
    stage.resize(w,h)
    const images={},report={}
    for(const {gender,golem,orc} of rows){
      const rig=skeleton('broad','biped',golem.study.proportions)
      const reference=skeleton('broad','biped',orc.study.proportions)
      const stone=new Puppet(rig)
      // No source retargeting. The orc volumes are deliberately attached
      // to the very same joints to isolate the broad body hypothesis.
      const parent=new Puppet({...rig,palm:reference.palm,foot:reference.foot,
        head:reference.head,span:reference.span,torso:reference.torso})
      let drift=0
      for(const east of [false,true]){
        const sheet=document.createElement('canvas')
        sheet.width=frames.length*w
        sheet.height=h*3
        const ctx=sheet.getContext('2d')
        ctx.fillStyle='#c1d1ce'
        ctx.fillRect(0,0,sheet.width,sheet.height)
        for(const [col,[action,phase]] of frames.entries()){
          const pose=sampleBody(rig,{...golem.study,action,phase})
          if(pose.failures.length)throw Error(pose.failures)
          for(const [row,puppet] of [parent,stone,stone].entries()){
            stage.begin()
            stage.draw({puppet,pose,x:0,east,heavy:row===2,extras:row===2?golem.study.extras:[]},
              1,'solid',false,phase,1)
            stage.finish()
            const x=col*w,y=row*h
            ctx.fillStyle='#597974'
            ctx.fillRect(x,y+h-44,w,1)
            ctx.drawImage(canvas,x,y)
            ctx.fillStyle='#20343c'
            ctx.font='bold 11px sans-serif'
            ctx.fillText(['Orc volumes','Golem','Golem with plates'][row]+' / '+action,x+8,y+h-18)
            if(row)for(const id of Object.keys(rig.joints)){
              drift=Math.max(drift,puppet.socket(id).distanceTo(parent.socket(id)))
            }
          }
        }
        images[gender+'-plates-'+(east?'east':'west')+'.png']=sheet.toDataURL().split(',')[1]
      }
      const stop=heavy=>sampleBody(rig,{...golem.study,action:'stop',phase:.79,heavy}).points
      const light=stop(false),loaded=stop(true)
      report[gender]={joints:Object.keys(rig.joints).length,drift,
        drop:+(light.pelvis.y-loaded.pelvis.y).toFixed(4),
        footDrift:Math.max(...['rightSole','leftSole'].map(key=>light[key].distanceTo(loaded[key])))}
    }
    stage.destroy()
    return {images,report}
  },rows)
  const write=process.argv.includes('--write')
  for(const [key,value] of Object.entries(images)){
    const bytes=Buffer.from(value,'base64')
    if(write)writeFileSync(dir+key,bytes)
    else assert(readFileSync(dir+key).equals(bytes),key)
  }
  for(const row of Object.values(report)){
    assert.equal(row.drop,1.65)
    assert(row.drift<1e-8 && row.footDrift<1e-8)
  }
  const file=dir+'plates.json'
  if(write)writeFileSync(file,JSON.stringify({revision,report},null,2)+'\n')
  else assert.deepEqual(JSON.parse(readFileSync(file)),{revision,report})
  console.log(report)
} finally { await browser.close() }
