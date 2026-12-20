// Compare the projected short bow to translated source mask pixels.
// This screen-space test does not infer collisions in world space.
import { strict as assert } from 'node:assert'
import { readFileSync, writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const family=process.argv[2]
const dir='docs/marionette/comparisons/'+family+'/'
const browser=await chromium.launch()
try {
  const page=await browser.newPage()
  await page.goto((process.env.STUDIO_URL||'http://localhost:5173')+'/marionette.html?pose')
  for(const gender of ['feminine','masculine']){
    const source=JSON.parse(readFileSync(dir+gender+'-source.json'))
    const hairBoard=family==='flame-kindled' || family==='air-kindled'
    const row=hairBoard?Object.keys(source.cleanCuts).indexOf(source.cleanest.hair):family==='kobold'?2:0
    assert(row>=0)
    const report=await page.evaluate(async ({sheet,guide,legacy,hairBoard,row})=>{
      const {sampleBody}=await import('/src/marionette/solve.ts')
      const {bowLimbs}=await import('/src/marionette/bow.ts')
      const {rig,study}=guide
      const image=new Image()
      image.src='data:image/png;base64,'+sheet
      await image.decode()
      const canvas=document.createElement('canvas')
      canvas.width=96
      canvas.height=120
      const ctx=canvas.getContext('2d')
      // The kobold vest mask lives on row 3. New isolated head boards
      // separate the two ears and the muzzle on a single row.
      function readMask(tile){
        ctx.clearRect(0,0,96,120)
        ctx.drawImage(image,96*tile,row*120,96,120,0,0,96,120)
        const rgba=ctx.getImageData(0,0,96,120).data
        const pixels=[]
        for(let i=0;i<96*120;i++){
          if([0,1,2].some(c=>rgba[4*i+c]!==rgba[c]))pixels.push([i%96+.5-48,116-Math.floor(i/96)-.5])
        }
        return pixels
      }
      const pixels=readMask(hairBoard || legacy?1:4),head=readMask(0)
      if(!pixels.length || head.length<=pixels.length)throw Error('Empty or mismatched head mask')
      const rest=sampleBody(rig,{...study,action:'rest',phase:0}).points
      function measure(calibration,mask=pixels){
        const result={}
        for(let i=0;i<=200;i++){
          const phase=i/200
          const pose=sampleBody(rig,{...calibration,action:'bow',phase})
          if(pose.failures.length)throw Error('Bow failure at '+phase+' '+pose.failures)
          const p=pose.points
          const [upper]=bowLimbs(p)
          const segments={
            string:[[p.bowString,p.bowUpper,.6]],
            wood:upper.slice(1).map((b,j)=>[upper[j],b,1.4]),
          }
          for(const [name,path] of Object.entries(segments)){
            const record=result[name]??={minimum:Infinity,peakCoverage:0,phase:0}
            let covered=0
            for(const [u,v] of mask){
              const x=u+p.skull.x-rest.skull.x,y=v+p.skull.y-rest.skull.y
              let gap=Infinity
              for(const [a,b,r] of path){
                const dx=b.x-a.x,dy=b.y-a.y
                const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy)))
                gap=Math.min(gap,Math.hypot(x-a.x-t*dx,y-a.y-t*dy)-r)
              }
              if(gap<=0)covered++
              if(gap<record.minimum){record.minimum=gap;record.phase=phase}
            }
            record.peakCoverage=Math.max(record.peakCoverage,covered)
          }
        }
        for(const row of Object.values(result))row.minimum=+row.minimum.toFixed(4)
        return result
      }
      if(hairBoard)return {id:guide.id,frames:201,pixels:pixels.length,headPixels:head.length,
        standardHead:measure({...study,crest:undefined,wisps:undefined},head),fitted:measure(study),head:measure(study,head)}
      return {id:guide.id,frames:201,pixels:pixels.length,standard:measure({...study,muzzle:undefined}),fitted:measure(study),head:measure(study,head),
        ...(!legacy && {standardHead:measure({...study,muzzle:undefined},head)})}
    },{hairBoard,row,legacy:family==='kobold',sheet:readFileSync(dir+gender+(family==='kobold'?'-source-parts.png':family==='flame-kindled'?'-source-crests.png':family==='air-kindled'?'-source-wisps.png':'-source-ears.png'),'base64'),
      guide:JSON.parse(readFileSync('docs/marionette/guides/'+family+'-'+gender+'.json'))})
    if(!hairBoard)assert.equal(report.pixels,source.measurements.observed.snout?.mask.n??source.measurements.observed.muzzlePigment.n)
    console.log(report)
    for(const row of Object.values(report.head)){
      assert.equal(row.peakCoverage,0)
      if(family!=='kobold')assert(row.minimum>1)
    }
    for(const row of Object.values(report.fitted)){
      assert.equal(row.peakCoverage,0)
      assert(row.minimum>1)
    }
    const file=dir+gender+'-bow.json'
    if(process.argv.includes('--write'))writeFileSync(file,JSON.stringify(report,null,2)+'\n')
    else assert.deepEqual(JSON.parse(readFileSync(file)),report)
  }
} finally { await browser.close() }
