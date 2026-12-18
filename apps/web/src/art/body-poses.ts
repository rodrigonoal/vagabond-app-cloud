import type { Portrait } from '@vagabond/domain/sprite'
import { miniature, fixed, painter, plate, weaponPlate, type BodyPose, type Tile, type Paint } from './miniature'
import { pixels, type Brush, type Layer } from './pixels'
import gestures from './atlas/gestures.txt?raw'

type Point = [number, number]
export type Frame = {
  x: number
  y: number
  rows: string[]
  near: Point
  far: Point
  fingers: [number, number, number][]
  front?: [number, number, number][]
}
export const views = ['unarmed','sword','shield','axe','strike','punch','cast'] as const
export type View = typeof views[number]
export const actors = ['human','orc','dwarf','harpy'] as const
export type Actor = typeof actors[number]
export const variants = ['a','b','c'] as const
export type Variant = typeof variants[number]
export const drop = {a:0, b:2, c:4}
type Wardrobe = Record<'relax'|'single'|'both',Frame>
export type Compact = {a: Pick<Wardrobe,'both'>; b: Wardrobe; c: Wardrobe}
export type Study = {look:Portrait;poses:Record<'strike'|'cast'|'single'|'dual',Frame>}
export const studyWidth=208
export const studyTop=24
export const studyHeight=96+studyTop

const digits = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!@#%^&*~[]+{}?<>:;,'
const axe = plate(gestures)[17]
const cache = new WeakMap<Frame, { body: Tile; cover: Tile; front: Tile }>()
function decode(frame: Frame) {
  const saved = cache.get(frame)
  if (saved) return saved
  const body = frame.rows.map((row) =>
    Uint8Array.from(row, (key) => {
      if (key === '.') return 255
      const index = digits.indexOf(key)
      if (index < 0) throw new Error('Unknown body pigment ' + key)
      return index
    })
  )
  function mask(runs: Frame['fingers']) {
    const cover = body.map(row=>new Uint8Array(row.length).fill(255))
    for (const [y,x1,x2] of runs) {
      const row = y - frame.y
      if (!cover[row] || x1 < frame.x || x2 < x1 || x2 >= frame.x + cover[row].length) throw new Error('Invalid grip run')
      for(let i=x1-frame.x;i<=x2-frame.x;i++) cover[row][i]=body[row][i]
    }
    return cover
  }
  const image = {body,cover:mask(frame.fingers),front:mask(frame.front??[])}
  cache.set(frame,image)
  return image
}

// Measured on the original lower hand, not the wrist socket. The shield
// center is outboard of the support hand so the torso still reads.
const natural:Record<Actor,{near:Point;far:Point;blade:number;shield:number}>={
  human:{near:[25,75],far:[67,75],blade:29,shield:31},
  orc:{near:[21,67],far:[74,68],blade:32,shield:34},
  dwarf:{near:[18,73],far:[72,73],blade:30,shield:31},
  harpy:{near:[31,68],far:[60,68],blade:25,shield:26},
}
export const originalGear=(view:View):Partial<Portrait>=>{
  if(view==='axe')return {right:'axe',both:true}
  if(view==='shield')return {right:'sword',left:'shield'}
  if(view==='sword'||view==='strike')return {right:'sword'}
  return {}
}
export function frameFor(study:Study, compact:Compact, variant:Variant, view:View) {
  if(view==='cast')return study.poses.cast
  if(view==='strike'||view==='punch')return study.poses.strike
  if(view==='axe')return compact[variant].both
  if(variant==='a')return undefined
  return compact[variant][view==='unarmed'?'relax':'single']
}

function gear(draw:Paint,view:View,actor:Actor,variant:Variant,frame?:Frame){
  const fit=natural[actor]
  const {near,far}=frame??fit
  if(view==='axe'){
    // Both anchors are on the handle. The head stays outboard and points
    // diagonally up, even when the grip spacing changes between bodies.
    const dx=far[0]-near[0], dy=far[1]-near[1]
    const scale=Math.hypot(dx,dy)/Math.hypot(21,10)
    const angle=Math.atan2(dy,dx)-Math.atan2(10,21)
    draw(axe,near[0],near[1],axe[0].length*scale,axe.length*scale,angle,32/axe[0].length,22/axe.length)
    return
  }
  if(view!=='sword'&&view!=='shield'&&view!=='strike')return
  const blade=weaponPlate('sword')
  const strike=view==='strike'
  const w=strike ? actor==='harpy'?29:actor==='human'?34:38 : fit.blade
  const angle=strike ? -.81 : {a:-.38,b:-.49,c:-.59}[variant]
  const h=Math.round(w*blade.length/blade[0].length)
  // On the unchanged body the original knuckles show through the middle
  // of the handle. The two illustrated options have their own finger masks.
  const behind=frame?undefined:(_u:number,v:number)=>Math.abs(v-.80)*h<2.5
  draw(blade,near[0],near[1],w,h,angle,.73,.80,false,behind)
}
function guard(draw:Paint,actor:Actor,frame?:Frame){
  const fit=natural[actor]
  const [x,y]=(frame??fit).far
  const shield=weaponPlate('shield')
  const h=Math.round(fit.shield*shield.length/shield[0].length)
  draw(shield,x+3,Math.min(y,90-Math.ceil(h/2)),fit.shield,h,-.06,.5,.5)
}

function illustrated(frame:Frame,actor:Actor,variant:Variant,view:View):BodyPose{
  const {body,cover,front}=decode(frame)
  return (brush,draw)=>{
    const stamp=(tile:Tile)=>draw(tile,frame.x,frame.y,tile[0].length,tile.length,0,0,0)
    stamp(body)
    return ()=>{
      brush.layer?.('sleeve')
      stamp(front)
      brush.layer?.('equipment')
      gear(draw,view,actor,variant,frame)
      brush.layer?.('sleeve')
      stamp(cover)
      if(view==='shield')guard(draw,actor,frame)
    }
  }
}

export function paintPose(ctx:CanvasRenderingContext2D,study:Study,compact:Compact,variant:Variant,view:View,east=false,prepare=false){
  const brush=pixels(ctx,undefined,{top:studyTop})
  const actor=study.look.ancestry as Actor
  const frame=prepare ? study.poses[view==='cast'?'single':'dual'] : frameFor(study,compact,variant,view)
  if(!frame){
    miniature(brush,study.look)
    const draw=painter(brush,fixed)
    gear(draw,view,actor,variant)
    if(view==='shield')guard(draw,actor)
  }else{
    // Move the entire approved head, including tucked locks, eyes and beard,
    // by whole rows. No resampling or scaling of the head or foot plate.
    let layer:Layer='body'
    const ink:Brush={...brush,
      layer(next){layer=next},
      box(x,y,w,h,color){
        const face=layer==='head'||layer==='eye'||layer==='beard'||layer==='detail'
        brush.box(x,y+(face?drop[variant]:0),w,h,color)
      }
    }
    miniature(ink,study.look,false,false,illustrated(frame,actor,variant,prepare && view==='strike'?'sword':view))
  }
  return brush.finish(east)
}
