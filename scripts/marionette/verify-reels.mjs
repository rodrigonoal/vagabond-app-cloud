import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
import { calibrations } from './calibrations.mjs'
import { fps, reelPasses } from './reel-passes.mjs'

// A decoding and motion smoke test. Never count this as an artwork review.
const families=new Set(calibrations.map(row=>row.id.split('/')[0]))
const reels=[
  ['comparisons/human/outfits',1536,340,reelPasses('outfits')],
  ['comparisons/human/vest',1536,340,reelPasses('vest')],
  ['evidence/controls',1584,236,reelPasses()],
  ['evidence/formation',1320,540,[['west',7.5],['east',7.5]]],
  ...Array.from(families,id=>['comparisons/'+id+'/sequence',1536,340,reelPasses(id)]),
]
const browser=await chromium.launch()
try {
  const page=await browser.newPage()
  for(const [name,width,height,passes] of reels){
    const data=readFileSync('docs/marionette/'+name+'.webm','base64')
    const report=await page.evaluate(async ({data,passes,table,vest})=>{
      const video=document.createElement('video')
      function wait(event) {
        return new Promise((resolve,reject)=>{
          const timeout=setTimeout(()=>reject(Error('Video stalled on '+event)),15000)
          video.onerror=()=>reject(Error(video.error?.message || 'Decode failed'))
          video.addEventListener(event,()=>{clearTimeout(timeout);resolve()},{once:true})
        })
      }
      const ready=wait('loadeddata')
      video.src='data:video/webm;base64,'+data
      await ready
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
      canvas.width=video.videoWidth
      canvas.height=video.videoHeight
      // Exclude the clock and labels. Test the GM and player rows independently.
      const regions=table?[[44,220],[294,220]]:vest?[[36,260,0,512],[36,260,512,512],[36,260,1024,512]]:[[36,canvas.height-80]]
      async function sample(time) {
        const ready=wait('seeked')
        video.currentTime=time
        await ready
        ctx.drawImage(video,0,0)
        return regions.map(([y,h,x=0,w=canvas.width])=>ctx.getImageData(x,y,w,h).data)
      }
      const changes=[]
      let start=0
      for(const [action,length] of passes){
        const first=await sample(start+.06*length)
        const middle=await sample(start+.48*length)
        first.forEach((rgba,index)=>{
          let changed=0
          for(let i=0;i<rgba.length;i+=4){
            if(Math.abs(rgba[i+1]-middle[index][i+1])>48)changed++
          }
          changes.push({action,start,index,changed})
        })
        start+=length
      }
      await sample(start-.04)
      return {duration:video.duration,size:[canvas.width,canvas.height],changes}
    },{data,passes,table:name==='evidence/formation',vest:name==='comparisons/human/vest'||name==='comparisons/human/outfits'})
    assert.deepEqual(report.size,[width,height],name)
    const expected=passes.reduce((sum,[,seconds])=>sum+seconds,0)
    assert(Math.abs(report.duration-expected)<1/fps,name+' duration '+report.duration)
    for(const delta of report.changes)assert(delta.changed>40,name+' '+JSON.stringify(delta))
    console.log(name,report.duration,'seconds,',report.changes.length,'motion checks')
  }
} finally { await browser.close() }
