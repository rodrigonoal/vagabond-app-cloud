// Run for one family at a time. Review the unlabelled boards before opening
// the reference overlays or the key. Scores are geometric measurements only.
import { chromium } from '@playwright/test'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'

const root='docs/marionette/'
const {revision,bodies}=JSON.parse(readFileSync(root+'catalog.json','utf8'))
const {sheets,revision:original}=JSON.parse(readFileSync(root+'originals/index.json','utf8'))
assert.equal(original,revision)
const family=process.argv[2]
const entries=bodies.filter(b=>b.id.split('/')[0]===family)
assert.equal(entries.length,2,'Provide one catalog family, e.g. human')
const output=root+'comparisons/'+family+'/'
const write=process.argv.includes('--write')
if(write) mkdirSync(output,{recursive:true})
const browser=await chromium.launch()
try {
  const page=await browser.newPage()
  await page.goto((process.env.STUDIO_URL||'http://localhost:5173')+'/marionette.html?pose')
  await page.locator('.studio').waitFor()
  for (const body of entries) {
    const {id,graph,candidate,alternate}=body
    const second=family==='ratman'?'short-slender':alternate
    const parents=second && second!==candidate
      ? (id.endsWith('feminine')?[second,candidate]:[candidate,second])
      : undefined
    // The isolated Grimalkin crowns sit above both short candidates.
    if(family==='grimalkin')parents.splice(1,0,...(id.endsWith('feminine')?['slender','standard']:['standard','slender']))
    const sheet=sheets[id]
    const row=Math.max(0,sheet.variants.findIndex(([key,value])=>key==='outfit' && value==='vest'))
    const image=readFileSync(root+'originals/'+sheet.file,'base64')
    const {boards,profiles,details,guard}=await page.evaluate(async ({graph,candidate,id,sheet,row,image,parents})=>{
      const {PoseStage}=await import('/src/marionette/pose-stage.ts')
      const {Puppet}=await import('/src/marionette/puppet.ts')
      const {sampleBody}=await import('/src/marionette/solve.ts')
      const {skeleton,dimensions}=await import('/src/marionette/body.ts')
      const source=new Image()
      source.src='data:image/png;base64,'+image
      await source.decode()
      const rigTemplate=graph==='wing'?{...dimensions[candidate],span:.75}:graph==='centaur'?{...dimensions[candidate],span:id.endsWith('feminine')?.61:.74}:dimensions[candidate]
      const order=[[-.08,.08,0],[.08,0,-.08],[0,-.08,.08]][Array.from(id).reduce((n,c)=>n+c.charCodeAt(0),0)%3]
      const profiles=order.map(delta=>({...rigTemplate,span:+(rigTemplate.span+delta).toFixed(2)}))
      const models=profiles.map(d=>new Puppet(skeleton(candidate,graph,d)))
      const frames=[['rest',0],['sword',.28],['sword',.66],['axe',.52],['punch',.52],['bow',.6]]
      const width=192, height=164
      const canvas=document.createElement('canvas')
      canvas.width=width*3
      canvas.height=height*frames.length
      const ctx=canvas.getContext('2d')
      const stage=document.createElement('canvas')
      const view=new PoseStage(stage)
      view.resize(width,height)
      const boards={},details=[]
      for (const east of [false,true]) {
        const facing=east?'east':'west'
        const sx=east?sheet.width:0
        ctx.fillStyle='#c1d1ce'
        ctx.fillRect(0,0,canvas.width,canvas.height)
        for(const [j,[action,phase]] of frames.entries()) {
          const y=j*height
          ctx.fillStyle='#597974'
          ctx.fillRect(0,y+height-44,canvas.width,1)
          for(const [i,puppet] of models.entries()) {
            const pose=sampleBody(puppet.definition,{action,phase})
            view.begin()
            const p=view.draw({puppet,pose,x:0,east},1,'solid',false,phase,1)
            view.finish()
            const x=i*width
            ctx.drawImage(stage,x,y)
            details.push({facing,action,phase,column:i,failures:pose.failures,
              grip:[p.rightGrip.x,44-p.rightGrip.y].map(n=>+n.toFixed(3))})
          }
        }
        boards[facing+'-blind']=canvas.toDataURL()
        // Overlay only the neutral pose. The source contains no keyed motion.
        ctx.globalAlpha=.5
        for(let i=0;i<3;i++)ctx.drawImage(source,sx,row*sheet.height,sheet.width,sheet.height,
          i*width+(width-sheet.width)/2,height-44-116,sheet.width,sheet.height)
        ctx.globalAlpha=1
        const reference=document.createElement('canvas')
        reference.width=canvas.width
        reference.height=height+sheet.height
        const ref=reference.getContext('2d')
        ref.fillStyle='#c1d1ce'
        ref.fillRect(0,0,reference.width,reference.height)
        ref.drawImage(canvas,0,0,canvas.width,height,0,0,canvas.width,height)
        ref.drawImage(source,sx,row*sheet.height,sheet.width,sheet.height,
          (reference.width-sheet.width)/2,height,sheet.width,sheet.height)
        boards[facing+'-reference']=reference.toDataURL()
      }
      // Compare whole parent profiles separately from the isolated span
      // sweep. Only the neutral frame has an authored reference.
      if(parents){
        const actions=[['rest',0],['crouch',.5],['walk',.75],['staff',.52]]
        const paired=parents.map(profile=>new Puppet(skeleton(profile,graph)))
        canvas.width=width*paired.length
        canvas.height=height*actions.length
        for(const east of [false,true]){
          const facing=east?'east':'west'
          ctx.fillStyle='#c1d1ce'
          ctx.fillRect(0,0,canvas.width,canvas.height)
          for(const [i,puppet] of paired.entries())for(const [j,[action,phase]] of actions.entries()){
            const pose=sampleBody(puppet.definition,{action,phase})
            if(pose.failures.length)throw Error(id+' '+parents[i]+' '+action+' '+pose.failures)
            view.begin()
            view.draw({puppet,pose,x:0,east},1,'solid',false,phase,1)
            view.finish()
            ctx.drawImage(stage,i*width,j*height)
          }
          boards[facing+'-parents']=canvas.toDataURL()
          ctx.globalAlpha=.5
          for(const i of paired.keys()){
            ctx.drawImage(source,east?sheet.width:0,row*sheet.height,sheet.width,sheet.height,
              i*width+(width-sheet.width)/2,height-44-116,sheet.width,sheet.height)
          }
          ctx.globalAlpha=1
          boards[facing+'-parents-overlay']=canvas.toDataURL()
        }
      }
      // Test a higher neutral guard independently of bone lengths or span.
      const guard=[]
      if (id==='human/feminine') {
        const puppet = new Puppet(skeleton(candidate,graph))
        const base=sampleBody(puppet.definition,{action:'rest',phase:0}).points
        const options=[4.5,0,2.25,3.75]
        const rows=sheet.variants.flatMap(([key,value],i)=>key==='outfit' && ['vest','court','coat','scarf'].includes(value)?[i]:[])
        for(const east of [false,true]) {
          const study=document.createElement('canvas')
          study.width=width*options.length
          study.height=height*(rows.length+1)
          const art=study.getContext('2d')
          art.fillStyle='#c1d1ce'
          art.fillRect(0,0,study.width,study.height)
          for(const [i,lift] of options.entries()) {
            const targets={}
            for (const id of ['leftWrist','rightWrist']){
              const point=base[id].clone()
              point.y+=lift
              targets[id]=point.toArray()
            }
            const pose=sampleBody(puppet.definition,{action:'rest',phase:0,targets})
            const points=pose.points
            guard.push({east,column:i,lift,targets,failures:pose.failures,
              palms:['rightPalm','leftPalm'].map(name=>[48+points[name].x*(east?-1:1),92-points[name].y])})
            view.begin()
            view.draw({puppet,pose,x:0,east},1,'solid',false,0,1)
            view.finish()
            const x=i*width
            art.drawImage(stage,x,0)
            for(const [j,index] of rows.entries()){
              const y=(j+1)*height
              art.drawImage(source,east?sheet.width:0,index*sheet.height,sheet.width,sheet.height,
                x+(width-sheet.width)/2,y+height-44-116,sheet.width,sheet.height)
              art.globalAlpha=.5
              art.drawImage(stage,x,y)
              art.globalAlpha=1
            }
          }
          boards[(east?'east':'west')+'-guard']=study.toDataURL()
        }
      }
      view.destroy()
      return {boards,profiles,details,guard}
    },{graph,candidate,id,sheet,row,image,parents})
    const prefix=output+id.split('/')[1]+'-'
    const report={revision,id,graph,candidate,sheet:sheet.file,row,variant:sheet.variants[row],parents,profiles,details,guard}
    const data=JSON.stringify(report,null,2)+'\n'
    if(write)writeFileSync(prefix+'key.json',data)
    else assert.equal(readFileSync(prefix+'key.json','utf8').replaceAll('\r\n','\n'),data)
    for (const [name,url] of Object.entries(boards)) {
      const file=prefix+name+'.png'
      const bytes=Buffer.from(url.split(',')[1],'base64')
      if(write)writeFileSync(file,bytes)
      else assert(readFileSync(file).equals(bytes),file)
    }
    assert(guard.every(g=>!g.failures.length))
    if (guard.length) {
      // Start from the editor's own schema, then load the saved neutral
      // targets into an isolated context with empty storage.
      await page.getByRole('button',{name:'Save',exact:true}).click()
      const study=await page.evaluate(()=>JSON.parse(localStorage.getItem('marionette/posing/1')))
      const fresh=await browser.newPage()
      await fresh.goto(page.url())
      await fresh.getByRole('button',{name:/^solo$/i}).click()
      await fresh.getByLabel('Motion').selectOption('rest')
      await fresh.getByLabel('Profile').selectOption(candidate)
      for (const {lift,targets} of guard.filter(g=>!g.east && g.lift===3.75)) {
        const path=prefix+'lift-'+lift+'.json'
        study.studies[candidate].targets=targets
        study.studies[candidate].armAction='rest'
        if(write)writeFileSync(path,JSON.stringify(study,null,2)+'\n')
        else assert.deepEqual(JSON.parse(readFileSync(path,'utf8')),study)
        await fresh.locator('input[accept=".json"]').setInputFiles(path)
        await fresh.getByText('Release targets (2)').waitFor()
        await fresh.getByRole('button',{name:'Save',exact:true}).click()
        const restored=await fresh.evaluate(()=>JSON.parse(localStorage.getItem('marionette/posing/1')))
        assert.deepEqual(restored,study)
        assert.equal(await fresh.getByRole('alert').count(),0)
        await fresh.getByRole('button',{name:'Reset profile',exact:true}).click()
        await fresh.getByText('Release targets (0)').waitFor()
      }
      await fresh.close()
    }
    console.log(id,details.length,'poses,',details.filter(d=>d.failures.length).length,'unreachable')
  }
} finally { await browser.close() }
