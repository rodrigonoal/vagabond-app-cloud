import { fps, reelPasses } from './reel-passes.mjs'
import { graphSlot } from './calibrations.mjs'
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { encoder } from './encoder.mjs'

const address = process.env.STUDIO_URL || 'http://localhost:5173'
const browser = await chromium.launch()
const page = await browser.newPage()
const family = process.argv[2]
const wardrobe=family==='outfits'
const vest=family==='vest'||wardrobe
const output = 'docs/marionette/comparisons/'+(vest?'human':family)+'/'
const studies = family && ['feminine','masculine'].flatMap(gender=>{
  const fit = JSON.parse(readFileSync(output+gender+'-fit.json'))
  const graph=fit.graph??'biped'
  const study = JSON.parse(readFileSync(output+gender+'-study.json')).studies[graphSlot(fit)]
  return [{id:fit.profile,profile:fit.profile,graph},{id:fit.id,profile:fit.profile,graph,study}]
})
if(vest){
  const male=studies.at(-1)
  studies.splice(0,studies.length,...(wardrobe?['vest','court','heavy-armor']:['skeleton','vest','gloves']).map(id=>({...male,id,illustration:id!=='skeleton',outfit:wardrobe?id:'vest'})))
}
const dest = vest?output+family+'.webm':studies ? output+'sequence.webm' : 'docs/marionette/evidence/controls.webm'
try {
  await page.goto(address+'/marionette.html?pose')
  await page.locator('.studio').waitFor()
  const capture = await page.evaluateHandle(async studies=>{
    const {sampleSequence} = await import('/src/marionette/sequence.ts')
    const {PoseStage} = await import('/src/marionette/pose-stage.ts')
    const {Puppet} = await import('/src/marionette/puppet.ts')
    const {sampleBody} = await import('/src/marionette/solve.ts')
    const {skeleton} = await import('/src/marionette/body.ts')
    const {profiles} = await import('/src/marionette/proportions.ts')
    const width=studies?1536:1584, height=studies?340:236
    const stage = document.createElement('canvas')
    const view = new PoseStage(stage)
    view.resize(width,height)
    const sheet = document.createElement('canvas')
    sheet.width=width
    sheet.height=height
    const ctx = sheet.getContext('2d')
    const {HumanVest,vestReference}=await import('/src/marionette/human-vest.ts')
    const forms = studies ? studies.map(({id,profile,graph,study,illustration,outfit})=>({
      illustration:illustration?new HumanVest({...vestReference,outfit},false,id==='gloves'):undefined,
      id,study,puppet:new Puppet(skeleton(profile,graph,study?.proportions))
    })) : [...profiles,'wing','centaur','water','acid'].map(id=>{
      const graph=id==='wing'||id==='centaur'?id:'biped'
      const fluid=id==='water'||id==='acid'?id:undefined
      return {id,fluid,puppet:new Puppet(skeleton(profiles.includes(id)?id:'standard',graph))}
    })
    return ({action,phase,east,bones,armor})=>{
      ctx.fillStyle='#c1d1ce'
      ctx.fillRect(0,0,width,height)
      ctx.fillStyle='#20343c'
      ctx.font='bold 14px sans-serif'
      ctx.fillText('MARIONETTE    /    '+action.toUpperCase()+'    /    '+(east?'EAST':'WEST')+'    /    '+Math.round(phase*100)+'%',20,22)
      ctx.fillRect(0,height-44,width,44)
      ctx.fillStyle='#fff4d5'
      ctx.textAlign='center'
      view.begin()
      forms.forEach(({id,fluid,puppet,study,illustration},i)=>{
        const margin=studies?260:120
        const x=margin+(width-2*margin)*i/(forms.length-1)
        const pose=action==='sequence' ? sampleSequence(puppet.definition,phase,study) : sampleBody(puppet.definition,{...study,action,phase})
        if(pose.failures.length)throw Error(id+' '+action+' '+pose.failures)
        const extras=armor?['beard','hood','pauldron','collar','plates','cloak']:study?.extras
        view.draw({puppet,pose,illustration,x:x-width/2,east,fluid,extras,mounts:study,heavy:study?.heavy},studies?(puppet.definition.graph==='wing'?2.15:2.4):1.17,'solid',bones,phase,1)
        ctx.fillText(id,x,height-18)
      })
      view.finish()
      ctx.drawImage(stage,0,0)
      ctx.textAlign='left'
      return sheet.toDataURL('image/jpeg',.95).split(',')[1]
    }
  },studies)
  const video=encoder(dest,fps)
  let frames=0
  try {
    for(const [action,seconds,east,bones,armor] of reelPasses(family)) {
      const total=seconds*fps
      for(let i=0;i<total;i++) {
        const bytes=await capture.evaluate((draw,arg)=>draw(arg),{action,phase:i/(total-1),east,bones,armor})
        await video.frame(bytes)
        frames++
      }
    }
  } finally { await video.finish() }
  console.log(dest,frames,'frames at',fps,'fps')
} finally { await browser.close() }
