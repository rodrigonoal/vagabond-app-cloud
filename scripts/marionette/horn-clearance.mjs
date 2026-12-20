// Reproject the isolated head materials in skull space. Hair overlap is
// reported separately from the face, fang, iris and exposed horn pigments.
import { strict as assert } from 'node:assert'
import { readFileSync,writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const family=process.argv[2]
const ice=family==='frost-kindled'
const spark=family==='spark-kindled'
const liquid=['acid-kindled','water-kindled'].includes(family)
const kind=liquid?'gel':ice?'crystals':spark?'bolts':'horns'
assert(liquid || ice || spark || ['fiend','draken'].includes(family),'Provide a fitted horn, liquid, bolt or crystal family')
const dir='docs/marionette/comparisons/'+family+'/'
const write=process.argv.includes('--write')
const read=file=>JSON.parse(readFileSync(file+'.json'))
const browser=await chromium.launch()
try {
  const page=await browser.newPage()
  await page.goto((process.env.STUDIO_URL||'http://localhost:5173')+'/marionette.html?pose')
  for(const gender of ['feminine','masculine']){
    const prefix=dir+gender
    const source=read(prefix+'-source')
    const {rig}=read('docs/marionette/guides/'+family+'-'+gender)
    const cases=Object.keys(liquid || ice || spark?source[kind]:source.hornCuts).map(name=>({
      name,study:read(prefix+(name===(liquid || ice || spark?source.cleanest.hair:source.defaults.hornShape)?'-study':'-'+kind+'-'+name)).studies[rig.profile],
      count:liquid?source.gel[name].fullHead.n:ice || spark?source[kind][name].head.n:source.hornCuts[name].full.n,
      accentPixels:liquid?source.gel[name].iris.n:ice?source.crystals[name].ice.n:spark?source.bolts[name].mask.n:0,
    }))
    const {report,board}=await page.evaluate(async ({sheet,profile,cases,ice,spark,liquid})=>{
      const {PoseStage}=await import('/src/marionette/pose-stage.ts')
      const {skeleton}=await import('/src/marionette/body.ts')
      const {Puppet}=await import('/src/marionette/puppet.ts')
      const {sampleBody}=await import('/src/marionette/solve.ts')
      const {bowLimbs}=await import('/src/marionette/bow.ts')
      const image=new Image()
      image.src='data:image/png;base64,'+sheet
      await image.decode()
      const scratch=document.createElement('canvas').getContext('2d')
      function mask(row,col){
        scratch.drawImage(image,96*col,120*row,96,120,0,0,96,120)
        const rgba=scratch.getImageData(0,0,96,120).data
        const pixels=[]
        for(let i=0;i<96*120;i++){
          if([0,1,2].some(c=>rgba[4*i+c]!==rgba[c]))pixels.push([i%96+.5-48,115.5-Math.floor(i/96)])
        }
        return pixels
      }
      const w=168,h=162
      const canvas=document.createElement('canvas'),stage=new PoseStage(canvas)
      stage.resize(w,h)
      const frames=[['rest',0],['turn',.25],['sword',.54],['staff',0],['staff',.52],['bow',.61]]
      if(liquid)frames.push(['crouch',.5],['crouch',.72],['stop',.16])
      if(spark)frames.push(['punch',.345],['punch',.52])
      if(ice)frames.push(['stop',.58],['shield',.54])
      const board=document.createElement('canvas')
      board.width=116+w*frames.length
      board.height=h*2*cases.length
      const ctx=board.getContext('2d')
      ctx.fillStyle='#c1d1ce'
      ctx.fillRect(0,0,board.width,board.height)
      ctx.font='bold 11px sans-serif'
      const report={}
      for(const [row,{name,study,count,accentPixels}] of cases.entries()){
        const rig=skeleton(profile,'biped',study.proportions)
        const puppet=new Puppet(rig)
        const full=mask(row,liquid?8:0)
        if(full.length!==count)throw Error('Incorrect head tile '+name)
        if(accentPixels && mask(row,liquid?2:1).length!==accentPixels)throw Error('Incorrect accent mask '+name)
        const face=(liquid?[2]:accentPixels?[1,2,3]:[1,2,3,4]).flatMap(col=>mask(row,col))
        if(!face.length)throw Error('Empty face mask')
        const rest=sampleBody(rig,{...study,action:'rest',phase:0}).points
        const gaps={},overlap={},handMargins=liquid?{}:undefined
        for(const action of ['sword','bow','staff',...(spark || liquid?['cast','punch']:[])]){
          for(let tick=0;tick<=200;tick++){
            const phase=tick/200
            const pose=sampleBody(rig,{...study,action,phase})
            if(pose.failures.length)throw Error([name,action,phase,...pose.failures].join(' '))
            const p=pose.points
            const paths=[]
            if((spark || liquid) && ['staff','cast','punch'].includes(action)){
              paths.push([action+'Palm',p.rightGrip,p.rightGrip,rig.palm*1.41])
              // Include the complete square of each outline pixel. Keep
              // the larger open-hand envelope even on the closed grip.
              if(liquid)for(const side of ['right','left']){
                const grip=p[side+'Grip']
                const dx=p.skull.x-rest.skull.x-grip.x,dy=p.skull.y-rest.skull.y-grip.y
                const rx=rig.palm*1.41,ry=rig.palm*1.32
                const key=action+'-'+side
                let minimum=handMargins[key]??Infinity
                for(const [x,y] of full){
                  const u=Math.max(0,Math.abs(x+dx)-.5)
                  const v=Math.max(0,Math.abs(y+dy)-.5)
                  if(v>ry+minimum)continue
                  minimum=Math.min(minimum,(Math.hypot(u/rx,v/ry)-1)*ry)
                }
                handMargins[key]=minimum
              }
            }
            if(action==='staff'){
              paths.push(['shaft',p.staffFoot,p.leftTip,1.6],['gem',p.leftTip,p.leftTip,5])
            }else if(action==='sword'){
              if(!pose.sword)continue
              const a=p.rightBase,b=p.rightGrip
              const x=(a.y-b.y)*.9,y=(b.x-a.x)*.9
              paths.push(['guard',{x:a.x-x,y:a.y-y},{x:a.x+x,y:a.y+y},1.2],['palm',b,b,rig.palm*1.41],
                ['blade',a,p.rightTip,2.4])
            }else if(action==='bow'){
              const [upper]=bowLimbs(p)
              paths.push(['string',p.bowString,p.bowUpper,.6],...upper.slice(1).map((b,j)=>['wood',upper[j],b,1.4]))
            }
            for(const [key,a,b,radius] of paths){
              const dx=b.x-a.x,dy=b.y-a.y
              const x=p.skull.x-rest.skull.x-a.x,y=p.skull.y-rest.skull.y-a.y
              const distance=([u,v])=>{
                const t=Math.max(0,Math.min(1,((x+u)*dx+(y+v)*dy)/(dx*dx+dy*dy||1)))
                return Math.hypot(u+x-t*dx,v+y-t*dy)-radius
              }
              let gap=gaps[key]??Infinity
              for(const pixel of face)gap=Math.min(gap,distance(pixel))
              gaps[key]=gap
              let covered=0
              for(const pixel of full)if(distance(pixel)<0)covered++
              overlap[key]=Math.max(covered,overlap[key]??0)
            }
          }
        }
        for(const key of Object.keys(gaps))gaps[key]=+gaps[key].toFixed(4)
        if(liquid)for(const key of Object.keys(handMargins))handMargins[key]=+handMargins[key].toFixed(4)
        report[name]={gaps,maxHeadPixelsPerSegment:overlap,...(liquid?{handMargins}:{})}
        for(const east of [false,true]){
          const y=h*(2*row+Number(east))
          ctx.drawImage(image,96*(5+Number(east)),120*row,96,120,10,y+2,96,120)
          ctx.fillStyle='#20343c'
          ctx.fillText(name+' / '+(east?'east':'west'),10,y+h-14)
          for(const [col,[action,phase]] of frames.entries()){
            const pose=sampleBody(rig,{...study,action,phase})
            const x=116+w*col
            stage.begin()
            const mantle=ice && (action==='stop' || action==='shield')
            const extras=mantle?['cloak','collar',...study.extras]:study.extras
            stage.draw({puppet,pose,x:0,east,extras,mounts:study},1,'solid',false,phase,1)
            stage.finish()
            ctx.fillStyle='#597974'
            ctx.fillRect(x,y+h-44,w,1)
            ctx.drawImage(canvas,x,y)
            ctx.fillStyle='#20343c'
            ctx.fillText((mantle?'mantle / ':'')+action+' '+phase,x+12,y+h-14)
          }
        }
      }
      stage.destroy()
      return {report,board:board.toDataURL().split(',')[1]}
    },{sheet:readFileSync(prefix+'-source-'+(liquid?'contour':kind)+'.png','base64'),profile:rig.profile,cases,ice,spark,liquid})
    for(const [name,{gaps,maxHeadPixelsPerSegment,handMargins}] of Object.entries(report)){
      if(liquid)for(const [key,value] of Object.entries(handMargins))assert(value>0,[name,key,value].join(' '))
      if(ice)assert(Object.values(maxHeadPixelsPerSegment).every(n=>n===0),gender+' '+name+' touches ice or hair')
      // Only the foreground shaft may pass over a long rear lock.
      if(spark || liquid)for(const [part,count] of Object.entries(maxHeadPixelsPerSegment)){
        if(part==='shaft' && (liquid || name==='tied' || name==='windswept'))continue
        assert.equal(count,0,[gender,name,part].join(' '))
      }
      console.log(gender,name,gaps,maxHeadPixelsPerSegment)
      for(const gap of Object.values(gaps))assert(gap>1 && Number.isFinite(gap))
    }
    const filename=prefix+'-'+kind
    const bytes=Buffer.from(board,'base64')
    if(write){
      writeFileSync(filename+'.json',JSON.stringify(report,null,2)+'\n')
      writeFileSync(filename+'.png',bytes)
    }else{
      assert.deepEqual(read(filename),report)
      assert(readFileSync(filename+'.png').equals(bytes),filename)
    }
  }
} finally {
  await browser.close()
}
