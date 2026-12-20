// Construct registered alternatives one adjustment at a time, in native coordinates.
// Crown and chin are estimates. Covered landmarks are not raw pixel measurements.
import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'

const family=process.argv[2]
assert(['elf','dwarf','orc','harpy','centaur'].includes(family),'Choose elf, dwarf, orc, harpy or centaur')
const output='docs/marionette/comparisons/'+family+'/'
const write=process.argv.includes('--write')
const source='docs/marionette/originals/'
const {revision,sheets}=JSON.parse(readFileSync(source+'index.json'))
const save=(name,data)=>{
  if(write)writeFileSync(output+name,data)
  else if (typeof data==='string')assert.equal(readFileSync(output+name,'utf8').replaceAll('\r\n','\n'),data,name)
  else assert(readFileSync(output+name).equals(data),name)
}
const wing={graph:'wing',span:22/31,shoulder:55,chin:52,feet:[[32.5,92],[58.5,92]],arm:1,hip:.85,leg:.95,foot:1.1875}
const horse={graph:'centaur',arm:.82}
const candidates=family==='centaur'?[
  {...horse,id:'centaur/feminine',profile:'slender',span:19/31,crown:13,chin:43,width:28,iris:33,shoulder:47,
    leg:27/26,feet:[[29.5,92],[15,92],[67,92],[49,92]],trot:[[29.5,92],[17.5,85],[67,92],[48,88]]},
  {...horse,id:'centaur/masculine',profile:'standard',span:23/31,crown:14,chin:44,width:29,iris:31.5,shoulder:49,
    leg:25/26,feet:[[35.5,92],[19,92],[68,92],[49,92]],trot:[[35.5,92],[21.5,86],[68,92],[48,87]]},
]:family==='harpy'?[
  {...wing,id:'harpy/feminine',profile:'slender',crown:17,iris:43.06,width:36},
  {...wing,id:'harpy/masculine',profile:'standard',crown:16,iris:42.61,width:37},
]:family==='orc'?[
  {id:'orc/feminine',profile:'broad',crown:9,chin:50,iris:30.21,shoulder:55,feet:[[24.5,92],[61.5,92]],
    width:43,span:1.22,foot:1.1875},
  {id:'orc/masculine',profile:'broad',crown:11,chin:53,iris:33.05,shoulder:58,feet:[[28,92],[66.5,92]],
    width:47,span:1.3,foot:1.5},
]:family==='dwarf'?[
  {id:'dwarf/feminine',profile:'short-standard',crown:18,chin:56,iris:41.79,shoulder:62,feet:[[29,92],[68,92]],
    width:41,span:1,arm:.9,leg:.82,foot:1.25,hip:1.36},
  {id:'dwarf/masculine',profile:'short-broad',crown:16,chin:60,iris:41.08,shoulder:64,feet:[[29.5,92],[66.5,92]],
    width:45,span:1.25,arm:.86,leg:.74,foot:1.3125,hip:1.31},
]:[
  {id:'elf/feminine',profile:'very-slender',crown:8,chin:44,iris:33.7,shoulder:51,feet:[[40,92],[51,90]]},
  {id:'elf/masculine',profile:'slender',crown:10,chin:48,iris:37.73,shoulder:54,feet:[[33.5,92],[61,92]]},
]
const graphSlot=entry=>entry.graph?entry.id:entry.profile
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
      for(const field of ['span','leg','foot','hip','arm']){
        if(entry[field]===undefined || d[field]===entry[field])continue
        d[field]=entry[field]
        record(field)
      }
      d.height=(92-crown-(horse?8*d.leg:0))/87
      record('height')
      const vertical=(chin-crown)/49
      d.skullHeight=vertical/d.head
      record('skull')
      d.eyeLine=(iris-crown)/((chin-crown)*.625)
      record('eyes')
      d.neckLength=(shoulder-crown-46*vertical+2*d.arm)/(8*d.arm)
      record('neck')
      d.skullWidth=(entry.width??(entry.id==='elf/feminine'?35:37))/(48*d.head)
      record('width')
      const eyes=measurements.cleanest ? measurements.cleanCuts[measurements.cleanest.hair].iris : measurements.cuts.crop.iris
      if(eyes.center[1]!==iris) throw Error('Iris measurement drift '+entry.id)
      d.eyeShift=eyes.center[0]-((horse?30:46)-4.375*d.head)
      record('eye X')
      const definition=skeleton(profile,graph,d)
      const rest=restPose(definition)
      const {near,far}=measurements.results.vest
      for(const [side,{center:[x,y]}] of [['right',near],['left',far]]){
        const wrist=rest[side+'Wrist'].clone()
        wrist.x+=x-48-rest[side+'Palm'].x
        wrist.y+=92-y-rest[side+'Palm'].y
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
      support('stance',feet)
      if(entry.id==='elf/feminine'){
        targets.rightKnee=[-2,10,12]
        targets.leftKnee=[0,10,6]
        record('bend')
      }
      const failures={}
      for(const action of actions) {
        if (action==='flight' && graph!=='wing')continue
        for(let i=0;i<=100;i++){
          const pose=sampleBody(definition,{action,phase:i/100,targets,armAction:'rest'})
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
          const pose=sampleBody(puppet.definition,{action:'rest',phase:0,targets:col.targets})
          stage.begin()
          stage.draw({puppet,pose,x:0,east},1,'solid',false,0,1)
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
      return {columns,failures,frames}
    },{entry,measurements,sheet,image})
    const {frames,columns,failures}=result
    for(const [side,base64] of Object.entries(frames))save(gender+'-fit-'+side+'.png',Buffer.from(base64,'base64'))
    save(gender+'-fit.json',JSON.stringify({revision,...entry,columns,failures},null,2)+'\n')
    assert.deepEqual(failures,{},id+' motion constraints')
    for (const column of columns)assert.deepEqual(column.violations,[],id+' '+column.label)
    const last=columns.at(-1)
    const study=structuredClone(initial)
    study.studies[graphSlot(entry)]={proportions:last.proportions,targets:last.targets,armAction:'rest'}
    save(gender+'-study.json',JSON.stringify(study,null,2)+'\n')
    if(entry.trot){
      const trot=structuredClone(study)
      trot.studies[graphSlot(entry)].targets=columns.find(col=>col.label==='trot').targets
      save(gender+'-trot.json',JSON.stringify(trot,null,2)+'\n')
    }
    console.log(id,columns.map(col=>col.violations.length),Object.keys(failures))
  }
} finally { await browser.close() }
