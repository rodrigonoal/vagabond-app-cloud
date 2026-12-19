import { chromium, expect } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { gmStorageKey } from '@vagabond/domain/gm-table'
import { gmPresentationSettingsKey } from '@vagabond/domain/gm-presentation'
import { spellVisuals } from '@vagabond/domain/gm-combat-effect'
import { climates, skies } from '@vagabond/domain/gm-atmosphere'
import { spells } from '@vagabond/rulebook/magic'
import { fixture, locationFixture, locations } from './fixture'

const check = process.argv.includes('--check')
const url = new URL(process.env.URL ?? 'http://127.0.0.1:4390')
if (!['localhost','127.0.0.1'].includes(url.hostname)) throw Error('Use a local preview')
const browser = await chromium.launch({ headless:check })
try {
  const environment=locations.find(name=>process.argv.includes('--'+name))
  const dense = process.argv.includes('--dense')
  const dark = process.argv.includes('--dark')
  const phone = process.argv.includes('--phone')
  const mono = process.argv.includes('--mono')
  const sample = environment ? locationFixture(environment) : fixture(32,dense,false,false,dark ? 'dark':'dim')
  const context = await browser.newContext({ viewport:{width:1440,height:960},hasTouch:phone })
  const gm = await context.newPage()
  await gm.addInitScript(([key,table,settingsKey,settings]) => {
    if (location.pathname !== '/mesa-local/gm') return
    localStorage.setItem(key,table)
    localStorage.setItem(settingsKey,settings)
  },[gmStorageKey,sample.stored,gmPresentationSettingsKey,JSON.stringify({...sample.settings,idleAnimations:false})])
  await gm.goto(new URL('/mesa-local/gm',url).href)
  const [player] = await Promise.all([context.waitForEvent('page'),gm.getByRole('button',{name:'Exibir aos jogadores'}).click()])
  const canvas = player.locator('canvas[data-battlefield=ready]')
  const grid = player.locator('.gm-public-map')
  await expect(canvas).toBeVisible()
  const visible = (await canvas.getAttribute('data-actor-ids'))!.split(',').map(Number)
  expect(visible).not.toContain(sample.privateId)
  const attacker = sample.paths[0].id
  const target = sample.board.tokens.find(token => token.kind === 'enemy' && visible.includes(token.id))!.id
  const measure = () => grid.evaluate(element => parseFloat(getComputedStyle(element).getPropertyValue('--gm-cell')))
  const fit = await measure()
  await player.setViewportSize(phone ? {width:390,height:844} : {width:Math.round(44+(1440-44)*54/fit),height:Math.round(70+(960-70)*54/fit)})
  if (phone) await expect.poll(measure).toBeLessThan(fit)
  else await expect.poll(async()=>Math.abs(54-await measure())).toBeLessThan(.1)
  if (mono) await player.evaluate(()=>document.documentElement.style.filter='grayscale(1)')
  await player.evaluate(()=>document.documentElement.style.setProperty('--gm-tempo','1'))
  const frames = await player.evaluate(async () => {
    const samples:number[]=[]
    let prior = await new Promise<number>(resolve=>requestAnimationFrame(resolve))
    for (let index=0; index<60; index++) {
      const now = await new Promise<number>(resolve=>requestAnimationFrame(resolve))
      samples.push(now-prior)
      prior = now
    }
    return samples
  })
  await context.clock.install({time:new Date('2026-01-01T00:00:00Z')})
  await context.clock.pauseAt(new Date('2026-01-01T00:00:02Z'))
  const controls = await browser.newPage({viewport:{width:1280,height:870}})
  type Request = {id:string;time:number;climate:string;sky:string;wind:number;intensity:number;zoom:number;pan:boolean;strip:boolean}
  let zoom = 0
  const render = async ({id,time,climate,sky,wind,intensity,zoom:level,pan,strip}:Request,
    times?:number[],clip?:{x:number;y:number;width:number;height:number}) => {
    if (!spells.some(spell=>spell.id===id)) throw Error('Unknown spell')
    await context.clock.runFor(1200)
    while (zoom!==level) {
      const step = Math.sign(level-zoom)
      await player.getByRole('button',{name:step>0?'Aumentar zoom':'Diminuir zoom'}).click()
      zoom+=step
      await context.clock.runFor(40)
    }
    if (pan) {
      const {width,height} = player.viewportSize()!
      await player.mouse.move(width/2,height/2)
      await player.mouse.down()
      for (const offset of [-70,-140,-70,0]) {
        await player.mouse.move(width/2+offset,height/2+offset/3,{steps:4})
        await context.clock.runFor(80)
      }
      await player.mouse.up()
    }
    await grid.evaluate((element,{event,preview})=>{
      window.dispatchEvent(new CustomEvent('battlefield-atmosphere',{detail:{preview}}))
      if (element.dispatchEvent(new CustomEvent('battlefield-impact',{detail:event,cancelable:true}))) throw Error('No native renderer')
    },{event:{visual:id,attacker,targets:[target],damageType:'magic',delivery:'remote',result:'contact',gesture:'cast'},
      preview:{climate,sky,wind,intensity,paused:true,seconds:0}})
    const shots:string[]=[]
    let prior=0
    for (const phase of times ?? (strip?[65,115,195,360,530,1050]:[time])) {
      await context.clock.runFor(phase-prior)
      prior=phase
      const image = clip ? await player.screenshot({clip}) : await canvas.screenshot()
      shots.push('data:image/png;base64,'+image.toString('base64'))
    }
    return shots
  }
  await controls.exposeFunction('renderFrame', render)
  await controls.setContent(`<!doctype html><html lang="en"><title>Living table | Seed 32</title>
    <style>body{background:#1b2121;color:#f8f0d9;font:15px Georgia;margin:16px}form,section{display:flex;flex-wrap:wrap;gap:12px;align-items:center}input,button,select{accent-color:#eeb666;padding:5px}img{max-width:100%}main{display:flex;gap:6px}main img{min-width:0;flex:1;object-fit:contain}section img{width:calc(33% - 10px)}canvas{background:#101918}output{color:#eeb666}</style>
    <form><input list="spells" aria-label="Spell" value="burn"><datalist id="spells">${spells.map(spell=>`<option value="${spell.id}">${spell.name} / ${spell.original}</option>`).join('')}</datalist>
    <select aria-label="Climate">${climates.map(value=>`<option>${value}</option>`).join('')}</select>
    <select aria-label="Light">${skies.map(value=>`<option>${value}</option>`).join('')}</select>
    <label>Wind<input type="range" min="-100" max="100" value="16"></label><label>Density<input type="range" min="0" max="100" value="45"></label>
    <label>Zoom<input type="range" min="-2" max="6" value="0"></label><label>Time<input type="range" min="16" max="1100" value="360"></label><output></output>
    <button>Replay</button><button>Pause</button><button>Slow</button><button>Pin A</button><button>Pan</button><button>Filmstrip</button><canvas width="180" height="44" title="Live rAF intervals before clock freeze, 1 px/ms"></canvas></form>
    <main><img alt="A" hidden><img alt="B"></main><section></section></html>`)
  await controls.addScriptTag({content:'window.__name=fn=>fn'})
  await controls.evaluate((intervals)=>{
    const plot=document.querySelector('canvas')!.getContext('2d')!
    intervals.forEach((value,index)=>{plot.fillStyle=value>20?'#ee9966':'#8dd7ba';plot.fillRect(index*3,44-value,2,value)})
    const form=document.querySelector('form')!
    const [spell,wind,intensity,zoom,time]=Array.from(form.querySelectorAll('input'))
    const [climate,sky]=Array.from(form.querySelectorAll('select'))
    const [pin,current]=Array.from(document.querySelectorAll('main img')) as HTMLImageElement[]
    const output=document.querySelector('output')!
    const strip=document.querySelector('section')!
    let playing=0, busy=false, pending:string|undefined
    async function draw(action='') {
      if (busy) { pending=action;return }
      busy=true
      form.setAttribute('aria-busy','true')
      try {
        const shots=await (window as unknown as {renderFrame:(request:Request)=>Promise<string[]>}).renderFrame({id:spell.value,
          time:+time.value,wind:+wind.value,intensity:+intensity.value,zoom:+zoom.value,climate:climate.value,sky:sky.value,
          pan:action==='Pan',strip:action==='Filmstrip'})
        if (shots.length===1) current.src=shots[0]
        else strip.replaceChildren(...shots.map((src,index)=>{const image=new Image();image.src=src;image.title=['65','115','195','360','530','1050'][index]+' ms';return image}))
        output.value=time.value+' ms'
      } catch (error) { output.value=String(error);playing=0 }
      finally { busy=false }
      if (pending!==undefined) { const next=pending;pending=undefined;void draw(next) }
      else if (playing && +time.value<1100) {time.value=String(+time.value+playing);void draw()}
      else { playing=0;form.setAttribute('aria-busy','false') }
    }
    form.onsubmit=event=>event.preventDefault()
    form.onchange=()=>{playing=0;void draw()}
    time.oninput=()=>{playing=0;void draw()}
    form.querySelectorAll('button').forEach(button=>button.onclick=()=>{
      playing=0
      const action=button.textContent!
      if (action==='Pause') return
      if (action==='Pin A') {pin.src=current.src;pin.hidden=false;return}
      if (action==='Replay'||action==='Slow') {time.value='16';playing=action==='Slow'?16:64}
      void draw(action)
    })
    void draw()
  },frames)
  if (environment) {
    const climate = {snowyLight:'sugarfall',iceCave:'cavern',woodlandCamp:'forest',sailingShip:'ship'}[environment]
    await controls.getByLabel('Climate').selectOption(climate)
    if (environment==='iceCave') await controls.getByLabel('Light',{exact:true}).selectOption('dusk')
  }
  await expect(controls.locator('main img').last()).toHaveAttribute('src',/^data:image/)
  if (check) {
    if (process.env.STUDY_DIR) {
      const output = process.env.STUDY_DIR
      await mkdir(output,{recursive:true})
      const marker = async (id:number) => (await grid.locator(`[data-token="${id}"]`).boundingBox())!
      const source = await marker(attacker), recipient = await marker(target)
      const movie = process.argv.includes('--clip')
      const cell=await measure()
      const center = (box:typeof source) => ({x:box.x+box.width/2,y:box.y+box.height*.7-cell/2})
      const end = center(recipient), start = movie ? center(source) : end
      const viewport = player.viewportSize()!
      const width = Math.min(viewport.width,2*Math.ceil((phone ? 46 : 84)+Math.abs(end.x-start.x)/2))
      const height = Math.min(viewport.height,2*Math.ceil((phone ? 46 : 76)+Math.abs(end.y-start.y)/2))
      for (const point of [start,end]) {
        expect(point.x).toBeGreaterThanOrEqual(0)
        expect(point.x).toBeLessThan(viewport.width)
        expect(point.y).toBeGreaterThanOrEqual(0)
        expect(point.y).toBeLessThan(viewport.height)
      }
      const clip = {width,height,x:Math.max(0,Math.min(viewport.width-width,Math.round((start.x+end.x-width)/2))),
        y:Math.max(0,Math.min(viewport.height-height,Math.round((start.y+end.y-height)/2)))}
      const times = movie ? Array.from({length:32},(_,index)=>(index+1)*32) : [304,352,400,464,528,624]
      const ids = process.env.STUDY_SPELLS?.split(',') ?? ['burn','zap','raise','ward','portal','frostburn']
      const frames:string[]=[]
      const climate = environment ? {snowyLight:'sugarfall',iceCave:'cavern',woodlandCamp:'forest',sailingShip:'ship'}[environment] : 'none'
      const sky = environment==='iceCave' ? 'dusk' : 'clear'
      await expect(controls.locator('form')).toHaveAttribute('aria-busy','false')
      for (const id of ids) {
        const shots=await render({id,time:0,climate,sky,wind:16,intensity:45,zoom:0,pan:false,strip:false},times,clip)
        if (movie) {
          for (const shot of shots) {
            const name = String(frames.length).padStart(4,'0')+'.png'
            await writeFile(join(output,name),Buffer.from(shot.split(',')[1],'base64'))
            frames.push(name)
          }
        } else frames.push(...shots)
      }
      if (!movie) {
        const sheet = await controls.evaluate(async ({frames,columns,width,height})=>{
          const canvas=document.createElement('canvas')
          canvas.width=columns*width
          canvas.height=frames.length/columns*height
          const context=canvas.getContext('2d')!
          for (const [index,frame] of frames.entries()) {
            const image=new Image()
            image.src=frame
            await image.decode()
            context.drawImage(image,index%columns*width,Math.floor(index/columns)*height)
          }
          return canvas.toDataURL()
        },{frames,columns:times.length,width,height})
        await writeFile(join(output,'contact.png'),Buffer.from(sheet.split(',')[1],'base64'))
      }
      const study={ids,times,seed:32,environment:environment ?? 'tavern',dense,dark,sky,climate,attacker,target,clip,cell,viewport,phone,mono}
      await writeFile(join(output,'study.json'),JSON.stringify(study,null,2))
      console.log(output,frames.length,study.cell,clip)
    }
    if (process.argv.includes('--atlas')) {
      const sweep = await player.evaluate(async ({ids,compact}) => {
        const modulePath = '/src/battlefield/spell-ink.ts'
        const { drawSpell, spellPixels: size, spellFrames: frames } = await import(modulePath)
        const surface = document.createElement('canvas')
        surface.width = surface.height = size
        const context = surface.getContext('2d', {willReadFrequently:true})!
        const sequences = new Set<string>()
        const problems: string[] = []
        for (const id of ids) {
          const images: string[] = []
          for (let frame = 0; frame < frames; frame++) {
            context.clearRect(0,0,size,size)
            drawSpell(context,id,frame/(frames-1),compact)
            const {data} = context.getImageData(0,0,size,size)
            let visible = false
            for (let pixel = 0; pixel < size * size; pixel++) {
              if (!data[pixel*4+3]) continue
              visible = true
              if (pixel < size || pixel >= size*(size-1) || pixel%size === 0 || pixel%size === size-1) {
                problems.push(`${id} ${frame}: edge`)
                break
              }
            }
            if (!visible) problems.push(`${id} ${frame}: blank`)
            images.push(surface.toDataURL())
          }
          const sequence = images.join('')
          if (sequences.has(sequence) || new Set(images).size < 2) problems.push(`${id}: duplicate or static`)
          sequences.add(sequence)
        }
        return { total: ids.length*frames, unique: sequences.size, problems }
      }, {ids:spellVisuals,compact:await measure()<32})
      console.log(sweep)
      expect(sweep.problems).toEqual([])
    }
    await expect(controls.locator('form')).toHaveAttribute('aria-busy','false')
    await controls.getByText('Pin A').click()
    await controls.getByText('Filmstrip').click()
    await expect(controls.locator('section img')).toHaveCount(6,{timeout:20000})
    console.log('Seed 32, cell:',await measure(),'px, captured six phases')
    const variant = [environment, dense && 'dense', dark && 'dark'].filter(Boolean).join('-')
    await controls.screenshot({path:`/tmp/vag-lab${variant?'-'+variant:''}.png`,fullPage:true})
  } else await controls.waitForEvent('close',{timeout:0})
} finally { await browser.close() }