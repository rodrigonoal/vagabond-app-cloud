
import * as THREE from 'three'
import { buildLandscape, buildCave } from './landscape'
import { makeActor, poseActor, visibleInk, prepareArt } from './actors'
import { studyOptions, loadStudy, sceneActors, studies } from './studies'
import './style.css'

const byId=id=>document.getElementById(id)
const query=new URLSearchParams(location.search)
if(query.has('compare')) document.documentElement.dataset.compare=''
const {key,variant,dense,light:initialLight,grid} = studyOptions(query)
const isStudy=key!=='sanctuary'
const phases={module:performance.now()}
const selection = isStudy
  ? loadStudy(key,initialLight,dense,grid)
  : import('./fixture')
const artReady=prepareArt(!isStudy).then(value=>{phases.atlas=performance.now();return value})
let light=initialLight
byId('scene-type').value=key
byId('art').value=variant
byId('light').value=light
byId('art').disabled=!isStudy
function reload(key,value) {
  query.set(key,value)
  location.search=query.toString()
}
byId('scene-type').onchange=e=>reload('scene',e.target.value)
byId('art').onchange=e=>reload('art',e.target.value)

const canvas=byId('scene'), status=byId('status')
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.35))
renderer.shadowMap.enabled=true
renderer.shadowMap.type=THREE.PCFSoftShadowMap
renderer.outputColorSpace=THREE.SRGBColorSpace
renderer.toneMapping=THREE.NoToneMapping
const scene=new THREE.Scene()
const data=await selection
phases.sceneData=performance.now()
const publicScene=isStudy ? data.scene : null
const {columns:w,rows:h}=publicScene?.grid ?? data
const terrain=isStudy ? buildCave(scene,renderer,publicScene,variant,key) : buildLandscape(scene,renderer)
phases.geometry=performance.now()
terrain.grid.visible=grid
byId('grid').setAttribute('aria-pressed',String(terrain.grid.visible))
if (!isStudy) data.validateRoutes()
const [actors,,spriteAtlases]=await Promise.all([
  Promise.all((isStudy?sceneActors(publicScene):data.roster(dense)).map(a=>makeActor(scene,a,terrain)))
    .then(actors=>{phases.actors=performance.now();return actors}),
  Promise.resolve(terrain.ready).then(()=>{phases.terrainArt=performance.now()}),
  artReady,
])
const actorMeshes=actors.map(a=>a.mesh)

const hemi=new THREE.HemisphereLight('#f0efdf','#8a92ab',1.45)
const sun=new THREE.DirectionalLight('#fff2d6',1.2)
const target=new THREE.Vector3((w-1)/2,0,(h-1)/2)
sun.position.copy(target).add(new THREE.Vector3(-7,15,-5))
sun.target.position.copy(target)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-w,right:w,top:h,bottom:-h,near:1,far:45})
sun.shadow.mapSize.set(1024,1024)
sun.shadow.bias=-.00015
sun.shadow.normalBias=.025
sun.shadow.radius=3
sun.shadow.autoUpdate=false
sun.shadow.needsUpdate=true
scene.add(hemi,sun,sun.target)
const torch=new THREE.PointLight('#ffd29c',2.4,6,0.64)
torch.castShadow=true
torch.shadow.mapSize.set(256,256)
torch.shadow.camera.near=.12
torch.shadow.camera.far=6
torch.shadow.normalBias=.035
torch.shadow.radius=2
torch.shadow.autoUpdate=false
const propsWithLight=publicScene?.tokens.flatMap(t=>(t.kind==='object'?t.lights??[]:[])
  .filter(source=>source.on).map(source=>({t,source}))) ?? []
const fixed=propsWithLight.map(({t,source})=>{
  const lamp=new THREE.PointLight(source.color??'#ffbb79',1.8, source.squares??5,.7)
  const px=t.x+((t.width??1)-1)/2, pz=t.y+((t.height??1)-1)/2
  lamp.position.set(px,terrain.heightAt(px,pz)+(t.scenery==='fireplace'?.55:.9),pz+.16)
  const anchor=terrain.sourceAnchors?.get(t.id)
  if(anchor) lamp.position.copy(anchor)
  if(terrain.landmarks?.stationary && t.scenery==='crystal') lamp.position.copy(terrain.landmarks.stationary)
  return lamp
})
for(const p of publicScene?.lighting?.points??[])if(p.light.on){
  const lamp=new THREE.PointLight(p.light.color??'#ffbb79',1.8,p.light.squares??5,.7)
  lamp.position.set(p.x,terrain.heightAt(p.x,p.y)+.72,p.y)
  fixed.push(lamp)
}
if(!isStudy && terrain.landmarks?.stationary){
  const lamp=new THREE.PointLight('#ffbb79',1.8,5,.7)
  lamp.position.copy(terrain.landmarks.stationary)
  fixed.push(lamp)
}
const weaponLight=new THREE.PointLight('#94ceff',.7,2.4,.65)
const decorative=Array.from({length:Math.max(0,...Object.values(data.decorative??{}).map(v=>v.length))},
  ()=>new THREE.PointLight('#ffbf63',0,2.6,.6))
scene.add(torch,weaponLight,...fixed,...decorative)

const presets={
  day:['#718894',1.72,1.04,.26,.45,'#fff2dc','#a7b3bd'],
  dusk:['#384a61',1.05,.48,1,.95,'#d7e3ff','#677b91'],
  dark:['#111825',.31,.10,1.30,1.20,'#a8bde6','#405472'],
}
function setLight(value, drawNow=true) {
  light=value
  const [background,ambient,directional,,,sky,bounce]=presets[value]
  scene.background=new THREE.Color(background)
  hemi.intensity=ambient
  hemi.color.set(sky)
  hemi.groundColor.set(bounce)
  terrain.setAtmosphere?.(background,value)
  const level={day:'lit',dusk:'dim',dark:'dark'}[value]
  const sources=data.decorative?.[level]??[]
  for(const [index,lamp] of decorative.entries()){
    const source=sources[index]
    lamp.intensity=source ? (source.warm?.30:value==='day'?.36:.21) : 0
    if(source){
      lamp.color.set(source.color)
      lamp.distance=source.radius
      lamp.position.set(source.x-.5,terrain.heightAt(source.x-.5,source.y-.5)+1.08,source.y-.47)
    }
  }
  sun.intensity=variant==='a'?directional*.66:directional
  renderer.shadowMap.needsUpdate=true
  torch.shadow.needsUpdate=true
  if(drawNow) requestDraw()
}
const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,100)
const pitch=Math.asin(.58)
function orient() {
  const d=24*Math.cos(pitch)
  camera.position.copy(target).add(new THREE.Vector3(0,24*Math.sin(pitch),d))
  camera.lookAt(target)
  for(const actor of actors) {
    // Keep authored sprite proportions at each pitch while soles stay attached.
    actor.mesh.scale.y=1/Math.cos(pitch)
  }
  camera.updateMatrixWorld()
}
function fit() {
  const width=canvas.clientWidth,height=canvas.clientHeight
  const aspect=width/height
  const spanX=w+1.2
  const spanY=h*.58+3.3
  const viewWidth=Math.max(spanX,spanY*aspect)
  Object.assign(camera,{left:-viewWidth/2,right:viewWidth/2,top:viewWidth/aspect/2,bottom:-viewWidth/aspect/2})
  renderer.setSize(width,height,false)
  camera.updateProjectionMatrix()
}
function zoom(value) {
  camera.zoom=THREE.MathUtils.clamp(value,.7,3)
  camera.updateProjectionMatrix()
  requestDraw()
}
function pan(x,y) {
  const scale=(camera.right-camera.left)/(canvas.clientWidth*camera.zoom)
  target.x-=x*scale
  target.z+=y*scale/.58
  orient()
  requestDraw()
}
let effects, effectLoad
function loadEffects(){
  effectLoad ??= import('./effects').then(({makeEffects})=>makeEffects(scene,terrain)).then(value=>{effects=value;return value})
  return effectLoad
}
const selected=new THREE.Mesh(new THREE.PlaneGeometry(.96,.96),new THREE.MeshBasicMaterial({
  color:'#f7d67f',transparent:true,opacity:.35,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,
}))
selected.geometry.rotateX(-Math.PI/2)
selected.visible=false
scene.add(selected)
let cell={x:Math.floor(w/2),y:Math.floor(h/2)}, area=false
const markers=new THREE.Group()
scene.add(markers)
function select(x,y,actor) {
  cell={x:THREE.MathUtils.clamp(x,0,w-1),y:THREE.MathUtils.clamp(y,0,h-1)}
  const floor=terrain.heightAt(cell.x,cell.y)
  selected.position.set(cell.x,Math.max(floor,terrain.waterAt(cell.x,cell.y)?terrain.waterY:floor)+.035,cell.y)
  selected.visible=true
  status.textContent=(actor?actor.name+' · ':'')+'Cell '+(cell.x+1)+', '+(cell.y+1)+' · '+floor.toFixed(2)+' above datum'
  areaOverlay()
}
async function areaOverlay() {
  markers.clear()
  if (area) {
    const [set,{spellCells}]=await Promise.all([loadEffects(),import('./fixture')])
    markers.clear()
    if(area) set.drawArea(markers,spellCells(cell,w,h))
  }
  requestDraw()
}
const ray=new THREE.Raycaster()
function pick(event) {
  const bounds=canvas.getBoundingClientRect()
  ray.setFromCamera(new THREE.Vector2((event.clientX-bounds.left)/bounds.width*2-1,-((event.clientY-bounds.top)/bounds.height*2-1)),camera)
  const floor=ray.intersectObjects(terrain.surfaces,false)[0]
  const actorHit=ray.intersectObjects(actorMeshes,false).find(visibleInk)
  if (actorHit && (!floor || actorHit.distance<=floor.distance+.015)) {
    const actor=actorHit.object.userData.actor
    return select(Math.round(actor.root.position.x),Math.round(actor.root.position.z),actor)
  }
  if (floor) select(Math.round(floor.point.x),Math.round(floor.point.z))
}
let gesture
canvas.onpointerdown=e=>{
  if(e.button!==0 && e.button!==1) return
  canvas.setPointerCapture(e.pointerId)
  gesture={x:e.clientX,y:e.clientY,id:e.pointerId,travel:0}
}
canvas.onpointermove=e=>{
  if(gesture?.id!==e.pointerId) return
  const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y
  gesture.travel+=Math.hypot(dx,dy)
  if(gesture.travel>4) pan(dx,dy)
  Object.assign(gesture,{x:e.clientX,y:e.clientY})
}
canvas.onpointerup=e=>{if(gesture?.id===e.pointerId && gesture.travel<=4) pick(e);gesture=null}
canvas.onpointercancel=()=>{gesture=null}
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(camera.zoom*Math.exp(-e.deltaY*.0015))},{passive:false})
canvas.onkeydown=e=>{
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
  if(delta) {e.preventDefault();select(cell.x+delta[0],cell.y+delta[1])}
}
byId('grid').onclick=e=>{terrain.grid.visible=!terrain.grid.visible;e.currentTarget.setAttribute('aria-pressed',String(terrain.grid.visible));requestDraw()}
byId('light').onchange=e=>setLight(e.target.value)
byId('area').onclick=e=>{area=!area;e.currentTarget.setAttribute('aria-pressed',String(area));areaOverlay()}
byId('fire').onclick=()=>cast('fire')
byId('shock').onclick=()=>cast('shock')
async function cast(type) {
  const show=await loadEffects()
  show.cast(type,cell,performance.now()/1000)
  requestDraw()
}
const torchbearer=actors.find(a=>a.role==='torch')
let tour=null
byId('tour').onclick=()=>startTour()
function startTour() {
  tour=performance.now()/1000
  requestDraw()
}
function walkRoutes(now) {
  const t=now-tour
  let moving=false
  for(const actor of actors) {
    const wading=actor.role==='shield' && t>=5.1
    const route=isStudy ? data.routes[actor.id] : wading?data.routes.swim:data.routes[actor.role]
    if(!route) continue
    const delay=isStudy ? (actor.id%5)*.24 : wading?5.1:actor.role==='shield'?1.1:0
    const step=Math.max(0,(t-delay)*(isStudy?1.47:actor.role==='torch'?2.6:1.55))
    const i=Math.min(Math.floor(step),route.length-1)
    const a=route[i],b=route[Math.min(i+1,route.length-1)],f=Math.min(1,step-i)
    const x=THREE.MathUtils.lerp(a.x,b.x,f)+((actor.width??1)-1)/2
    const z=THREE.MathUtils.lerp(a.y,b.y,f)+((actor.height??1)-1)/2
    const floor=actor.role==='fly'?0:THREE.MathUtils.lerp(terrain.heightAt(a.x,a.y),terrain.heightAt(b.x,b.y),f)
    const facing=b.x===a.x?actor.east:b.x>a.x
    poseActor(actor,terrain,x,z,now,facing,floor)
    if(wading && Math.floor(step)!==actor.step) terrain.ripple?.(x,z,now)
    actor.step=Math.floor(step)
    moving ||= step<route.length-1
  }
  if(!moving) tour=null
}

let pending=0, previous=0, drawCount=0, activeShadow=0
const lastTorch=new THREE.Vector3(Infinity,Infinity,Infinity)
const intervals=[]
const lightOrigin=new THREE.Vector3()
function requestDraw() {
  if(!pending) pending=requestAnimationFrame(draw)
}
function draw(ms) {
  pending=0
  const now=ms/1000
  if(tour!==null) walkRoutes(now)
  for(const actor of actors) if(actor.flight || actor.imbue) {
    const {x,z}=actor.root.position
    poseActor(actor,terrain,x,z,now)
  }
  const emitter=torchbearer?.art[Number(torchbearer.east)].emitter
  if(emitter) {
    torchbearer.mesh.updateWorldMatrix(true,false)
    torch.position.copy(torchbearer.mesh.localToWorld(lightOrigin.copy(emitter)))
  }
  torch.intensity=emitter ? presets[light][3]*(2.45+.22*Math.sin(now*12)+.12*Math.sin(now*21)) : 0
  for(const lamp of fixed) lamp.intensity=1.8*presets[light][4]
  const wielder=actors.find(a=>a.imbue)
  const weapon=wielder?.art[Number(wielder.east)].weapon
  if(weapon){
    wielder.mesh.updateWorldMatrix(true,false)
    weaponLight.position.copy(wielder.mesh.localToWorld(lightOrigin.copy(weapon)))
  }
  weaponLight.intensity=weapon ? (.58+.15*Math.sin(now*5))*presets[light][3]:0
  if(now-activeShadow>.066 && (tour!==null || !lastTorch.equals(torch.position))) {
    if(emitter) {
      torch.shadow.needsUpdate=true
      lastTorch.copy(torch.position)
    }
    sun.shadow.needsUpdate=true
    activeShadow=now
  }
  terrain.update(now,emitter?torch.position:null)
  const effectActive=effects?.update(now)
  const start=performance.now()
  renderer.render(scene,camera)
  drawCount++
  if(drawCount===1){
    phases.firstDrawCpu=performance.now()-start
    phases.ready=performance.now()
  }
  if(previous && ms-previous<280) intervals.push(ms-previous)
  previous=ms
  if(intervals.length>240) intervals.shift()
  if(drawCount%20===1) byId('fps').textContent=renderer.info.render.calls+' draw calls'
  if(tour!==null || effectActive) requestDraw()
}
setLight(light,false)
orient()
fit()
if(query.has('profile')){
  const textures=new Set([spriteAtlases.texture,spriteAtlases.glow])
  scene.traverse(object=>{
    for (const material of [object.material].flat()) if(material) {
      for (const value of Object.values(material)) if(value?.isTexture) textures.add(value)
    }
  })
  const uploadStart=performance.now()
  for(const texture of textures) renderer.initTexture(texture)
  renderer.getContext().finish()
  phases.uploadWall=performance.now()-uploadStart
  const compileStart=performance.now()
  await renderer.compileAsync(scene,camera)
  phases.shaderWarmupWall=performance.now()-compileStart
}
requestDraw()
new ResizeObserver(()=>{fit();requestDraw()}).observe(canvas)
byId('label').textContent=(studies[key]?.title??'Interaction course')+' · '+actors.length+' actors'
window.study={
  ready:()=>drawCount>0, zoom,pan,point:()=>torchbearer,
  move:(x,z)=>{if(torchbearer){poseActor(torchbearer,terrain,x,z,0);sun.shadow.needsUpdate=true;torch.shadow.needsUpdate=true;requestDraw()}},
  tour:startTour,cast,select,setLight,phases:()=>({...phases}),
  scale:()=>canvas.clientWidth*camera.zoom/(camera.right-camera.left),
  setScale:value=>zoom(value*(camera.right-camera.left)/canvas.clientWidth),
  center:()=>{target.set((w-1)/2,0,(h-1)/2);orient();requestDraw()},
  actors:()=>actors.map(({id,name,role,root:{position},east})=>({id,name,role,x:position.x,y:position.y,z:position.z,east})),
  statistics:()=>({drawCount,intervals:intervals.slice(),calls:renderer.info.render.calls,textures:renderer.info.memory.textures}),
  board:()=>publicScene,
  art:()=>({...terrain.stats,decorativeSources:(data.decorative?.[{day:'lit',dusk:'dim',dark:'dark'}[light]]??[]).length}),
  pixel:(x,y)=>{const p=new THREE.Vector3(x,terrain.heightAt(x,y)+.035,y).project(camera);return {x:(p.x+1)*canvas.clientWidth/2,y:(1-p.y)*canvas.clientHeight/2}},
}
