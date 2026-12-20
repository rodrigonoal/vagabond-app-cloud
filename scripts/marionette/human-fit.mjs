import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'

const dir='docs/marionette/evidence/'
const site=process.env.STUDIO_URL ?? 'http://localhost:5173'
const browser=await chromium.launch()
try {
  const page=await browser.newPage()
  await page.goto(site+'/marionette.html?pose')
  await page.locator('.studio').waitFor()
  const {report,png}=await page.evaluate(async data=>{
    const {PoseStage}=await import('/src/marionette/pose-stage.ts')
    const {Puppet}=await import('/src/marionette/puppet.ts')
    const {sampleBody}=await import('/src/marionette/solve.ts')
    const {skeleton}=await import('/src/marionette/body.ts')
    const source=new Image()
    source.src='data:image/png;base64,'+data
    await source.decode()
    const canvas=document.createElement('canvas')
    canvas.width=96*4
    canvas.height=120*2
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    const stage=document.createElement('canvas')
    const view=new PoseStage(stage)
    const factor=4
    view.resize(96*factor,116*factor+44)
    const rig=skeleton('standard')
    const puppet=new Puppet(rig)
    const pose=sampleBody(rig,{action:'rest',phase:0})
    const report=[]
    for(const east of [false,true]) {
      const row=east?120:0
      ctx.drawImage(source,0,row,96,120,0,row,96,120)
      const reference=ctx.getImageData(0,row,96,120).data
      const bg=reference.slice(0,3)
      const draw=(mode,alpha=1)=>{
        view.begin()
        view.draw({puppet,pose,x:0,east},factor,mode,false,0,alpha)
        view.finish()
      }
      draw('silhouette')
      const temp=document.createElement('canvas')
      temp.width=stage.width
      temp.height=stage.height
      const raster=temp.getContext('2d')
      raster.drawImage(stage,0,0)
      const pixels=raster.getImageData(0,0,temp.width,temp.height).data
      const sections = {full:[0,95,0,95],skull:[0,95,5,49],center:[32,62,54,75],waistAndArms:[0,95,54,79],legs:[0,95,80,91],ground:[0,95,91,91]}
      const counts={}
      const mask=ctx.createImageData(96,120)
      for(const [name,[x0,x1,y0,y1]] of Object.entries(sections)) {
        const region={original:0,proxy:0,missing:0,outside:0}
        for(let y=y0+24;y<=y1+24;y++)for(let x=x0;x<=x1;x++) {
          const i=4*(y*96+x)
          const src=bg.some((c,j)=>reference[i+j]!==c)
          const center=4*((factor*y+factor/2)*temp.width+factor*x+factor/2)
          const proxy=pixels[center+3]>=128
          if(src)region.original++
          if(proxy)region.proxy++
          if(src&&!proxy)region.missing++
          if(!src&&proxy)region.outside++
          mask.data.set(src===proxy ? src?[23,55,64,255]:[193,209,206,255] :
            src?[200,79,56,255]:[35,133,158,255],i)
        }
        counts[name]=region
      }
      report.push({east,counts})
      ctx.fillStyle='#c1d1ce'
      ctx.fillRect(96,row,288,120)
      const tile=(x)=>ctx.drawImage(stage,0,0,96*factor,116*factor,x,row,96,116)
      tile(96)
      ctx.putImageData(mask,192,row)
      ctx.drawImage(source,0,row,96,120,288,row,96,120)
      draw('solid',.52)
      tile(288)
    }
    view.destroy()
    return {report,png:canvas.toDataURL().split(',')[1]}
  },readFileSync(dir+'approved-board-1.png','base64'))
  console.log(JSON.stringify(report))
  if(process.argv.includes('--write')){
    writeFileSync(dir+'human-areas.json',JSON.stringify(report,null,2)+'\n')
    writeFileSync(dir+'human-areas.png',Buffer.from(png,'base64'))
  } else assert.deepEqual(report,JSON.parse(readFileSync(dir+'human-areas.json','utf8')))
} finally { await browser.close() }
