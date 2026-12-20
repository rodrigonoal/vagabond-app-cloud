import {palette,type Appearance} from '@vagabond/domain/appearance'
import {fixed,miniature,plate,weaponPlate} from '../art/miniature'
import gestures from '../art/atlas/gestures.txt?raw'
import clothes from '../art/atlas/marionette-clothes.json'
import hands from '../art/atlas/marionette-hands.json'
import vest from '../art/atlas/marionette-human.json'
import {pixels} from '../art/pixels'
import {CutoutAtlas,CutoutMesh,type Frame,type XY,type Pivot} from './cutouts'
import type {sampleBody} from './solve'
import type {Side} from './body'

export const costumes=['vest','court','heavy-armor'] as const
export type Costume=typeof costumes[number]
export function isCostume(value:unknown):value is Costume{return costumes.some(id=>id===value)}
type Pose=ReturnType<typeof sampleBody>
type Part=keyof typeof vest.parts|keyof typeof hands.parts
const tools=plate(gestures)
const gear={sword:weaponPlate('sword'),hatchet:weaponPlate('axe'),axe:tools[17],
  spear:weaponPlate('spear'),staff:weaponPlate('staff'),shield:weaponPlate('shield')}
type Gear=keyof typeof gear
export const vestReference:Appearance={
  trimColor:'jade',skin:'sand',hair:'bare',dye:'copper',eyes:'teal',beard:'none',detail:'plain',outfit:'vest',fabric:'teal',
}

function tile(rows:ReadonlyArray<ArrayLike<number>>,colors:readonly string[]){
  const image=document.createElement('canvas')
  image.width=rows[0].length
  image.height=rows.length
  const ctx=image.getContext('2d')!
  rows.forEach((row,y)=>{
    for(let x=0;x<row.length;x++){
      const index=row[x]
      if(index===255)continue
      if(!colors[index])throw Error('Missing pigment '+index)
      ctx.fillStyle=colors[index]
      ctx.fillRect(x,y,1,1)
    }
  })
  return image
}

function atlasFor(appearance:Appearance,gloves:boolean){
  const atlas=new CutoutAtlas()
  const cloth=palette[appearance.fabric]
  const colors=[...fixed,cloth[0],cloth[1],cloth[1],cloth[2],palette[appearance.eyes][1],...palette[appearance.skin]]
  const {outfit}=appearance
  const trim=appearance.trimColor?palette[appearance.trimColor]:outfit==='vest'?fixed.slice(5,8):fixed.slice(13,16)
  for(const [i,tone] of trim.entries())colors[73+i]=tone
  const frames={} as Record<Part|Gear|'head',Frame>
  const face=document.createElement('canvas')
  face.width=96
  face.height=120
  const brush=pixels(face.getContext('2d')!)
  // The legacy court neck places this same face one pixel farther right.
  // Keep the head in the measured body frame on every wardrobe change.
  miniature(brush,{ancestry:'human',gender:'masculine',appearance:{...appearance,outfit:'vest'}},false,true)
  brush.finish()
  frames.head=atlas.add(face)
  for(const key of Object.keys(gear) as Gear[])frames[key]=atlas.add(tile(gear[key],fixed))
  const wear={...vest.parts,...hands.parts}
  if(gloves)Object.assign(wear,vest.parts)
  if(outfit==='court')Object.assign(wear,clothes.court.parts)
  if(outfit==='heavy-armor')Object.assign(wear,clothes.heavy.parts)
  for(const key of Object.keys(wear) as Part[])frames[key]=atlas.add(tile(wear[key].pixels,colors))
  return {atlas,frames}
}

const angle=(a:XY,b:XY)=>Math.atan2(b.y-a.y,b.x-a.x)

// Bindings are authored in native pixels on the published male vest guide.
// Image pivots are measured from the top left. The second anchor establishes
// orientation only, preserving the width and length of a rigid illustration.
const links={
  rightSleeve:[[9.5,4.5],[5.5,11.5]],leftSleeve:[[5.5,4.5],[9.5,11.5]],
  rightForearm:[[8,3.5],[4,8.5]],leftForearm:[[4,3.5],[8,8.5]],
  rightThigh:[[11,4],[4,12]],leftThigh:[[4,4],[11,12]],
} as const
const handles={
  sword:[[19.5,39.5],[4.5,2]],
  axe:[[38,24],[4,7]],
  hatchet:[[26,37],[16,8]],
  spear:[[16,37],[4,1]],
  staff:[[27,73],[10,1]],
} as const

export function supportsVest(action:Pose['action']){
  return !['bow','brawl','turn','flight'].includes(action)
}

export class HumanVest {
  readonly batch:CutoutMesh
  private readonly art:ReturnType<typeof atlasFor>
  readonly gloves:boolean
  readonly outfit:Costume
  constructor(appearance:Appearance=vestReference,lit=false,gloves=false){
    if(!isCostume(appearance.outfit))throw Error('Missing costume binding: '+appearance.outfit)
    this.outfit=appearance.outfit
    this.gloves=gloves
    this.art=atlasFor(appearance,gloves)
    this.batch=new CutoutMesh(this.art.atlas,lit)
    this.batch.mesh.name='Human '+this.outfit
  }
  dispose(){
    this.batch.dispose()
    this.art.atlas.dispose()
  }
  update(pose:Pose){
    const {points:p,action}=pose
    const frames=this.art.frames,batch=this.batch
    batch.begin()
    const pair=(key:keyof typeof links|keyof typeof handles,a:XY,b:XY,axis:readonly [Pivot,Pivot],size=1)=>{
      const [start,end]=axis
      const turn=angle(a,b)-Math.atan2(start[1]-end[1],end[0]-start[0])
      batch.place(frames[key],a,start,turn,size)
    }
    const leg=(side:Side)=>{
      const thigh=`${side}Thigh` as const
      pair(thigh,p[side+'Hip'],p[side+'Knee'],links[thigh])
      batch.place(frames[`${side}Boot`],p[side+'Sole'],[8,13])
    }
    const arm=(side:Side)=>{
      const sleeve=`${side}Sleeve` as const, forearm=`${side}Forearm` as const
      const elbow=p[side+'Elbow']
      // A plate overlaps its cuff. The bare forearm emerges from the sleeve.
      const plated=this.outfit==='heavy-armor'
      if(!plated)pair(forearm,elbow,p[side+'Wrist'],links[forearm])
      pair(sleeve,p[side+'Shoulder'],elbow,links[sleeve])
      if(plated)pair(forearm,elbow,p[side+'Wrist'],links[forearm])
    }
    const hand=(side:Side)=>{
      const right=side==='right'
      const gripping=pose.tool || action==='dual' || (right?pose.sword:action==='staff')
      const casting=right && (action==='cast'||action==='staff'||action==='reach')
      const pivot=p[side+'Grip']
      if(gripping){
        const rotation=angle(pivot,p[side+'Tip'])-Math.PI/2
        batch.place(frames[`${side}Grip`],pivot,[6.5,6.5],rotation)
      }else if(right && action==='punch' && !this.gloves){
        batch.place(frames.punch,pivot,[6.5,5.5])
      }else if(right && action==='reach' && !this.gloves){
        batch.place(frames.reach,pivot,[7,8],angle(p[side+'Wrist'],pivot)-Math.PI/2)
      }else if(casting){
        batch.place(frames.rightOpen,pivot,[8,10],angle(p[side+'Wrist'],pivot)-Math.PI/2)
      }else{
        batch.place(frames[`${side}Fist`],pivot,[6,5])
      }
    }
    const far:Side=Math.cos(pose.yaw)<0?'right':'left'
    const near=far==='left'?'right':'left'
    const forward=pose.tool || action==='staff' || action==='dual' || action==='shield'
    leg(far)
    leg(near)
    if(!forward){arm(far);hand(far)}
    const lean=angle(p.pelvis,p.sternum)-Math.PI/2
    // The vest belt wraps the shirt. The split hems tuck beneath the
    // placket or breastplate, leaving the two buttons and clasp exposed.
    if(this.outfit==='vest')batch.place(frames.torso,p.sternum,[17,12],lean)
    batch.place(frames.belt,p.pelvis,[17,9],lean)
    if(this.outfit!=='vest')batch.place(frames.torso,p.sternum,[17,this.outfit==='court'?14:11],lean)
    batch.place(frames.head,p.skull,[46,54],angle(p.neck,p.skull)-Math.PI/2)
    if(forward)arm(far)
    arm(near)
    if(action==='shield')batch.place(frames.shield,p.leftGrip,[16.5,18])
    if(action==='staff'){
      const length=Math.hypot(p.leftTip.x-p.staffFoot.x,p.leftTip.y-p.staffFoot.y)
      pair('staff',p.staffFoot,p.leftTip,handles.staff,length/Math.hypot(17,72))
    }
    if(action==='dual')for(const side of ['right','left']){
      pair('hatchet',p[side+'Grip'],p[side+'Tip'],handles.hatchet)
    }
    if(pose.tool)pair(pose.tool,p.rightGrip,p.rightTip,handles[pose.tool])
    const sword=pose.sword?p:pose.waiting
    if(sword)pair('sword',sword.rightGrip,sword.rightTip,handles.sword)
    if(forward && action!=='shield')hand(far)
    hand(near)
    batch.finish()
  }
}
