import { chromium } from '@playwright/test'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'

const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || (process.platform==='win32'
  ? join(process.env.LOCALAPPDATA,'ms-playwright')
  : join(homedir(),process.platform==='darwin'?'Library/Caches/ms-playwright':'.cache/ms-playwright'))
const folder = existsSync(cache) && readdirSync(cache).filter(id=>id.startsWith('ffmpeg-')).sort().at(-1)
const ffmpeg = process.env.FFMPEG || (folder && join(cache,folder,process.platform==='win32'?'ffmpeg-win64.exe':process.platform==='darwin'?'ffmpeg-mac':'ffmpeg-linux')) || 'ffmpeg'
const address = process.env.STUDIO_URL || 'http://localhost:5173'
const browser = await chromium.launch()
const page = await browser.newPage()
const fps = 24
const family = process.argv[2]
const output = 'docs/marionette/comparisons/'+family+'/'
const studies = family && ['feminine','masculine'].flatMap(gender=>{
  const fit = JSON.parse(readFileSync(output+gender+'-fit.json'))
  const graph=fit.graph??'biped'
  const study = JSON.parse(readFileSync(output+gender+'-study.json')).studies[fit.graph?fit.id:fit.profile]
  return [{id:fit.profile,profile:fit.profile,graph},{id:fit.id,profile:fit.profile,graph,study}]
})
const dest = studies ? output+'sequence.webm' : 'docs/marionette/evidence/controls.webm'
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
    const forms = studies ? studies.map(({id,profile,graph,study})=>({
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
      forms.forEach(({id,fluid,puppet,study},i)=>{
        const margin=studies?260:120
        const x=margin+(width-2*margin)*i/(forms.length-1)
        const pose=action==='sequence' ? sampleSequence(puppet.definition,phase,study) : sampleBody(puppet.definition,{...study,action,phase})
        if(pose.failures.length)throw Error(id+' '+action+' '+pose.failures)
        const extras=armor?['beard','hood','pauldron','collar','plates','cloak']:undefined
        view.draw({puppet,pose,x:x-width/2,east,fluid,extras},studies?(puppet.definition.graph==='wing'?2.15:2.4):1.17,'solid',bones,phase,1)
        ctx.fillText(id,x,height-18)
      })
      view.finish()
      ctx.drawImage(stage,0,0)
      ctx.textAlign='left'
      return sheet.toDataURL('image/jpeg',.95).split(',')[1]
    }
  },studies)
  const proc=spawn(ffmpeg,['-hide_banner','-loglevel','error','-y','-f','image2pipe','-c:v','mjpeg','-r',String(fps),
    '-i','pipe:0','-an','-c:v','libvpx-vp9','-pix_fmt','yuv420p','-deadline','realtime','-cpu-used','6','-b:v','1900k',dest],
    {windowsHide:true,stdio:['pipe','ignore','inherit']})
  const done=once(proc,'exit')
  let frames=0
  try {
    const passes=[['sequence',7.5,false,false],['sequence',7.5,true,false]]
    if(family==='harpy')passes.push(['flight',3,false,false],['flight',3,true,false])
    for(const [action,seconds,east,bones,armor] of studies ? passes : [
      ['sword',2.5,false,false],['sword',2.5,true,true],['walk',1,false,false],
      ['stop',1,false,false],['turn',5.5,false,false],['reach',1.5,true,false],
      ['axe',2,false,false],['spear',1.5,true,false],['bow',2,false,false],
      ['staff',1.5,true,false],['flight',3,false,false],['crouch',1.5,false,false],
      ['punch',1.5,false,false],['brawl',1.5,true,true],['axe',2,true,false,true],
    ]) {
      const total=seconds*fps
      for(let i=0;i<total;i++) {
        const bytes=await capture.evaluate((draw,arg)=>draw(arg),{action,phase:i/(total-1),east,bones,armor})
        if(!proc.stdin.write(Buffer.from(bytes,'base64'))) await once(proc.stdin,'drain')
        frames++
      }
    }
  } finally { proc.stdin.end() }
  const [code] = await done
  if(code)throw Error('Encoder exited '+code)
  console.log(dest,frames,'frames at',fps,'fps')
} finally { await browser.close() }
