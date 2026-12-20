// Compare identical poses with and without shoulder and glove volumes.
import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'

const {revision,fits}=JSON.parse(readFileSync('docs/marionette/guides/fits.json'))
const family=process.argv[2]
const output='docs/marionette/comparisons/'+family+'/'
const studies=Object.entries(fits).filter(([id])=>id.split('/')[0]===family)
assert.equal(studies.length,2,'Choose a fitted family')
const browser=await chromium.launch()
try {
  const page=await browser.newPage()
  await page.goto((process.env.STUDIO_URL||'http://localhost:5173')+'/marionette.html?pose')
  await page.locator('.studio').waitFor()
  const {images,report}=await page.evaluate(async studies=>{
    const {PoseStage}=await import('/src/marionette/pose-stage.ts')
    const {Puppet}=await import('/src/marionette/puppet.ts')
    const {sampleBody}=await import('/src/marionette/solve.ts')
    const {skeleton}=await import('/src/marionette/body.ts')
    const images={},report={}
    const frames=[['rest',0],['punch',.52],['sword',.28],['axe',.52],['spear',.52],['staff',.52],['bow',.61],['shield',.54],['dual',.52]]
    const models=studies.map(([id,{profile,graph,study}])=>({
      id,study,puppet:new Puppet(skeleton(profile,graph,study.proportions)),
    }))
    const canvas=document.createElement('canvas'),stage=new PoseStage(canvas)
    const w=192,h=162
    stage.resize(w,h)
    for(const east of [false,true]){
      const board=document.createElement('canvas')
      board.width=w*frames.length
      board.height=h*models.length*2
      const ctx=board.getContext('2d')
      ctx.fillStyle='#c1d1ce'
      ctx.fillRect(0,0,board.width,board.height)
      for(const [row,{id,study,puppet}] of models.entries()){
        const rig=puppet.definition
        for(const [column,[action,phase]] of frames.entries()){
          const x=column*w
          const pose=sampleBody(rig,{...study,action,phase})
          if(pose.failures.length)throw Error(id+' '+action+' '+pose.failures)
          const {points}=pose
          let bare
          const samples=Object.keys(points).filter(key=>/Shoulder|Elbow|Wrist|Grip|Sole|Hoof|crown/.test(key))
          for(const [i,extras] of [[],['plates','pauldron']].entries()){
            stage.begin()
            stage.draw({puppet,pose,x:0,east,extras:[...new Set([...(study.extras??[]).filter(key=>!['plates','pauldron'].includes(key)),...extras])],mounts:study,heavy:study.heavy},1,'solid',false,phase,1)
            stage.finish()
            const current=samples.map(key=>puppet.socket(key))
            if(!i)bare=current
            else if(current.some((p,j)=>p.distanceTo(bare[j])>1e-8))throw Error(id+' '+action+' anchor shift')
            const y=(row*2+i)*h
            ctx.fillStyle='#597974'
            ctx.fillRect(x,y+h-44,w,1)
            ctx.drawImage(canvas,x,y)
            ctx.fillStyle='#20343c'
            ctx.font='bold 11px sans-serif'
            ctx.fillText(id+' / '+action+(i?' / plates':''),x+8,y+h-18)
          }
          if(!east && ['axe','spear'].includes(action)){
            const distance=points.rightGrip.distanceTo(points.leftGrip)
            const clearance=distance-2*rig.palm*1.45
            report[id+'/'+action]={distance:+distance.toFixed(3),clearance:+clearance.toFixed(3)}
          }
        }
      }
      images[east?'east':'west']=board.toDataURL().split(',')[1]
    }
    stage.destroy()
    return {images,report}
  },studies)
  const save=(file,data)=>{
    if(process.argv.includes('--write'))writeFileSync(output+file,data)
    else if(typeof data==='string')assert.equal(readFileSync(output+file,'utf8').replaceAll('\r\n','\n'),data,file)
    else assert(readFileSync(output+file).equals(data),file)
  }
  for(const [side,data] of Object.entries(images))save('equipment-'+side+'.png',Buffer.from(data,'base64'))
  save('equipment.json',JSON.stringify({revision,report},null,2)+'\n')
  console.log(report)
} finally { await browser.close() }
