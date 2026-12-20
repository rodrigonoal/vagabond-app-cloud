import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'

const output='docs/marionette/comparisons/human/'
const browser=await chromium.launch()
try {
  const page=await browser.newPage()
  await page.goto((process.env.STUDIO_URL||'http://localhost:5173')+'/marionette.html?pose')
  await page.locator('.studio').waitFor()
  const images=await page.evaluate(async ()=>{
    const {PoseStage}=await import('/src/marionette/pose-stage.ts')
    const {Puppet}=await import('/src/marionette/puppet.ts')
    const {sampleBody}=await import('/src/marionette/solve.ts')
    const {skeleton}=await import('/src/marionette/body.ts')
    const tile=document.createElement('canvas')
    const stage=new PoseStage(tile)
    const images={}
    const w=168,h=148
    const puppets=['standard','slender'].map(name=>new Puppet(skeleton(name)))
    for (const zoom of [1,3]) {
      stage.resize(w*zoom,(h-44)*zoom+44)
      for (const east of [false,true]) {
        const board=document.createElement('canvas')
        const frames=[['bow',0],['bow',.36],['bow',.61],['bow',.682],['axe',0],['axe',.52]]
        board.width=w*zoom*frames.length
        board.height=h*zoom*puppets.length
        const ctx=board.getContext('2d')
        ctx.fillStyle='#c1d1ce'
        ctx.fillRect(0,0,board.width,board.height)
        puppets.forEach((puppet,row)=>{
          const y=row*h*zoom
          ctx.fillStyle='#597974'
          ctx.fillRect(0,y+(h-44)*zoom,board.width,1)
          frames.forEach(([action,phase],column)=>{
            const pose=sampleBody(puppet.definition,{action,phase})
            if (pose.failures.length)throw Error(pose.failures.join(','))
            stage.begin()
            stage.draw({puppet,pose,x:0,east},zoom,'solid',false,phase,1)
            stage.finish()
            const x=column*w*zoom
            ctx.drawImage(tile,x,y)
            ctx.fillStyle='#20343c'
            ctx.font='bold '+(12*zoom)+'px sans-serif'
            ctx.fillText(action+' '+phase,x+15*zoom,y+(h-14)*zoom)
          })
        })
        images[(east?'east':'west')+'-'+zoom+'x']=board.toDataURL().split(',')[1]
      }
    }
    stage.destroy()
    return images
  })
  for (const [name,data] of Object.entries(images)) {
    const file=output+'contact-'+name+'.png'
    const bytes=Buffer.from(data,'base64')
    if (process.argv.includes('--write'))writeFileSync(file,bytes)
    else assert(readFileSync(file).equals(bytes),file)
  }
} finally { await browser.close() }
