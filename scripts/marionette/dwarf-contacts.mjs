// Diagnostic mannequin controls only. Use the isolated original heads to
// measure screen-space overlap with the grip, without using them as skins.
import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'

const output='docs/marionette/comparisons/dwarf/'
const read=name=>JSON.parse(readFileSync(output+name+'.json','utf8'))
const female=read('feminine-study').studies['short-standard']
const male=read('masculine-study').studies['short-broad']
const {beards,revision}=read('masculine-source')
const source=readFileSync(output+'masculine-source-beards.png','base64')
const browser=await chromium.launch()
try {
  const page=await browser.newPage()
  await page.goto((process.env.STUDIO_URL||'http://localhost:5173')+'/marionette.html?pose')
  await page.locator('.studio').waitFor()
  const {images,report}=await page.evaluate(async ({female,male,beards,source})=>{
    const {PoseStage}=await import('/src/marionette/pose-stage.ts')
    const {Puppet}=await import('/src/marionette/puppet.ts')
    const {sampleBody}=await import('/src/marionette/solve.ts')
    const {skeleton}=await import('/src/marionette/body.ts')
    const images={},report={}
    const frames=[['rest',0],['sword',.28],['axe',.52],['spear',.52],['bow',.61],['staff',.52]]
    const models=[
      ['short standard','short-standard'],['short slender','short-slender'],
      ['female fit','short-standard',female],['male fit','short-broad',male],
      ['male + beard','short-broad',male,['beard']],
    ].map(([label,profile,study,extras])=>({label,study,extras,puppet:new Puppet(skeleton(profile,'biped',study?.proportions))}))
    const canvas=document.createElement('canvas'),stage=new PoseStage(canvas)
    const w=168,h=146
    stage.resize(w,h)
    for(const east of [false,true]){
      const board=document.createElement('canvas')
      board.width=w*frames.length
      board.height=h*models.length
      const ctx=board.getContext('2d')
      ctx.fillStyle='#c1d1ce'
      ctx.fillRect(0,0,board.width,board.height)
      for(const [row,{label,study,extras,puppet}] of models.entries()){
        const y=row*h
        ctx.fillStyle='#597974'
        ctx.fillRect(0,y+h-44,board.width,1)
        for(const [column,[action,phase]] of frames.entries()){
          const pose=sampleBody(puppet.definition,{...study,action,phase})
          if(pose.failures.length)throw Error(label+' '+action+' '+pose.failures)
          stage.begin()
          stage.draw({puppet,pose,x:0,east,extras},1,'solid',false,phase,1)
          stage.finish()
          const x=column*w
          ctx.drawImage(canvas,x,y)
          ctx.fillStyle='#20343c'
          ctx.font='bold 11px sans-serif'
          ctx.fillText(label+' / '+action,x+8,y+h-18)
        }
      }
      images[east?'east':'west']=board.toDataURL().split(',')[1]
    }
    stage.destroy()
    const rig=models[3].puppet.definition
    const base=sampleBody(rig,{...male,action:'rest',phase:0}).points
    const sheet=new Image()
    sheet.src='data:image/png;base64,'+source
    await sheet.decode()
    const tile=document.createElement('canvas')
    tile.width=96
    tile.height=120
    const ctx=tile.getContext('2d',{willReadFrequently:true})
    // At native size the second column is bare. Background alternates per
    // tile. Check the reconstructed silhouette against the isolated counts.
    for(const [index,[beard,variants]] of Object.entries(beards).entries()){
      ctx.drawImage(sheet,96,120*index,96,120,0,0,96,120)
      const pixel=new Uint32Array(ctx.getImageData(0,0,96,120).data.buffer)
      const opaque=pixel.reduce((sum,value)=>sum+Number(value!==pixel[0]),0)
      if(opaque!==variants.bare.head.n)throw Error(beard+' mask '+opaque+' expected '+variants.bare.head.n)
      const cases=[]
      for(const [action,phase] of frames){
        const {points}=sampleBody(rig,{...male,action,phase})
        const at=grip=>{
          const x=48+grip.x-(points.skull.x-base.skull.x)
          const y=116-grip.y+(points.skull.y-base.skull.y)
          let total=0,covered=0
          for(let j=Math.floor(y-5);j<=y+5;j++)for(let i=Math.floor(x-5);i<=x+5;i++){
            if(Math.hypot(i+.5-x,j+.5-y)>rig.palm)continue
            total++
            if(i>=0 && i<96 && j>=0 && j<120 && pixel[j*96+i]!==pixel[0])covered++
          }
          return {total,covered}
        }
        cases.push({action,phase,near:at(points.rightGrip),far:at(points.leftGrip)})
      }
      report[beard]={opaque,cases}
    }
    return {images,report}
  },{female,male,beards,source})
  const save=(file,data)=>{
    if(process.argv.includes('--write'))writeFileSync(output+file,data)
    else if(typeof data==='string')assert.equal(readFileSync(output+file,'utf8').replaceAll('\r\n','\n'),data,file)
    else assert(readFileSync(output+file).equals(data),file)
  }
  for(const [side,data] of Object.entries(images))save('contacts-'+side+'.png',Buffer.from(data,'base64'))
  save('overlap.json',JSON.stringify({revision,profile:'dwarf/masculine',hair:'bare',report},null,2)+'\n')
  for(const [key,{cases}] of Object.entries(report))console.log(key,cases.map(c=>c.near.covered+'/'+c.far.covered).join(' '))
} finally { await browser.close() }
