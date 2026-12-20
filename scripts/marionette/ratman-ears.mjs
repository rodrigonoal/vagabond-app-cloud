// Reconstruct each pair of ear mounts from the native isolated tiles.
// Compare the whole head including the fine whiskers against moving props.
import { strict as assert } from 'node:assert'
import { readFileSync,writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const dir='docs/marionette/comparisons/ratman/'
const write=process.argv.includes('--write')
const browser=await chromium.launch()
try {
  const page=await browser.newPage()
  await page.goto((process.env.STUDIO_URL||'http://localhost:5173')+'/marionette.html?pose')
  for(const gender of ['feminine','masculine']){
    const prefix=dir+gender
    const source=JSON.parse(readFileSync(prefix+'-source.json'))
    const {images,report}=await page.evaluate(async ({sets,sheet,guide,reference})=>{
      const {PoseStage}=await import('/src/marionette/pose-stage.ts')
      const {Puppet}=await import('/src/marionette/puppet.ts')
      const {sampleBody}=await import('/src/marionette/solve.ts')
      const {readMounts,controls}=await import('/src/marionette/volumes.ts')
      const {rig,study}=guide
      const image=new Image()
      image.src='data:image/png;base64,'+sheet
      await image.decode()
      const scratch=document.createElement('canvas'),source=scratch.getContext('2d')
      function pixels(row,col){
        source.drawImage(image,96*col,120*row,96,120,0,0,96,120)
        const rgba=source.getImageData(0,0,96,120).data
        const result=[]
        for(let i=0;i<96*120;i++){
          if([0,1,2].some(c=>rgba[4*i+c]!==rgba[c]))result.push([i%96+.5,Math.floor(i/96)-24])
        }
        return result
      }
      const rest=sampleBody(rig,{...study,action:'rest',phase:0}).points
      const puppet=new Puppet(rig)
      const w=148,h=155
      const canvas=document.createElement('canvas'),stage=new PoseStage(canvas)
      stage.resize(w,h)
      const frames=[['rest',0],['crouch',.5],['sword',.54],['shield',.54],['staff',.52]]
      const boards=[false,true].map(()=>{
        const board=document.createElement('canvas')
        board.width=116+w*frames.length
        board.height=h*sets.length
        const ctx=board.getContext('2d')
        ctx.fillStyle='#c1d1ce'
        ctx.fillRect(0,0,board.width,board.height)
        ctx.font='bold 11px sans-serif'
        return ctx
      })
      const report={}
      for(const [name,set] of sets){
        const row=set.pair/2
        const far=pixels(row,0),near=pixels(row,1)
        const mask=[...far,...near,...pixels(row,2)]
        const earRadii=[],ears=[]
        for(const [i,tile] of [set.far,set.near].entries()){
          const ink=i?near:far
          const [left,top,right]=tile.bbox
          const tip=ink.filter(([,v])=>v===top).map(([u])=>u)
          if(!tip.length || ink.length!==tile.n)throw Error('Incorrect ear tile '+name)
          // For the reference pair retain the measured peak. An oblique
          // point is a poor center for a circular clearance envelope.
          const u=set.pair===reference?(Math.min(...tip)+Math.max(...tip))/2:(left+right+1)/2
          earRadii.push((right+1-left)/2)
          ears.push([...study.ears[i].slice(0,2),(u-48-rest.skull.x)/rig.head[0],(92-top-rest.skull.y)/rig.head[1]])
        }
        const mounts=readMounts({...study,ears,earRadii})
        const fit={...study,...mounts}
        let tailError=0
        const gaps={}
        for(const action of ['crouch','sword','shield','staff']){
          let gap=Infinity,guard=Infinity,palm=Infinity
          for(let tick=0;tick<=200;tick++){
            const phase=tick/200
            const pose=sampleBody(rig,{...fit,action,phase})
            if(pose.failures.length)throw Error([name,action,phase,...pose.failures].join(' '))
            const p=pose.points
            if(action==='crouch'){
              const links=controls(rig,pose,fit.extras,phase,mounts).filter(v=>v.module==='tail')
              let previous=p.pelvis
              for(const [i,{a,b}] of links.entries()){
                const [x,y]=fit.tail[i]
                tailError=Math.max(tailError,a.distanceTo(previous),Math.abs(a.distanceTo(b)-Math.hypot(x,y)))
                previous=b
              }
              continue
            }
            const staff=action==='staff'
            if(!staff && !pose.sword)continue
            const a=staff?p.leftTip:p.rightBase
            const b=staff?a:p.rightTip
            const dx=b.x-a.x,dy=b.y-a.y
            const bx=a.x-p.rightGrip.x,by=a.y-p.rightGrip.y
            const x=p.skull.x-rest.skull.x-48-a.x,y=p.skull.y-rest.skull.y+91.5-a.y
            for(const [u,v] of mask){
              const t=staff?0:Math.min(1,Math.max(0,((u+x)*dx+(y-v)*dy)/(dx*dx+dy*dy)))
              gap=Math.min(gap,Math.hypot(u+x-t*dx,y-v-t*dy)-(staff?5:2.4-2.25*t))
              if(!staff){
                // Tapered blade, transverse guard and a conservative circle
                // enclosing the glove match the three parts in pose-stage.
                const s=Math.max(-.9,Math.min(.9,((u+x)*by-(y-v)*bx)/(bx*bx+by*by)))
                guard=Math.min(guard,Math.hypot(u+x-s*by,y-v+s*bx)-1.2)
                palm=Math.min(palm,Math.hypot(u+x+bx,y-v+by)-rig.palm*1.41)
              }
            }
          }
          if(action!=='crouch')gaps[action]=+gap.toFixed(4)
          if(action==='sword' || action==='shield'){
            gaps[action+'Guard']=+guard.toFixed(4)
            gaps[action+'Hand']=+palm.toFixed(4)
          }
        }
        report[name]={ears,earRadii,gaps,tailError:+tailError.toFixed(8)}
        for(const [i,ctx] of boards.entries()){
          const y=h*row
          ctx.drawImage(image,96*(3+i),120*row,96,120,10,y+6,96,120)
          ctx.fillStyle='#20343c'
          ctx.fillText(name,10,y+h-14)
          for(const [col,[action,phase]] of frames.entries()){
            const pose=sampleBody(rig,{...fit,action,phase})
            stage.begin()
            stage.draw({puppet,pose,x:0,east:!!i,extras:fit.extras,mounts},1,'solid',false,phase,1)
            stage.finish()
            const x=116+col*w
            ctx.fillStyle='#597974'
            ctx.fillRect(x,y+h-44,w,1)
            ctx.drawImage(canvas,x,y)
            ctx.fillStyle='#20343c'
            ctx.fillText(action,x+12,y+h-14)
          }
        }
      }
      stage.destroy()
      return {images:boards.map(ctx=>ctx.canvas.toDataURL().split(',')[1]),report}
    },{reference:source.measurements.observed.ears[0].slot,sets:Object.entries(source.earSets),sheet:readFileSync(prefix+'-source-ear-sets.png','base64'),
      guide:JSON.parse(readFileSync('docs/marionette/guides/ratman-'+gender+'.json'))})
    assert.equal(Object.keys(report).length,8)
    for(const [name,{gaps,tailError}] of Object.entries(report)){
      console.log(gender,name,gaps)
      assert.equal(tailError,0)
      for(const gap of Object.values(gaps))assert(gap>1 && Number.isFinite(gap))
    }
    const filename=prefix+'-ear-sets.json'
    if(write)writeFileSync(filename,JSON.stringify(report,null,2)+'\n')
    else assert.deepEqual(JSON.parse(readFileSync(filename)),report)
    for(const [i,side] of ['west','east'].entries()){
      const path=prefix+'-ear-sets-'+side+'.png'
      const bytes=Buffer.from(images[i],'base64')
      if(write)writeFileSync(path,bytes)
      else assert(readFileSync(path).equals(bytes),path)
    }
  }
} finally {
  await browser.close()
}
