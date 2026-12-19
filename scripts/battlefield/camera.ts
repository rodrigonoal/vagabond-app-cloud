import {chromium} from '@playwright/test'
import {writeFile} from 'node:fs/promises'
import {openDisplay,viewport} from './workload'
const browser=await chromium.launch({args:['--enable-gpu']})
try{
  const page=await browser.newPage(viewport(false))
  await openDisplay(page,60)
  await page.waitForTimeout(800)
  const runs=await page.evaluate(async()=>{
    const board=document.querySelector<HTMLElement>('.gm-public-map')!
    const canvas=board.querySelector<HTMLCanvasElement>('canvas[data-battlefield]')!
    const view=document.querySelector<HTMLElement>('.gm-public-viewport')!
    const stage=document.querySelector<HTMLElement>('.gm-public-stage')!
    const frame=()=>new Promise<number>(resolve=>requestAnimationFrame(resolve))
    const result=[]
    const style=document.createElement('style')
    document.head.append(style)
    const startWidth=parseFloat(board.style.getPropertyValue('--gm-cell'))
    const cases=[
      ['normal',''],
      ['fixed surround','.gm-public-stage[data-diorama]{background:none}.gm-public-viewport{background:radial-gradient(ellipse at 50% 45%,#564453,#302837 72%,#231d2b)}'],
      ['omit label paint','.gm-public-marker-label {visibility:hidden}'],
      ['omit all controls','.gm-public-map .gm-public-marker {display:none!important}'],
      ['no board CSS paint','.gm-public-stage[data-diorama],.gm-public-map.gm-grid[data-diorama]{background:none!important;box-shadow:none!important}'],
      ['restore','']
    ]
    for(const [name,css] of cases){
      style.textContent=css
      board.style.setProperty('--gm-cell',startWidth*2+'px')
      await new Promise(resolve=>setTimeout(resolve,300))
      view.scrollLeft=(view.scrollWidth-view.clientWidth)*.35
      const samples=[]
      const before=Number(canvas.dataset.draws)
      const ticks:number[]=[]
      let last=performance.now()
      const timer=setInterval(()=>{const now=performance.now();ticks.push(now-last);last=now},10)
      const start=await frame()
      let prev=start
      for(let i=0;i<600;i++){
        const now=await frame()
        if(now-start>=4700)break
        const scale=1.6+.36*Math.cos(i*.085)
        samples.push({i,ms:Math.round(now-prev),zoom:+scale.toFixed(2)})
        prev=now
        board.style.setProperty('--gm-cell',startWidth*scale+'px')
      }
      clearInterval(timer)
      result.push({name,draws:Number(canvas.dataset.draws)-before,fps:+(samples.length*1000/(prev-start)).toFixed(1),worstTimer:Math.round(Math.max(...ticks)),stageWidth:stage.clientWidth,gaps:samples.filter(s=>s.ms>70)})
    }
    return result
  })
  console.log(runs)
  await writeFile('docs/pixi/camera.json',JSON.stringify(runs,null,2)+'\n')
}finally{await browser.close()}
