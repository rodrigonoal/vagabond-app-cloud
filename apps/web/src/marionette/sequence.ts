import { tuck } from './wing'
import type { Skeleton } from './body'
import { brakeDuration, bridge, sampleBody, strideLength, type PoseRequest } from './solve'

type Calibration = Pick<PoseRequest, 'grips'|'liquid'|'targets'|'armAction'|'heavy'|'hairEdge'|'bolts'|'crystals'|'wisps'|'crest'|'horns'|'ears'|'earRadii'|'muzzle'>
const ease = (t:number) => {
  const x = Math.min(1,Math.max(0,t))
  return x*x*(3-2*x)
}

export const sequenceSeconds=7.5
// Use the same clip clock for contact solving and material response.
// The intervening transfers have no impact pulse of their own.
export function sequenceClip(phase:number) {
  const time=Math.max(0,Math.min(1,phase))*sequenceSeconds
  if(time>=1.1 && time<2)return {action:'walk',phase:(time-1.1)/.9} as const
  if(time>=2 && time<2.6)return {action:'stop',phase:(time-2)/.6} as const
  if(time>=3.9 && time<6.6)return {action:'sword',phase:(time-3.9)/2.7} as const
  return {action:'rest',phase:0} as const
}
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
  // Heavy stances and the quicker ice stop use a shallow transfer.
  // A low resting grip can overhang the first foot to leave the floor.
  const wrist=study.targets?.leftWrist
  const room=wrist?3*(wrist[1]+rig.joints.leftGrip.local[1]-14.5):3
  const clearance=study.heavy || study.crystals ? 1.5:Math.min(3,Math.max(.75,room))
  const clip=sequenceClip(phase)
  const sample=()=>{
    if(clip.action!=='rest')return pose(clip.action,clip.phase)
    if(time<.3) return pose('rest')
    if(time<1.1) return bridge(rig,pose('rest'),pose('walk'),(time-.3)/.8,clearance)
    if(time<3.4) return bridge(rig,pose('stop',1),pose('rest'),(time-2.6)/.8,clearance)
    if(time<3.9) return bridge(rig,pose('rest'),pose('sword'),(time-3.4)/.5)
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
  const brake = 1-ease((time-2)/(.6*brakeDuration(study)))
  const distance = strideLength(rig)*(2*approach+.5*brake)
  for(const point of Object.values(pickup.points))point.x-=distance
  return {...frame,approachOffset:distance,stand:pickup.points.rightBase,waiting:frame.sword ? undefined : pickup.points}
}
