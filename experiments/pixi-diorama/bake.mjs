
import {chromium} from '@playwright/test'
import {PNG} from 'pngjs'
import {mkdir, writeFile, readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'

const parent = new URL('./generated/', import.meta.url)
const previous = process.env.REFERENCE_URL ?? 'http://127.0.0.1:5187/'
const width=1440, height=900, cell=54, pitch=.58
const specs=[
  ['iceCave','dusk'],['tavern','dusk'],['crossing','dusk'],['sailingShip','dusk'],
  ['tavern','dark'],['tavern','dusk',true],
]
const choose=process.argv.slice(2)
const keyFor=([scene,light,dense])=>scene+'-'+light+(dense?'-dense':'')
await mkdir(parent,{recursive:true})
const browser=await chromium.launch({args:['--enable-gpu']})
const brush=await browser.newPage()
// Display lifts from the approved diorama projection. The board keeps its
// original tactical levels and routes separately.
const fills = [-.69,-.42,0,.54,.86,1.18]
const boardArt=JSON.parse(await readFile(new URL('../hd2d-three/src/generated/board-atlas.json',import.meta.url),'utf8'))

function sourceRect(image,x,y,w,h){
  const out=new PNG({width:w,height:h})
  PNG.bitblt(image,out,x,y,w,h,0,0)
  return out
}

function pack(parts, atlasWidth=1024, gutter=2) {
  let x=gutter,y=gutter,row=0
  for(const part of parts){
    const {width:w,height:h}=part.image
    if(x+w+gutter>atlasWidth){ x=gutter;y+=row+gutter;row=0 }
    part.rect=[x,y,w,h]
    x+=w+gutter
    row=Math.max(row,h)
  }
  const image=new PNG({width:atlasWidth,height:Math.max(4,y+row+gutter)})
  for(const p of parts){
    const [x,y,w,h]=p.rect
    PNG.bitblt(p.image,image,0,0,w,h,x,y)
  }
  return image
}

function deltaPatches(full, floor, actors, native){
  const patches=actors.map(actor=>({actor, minX:width,maxX:0,minY:height,maxY:0,ink:[]}))
  let changing=0, environmental=0
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=(y*width+x)*4
    if(full.data[i]===floor.data[i]&&full.data[i+1]===floor.data[i+1]&&full.data[i+2]===floor.data[i+2]) continue
    let best=-Infinity, owner
    for(const patch of patches){
      const {x:ox,y:oy,w,h,packed}=patch.actor
      const u=x-ox,v=y-oy
      if(u<0||v<0||u>=w||v>=h) continue
      const alpha=u>=0&&v>=0&&u<w&&v<h
        ? native.data[((packed.y+v)*width+packed.x+u)*4+3]:0
      const dx=x-(ox+w/2),dy=y-(oy+h/2)
      const score=alpha>10?1000+alpha+patch.actor.depth/10:-Math.hypot(dx,dy)
      if(score>best){best=score;owner=patch}
    }
    // Browser AA around the static terrain can differ between passes. Keep
    // those pixels in the terrain cache instead of attaching them to a pawn.
    if(!owner) {
      full.data.copy(floor.data,i,i,i+4)
      environmental++
      continue
    }
    owner.minX=Math.min(owner.minX,x);owner.maxX=Math.max(owner.maxX,x)
    owner.minY=Math.min(owner.minY,y);owner.maxY=Math.max(owner.maxY,y)
    owner.ink.push(i)
    changing++
  }
  for(const p of patches){
    if(!p.ink.length){p.x=p.y=0;p.image=new PNG({width:1,height:1});continue}
    const w=p.maxX-p.minX+1,h=p.maxY-p.minY+1
    p.x=p.minX
    p.y=p.minY
    p.image=new PNG({width:w,height:h})
    for(const i of p.ink){
      const n=i/4,x=n%width,y=Math.floor(n/width),j=((y-p.y)*w+x-p.x)*4
      p.image.data[j]=full.data[i];p.image.data[j+1]=full.data[i+1];p.image.data[j+2]=full.data[i+2];p.image.data[j+3]=255
    }
  }
  return {patches,changing,environmental}
}

function lightField(board, origin, relief){
  const field=new PNG({width:width/4,height:height/4})
  const tiles=new Map()
  for(const token of board.tokens.filter(t=>t.kind==='object')){
    for(let y=token.y;y<token.y+(token.height??1);y++)for(let x=token.x;x<token.x+(token.width??1);x++){
      const current=tiles.get(x+','+y)??{}
      if(token.terrain==='wall'&&token.door!=='open')current.blocked=true
      if(token.surface)current.surface=token.surface
      tiles.set(x+','+y,current)
    }
  }
  const response={stone:.78,wood:.86,water:.43,sea:.36,ice:.52,snow:.80,grass:.67,dirt:.68,planks:.80}
  for(let y=0;y<field.height;y++)for(let x=0;x<field.width;x++){
    const tx=Math.floor((x*4-origin[0])/cell)
    const projected=(y*4-origin[1])/(cell*pitch)
    const base=Math.floor(projected)
    const ty=[base+2,base+1,base,base-1,base-2].find(ty=>{
      const delta=projected-ty+(relief[tx+','+ty]??0)
      return delta>=0&&delta<1
    })??base
    const level=relief[tx+','+ty]??0
    const tile=tiles.get(tx+','+ty)
    const surface=tile?.surface??board.surface
    const i=(y*field.width+x)*4
    field.data[i]=Math.round(255*(response[surface]??.69))
    field.data[i+1]=Math.round(128+Math.max(-1.3,Math.min(1.3,level))*85)
    field.data[i+2]=tile?.blocked?255:(surface==='water'||surface==='sea'?90:0)
    field.data[i+3]=255
  }
  return field
}

async function shot(page,options={}){
  return PNG.sync.read(await page.screenshot({animations:'disabled',...options}))
}

async function bake(spec) {
  const [scene,light,dense]=spec
  const key=keyFor(spec)
  const dir=new URL(key+'/',parent)
  await mkdir(dir,{recursive:true})
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1})
  const page=await context.newPage()
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  try{
    await page.goto(new URL('baseline.html?compare=1&grid=0&scene='+scene+'&light='+light+(dense?'&dense=1':''),previous).href)
    await page.waitForFunction(()=>window.study?.ready()||window.study?.failure?.(),{},{timeout:25000})
    const data=await page.evaluate(async cell=>{
      if(study.failure?.())throw Error(study.failure())
      study.setScale(cell)
      study.center()
      const flush=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      await flush()
      const board=study.board()
      const map=document.querySelector('.gm-public-map')
      const bounds=map.getBoundingClientRect()
      const actors=[]
      for(const token of board.tokens.filter(t=>t.sprite)){
        const node=map.querySelector('[data-token="'+token.id+'"]')
        node.dataset.bakeActor=''
        const parts=[...node.children].filter(e=>e.getBoundingClientRect().width>0)
        const rects=parts.map(e=>e.getBoundingClientRect())
        const x=Math.floor(Math.min(...rects.map(r=>r.x)))-12
        const y=Math.floor(Math.min(...rects.map(r=>r.y)))-12
        const w=Math.ceil(Math.max(...rects.map(r=>r.right)))+12-x
        const h=Math.ceil(Math.max(...rects.map(r=>r.bottom)))+12-y
        const ink=node.querySelector('canvas.pixel-sprite').getBoundingClientRect()
        returnCheck(x,y,w,h,token.id)
        actors.push({
          id:token.id,x,y,w,h,
          depth:Number(node.style.getPropertyValue('--scene-depth')),
          east:!!token.east,
          ink:[ink.x-x,ink.y-y,ink.width,ink.height],
        })
      }
      function returnCheck(x,y,w,h,id){
        if(x<0||y<0||x+w>innerWidth||y+h>innerHeight)throw Error('Actor '+id+' exceeds the bake region')
      }
      return {board,actors,origin:[bounds.x,bounds.y],art:study.art(),cell:study.scale(),center:[bounds.x+bounds.width/2,bounds.y+bounds.height/2]}
    },cell)
    const freeze=await page.addStyleTag({content:'*,*::before,*::after{animation-play-state:paused!important;transition:none!important}'})
    await page.waitForTimeout(300)
    const full=await shot(page)
    const hidden=await page.addStyleTag({content:'[data-bake-actor]{visibility:hidden!important}'})
    const floor=await shot(page)
    await hidden.evaluate(tag=>tag.remove())
    let x=2,y=2,shelf=0
    for(const a of data.actors){
      if(x+a.w+2>width){x=2;y+=shelf+3;shelf=0}
      if(y+a.h>height)throw Error('Native actor atlas overflow')
      a.packed={x,y}
      x+=a.w+3
      shelf=Math.max(shelf,a.h)
    }
    const isolated=await page.addStyleTag({content:
      'html,body{background:transparent!important}body{visibility:hidden!important}'+
      '[data-bake-actor]{visibility:visible!important} [data-bake-actor] *{visibility:visible!important}'})
    await page.evaluate(list=>{
      for(const a of list){
        document.querySelector('[data-token="'+a.id+'"]').style.translate=(a.packed.x-a.x)+'px '+(a.packed.y-a.y)+'px'
      }
    },data.actors)
    const native=await shot(page,{omitBackground:true})
    await isolated.evaluate(tag=>tag.remove())
    await page.evaluate(()=>{
      document.querySelectorAll('[data-bake-actor]').forEach(node=>node.style.removeProperty('translate'))
    })
    const {patches,changing,environmental}=deltaPatches(full,floor,data.actors,native)
    const bits=[]
    for(const actor of data.actors){
      const nativeInk=sourceRect(native,actor.packed.x,actor.packed.y,actor.w,actor.h)
      if(!nativeInk.data.some((value,i)=>i%4===3&&value>120))throw Error('Empty native texture for actor '+actor.id)
      bits.push({id:actor.id,type:'native',image:nativeInk})
      const rest=patches.find(p=>p.actor.id===actor.id)
      bits.push({id:actor.id,type:'rest',image:rest.image,x:rest.x,y:rest.y})
    }
    const actorAtlas=pack(bits)
    for(const actor of data.actors){
      const {sprite}=data.board.tokens.find(t=>t.id===actor.id)
      const pose=boardArt.entries[JSON.stringify([sprite.portrait,sprite.id,null,actor.east])]
      if(pose?.emitter) actor.flame=[actor.ink[0]+pose.emitter[0]*actor.ink[2]/pose.w,
        actor.ink[1]+pose.emitter[1]*actor.ink[3]/pose.h]
      delete actor.packed
      for(const part of bits.filter(x=>x.id===actor.id)){
        actor[part.type]={rect:part.rect,x:part.x??actor.x,y:part.y??actor.y}
      }
    }
    // Probe the actual painter order. The difference between white and black
    // measures transmission through illustrated foreground at each actor row.
    const hideActors=await page.addStyleTag({content:'[data-bake-actor]{visibility:hidden!important}'})
    await page.evaluate(()=>{
      const plane=document.createElement('div')
      plane.id='study-depth-probe'
      Object.assign(plane.style,{position:'absolute',inset:'-200px',pointerEvents:'none'})
      document.querySelector('.gm-public-map').append(plane)
    })
    const bands=[]
    for(let row=0;row<data.board.grid.rows;row++){
      const clipY=Math.max(0,Math.floor(data.origin[1]+(row-3.1)*cell*pitch))
      const h=Math.min(height-clipY,Math.ceil(5.8*cell*pitch))
      const clip={x:0,y:clipY,width,height:h}
      const change=async color=>page.evaluate(([row,color])=>{
        const probe=document.getElementById('study-depth-probe')
        probe.style.zIndex=String(8+2*row)
        probe.style.background=color
      },[row,color])
      await change('#000')
      const black=await shot(page,{clip})
      await change('#fff')
      const white=await shot(page,{clip})
      const alpha=new PNG({width,height:h})
      for(let j=0;j<alpha.data.length;j+=4){
        alpha.data[j]=alpha.data[j+1]=alpha.data[j+2]=255
        alpha.data[j+3]=Math.max(0,Math.round((white.data[j]-black.data[j]+white.data[j+1]-black.data[j+1]+white.data[j+2]-black.data[j+2])/3))
      }
      bands.push({image:alpha,y:clipY,row})
    }
    await hideActors.evaluate(tag=>tag.remove())
    // Change only the disposable reference scene. Keep static sources and
    // wall/actor layout while exporting a second cache without the held light.
    await page.evaluate(()=>{
      document.getElementById('study-depth-probe').remove()
      const state=study.board()
      const bearer=study.point()
      state.tokens=state.tokens.map(token=>token.id===bearer.id?{
        ...token,lights:[],sprite:{...token.sprite,litHands:{},handLight:{left:'off'}}
      }:token)
      study.move(bearer.x,bearer.y)
    })
    const staticOnly=await page.addStyleTag({content:'[data-bake-actor]{visibility:hidden!important}'})
    await page.waitForTimeout(300)
    const dimFloor=await shot(page)
    await staticOnly.evaluate(tag=>tag.remove())
    await freeze.evaluate(tag=>tag.remove())
    const maskAtlas=pack(bands,2890)
    const source=JSON.parse(await readFile(new URL('../hd2d-three/src/generated/'+scene+'.json',import.meta.url),'utf8'))
    const relief=Object.fromEntries((data.board.relief??[]).map(r=>[r.x+','+r.y,
      r.trim==='rise'?.2:r.trim==='dip'?-.17:fills[(r.level??0)+2]??0]))
    const bearer=data.board.tokens.find(t=>t.lights?.some(source=>source.id==='torch-basic'))
    const blade=await brush.evaluate(([portrait,east])=>bakeBlade(portrait,east),[bearer.sprite.portrait,!!bearer.east])
    const painted=PNG.sync.read(Buffer.from(blade.data,'base64'))
    for(let i=3;i<painted.data.length;i+=4) if(painted.data[i]<125)painted.data[i]=0
    const result={...data,width,height,pitch,scene,light,dense:!!dense,
      source:scene+' seed 32', routes:dense?source.denseRoutes:source.routes, relief, changing, environmental,
      blade:{id:bearer.id,at:blade.at,w:blade.w,h:blade.h},
      masks:bands.map(({rect,y,row})=>({rect,y,row})),
    }
    await Promise.all([
      writeFile(new URL('floor.png',dir),PNG.sync.write(floor)),
      writeFile(new URL('torch-off.png',dir),PNG.sync.write(dimFloor)),
      writeFile(new URL('reference.png',dir),PNG.sync.write(full)),
      writeFile(new URL('actors.png',dir),PNG.sync.write(actorAtlas)),
      writeFile(new URL('masks.png',dir),PNG.sync.write(maskAtlas)),
      writeFile(new URL('light-field.png',dir),PNG.sync.write(lightField(data.board,data.origin,relief))),
      writeFile(new URL('blade.png',dir),PNG.sync.write(painted)),
      writeFile(new URL('room.json',dir),JSON.stringify(result)),
    ])
    if(errors.length)throw Error(errors.join('\n'))
    console.log(key,data.actors.length,'actors',bands.length,'mask rows',changing,'actor pixels')
  }finally{await context.close()}
}

try{
  await brush.goto(new URL('blade-bake.html',process.env.PIXI_DEV_URL??'http://127.0.0.1:5198/').href)
  await brush.waitForFunction(()=>window.bakeBlade,{},{timeout:20000})
  const work=specs.filter(spec=>!choose.length||choose.includes(keyFor(spec)))
  // Screenshot tasks share a browser and run in order to keep capture scale stable.
  for(const spec of work)await bake(spec)
}finally{await browser.close()}
