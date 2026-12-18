
import {Application, Assets, Container, Graphics, Rectangle, RenderTexture, Sprite, Texture} from 'pixi.js'
import {localLight} from './light'
import './style.css'

const get=id=>document.getElementById(id)
const query=new URLSearchParams(location.search)
const scenes=['iceCave','tavern','crossing','sailingShip']
const scene=scenes.includes(query.get('scene'))?query.get('scene'):'iceCave'
const lightMode=scene==='tavern'&&query.get('light')==='dark'?'dark':'dusk'
const dense=scene==='tavern'&&lightMode==='dusk'&&query.has('dense')
const directory=new URL('./'+scene+'-'+lightMode+(dense?'-dense':'')+'/',location.href)
const originUrl=name=>new URL(name,directory).href
const enhanced=query.get('lightFX')!=='0'
if(query.has('compare'))document.documentElement.dataset.compare=''
get('scene').value=scene
get('light').value=lightMode
get('dense').setAttribute('aria-pressed',String(dense))
function reload(type,value){
  query.set(type,value)
  if(type==='light'&&value==='dark'){query.set('scene','tavern');query.delete('dense')}
  if(type==='dense'){query.set('scene','tavern');query.set('light','dusk');if(!value)query.delete('dense')}
  location.search=query
}
get('scene').onchange=e=>reload('scene',e.target.value)
get('light').onchange=e=>reload('light',e.target.value)
get('dense').onclick=()=>reload('dense',dense?'':'1')

try{
  await start()
}catch(error){
  window.study={failure:()=>error.message,ready:()=>false}
  get('loading').textContent=error.message
  console.error(error)
}

async function start(){
  const phases={module:performance.now()}
  const host=get('stage')
  const app=new Application()
  const urls=['floor.png','actors.png','masks.png','torch-off.png','light-field.png','blade.png'].map(originUrl)
  const [room,textures]=await Promise.all([
    fetch(originUrl('room.json')).then(async r=>{
      if(!r.ok||!r.headers.get('content-type')?.includes('json'))throw Error('Bake the illustrated scenes before serving the study.')
      return r.json()
    }),
    Assets.load(urls),
    app.init({
      width:host.clientWidth,height:host.clientHeight,preference:'webgl',antialias:false,
      resolution:Math.min(devicePixelRatio,1.35),autoDensity:true,autoStart:false,
      background:'#191823',powerPreference:'high-performance',
    }),
  ])
  phases.assets=performance.now()
  app.stop()
  const canvas=app.canvas
  canvas.setAttribute('aria-label','Illustrated tactical map')
  canvas.tabIndex=0
  host.prepend(canvas)
  const {width,height,cell,pitch,board,origin}=room
  const [litFloor,atlas,masks,dimFloor,field,bladeTexture]=urls.map(url=>textures[url])
  for(const tex of [litFloor,atlas,masks,dimFloor,field,bladeTexture])tex.source.scaleMode='nearest'
  const project=(x,y,lift=room.relief[Math.round(x)+','+Math.round(y)]??0)=>[
    origin[0]+(x+.5)*cell,origin[1]+(y+.5-lift)*cell*pitch,
  ]
  const world=new Container({isRenderGroup:true})
  const backdrop=new Container()
  app.stage.addChild(world)
  world.addChild(backdrop)
  let floor=new Sprite(litFloor)
  backdrop.addChild(floor)
  // Optional comparison against a second GPU cache. The baked floor is
  // already one sprite, so a second render target should rarely help.
  if(query.has('renderTexture')){
    const target=RenderTexture.create({width,height,resolution:1,scaleMode:'nearest'})
    app.renderer.render({container:floor,target})
    floor.destroy()
    floor=new Sprite(target)
    backdrop.addChild(floor)
  }
  const sources=[
    localLight(field,width,height),
    localLight(field,width,height),
    localLight(field,width,height),
  ]
  for(const source of sources)world.addChild(source.mesh)
  const actorsLayer=new Container({sortableChildren:true})
  world.addChild(actorsLayer)
  const vfxLayer=new Container()
  world.addChild(vfxLayer)
  const sub=(atlas,rect)=>new Texture({source:atlas.source,frame:new Rectangle(...rect)})
  const rows=room.masks.map(band=>({
    texture:sub(masks,band.rect),y:band.y,
  }))
  const water=new Set()
  for(const token of board.tokens.filter(t=>t.surface==='water'||t.surface==='sea')){
    for(let y=token.y;y<token.y+(token.height??1);y++)for(let x=token.x;x<token.x+(token.width??1);x++)water.add(x+','+y)
  }
  for(const tile of board.relief??[]) if(tile.material==='bridge')water.delete(tile.x+','+tile.y)
  const pawns=room.actors.map(actor=>{
    const token=board.tokens.find(t=>t.id===actor.id)
    const container=new Container()
    const rest=new Sprite(sub(atlas,actor.rest.rect))
    rest.position.set(actor.rest.x,actor.rest.y)
    const native=sub(atlas,actor.native.rect)
    const [frameX,frameY,frameWidth,frameHeight]=actor.native.rect
    // Clip the atlas frame at the waterline, then apply the same scenery mask.
    const waterHeight=Math.min(frameHeight,Math.max(1,Math.floor(actor.ink[1]+actor.ink[3]-cell*.14)))
    const submerged=sub(atlas,[frameX,frameY,frameWidth,waterHeight])
    const motion=new Sprite(native)
    motion.visible=false
    const mask=new Sprite(rows[0].texture)
    mask.renderable=false
    world.addChild(mask)
    container.addChild(rest,motion)
    container.zIndex=actor.depth
    actorsLayer.addChild(container)
    return {actor,token,container,rest,motion,native,submerged,mask,x:token.x,y:token.y,
      east:actor.east,maskedRow:-1,dx:0,dy:0}
  })
  const bearer=pawns.find(p=>p.token.id===room.blade.id)
  const blade=new Sprite(bladeTexture)
  blade.blendMode='add'
  blade.visible=false
  bearer.container.addChild(blade)
  const selection=new Graphics()
  vfxLayer.addChild(selection)
  const originPawn=()=>({x:bearer.token.x,y:bearer.token.y})
  const total={draws:0,ms:[],vfx:0}
  let mode='rest', pending=0,tour=-1,imbued=false
  let selected={x:Math.floor(board.grid.columns/2),y:Math.floor(board.grid.rows/2)}
  let toolkit,pendingEffects,moveAt=0,areaCells={total:0,empty:0},firstDraw=false
  let z=1,panX=0,panY=0
  const referenceShift=[room.center[0]-width/2,room.center[1]-height/2]
  function camera(){
    world.scale.set(z)
    const centerX=width/2+referenceShift[0],centerY=height/2+referenceShift[1]
    world.position.set(host.clientWidth/2-centerX*z+referenceShift[0]+panX,
      host.clientHeight/2-centerY*z+referenceShift[1]+panY)
  }
  function fitted(){
    const available=Math.min((host.clientWidth-38)/(board.grid.columns+.8),
      (host.clientHeight-85)/(board.grid.rows*pitch+2))
    setScale(Math.max(18,Math.min(available,70)))
  }
  function setScale(value){z=Math.max(.24,Math.min(3,value/cell));camera();requestRender()}
  function center(){panX=0;panY=0;camera();requestRender()}
  function pan(dx,dy){panX+=dx;panY+=dy;camera();requestRender()}
  function resize(){app.renderer.resize(host.clientWidth,host.clientHeight);camera();requestRender()}
  new ResizeObserver(resize).observe(host)

  function liftFor(pawn,x,y){
    const points=pawn.token.footprint?.cells??Array.from({length:(pawn.token.width??1)*(pawn.token.height??1)},(_,i)=>({
      x:i%(pawn.token.width??1),y:Math.floor(i/(pawn.token.width??1)),
    }))
    return Math.max(...points.map(p=>room.relief[Math.round(x+p.x)+','+Math.round(y+p.y)]??0))
  }

  function pose(pawn,x,y,flip=pawn.east,lift=liftFor(pawn,x,y)){
    const {actor,token}=pawn
    pawn.x=x;pawn.y=y
    const moved=x!==token.x||y!==token.y||flip!==actor.east
    pawn.dx=(x-token.x)*cell
    pawn.dy=(y-token.y-lift+liftFor(pawn,token.x,token.y))*cell*pitch
    pawn.east=flip
    pawn.rest.visible=!moved
    pawn.motion.visible=moved
    pawn.container.zIndex=actor.depth+Math.round(2*pawn.dy/(cell*pitch))
    if(moved){
      const reflect=flip!==actor.east
      pawn.motion.scale.x=reflect?-1:1
      pawn.motion.position.set(actor.x+pawn.dx+(reflect?actor.w:0),actor.y+pawn.dy)
      const row=Math.max(0,Math.min(rows.length-1,Math.round(y+(token.height??1)-1-lift)))
      if(row!==pawn.maskedRow){
        const band=rows[row]
        pawn.mask.texture=band.texture
        pawn.mask.position.set(0,band.y)
        pawn.motion.setMask({mask:pawn.mask,channel:'alpha'})
        pawn.maskedRow=row
      }
      const airborne=token.movementMode==='fly'||token.movementMode==='glide'
      const wet=!airborne&&water.has(Math.round(x)+','+Math.round(y))
      const texture=wet?pawn.submerged:pawn.native
      if(pawn.motion.texture!==texture) pawn.motion.texture=texture
      pawn.wet=wet
    }else pawn.wet=false
  }

  function flame(pawn){
    const {actor}=pawn
    const [x,y]=actor.flame??[actor.w*.24,actor.h*.41]
    return [actor.x+pawn.dx+(pawn.east===actor.east?x:actor.w-x),actor.y+pawn.dy+y]
  }

  function showImbue(now){
    const {actor,dx,dy,east}=bearer
    const [ix,iy,iw,ih]=actor.ink
    const flipped=east!==actor.east
    const sx=actor.x+ix+dx,sy=actor.y+iy+dy
    blade.width=iw
    blade.height=ih
    blade.scale.x=Math.abs(blade.scale.x)*(flipped?-1:1)
    blade.position.set(sx+(flipped?iw:0),sy)
    blade.alpha=.48+Math.sin(now*6.6)*.22
    blade.visible=imbued
    if(imbued&&room.blade.at){
      const [x,y]=room.blade.at
      const u=x/room.blade.w
      sources[1].place(sx+(flipped?1-u:u)*iw,sy+y/room.blade.h*ih,cell*1.24,.19+Math.sin(now*6.6)*.06,now,[.35,.61,1])
    }else sources[1].mesh.visible=false
  }

  function seek(x,y){
    pose(bearer,x,y)
    mode=x===bearer.token.x&&y===bearer.token.y?'rest':'move'
    moveAt=performance.now()/1000
    requestRender()
  }
  function startTour(){
    tour=performance.now()/1000
    mode='move'
    for(const pawn of pawns)pose(pawn,pawn.token.x,pawn.token.y,pawn.actor.east)
    requestRender()
  }
  function advance(now){
    let active=false
    for(const pawn of pawns){
      const route=room.routes[pawn.actor.id]
      if(!route)continue
      const p=Math.max(0,(now-tour-(pawn.actor.id%6)*.16)*1.8)
      const i=Math.min(Math.floor(p),route.length-1)
      const a=route[i],b=route[Math.min(i+1,route.length-1)]
      const t=Math.min(1,p-i)
      const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t
      const liftA=liftFor(pawn,a.x,a.y),liftB=liftFor(pawn,b.x,b.y)
      pose(pawn,x,y,b.x===a.x?pawn.east:b.x>a.x,liftA+(liftB-liftA)*t)
      active ||= p<route.length-1
    }
    if(!active){
      tour=-1
      mode='rest'
      for(const pawn of pawns)pose(pawn,pawn.token.x,pawn.token.y,pawn.actor.east)
    }
  }
  get('tour').onclick=startTour
  get('imbue').onclick=e=>{
    imbued=!imbued
    e.currentTarget.setAttribute('aria-pressed',String(imbued))
    requestRender()
  }

  async function cast(name,area=false){
    pendingEffects??=import('./effects').then(m=>m.makeEffects(vfxLayer,project,board,cell,sources[2]))
    toolkit=await pendingEffects
    areaCells=toolkit.show(name,selected,area,performance.now()/1000)
    total.vfx++
    get('status').textContent=area?areaCells.total+' cells in the area · '+areaCells.empty+' empty':'Effect on cell '+(selected.x+1)+', '+(selected.y+1)
    requestRender()
  }
  for(const name of ['fire','shock','slash'])get(name).onclick=()=>void cast(name)
  get('area').onclick=()=>void cast('fire',true)
  function select(x,y){
    selected={x:Math.max(0,Math.min(board.grid.columns-1,x)),y:Math.max(0,Math.min(board.grid.rows-1,y))}
    const [cx,cy]=project(selected.x,selected.y)
    selection.clear().rect(cx-cell*.48,cy-cell*pitch*.48,cell*.96,cell*pitch*.96).stroke({color:0xf2cc81,width:1.75,alpha:.72})
    get('status').textContent='Cell '+(selected.x+1)+', '+(selected.y+1)
    requestRender()
  }
  let drag
  canvas.onpointerdown=e=>{
    if(e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    drag={x:e.clientX,y:e.clientY,distance:0}
  }
  canvas.onpointermove=e=>{
    if(!drag)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    drag.distance+=Math.hypot(dx,dy)
    if(drag.distance>4)pan(dx,dy)
    drag.x=e.clientX;drag.y=e.clientY
  }
  canvas.onpointerup=e=>{
    if(drag&&drag.distance<=4){
      const bounds=canvas.getBoundingClientRect()
      const x=Math.floor(((e.clientX-bounds.x-world.x)/z-origin[0])/cell)
      const yy=((e.clientY-bounds.y-world.y)/z-origin[1])/(cell*pitch)
      const raw=Math.floor(yy)
      const y=[raw+2,raw+1,raw,raw-1,raw-2].find(row=>{
        const local=yy-row+(room.relief[x+','+row]??0)
        return local>=0&&local<1
      })??raw
      select(x,y)
    }
    drag=null
  }
  canvas.onpointercancel=()=>{drag=null}
  canvas.addEventListener('wheel',e=>{e.preventDefault();setScale(cell*z*Math.exp(-e.deltaY*.0015))},{passive:false})
  canvas.onkeydown=e=>{
    const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
    if(d){ e.preventDefault();select(selected.x+d[0],selected.y+d[1]) }
  }

  function requestRender(){if(!pending) pending=requestAnimationFrame(draw)}
  function draw(ms){
    pending=0
    const now=ms/1000
    if(tour>=0)advance(now)
    const responds=enhanced&&mode==='move'
    if(responds){
      const [x,y]=flame(bearer)
      sources[0].place(x,y,3.8*cell,.58+.075*Math.sin(now*17),now)
    }else sources[0].mesh.visible=false
    if(!query.has('renderTexture'))floor.texture=responds?dimFloor:litFloor
    showImbue(now)
    const visibleEffect=toolkit?.tick(now)
    const start=performance.now()
    app.render()
    if(!firstDraw){
      phases.firstDrawCpu=performance.now()-start
      phases.ready=performance.now()
      firstDraw=true
    }
    total.draws++
    total.ms.push(performance.now()-start)
    if(total.ms.length>240)total.ms.shift()
    if(tour>=0||imbued||visibleEffect||responds&&now-moveAt<.20)requestRender()
  }
  fitted()
  get('counts').textContent=room.source+' · '+pawns.length+' participants'
  get('loading').textContent=''
  window.study={
    ready:()=>firstDraw, board:()=>board, point:originPawn, move:seek, scale:()=>z*cell,setScale,pan,center,
    art:()=>({...room.art,actorCache:pawns.length,occlusionRows:rows.length,captureScale:cell,
      bakedTerrain:true,staticOverlayPixels:room.changing}),
    phases:()=>({...phases}),
    statistics:()=>({...total,view:[host.clientWidth,host.clientHeight],webgl:app.renderer.name,
      lights:sources.map(p=>p.mesh.visible),areaCells,activeActors:pawns.filter(p=>p.motion.visible).length}),
    cast, select, tour:startTour,
    poses:()=>pawns.map(p=>({id:p.token.id,x:p.x,y:p.y,depth:p.maskedRow,wet:p.wet??false})),
  }
}
