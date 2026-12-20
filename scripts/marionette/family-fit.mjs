import { calibrations, graphSlot } from './calibrations.mjs'
// Construct registered alternatives one adjustment at a time, in native coordinates.
// Crown and chin are estimates. Covered landmarks are not raw pixel measurements.
import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'

const family=process.argv[2]
const candidates=calibrations.filter(entry=>entry.id.split('/')[0]===family)
assert.equal(candidates.length,2,'Choose one measured family')
const output='docs/marionette/comparisons/'+family+'/'
const write=process.argv.includes('--write')
const source='docs/marionette/originals/'
const {revision,sheets}=JSON.parse(readFileSync(source+'index.json'))
const save=(name,data)=>{
  if(write)writeFileSync(output+name,data)
  else if (typeof data==='string')assert.equal(readFileSync(output+name,'utf8').replaceAll('\r\n','\n'),data,name)
  else assert(readFileSync(output+name).equals(data),name)
}
const browser=await chromium.launch()
try {
  const page=await browser.newPage()
  await page.goto((process.env.STUDIO_URL||'http://localhost:5173')+'/marionette.html?pose')
  await page.locator('.studio').waitFor()
  await page.getByRole('button',{name:'Save',exact:true}).click()
  const initial=await page.evaluate(()=>JSON.parse(localStorage.getItem('marionette/posing/1')))
  for(const entry of candidates) {
    const {id,profile}=entry
    const gender=id.split('/')[1]
    const measurements=JSON.parse(readFileSync(output+gender+'-source.json','utf8'))
    assert.equal(measurements.revision,revision)
    const sheet=sheets[id]
    const image=readFileSync(source+sheet.file,'base64')
    const result=await page.evaluate(async ({entry,measurements,sheet,image})=>{
      const {PoseStage}=await import('/src/marionette/pose-stage.ts')
      const {Puppet}=await import('/src/marionette/puppet.ts')
      const {sampleBody,actions}=await import('/src/marionette/solve.ts')
      const {skeleton,dimensions,restPose}=await import('/src/marionette/body.ts')
      const {profile,graph='biped',crown,chin,iris,shoulder,feet}=entry
      const horse=graph==='centaur'
      const contacts=horse?['forerightHoof','foreleftHoof','hindrightHoof','hindleftHoof']:['rightSole','leftSole']
      const reference=new Image()
      reference.src='data:image/png;base64,'+image
      await reference.decode()
      const d={...dimensions[profile]}, targets={}, columns=[]
      const record=label=>{
        const rig=skeleton(profile,graph,d)
        const pose=sampleBody(rig,{action:'rest',phase:0,targets})
        const at=name=>[48+pose.points[name].x,92-pose.points[name].y].map(x=>+x.toFixed(3))
        const joints=Object.fromEntries(['crown','chin','iris','rightShoulder','leftShoulder','rightPalm','leftPalm',...contacts].map(id=>[id,at(id)]))
        columns.push({label,proportions:{...d},targets:structuredClone(targets),joints,violations:pose.failures})
      }
      record('baseline')
      for(const field of ['span','leg','foot','hip','arm','hand','wristLift','elbowMin','elbowMax']){
        if(entry[field]===undefined || d[field]===entry[field])continue
        d[field]=entry[field]
        record(field)
      }
      d.height=(92-crown-(horse?8*d.leg:0))/87
      record('height')
      const vertical=(chin-crown)/49
      d.skullHeight=vertical/d.head
      record('skull')
      d.eyeLine=((entry.eyeCenter?.[1]??iris)-crown)/((chin-crown)*.625)
      record('eyes')
      d.neckLength=(shoulder-crown-46*vertical+2*d.arm)/(8*d.arm)
      record('neck')
      d.skullWidth=(entry.width??(entry.id==='elf/feminine'?35:37))/(48*d.head)
      record('width')
      // Fix the ribcage first. A neck landmark can lie forward of the
      // chest or just behind it independently of the skull center.
      if(entry.chestX!==undefined){
        d.chestShift=entry.chestX-47.5
        record('chest X')
        d.neckShift=entry.neckX-entry.chestX+1.5
        record('neck X')
      }
      if(entry.muzzle===true || entry.heavy || entry.earRadii || entry.chestX!==undefined){
        const {estimated,observed}=measurements.measurements
        d.skullShift=estimated.skullX-(entry.neckX??46)
        record('skull X')
        d.chinShift=(estimated.chinX??observed.chinEdge[0])-estimated.skullX+7*d.head
        record('chin X')
      }
      const eyes=measurements.cleanest ? measurements.cleanCuts[measurements.cleanest.hair].iris : measurements.cuts.crop.iris
      if(eyes.center[1]!==iris) throw Error('Iris measurement drift '+entry.id)
      d.eyeShift=(entry.eyeCenter?.[0]??eyes.center[0])-((entry.neckX??(horse?30:46))+(d.skullShift??0)-4.375*d.head)
      record('eye X')
      const definition=skeleton(profile,graph,d)
      const rest=restPose(definition)
      const {near,far}=measurements.results[entry.outfit??'vest']
      for(const [side,{center:[x,y]}] of [['right',near],['left',far]]){
        const wrist=rest[side+'Wrist'].clone()
        // A common rest guard fits the human civilian outfits. Keep the
        // wrist depth and all non-rest trajectories on the original rig.
        if(entry.guardLift===0)continue
        if(entry.guardLift!==undefined)wrist.y=restPose(skeleton(profile,graph))[side+'Wrist'].y+entry.guardLift
        else {
          wrist.x+=x-48-rest[side+'Palm'].x
          wrist.y+=92-y-rest[side+'Palm'].y
        }
        targets[side+'Wrist']=wrist.toArray()
      }
      record('guard')
      function support(label,anchors){
        for(const [i,sole] of contacts.entries()){
          targets[sole]=[anchors[i][0]-48,92-anchors[i][1],rest[sole].z]
        }
        record(label)
      }
      if(entry.trot){
        targets.foreleftKnee=[-31,19,-10]
        support('trot',entry.trot)
        delete targets.foreleftKnee
      }
      if(entry.referenceFeet)support('source',entry.referenceFeet)
      support('stance',feet)
      if(entry.knees){
        targets.rightKnee=entry.knees[0]
        targets.leftKnee=entry.knees[1]
        record('bend')
      }
      // Measure from the solved skull in native source coordinates. Keep
      // the roots separate from the skull diameter and costume envelope.
      const attachments={}
      if(entry.grips)attachments.grips=entry.grips
      if(entry.shieldDrop)attachments.shieldDrop=entry.shieldDrop
      if(entry.hairEdge){
        const {estimated}=measurements.measurements
        const right=measurements.cleanCuts[measurements.cleanest.hair].headBounds[2]
        attachments.hairEdge=(right+1-estimated.skullX)/definition.head[0]
      }
      let branchOptions
      const kind=entry.bolts?'bolts':'crystals'
      if(entry.crystals || entry.bolts){
        const {points:{skull}}=sampleBody(definition,{action:'rest',phase:0,targets})
        const [w,h]=definition.head
        branchOptions=Object.fromEntries(Object.entries(measurements[kind]).map(([name,{axes}])=>
          [name,axes.map(({estimatedCenterline})=>{
            const path=estimatedCenterline.map(([x,y,r])=>[(x-48-skull.x)/w,(92-y-skull.y)/h,r])
            // The hair hides the socket between the skull and the cut.
            const [x,y,r]=path[0]
            const k=Math.min(.85,.38/Math.hypot(x,y))
            return [[x*k,y*k,r],...path]
          })]))
        attachments[kind]=branchOptions[measurements.cleanest.hair]
        attachments.extras=[entry.bolts?'wisp':'crystals']
        record(attachments.extras[0])
      }
      if(entry.wisps){
        const {points}=sampleBody(definition,{action:'rest',phase:0,targets})
        // Include the outlying outline in the expanded source render.
        if(attachments.hairEdge && entry.id==='air-kindled/feminine')attachments.hairEdge+=1/definition.head[0]
        attachments.wisps=measurements.measurements.estimated.wisps.map(({root,estimatedCenterline})=>({
          root,path:estimatedCenterline.map(([x,y,r])=>[x-48-points[root].x,92-y-points[root].y,r])
        }))
        attachments.extras=['wisp']
        record('wisp')
      }
      if(entry.crest){
        const {points:{skull}}=sampleBody(definition,{action:'rest',phase:0,targets})
        const [w,h]=definition.head
        // The broad hair band can contain the entire tip on a turn.
        // Leave the last 1.5 pixels of each link outside its bend.
        attachments.crest=measurements.measurements.estimated.crest.map(({estimatedBase,mid,tip,radii})=>{
          const bend=Math.min(radii[1],Math.hypot(tip[0]-mid[0],tip[1]-mid[1])-1.5)
          return [estimatedBase,mid,tip].map(([x,y],i)=>[(x-48-skull.x)/w,(92-y-skull.y)/h,i===1?bend:radii[i]])
        })
        attachments.extras=['crest']
        record('crest')
      }
      let hornOptions
      if(entry.horns){
        const {points:{skull}}=sampleBody(definition,{action:'rest',phase:0,targets})
        const [w,h]=definition.head
        const local=([x,y],width)=>[(x-48-skull.x)/w,(92-y-skull.y)/h,width/2]
        hornOptions=Object.fromEntries(Object.entries(measurements.hornCuts).map(([name,{horns}])=>
          [name,horns.flatMap(({estimatedAxis,estimatedWidths,branch})=>{
            const main=estimatedAxis.map((p,i)=>local(p,estimatedWidths[i]))
            // The first colored pixel may be several pixels above
            // the skull behind the hair. Seat the hidden root inside it.
            const [x,y,r]=main[0]
            const k=Math.min(.85,.38/Math.hypot(x,y))
            main.unshift([x*k,y*k,Math.max(3,r)])
            if(!branch)return [main]
            // Estimate a tapered tine where the fork joins the main horn.
            const tine=branch.map((p,i)=>local(p,1+3*(1-i/(branch.length-1))))
            return [main,tine]
          })]))
        attachments.horns=hornOptions[entry.horns]
        attachments.extras=['horns']
        record('horns')
      }
      if(entry.ears){
        const {points:{skull}}=sampleBody(definition,{action:'rest',phase:0,targets})
        const [w,h]=definition.head
        const long=entry.ears==='long-ears'
        const ears=measurements.ears?.[measurements.cleanest.hair]
        const axes=measurements.measurements?.observed?.ears
          ? measurements.measurements.observed.ears.map(({estimatedBase,tip})=>[...estimatedBase,...tip])
          : [ears.short,ears.long].map(({baseEstimate,tipSkin})=>[...baseEstimate,...tipSkin])
        attachments.ears=axes.map(axis=>axis.map((v,i)=>i%2?(92-skull.y-v)/h:(v-48-skull.x)/w))
        if(entry.earRadii)attachments.earRadii=entry.earRadii
        const module=long?'long-ears':'ears'
        attachments.extras=[module]
        record(module)
      }
      if(entry.muzzle){
        const {estimated,observed}=measurements.measurements
        const {points:{skull}}=sampleBody(definition,{action:'rest',phase:0,targets})
        const [w,h]=definition.head
        const axis=entry.muzzle===true ? [...estimated.snoutRoot,...observed.snout.tip.center]
          : [...entry.muzzle,...observed.nose.center]
        attachments.muzzle=axis.map((v,i)=>
          i%2?(92-skull.y-v)/h:(v-48-skull.x)/w)
        attachments.extras=[...(attachments.extras??[]),'muzzle']
        record('muzzle')
      }
      if(entry.tail){
        const {points:{pelvis}}=sampleBody(definition,{action:'rest',phase:0,targets})
        const {tail}=measurements.measurements.observed
        const knots=entry.tail===true ? tail.estimatedCenterline : [tail.firstSeen.center,...entry.tail,tail.tip.center]
        if(entry.radii && entry.radii.length!==knots.length)throw Error(entry.id+" tail radii")
        const chain=[[48+pelvis.x,92-pelvis.y],...knots]
        attachments.tail=knots.map(([x,y],i)=>[x-chain[i][0],chain[i][1]-y,...(entry.radii?[entry.radii[i]]:[])])
        if(entry.rigidTip)attachments.rigidTip=true
        if(!entry.tailless){
          attachments.extras=[...(attachments.extras??[]),'tail']
          record('tail')
        }
      }
      if(entry.heavy){
        attachments.heavy=true
        attachments.extras=['plates','pauldron']
        record('plates')
        record('pauldron')
      }
      if(entry.liquid){
        const [front,rear]=measurements.measurements.observed.soleWidths
        if(Math.abs(front-definition.foot)>1e-6)throw Error('Liquid contact width drift')
        const hair=measurements.cleanCuts[measurements.cleanest.hair]
        attachments.liquid={material:entry.liquid,rearScale:rear/front,lowFringe:hair.headBounds[3]>entry.shoulder-(entry.liquid==='water'?3:0)}
        record(entry.liquid)
      }
      const failures={}
      for(const action of actions) {
        if (action==='flight' && graph!=='wing' && !entry.wisps)continue
        for(let i=0;i<=100;i++){
          const pose=sampleBody(definition,{action,phase:i/100,targets,armAction:'rest',...attachments})
          if(['turn','walk','stop'].includes(action) && Math.abs(Math.min(...contacts.map(id=>pose.points[id].y)))>1e-8){
            throw Error('Unsupported step '+action+' '+i)
          }
          if(pose.failures.length) (failures[action]??=[]).push(i)
        }
      }
      const tile=document.createElement('canvas'), stage=new PoseStage(tile)
      const w=132,h=150
      stage.resize(w,h)
      const frames={}
      for(const east of [false,true]) {
        const board=document.createElement('canvas')
        board.width=w*columns.length
        board.height=h*5
        const ctx=board.getContext('2d')
        ctx.fillStyle='#c1d1ce'
        ctx.fillRect(0,0,board.width,board.height)
        for(const [i,col] of columns.entries()){
          const x=i*w
          const puppet=new Puppet(skeleton(profile,graph,col.proportions))
          const extras=attachments.extras?.includes(col.label)?attachments.extras.slice(0,attachments.extras.indexOf(col.label)+1):[]
          const pose=sampleBody(puppet.definition,{action:'rest',phase:0,targets:col.targets})
          stage.begin()
          stage.draw({puppet,pose,x:0,east,extras,mounts:entry.liquid && col.label!==entry.liquid?undefined:attachments,heavy:attachments.heavy},1,'solid',false,0,1)
          stage.finish()
          ctx.drawImage(tile,x,0)
          ctx.fillStyle='#20343c'
          ctx.font='bold 12px sans-serif'
          ctx.fillText(col.label,x+20,h-18)
          for(let index=0;index<4;index++){
            const y=h*(index+1)
            ctx.drawImage(reference,east?sheet.width:0,index*sheet.height,sheet.width,sheet.height,
              x+(w-sheet.width)/2,y+h-44-116,sheet.width,sheet.height)
            ctx.globalAlpha=.5
            ctx.drawImage(tile,x,y)
            ctx.globalAlpha=1
          }
        }
        frames[east?'east':'west']=board.toDataURL().split(',')[1]
      }
      stage.destroy()
      return {columns,failures,frames,attachments,hornOptions,branchOptions}
    },{entry,measurements,sheet,image})
    const {frames,columns,failures}=result
    for(const [side,base64] of Object.entries(frames))save(gender+'-fit-'+side+'.png',Buffer.from(base64,'base64'))
    save(gender+'-fit.json',JSON.stringify({revision,...entry,columns,failures},null,2)+'\n')
    assert.deepEqual(failures,{},id+' motion constraints')
    for (const column of columns)assert.deepEqual(column.violations,[],id+' '+column.label)
    const last=columns.at(-1)
    const study=structuredClone(initial)
    study.studies[graphSlot(entry)]={proportions:last.proportions,targets:last.targets,armAction:'rest',...result.attachments}
    save(gender+'-study.json',JSON.stringify(study,null,2)+'\n')
    const kind=entry.liquid?'gel':entry.bolts?'bolts':'crystals'
    const options=entry.liquid?measurements.gel:result.branchOptions
    for(const [name,paths] of Object.entries(options??{})){
      if(name===measurements.cleanest.hair)continue
      const variant=structuredClone(study)
      const option=variant.studies[graphSlot(entry)]
      const {iris,headBounds}=measurements.cleanCuts[name]
      const {skullX}=measurements.measurements.estimated
      const d=option.proportions
      if(!entry.liquid)option[kind]=paths
      else option.liquid.lowFringe=headBounds[3]>entry.shoulder-(entry.liquid==='water'?3:0)
      // The central braid needs the opposite clearance to the paired
      // side locks. Keep each bow posture with the measured haircut.
      if(entry.liquid==='acid' && gender==='feminine' && name==='crown')option.bowNeck=3
      if(entry.liquid==='water' && (name==='tidePools' || name==='drop' && gender==='masculine'))option.bowNeck=3
      if(entry.bolts && gender==='feminine' && name==='braids')option.bowNeck=3
      if(entry.crystals && name==='tips')option.bowNeck=1.5
      if(entry.crystals && name==='braids')option.bowNeck=-18
      option.hairEdge=(headBounds[2]+1-skullX)/entry.width
      d.eyeShift=iris.center[0]-(skullX-4.375*d.head)
      d.eyeLine=(iris.center[1]-entry.crown)/((entry.chin-entry.crown)*.625)
      save(gender+'-'+kind+'-'+name+'.json',JSON.stringify(variant,null,2)+'\n')
    }
    for(const [name,horns] of Object.entries(result.hornOptions??{})){
      if(entry.horns===name)continue
      const variant=structuredClone(study)
      const option=variant.studies[graphSlot(entry)]
      option.horns=horns
      // An alternate horn tile also replaces the illustrated face.
      // Keep its actual iris center in the variant's rest pose.
      const [x,y]=measurements.hornCuts[name].iris.center
      const d=option.proportions
      d.eyeShift=x-(measurements.measurements.estimated.skullX-4.375*d.head)
      d.eyeLine=(y-entry.crown)/((entry.chin-entry.crown)*.625)
      save(gender+'-horns-'+name+'.json',JSON.stringify(variant,null,2)+'\n')
    }
    if(entry.referenceFeet){
      const reference=structuredClone(study)
      const source=columns.find(col=>col.label==='source').targets
      Object.assign(reference.studies[graphSlot(entry)].targets,source)
      save(gender+'-reference-stance.json',JSON.stringify(reference,null,2)+'\n')
    }
    if(entry.trot){
      const trot=structuredClone(study)
      trot.studies[graphSlot(entry)].targets=columns.find(col=>col.label==='trot').targets
      save(gender+'-trot.json',JSON.stringify(trot,null,2)+'\n')
    }
    console.log(id,columns.map(col=>col.violations.length),Object.keys(failures))
  }
} finally { await browser.close() }
