// Capture the real GM diorama and its presentation at one CSS pixel per
// output pixel. Seek the local study in each window without editing a token.
import { chromium } from '@playwright/test'
import { strict as assert } from 'node:assert'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { battleFixture } from '../../tests/fixtures/gm-battle'
import { encoder } from './encoder.mjs'

const browser=await chromium.launch()
const fps=24
const dest='docs/marionette/evidence/formation.webm'
try{
  const {table,hero,encounter}=battleFixture()
  hero.combat.sprite={ancestry:'human',gender:'masculine',appearance:{
    trimColor:'jade',skin:'sand',hair:'bare',dye:'copper',eyes:'teal',beard:'none',detail:'plain',outfit:'vest',fabric:'teal',
  }}
  table.heroes=[hero]
  const token=encounter.tokens[0]
  Object.assign(token,{x:1,y:3,facing:'west',publication:{visible:true}})
  Object.assign(encounter,{tokens:[token],heroIds:[hero.id],enemies:[],columns:15,rows:8})
  delete encounter.lighting
  const gm=await browser.newPage({viewport:{width:1680,height:1080}})
  await gm.addInitScript(([key,data])=>{
    localStorage.setItem(key,data)
    localStorage.setItem('vagabond-gm-presentation-settings',JSON.stringify({idleAnimations:false}))
  },[gmStorageKey,gmBackup(table)])
  await gm.goto((process.env.STUDIO_URL||'http://localhost:5173')+'/mesa-local/gm?battlefield=3d')
  await gm.getByRole('button',{name:'Diorama',exact:true}).first().click()
  const [player]=await Promise.all([gm.waitForEvent('popup'),gm.getByRole('button',{name:'Exibir aos jogadores'}).click()])
  await player.setViewportSize({width:1320,height:900})
  const frames=[]
  for(const window of [gm,player]){
    const grid=window.locator('.gm-grid')
    const scene=grid.locator('canvas[data-engine=three3d][data-battlefield=ready]')
    await scene.waitFor()
    await window.evaluate(async()=>document.fonts.ready)
    assert.equal(await scene.getAttribute('data-actor-ids'),String(token.id))
    const {x,y,width,height}=await grid.boundingBox()
    // The fixture is on row three of eight. Include the presentation
    // name and health bar above the reference actor.
    const center=y+height/2-width/30
    const clip={x:Math.round(x),y:Math.round(center-110),width:Math.round(width),height:220}
    assert(clip.x>=0 && clip.y>=0 && clip.width<=1320)
    console.log(window===gm?'GM':'player',clip)
    frames.push(async (phase,east)=>{
      await grid.evaluate((board,detail)=>new Promise((resolve,reject)=>{
        const mesh=board.querySelector('canvas[data-engine=three3d][data-battlefield=ready]')
        board.dispatchEvent(new CustomEvent('marionette-study',{detail}))
        const started=performance.now()
        function ready(){
          const p=mesh.marionetteProjection
          if(p?.phase===detail.phase && p.east===detail.east && p.cast && p.samples.length===6)return resolve()
          if(performance.now()-started>10000)return reject(Error('Projection stalled at '+detail.phase))
          requestAnimationFrame(ready)
        }
        requestAnimationFrame(ready)
      }),{token:token.id,action:'sequence',phase,east,cast:true})
      return (await window.screenshot({clip,type:'jpeg',quality:98})).toString('base64')
    })
  }
  const mixer=await browser.newPage()
  const composite=await mixer.evaluateHandle(()=>{
    const canvas=document.createElement('canvas')
    canvas.width=1320
    canvas.height=540
    const ctx=canvas.getContext('2d')
    return async ({images,east,time})=>{
      ctx.fillStyle='#192e36'
      ctx.fillRect(0,0,1320,540)
      ctx.font='bold 16px sans-serif'
      ctx.fillStyle='#ffdb96'
      ctx.fillText('MARIONETTE     /     '+(east?'EAST':'WEST')+'     /     '+time.toFixed(2)+' s',24,28)
      ctx.textAlign='right'
      ctx.fillStyle='#dde9e4'
      ctx.fillText('Human     ·     Elf     ·     Orc     ·     Dwarf     ·     Harpy     ·     Centaur',1296,28)
      ctx.textAlign='left'
      for(const [i,src] of images.entries()){
        const image=new Image()
        image.src='data:image/jpeg;base64,'+src
        await image.decode()
        const y=44+250*i
        ctx.drawImage(image,Math.round((1320-image.width)/2),y)
        ctx.fillText((i?'Player':'GM')+'     /     '+(image.width/15).toFixed(2)+' px per cell',24,y+240)
      }
      return canvas.toDataURL('image/jpeg',.98).split(',')[1]
    }
  })
  const video=encoder(dest,fps)
  try {
    for(const east of [false,true])for(let i=0;i<180;i++){
      const images=await Promise.all(frames.map(render=>render(i/179,east)))
      await video.frame(await composite.evaluate((draw,arg)=>draw(arg),{images,east,time:i/179*7.5}))
      if(i%30===0)console.log(east?'east':'west',i)
    }
  }finally{await video.finish()}
  console.log(dest,360,'frames at',fps,'fps')
}finally{await browser.close()}
