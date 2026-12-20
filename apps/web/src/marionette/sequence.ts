import { tuck } from './wing'
import { sides, type Points, type Skeleton } from './body'
import { bowSockets, sampleBody, solveLimb, strideLength, type PoseRequest } from './solve'

type Pose = ReturnType<typeof sampleBody>
type Calibration = Pick<PoseRequest, 'targets'|'armAction'|'heavy'|'hairEdge'|'crest'|'horns'|'ears'|'earRadii'|'muzzle'>
const ease = (t:number) => {
  const x = Math.min(1,Math.max(0,t))
  return x*x*(3-2*x)
}

// Join grounded poses. Rotate links about their parent. Never blend world
// matrices, which would shorten the limbs. Transfer support one step at a time.
function bridge(rig:Skeleton, from:Pose, to:Pose, phase:number, clearance=3):Pose {
  const a=from.points, b=to.points, points:Points={}
  const t=ease(phase)
  const failures=[...from.failures,...to.failures]
  for(const [id,joint] of Object.entries(rig.joints)){
    const parent=joint.parent
    if(!parent || parent==='ground'){
      points[id]=a[id].clone().lerp(b[id],t)
      continue
    }
    if(id.endsWith('Knee')){
      const prefix=id.slice(0,-4), hip=parent, ankle=prefix+'Ankle'
      const sole=prefix+(rig.graph==='centaur'?'Hoof':'Sole')
      // Move the raised leg first on departure and last on return. Alternate
      // diagonal pairs on the four-legged graph.
      const near=prefix.endsWith('right')!==prefix.startsWith('hind')
      const rightFirst=(a.rightSole?.y ?? 0)>1e-6 || (b.leftSole?.y ?? 0)>1e-6
      const liftFirst=rig.graph==='centaur' ? near : near===rightFirst
      const step=ease(phase*2-(liftFirst?0:1))
      const target=a[ankle].clone().lerp(b[ankle],step)
      // A shuffle under a lowered glove needs less lift than a stride.
      // Keep full clearance for transfers of two native pixels or more.
      const travel=a[sole].distanceTo(b[sole])
      if(travel>1e-4)target.y+=clearance*Math.min(1,travel/2)*Math.sin(Math.PI*step)**2
      const pole=a[id].clone().lerp(b[id],step)
      const solved=solveLimb(points[hip],target,pole,joint.length,rig.joints[ankle].length,joint.limit)
      points[id]=solved.middle
      points[ankle]=solved.end
      if(solved.error>1e-6)failures.push(ankle)
    }else if(!points[id]){
      const link=a[id].clone().sub(a[parent]).lerp(b[id].clone().sub(b[parent]),t)
      points[id]=points[parent].clone().add(link.setLength(joint.length))
    }
  }
  for(const side of sides){
    const grip=side+'Grip'
    for(const socket of ['Base','Tip']){
      const id=side+socket
      const link=a[id].clone().sub(a[grip])
      const length=link.length()
      link.lerp(b[id].clone().sub(b[grip]),t)
      points[id]=points[grip].clone().add(link.setLength(length))
    }
  }
  for(const name of bowSockets)points[name]=points.rightGrip.clone()
  points.staffFoot=points.leftGrip.clone()
  // A planted transfer can start or finish at rest. Fade the tail
  // with the same easing as the torso instead of switching on the cut.
  const tailMotion=from.tailMotion+(to.tailMotion-from.tailMotion)*t
  return {...from,points,failures,tailMotion}
}

export const sequenceSeconds=7.5
export function sampleSequence(rig:Skeleton,phase:number,study:Calibration={}) {
  if(!study.crest)return sequenceFrame(rig,phase,study)
  // Look back across contact and action boundaries, including blends.
  const base={...study,crest:undefined}
  const frame=sequenceFrame(rig,phase,base)
  const past=sequenceFrame(rig,phase-.075/sequenceSeconds,base)
  frame.previousHead={skull:past.points.skull,yaw:past.yaw}
  return frame
}
function sequenceFrame(rig:Skeleton,phase:number,study:Calibration) {
  const time=Math.max(0,Math.min(1,phase))*sequenceSeconds
  const pose=(action:PoseRequest['action'],phase=0)=>sampleBody(rig,{...study,action,phase})
  // Keep the sword on the same stand throughout, including approach and return.
  const pickup=pose('sword',.14)
  // A loaded stance slides the boot forward with a shallower lift.
  // A low resting grip can overhang the first foot to leave the floor.
  const wrist=study.targets?.leftWrist
  const room=wrist?3*(wrist[1]+rig.joints.leftGrip.local[1]-14.5):3
  const clearance=study.heavy?1.5:Math.min(3,Math.max(.75,room))
  const sample=()=>{
    if(time<.3) return pose('rest')
    if(time<1.1) return bridge(rig,pose('rest'),pose('walk'),(time-.3)/.8,clearance)
    if(time<2) return pose('walk',(time-1.1)/.9)
    if(time<2.6) return pose('stop',(time-2)/.6)
    if(time<3.4) return bridge(rig,pose('stop',1),pose('rest'),(time-2.6)/.8,clearance)
    if(time<3.9) return bridge(rig,pose('rest'),pose('sword'),(time-3.4)/.5)
    if(time<6.6) return pose('sword',(time-3.9)/2.7)
    if(time<7.1) return bridge(rig,pose('sword',1),pose('rest'),(time-6.6)/.5)
    return pose('rest')
  }
  const frame=sample()
  if(rig.graph==='wing'){
    // Prepare the near fan before braking beside the rack. Open it again
    // once the hilt is released and the arm has returned to the guard.
    const ready=.62*ease((time-1.3)/.72)*(1-ease((time-6.6)/.82))
    tuck(rig,frame.points,'right',Math.max(0,Math.min(1,(time-3.9)/2.7)),ready)
  }
  // In this camera the actor stays centered. During the walk, move the
  // floor-relative rack at exactly the velocity of the planted shoe. The
  // braking contact travels another half stride before the actor stops.
  const approach = Math.min(1,Math.max(0,(2-time)/.9))
  const brake = 1-ease((time-2)/(.6*.82))
  const distance = strideLength(rig)*(2*approach+.5*brake)
  for(const point of Object.values(pickup.points))point.x-=distance
  return {...frame,approachOffset:distance,stand:pickup.points.rightBase,waiting:frame.sword ? undefined : pickup.points}
}
