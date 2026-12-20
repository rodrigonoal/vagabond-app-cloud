import { OrthographicCamera, Scene, WebGLRenderer } from 'three'
import { normalizeAppearance, type Appearance } from '@vagabond/domain/appearance'
import type { Portrait } from '@vagabond/domain/sprite'
import { headroom, portraitHeight } from '../art/pixels'
import { skeleton } from './body'
import { HumanVest, isCostume } from './human-vest'
import { Puppet } from './puppet'
import { sampleBody } from './solve'
import { lookup } from './study-library'
import './portrait.css'

// Render one native frame per palette. The editor and sheet in both facings share
// the same 2D result and never acquire their own WebGL contexts.
const width=96
const floor=92+headroom
const cache=new Map<string,HTMLCanvasElement>()
let renderer:WebGLRenderer|undefined
function capture(appearance:Appearance){
  const key=JSON.stringify(appearance)
  const hit=cache.get(key)
  if(hit){
    cache.delete(key)
    cache.set(key,hit)
    return hit
  }
  if(!renderer){
    renderer=new WebGLRenderer({alpha:true,antialias:false})
    renderer.setSize(width,portraitHeight,false)
  }
  if(renderer.getContext().isContextLost())return
  const {profile,graph,fit}=lookup('human/masculine')
  if(!fit)throw Error('Missing human vest study')
  const puppet=new Puppet(skeleton(profile,graph,fit.proportions))
  const pose=sampleBody(puppet.definition,{...fit,action:'rest',phase:0})
  const scene=new Scene()
  const camera=new OrthographicCamera(-width/2,width/2,floor,floor-portraitHeight,.1,80)
  camera.position.z=40
  const costume=new HumanVest(appearance)
  try{
    scene.add(puppet.world)
    puppet.pose.add(costume.batch.mesh)
    puppet.update(pose.points,false)
    costume.update(pose)
    renderer.render(scene,camera)
    const result=document.createElement('canvas')
    result.width=width
    result.height=portraitHeight
    const paint=result.getContext('2d')
    if(!paint || renderer.getContext().isContextLost())return
    paint.drawImage(renderer.domElement,0,0)
    if(cache.size>=24)cache.delete(cache.keys().next().value!)
    cache.set(key,result)
    return result
  }finally{
    costume.dispose()
  }
}

export function paintVest(ctx:CanvasRenderingContext2D,portrait:Portrait,east:boolean){
  if(ctx.canvas.width!==width || ctx.canvas.height!==portraitHeight ||
    portrait.ancestry!=='human' || portrait.gender!=='masculine' ||
    portrait.civilian || portrait.child || portrait.harbor || portrait.armor ||
    portrait.left || portrait.right || portrait.both || portrait.airborne)return
  const appearance=normalizeAppearance(portrait)
  if(!isCostume(appearance.outfit) || appearance.hair!=='bare' ||
    appearance.beard!=='none' || appearance.detail!=='plain')return
  const image=capture(appearance)
  if(!image)return
  ctx.save()
  ctx.resetTransform()
  ctx.clearRect(0,0,width,portraitHeight)
  if(east)ctx.setTransform(-1,0,0,1,width,0)
  ctx.drawImage(image,0,0)
  ctx.restore()
  ctx.canvas.dataset.marionette='human-'+appearance.outfit
}

function dispose(){
  cache.clear()
  renderer?.dispose()
  renderer=undefined
}
window.addEventListener('pagehide',dispose)
import.meta.hot?.dispose(()=>{
  window.removeEventListener('pagehide',dispose)
  dispose()
})
