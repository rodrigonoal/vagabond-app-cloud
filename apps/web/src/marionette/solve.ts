import type { Mounts } from './volumes'
import { beat, opening, tuck } from './wing'
import { Vector3 } from 'three'
import { restPose, sides, type Coordinate, type Points, type Skeleton } from './body'

const up = new Vector3(0,1,0)
const forward = new Vector3(0,0,1)
const rad = Math.PI / 180
function smooth(start: number, end: number, time: number) {
  const x = Math.min(1, Math.max(0,(time-start)/(end-start)))
  return x*x*(3-2*x)
}
const rot = (point: Vector3, degrees: number) => point.applyAxisAngle(forward, degrees * rad)
const axis = (degrees: number, length: number) => rot(new Vector3(length,0,0), degrees)
export const actions = ['rest','breathe','crouch','walk','stop','turn','reach','sword','axe','spear','bow','staff','shield','dual','brawl','restrained','punch','cast','flight','brace'] as const
export type Action = typeof actions[number]
export const bowSockets = ['bowShelf','bowString','arrowTail','arrowTip','bowUpper','bowLower'] as const
export const bowTiming = { lift:.06, brace:.42, anchor:.59, release:.63, loose:.675, clear:.71, lower:.78 } as const
export const strideLength = (rig:Skeleton)=>rig.graph==='centaur'?5:8*Math.min(1,rig.joints.rightKnee.length/10)
// Settle rigid ice sooner without leaving the planted support behind.
export const brakeDuration=(request:Pick<PoseRequest,'crystals'>)=>request.crystals?.length ? .58 : .82
export const usesStance = (action:Action)=>!['walk','turn','stop','flight'].includes(action)
export const repeats = (action:Action)=>action!=='stop' && action!=='bow'
export type PoseRequest = Pick<Mounts,'grips'|'liquid'|'shieldDrop'|'hairEdge'|'bowNeck'|'bolts'|'crystals'|'wisps'|'crest'|'horns'|'ears'|'earRadii'|'muzzle'> & {
  action: Action
  phase: number
  targets?: Record<string, Coordinate>
  armAction?: Action
  heavy?: boolean
}
export const swordKeys = [
  // phase, pelvis shift, drop, upper arm, forearm, blade, contact
  [0,0,0,0,0,194],
  [.14,-1,2,-14,-24,193],
  [.28,0,1,-17,-47,143],
  [.43,1,1,-6,-64,122],
  [.54,2,2,4,-86,92],
  [.66,-3,2,-54,-52,174],
  [.74,-2,2,-49,-51,176],
  [.84,0,1,-17,-47,143],
  [.93,-1,2,-14,-24,193],
  [1,0,0,0,0,194],
] as const

// A long withdrawal leaves little time to accelerate. Keep a constant
// speed between symmetric acceleration and deceleration ramps.
function withdraw(t:number,ramp:number) {
  const x=Math.min(1,Math.max(0,(t-.93)/.07))
  if(x<ramp)return x*x/(2*ramp*(1-ramp))
  if(x>1-ramp)return 1-(1-x)**2/(2*ramp*(1-ramp))
  return (x-ramp/2)/(1-ramp)
}

function keyAt(phase: number, release:number) {
  const end = swordKeys.findIndex(row => row[0] >= phase)
  if (end <= 0) return swordKeys[0]
  const a = swordKeys[end-1], b = swordKeys[end]
  const f = (phase-a[0])/(b[0]-a[0])
  const t = a[0]===.93 ? release : f*f*(3-2*f)
  return a.map((n,i)=>n+(b[i]-n)*t)
}

// Intersect two spheres and choose the point nearest the rest bend pole.
// Project only unreachable targets onto the permitted arc and surface the
// constraint violation to the editor. A shortened bone would hide the error.
export function solveLimb(root: Vector3, target: Vector3, pole: Vector3, first: number, last: number,
  limits: [number, number] = [2,170]) {
  const reach = target.clone().sub(root)
  const requested = reach.length()
  if (requested < 1e-8) reach.set(0,-1,0)
  else reach.divideScalar(requested)
  const atAngle = (deg: number) => Math.sqrt(first*first+last*last-2*first*last*Math.cos(deg*rad))
  const distance = Math.min(atAngle(limits[1]),Math.max(atAngle(limits[0]), requested))
  const center = (distance*distance+first*first-last*last)/(2*distance)
  const height = Math.sqrt(Math.max(0, first*first-center*center))
  const bend = pole.clone().sub(root)
  bend.addScaledVector(reach, -bend.dot(reach))
  if (bend.lengthSq() < 1e-10) {
    bend.set(0,0,1)
    if (Math.abs(reach.z) > .99) bend.set(1,0,0)
    bend.addScaledVector(reach, -bend.dot(reach))
  }
  return {
    middle: root.clone().addScaledVector(reach, center).addScaledVector(bend.normalize(),height),
    end: root.clone().addScaledVector(reach,distance),
    error: Math.abs(distance-requested),
  }
}

type Contact = {turn:number; distance:number}
const plans = new WeakMap<Skeleton,Partial<Record<'axe'|'spear',Contact>>>()

// The support grip belongs to the tool for the entire clip. Probe each
// candidate through windup and contact before using it. Recovery retraces
// the same pulse. A changed anatomy creates a fresh skeleton.
function toolPlan(rig:Skeleton,action:'axe'|'spear'){
  let cache=plans.get(rig)
  if(!cache){cache={};plans.set(rig,cache)}
  if(cache[action])return cache[action]
  // A plate extends 1.45 palm radii from each grip. Reserve the glove
  // width even when unarmored so adding armor never moves the joints.
  // Wide plates require a visible gap even at the 16 degree low guard.
  const plates=rig.palm*2.9
  const minimum=plates>16?Math.ceil(10*(plates+1)/Math.cos(16*rad))/10:Math.ceil(plates+.65)
  const spacing=Math.max(minimum,rig.span/rig.joints.rightElbow.length>4.5?14:12)
  const distances=new Set([spacing,spacing-1,spacing+1,12,10,14,16].filter(n=>n>=minimum && n<=23))
  for(const turn of [0,5,-5,10,-10]){
    for(const distance of distances){
      const plan={turn,distance}
      let valid=true
      for(let i=0;i<=24;i++){
        const test=sampleChains(rig,{action,phase:.18+.34*i/24},0,plan)
        if(test.failures.includes('supportGrip')){valid=false;break}
      }
      if(valid)return cache[action]=plan
    }
  }
  // An impossible edited study still shows the requested contact and
  // reports the reach failure instead of cutting to a new grip mid-swing.
  return cache[action]={turn:0,distance:spacing}
}

function sampleChains(rig: Skeleton, request: PoseRequest, pickupAngle=0, trial?: Contact) {
  const rest = restPose(rig)
  const points: Points = {}
  const failures: string[] = []
  const { action, targets } = request
  const clock = Math.max(0, Math.min(1, request.phase))
  // Keep the hit at .52. Compress the same arc around it so a replay
  // or a backwards seek gives the same anticipation and recovery.
  const snap=request.bolts && (action==='punch' || action==='brawl' || action==='cast' || action==='staff')
  const t=snap ? Math.max(0,Math.min(1,.52+(clock-.52)*1.6)) : clock
  const wave = Math.sin(Math.PI*t)**2
  const raise = action==='bow' ? smooth(bowTiming.lift,bowTiming.brace,t)*(1-.38*smooth(bowTiming.lower,1,t)) : 0
  const arms = !request.armAction || request.armAction===action ? targets : undefined
  const stance = usesStance(action) ? targets : undefined
  const moving = action === 'walk'
  const stop = action === 'stop' ? (1-smooth(0,brakeDuration(request),t)) : 0
  const reach = action === 'reach' ? smooth(.08,.47,t)*(1-smooth(.64,.98,t)) : 0
  // Turn out and back in place. Alternate support pairs. Compute each
  // footprint in its planted frame, then solve the leg in rig coordinates.
  const turning = action === 'turn'
  const count = rig.graph === 'centaur' ? 12 : 6
  const step = turning ? count * smooth(0,.48,Math.min(t,1-t)) : 0
  const angle = Math.PI/count
  const yaw = angle*step
  const flying = action === 'flight' && rig.graph === 'wing'
  const spread = flying ? opening(t) : 0
  const sword = action === 'sword' || action === 'shield'
  const traveler=request.grips==='traveler'
  const release = traveler ? withdraw(t,.1) : request.heavy ? withdraw(t,1/6) : smooth(.93,1,t)
  const key = keyAt(t,release)
  const pickup = t<.5 ? smooth(0,.14,t)*(1-smooth(.14,.28,t)) : smooth(.84,.93,t)*(1-release)
  const pulse = Math.sin(Math.PI*Math.min(1, Math.max(0, (t-.18)/.68)))**4
  const fist = action === 'punch' || action === 'brawl'
  const windup = fist ? smooth(.03,.24,t)*(1-smooth(.25,.43,t)) : 0
  const shoulder = fist ? smooth(.21,.46,t)*(1-smooth(.53,.86,t)) : 0
  // A muzzle over narrow shoulders leaves less room for a high
  // casting arc. Extend the palm below the whiskers in that case.
  const water=request.liquid?.material==='water'
  const lowFringe=request.liquid?.lowFringe
  const castAngle=lowFringe ? (action==='staff'?-23:-29) : request.liquid ? -41 : request.bolts ? -(action==='staff'?30:43) : request.muzzle ? -92*Math.min(1,rig.span/(.6*rig.head[0])) : -92
  // Start with the open palm outside the boot and thigh. The same
  // angular offset eases out on extension and returns on release.
  const open=traveler && (action==='cast'||action==='staff'||action==='reach')
  const lead=open?20*(1-(action==='reach'?reach:pulse)):0
  const thrust = fist || action === 'staff' || action === 'cast' ? pulse : 0
  // Sink under the load as the free foot lands, then recover with
  // both contacts still locked. The stopping distance does not change.
  const settle=request.heavy && action==='stop'?1.65*smooth(.42,.79,t)*(1-smooth(.79,1,t)):0
  const drop = action === 'axe' || action === 'spear' ? 1.8*pulse : action === 'crouch' ? 4*wave : action === 'brace' ? 1.8*wave :
    moving ? .9*Math.cos(t*2*Math.PI)**2 : sword ? key[2] : .9*stop + settle + thrust + (turning ? 2.7*smooth(0,1,Math.min(step,count-step)) : 0)
  // Transfer weight over the leading foot to collect the long pommel.
  // Lifting the forearm alone brings the guard into the cheek.
  const approach = traveler ? 4*pickup : 0
  const shift = sword ? key[1]-approach : action === 'axe' || action === 'spear' ? -2*pulse : -2*thrust
  const lean = (action === 'breathe' ? -2*wave : drop + (sword ? -shift*2 : 3*thrust))
  const stride = strideLength(rig)
  const lift = flying ? 15*smooth(.12,.45,t)*(1-smooth(.76,.97,t)) : 0
  const load=rig.graph!=='centaur'?0:action==='brace'?wave:sword?smooth(.27,.53,t)*(1-smooth(.71,.91,t)):0
  // Lift through extension until the returning hand clears the empty
  // stand. Short forearms sweep a larger angle to cover the same rise.
  const elevation=rig.graph==='centaur'?23:150/rig.joints.rightElbow.length+Math.abs(pickupAngle)*.35
  // A stone gauntlet wider than the 15 px guard needs an additional
  // lift during recovery, before the wrist turns back toward the hilt.
  const clearance=request.heavy?10*Math.max(0,rig.palm*1.45-7.5):0
  // A narrow shoulder line brings the crossguard under the whiskers.
  // Lower the arm during windup and recover before returning to the rack.
  const tuckAngle=request.earRadii && request.muzzle
    ? Math.min(25,3.5*Math.max(0,.6*rig.head[0]-rig.span)) : request.liquid || request.bolts?10:request.crystals?6:0
  const guardRelease=smooth(.63,.91,t)
  const tuckGuard=tuckAngle*smooth(.2,.43,t)*(1-guardRelease)
  const raiseGuard=sword ? (elevation+clearance)*smooth(.42,.64,t)*(1-smooth(.83,.93,t))-tuckGuard : 0
  // A low wrist can put the rim on the ground. Raise the guard for
  // compact grips while retaining the same full-size shield.
  const rim=request.shieldDrop??15
  const lowGuard=request.shieldDrop?Math.max(0,rim+13-rest.leftShoulder.y):0
  const shieldAngle=16+2*(rim-15)+3*Math.max(0,rim-23)+2.5*lowGuard+5*Math.min(1,Math.max(0,4-rig.palm))
  const offsets: Record<string,Vector3> = {}
  const set = (id: string, value: Vector3) => { offsets[id] = value }
  const link = (id: string) => new Vector3(...rig.joints[id].local)
  const chain = (base: string, joint: string, end: string, target: Vector3, pole: Vector3) => {
    const mid = rig.joints[joint]
    const solution = solveLimb(points[base], target, pole, mid.length, rig.joints[end].length, mid.limit)
    if (solution.error > 1e-6) failures.push(end)
    set(joint, solution.middle)
    set(end, solution.end)
    return solution
  }
  for (const [id,joint] of Object.entries(rig.joints)) {
    const parent = joint.parent ? points[joint.parent] : new Vector3()
    const delta = link(id)
    if (id === 'ground') delta.set(shift, lift-drop, 0)
    if(id==='withers')delta.add(new Vector3(-1.3,-2.3,0).multiplyScalar(load))
    if(id==='croup')rot(delta,load*5)
    if(id.endsWith('Stifle'))rot(delta,load*19)
    if(id==='tailArch')rot(delta,load*-12)
    if(id==='tailFall')rot(delta,load*8)
    if (flying && (id.endsWith('Toe') || id.endsWith('Spur'))){
      rot(delta,(id.endsWith('Toe') ? 65 : -72)*lift/15)
    }
    if (['spine','sternum','neck','skull','crown','iris','chin'].includes(id)) rot(delta,lean)
    if (action==='bow' && (id==='skull'||id==='neck')) {
      rot(delta,request.bowNeck??(request.bolts?-15:-14-4*raise))
    }
    if((request.liquid || request.crystals || request.bolts) && sword && (id==='skull' || id==='neck')){
      // Hold the chin clear until the returning hilt has passed the foam.
      rot(delta,(water || request.bolts?-19:-13)*smooth(.27,.44,t)*(1-smooth(.73,water ? .94 : .88,t)))
    }
    // Make room for the leading fist below the low cheek and fringe.
    if((request.liquid || request.bolts) && fist && (id==='skull' || id==='neck'))rot(delta,(water?-14:-8)*shoulder)
    // Narrow locks allow a more upright neck and leave room below the braid.
    if((request.liquid || traveler) && action==='staff' && (id==='skull' || id==='neck'))rot(delta,traveler?4:lowFringe?3:11)
    if(request.bolts && action==='staff' && (id==='skull' || id==='neck'))rot(delta,(request.hairEdge??1)<.92?6:16)
    if (id.endsWith('Shoulder')) rot(delta,-(traveler?9:26)*reach-8*shoulder+5*windup)
    if (id === 'tailTip') rot(delta,12*Math.sin(2*Math.PI*t)*Number(moving))
    const side = id.includes('right') ? 'right' : 'left'
    const near = side === 'right'
    const sign = near ? 1 : -1
    const gait = (t + (near ? 0 : .5) + (id.startsWith('hind') ? .5 : 0)) % 1
    if (id.endsWith('Elbow') || id.endsWith('Wrist') || id.endsWith('Grip')) {
      const upper = id.endsWith('Elbow')
      const swing = action === 'dual' ? (near ? -70 : 70)*Math.sin(Math.PI*smooth(0,1,t)) : 0
      const attack = near ? (sword ? key[upper ? 3 : 4]+pickupAngle*pickup-raiseGuard : (action === 'cast' || action === 'staff' ? castAngle : -54)*thrust)
        : action === 'staff' ? 0 : action === 'shield' ? shieldAngle : sword ? 10*wave : 12*thrust
      if (near && fist) {
        // Load the elbow first, then drive the upper arm, forearm and fist
        // in succession. Keep a small bend at impact.
        const lag = upper ? .23 : id.endsWith('Wrist') ? .31 : .36
        const extension = smooth(lag,.52,t)*(1-smooth(.52,.83,t))
        const goal = new Vector3(-1,upper ? -.12 : .12,upper ? .15 : -.15).normalize()
        // The last two degrees of windup would catch the tip of a Spark braid.
        rot(delta,windup*(upper ? 31 : lowFringe ? -57 : request.liquid || request.bolts ? -68 : -70))
        delta.normalize().lerp(goal,extension).setLength(joint.length)
      } else rot(delta,attack + swing - (action==='crouch'?sign*14*wave:0) - (near ? (traveler?72:141) : -39)*reach - (near?lead:0) + sign*17*(moving ? Math.cos(t*2*Math.PI) : stop))
    }
    points[id] = offsets[id] ?? parent.clone().add(delta)
    if ((id.endsWith('Hip') && !id.startsWith('hind')) || id.endsWith('Stifle')) {
      const prefix = id.replace(/(Hip|Stifle)$/,'')
      const knee = prefix+'Knee', ankle = prefix+'Ankle'
      const contact = prefix+(rig.graph === 'centaur' ? 'Hoof' : 'Sole')
      const measuredGait=rig.graph==='centaur' && (moving || action==='stop')
      const target = (flying || measuredGait ? targets : stance)?.[contact]
      const position = target ? new Vector3(...target).sub(link(contact)) : rest[ankle].clone()
      if (flying) {
        // Close only after leaving the ground. The two legs trail at
        // different heights, returning to their own measured supports.
        const airborne=lift/15
        position.x+=sign*3.5*airborne
        position.y+=lift+(near?2:4)*airborne
      }
      if (moving) {
        // Negative X is forward. During support the backward displacement
        // exactly cancels linear travel of one stride over half the cycle.
        position.x += stride * (gait < .5 ? 2*gait-.5 : 1.5-2*gait)
        if (gait >= .5) position.y += Math.sin((gait-.5)*Math.PI*2)**2 * 3
      }
      if (stop) {
        const support = near !== id.startsWith('hind')
        position.x += (support ? -.5 : .5)*stride*stop
        if (!support) position.y += 3*Math.sin(Math.PI*stop)**2
      }
      if (turning && !target) {
        const parity = near !== id.startsWith('hind') ? 0 : 1
        const base = Math.floor((step-parity)/2)*2+parity
        const a = Math.max(0,base), b = Math.min(count,base+2)
        const swing = smooth(Math.max(0,base+.62),Math.min(count,base+1.38),step)
        const lock = angle*(a+(b-a)*swing)
        position.add(link(contact)).applyAxisAngle(up,lock-yaw).sub(link(contact))
        position.y += 2.5*Math.sin(Math.PI*swing)**2
      }
      // A bend pole redirects the knee without changing the planted foot.
      const pole = stance?.[knee]
      chain(id,knee,ankle,position,pole ? new Vector3(...pole) : rest[knee])
    }
    if (id.endsWith('Shoulder')) {
      const wrist = side+'Wrist'
      const elbow=side+'Elbow'
      if (arms?.[wrist] && action !== 'axe' && action !== 'spear' && action !== 'bow') {
        chain(id,elbow,wrist,new Vector3(...arms[wrist]),rest[elbow])
      }
    }
    const freeHand=action==='staff' && near
    if (id.endsWith('Grip') && rig.graph==='biped' && !arms?.[side+'Wrist'] && (moving || action==='stop' || sword || turning || freeHand)) {
      // Flex from the elbow for the whole stride. Reserve the boot's
      // nine pixels, three for the step and space for the glove and bob.
      // Release the sword arm before contact with the waiting hilt.
      const walk=moving || action==='stop' || turning
      const margin=turning?9:walk?6.6:near && !freeHand?1:2.6
      const lift=Math.max(0,9+rig.palm*1.32+margin-rest[id].y)
      const calibrated=request.armAction==='rest' && targets?.[side+'Wrist']
      const weight=freeHand?1-thrust:action==='stop' && !calibrated ? 1-smooth(.62,1,t) :
        !walk && near ? 1-smooth(0,.14,t)+release : 1
      if(lift*weight>0){
        const elbow=side+'Elbow', wrist=side+'Wrist'
        const target=points[wrist].clone()
        const short=walk?Math.min(1,Math.max(0,(30-rest[side+'Shoulder'].y)/4)):0
        // Turn a compact forearm toward the viewer when the glove
        // would hide its elbow. Ease the high point of the arm swing
        // down, while keeping the raised boot clear below the wrist.
        const swing=short*Math.max(0,points[id].y-rest[id].y)
        target.y+=(lift-swing)*weight
        // Keep unloaded hands on their original depth plane while
        // pivoting. The walk swing and heavy cuffs need extra clearance.
        if(!turning || request.heavy)target.z+=sign*2*short*weight
        const pole=points[elbow].clone()
        if(request.heavy && walk){
          // Angle the hinged forearm toward the camera on the near
          // side. The elbow flares away from the torso behind the cuff.
          pole.x-=sign*10
          target.z+=sign*4
        }
        const result=chain(side+'Shoulder',elbow,wrist,target,pole)
        points[elbow]=result.middle
        points[wrist]=result.end
        points[id]=result.end.clone().add(delta)
      }
    }
  }
  function fit(side: 'right'|'left', grip: Vector3, solved: Points) {
    const shoulder = points[side+'Shoulder']
    const wrist = grip.clone().addScaledVector(shoulder.clone().sub(grip).normalize(),rig.palm)
    const pole = shoulder.clone().add(new Vector3(side==='right'?-6:6,-7,4))
    const elbow = rig.joints[side+'Elbow']
    const result = solveLimb(shoulder,wrist,pole,elbow.length,rig.joints[side+'Wrist'].length,elbow.limit)
    solved[side+'Elbow'] = result.middle
    solved[side+'Wrist'] = result.end
    const actual = result.end.clone().sub(wrist).add(grip)
    solved[side+'Grip'] = actual
    for (const suffix of ['Palm','Thumb','Knuckles','Fan','WingTip']) {
      const id = side+suffix
      const joint = rig.joints[id]
      if (joint?.parent) solved[id] = solved[joint.parent].clone().add(link(id))
    }
    return result.error
  }
  let staffAngle=90
  // For a wide flame silhouette, take the staff lower down the shaft.
  const streamers=action==='staff' && (!!request.liquid || !!request.bolts || !!request.wisps && (request.hairEdge??0)>1)
  const longStaff=action==='staff' && !!request.crest && (request.hairEdge??0)>1
  // A low grip keeps the short Spark forearm in reach. Carry the gem
  // above the widest locks while the shaft passes in front of them.
  const staffReach=(request.liquid || request.bolts) && action==='staff'?74:streamers?60:longStaff?46:38
  if (action === 'staff') {
    // Keep the shaft outside the boots and the four-pixel gem
    // and its clearance independent of the width of the shoulders.
    const headEdge=rest.skull.x+rig.head[0]/2
    const bootEdge=points.leftSole ? Math.max(rest.leftSole.x,points.leftSole.x)+rig.foot/2 : -Infinity
    const hand = rest.leftGrip.clone()
    hand.x = Math.max(hand.x+1,headEdge+6.5,bootEdge+4)
    // The free arm moves the chest forward by two pixels. Slide the grip
    // up the shaft until the rear elbow can keep a bend at full extension.
    const shiftAtContact = rest.sternum.clone().sub(rest.pelvis)
    rot(shiftAtContact,4).add(rest.pelvis).sub(rest.sternum)
    const delta = hand.clone().sub(rest.leftShoulder).sub(shiftAtContact)
    const limit = .98*(rig.joints.leftElbow.length+rig.joints.leftWrist.length+rig.palm)
    const reachY2 = limit**2-(delta.x+2)**2-delta.z**2
    if(reachY2>=0) hand.y = Math.max(hand.y+6,rest.leftShoulder.y-Math.sqrt(reachY2))
    else {
      // A wide planted stance can put a vertical shaft out of reach.
      // Keep the ferrule outside the boot and incline the staff just
      // enough to use the open space between the shoulder and the gem.
      hand.y=rest.leftShoulder.y-1
      const slope=Math.min(.18,(hand.x-headEdge-6.5)/(hand.y+38))
      staffAngle+=Math.atan(slope)/rad
      hand.x-=slope*hand.y
    }
    // The shaft passes in front of the ear, but the gem must clear its
    // silhouette. Keep a fixed ferrule and slide the grip up the staff.
    if(traveler){
      // The crystal is wider than the shaft. Incline it away from the
      // temple, leaving the pommel beyond the heel at the fixed grip.
      hand.x=bootEdge+9.4
      hand.z=rest.leftShoulder.z
      hand.y=rest.leftShoulder.y-2
      staffAngle=83
    }else if((request.horns || request.hairEdge) && points.leftSole){
      // The planted ferrule must clear the outer boot, while the
      // gemstone travels outside the horns and surrounding hair.
      // Water swells at the ankle. Keep the inclined shaft clear of
      // the wider rear sole and the moving outline above it.
      const bootRadius=rig.foot/2*Math.max(1,request.liquid?.rearScale??1)
      const base=points.leftSole.x+bootRadius+(streamers && !water?1.8:3)
      const edge=request.horns
        ? Math.max(.86*rig.head[0],...request.horns.flat().map(([u,,r])=>u*rig.head[0]+r))+7.5
        : -Infinity
      // Reserve the outer ink of the broad ice braid beyond its
      // measured pigment when inclining the shaft past the rear lock.
      const margin=request.crystals && (request.hairEdge??0)>1 ? 8.6 : 6.6
      const outer=Math.max(edge,request.hairEdge?request.hairEdge*rig.head[0]+margin:-Infinity)
      hand.y=rest.leftShoulder.y-(water && lowFringe?9:streamers?7:longStaff?6:1)
      hand.z=rest.leftShoulder.z
      const reach=rest.skull.x+(request.bolts || request.liquid?Math.min(outer,38):outer)-base
      let slope=reach/(hand.y+staffReach-(longStaff?5:1))
      if(streamers){
        // A wide, horizontal lock can cross the gemstone. Solve the
        // projected reach with the actual length above the sliding grip.
        for(let i=0;i<8;i++)slope=(reach+.4)/(hand.y+staffReach/Math.hypot(1,slope))
      }
      hand.x=base+slope*hand.y
      staffAngle=90-Math.atan(slope)/rad
    }else if(request.ears && request.earRadii && points.leftSole){
      // A round ear can occupy the entire vertical path of the gem.
      // Pivot out from the planted boot while keeping the hand in reach.
      const radii=request.earRadii
      const edge=Math.max(...request.ears.map(([,,u],i)=>rest.skull.x+u*rig.head[0]+radii[i]))
      const base=points.leftSole.x+rig.foot/2+3
      hand.y=rest.leftShoulder.y-3
      hand.z=rest.leftShoulder.z
      const slope=(edge+6.5-base)/(hand.y+35)
      hand.x=base+slope*hand.y
      staffAngle=90-Math.atan(slope)/rad
    }else if(request.ears){
      // Test the gem against the full axis before lifting the hand.
      // Upright ears can extend well above a reachable staff grip.
      const gem=axis(staffAngle,38).add(hand).sub(rest.skull)
      const [w,h]=rig.head
      const clear=request.ears.every(([x,y,u,v])=>{
        const a=new Vector3(w*x,h*y,0)
        const segment=new Vector3((u-x)*w,(v-y)*h,0)
        const t=Math.max(0,Math.min(1,gem.clone().sub(a).dot(segment)/segment.lengthSq()))
        a.addScaledVector(segment,t)
        return Math.hypot(a.x-gem.x,a.y-gem.y)>13
      })
      const high=Math.max(...request.ears.map(([,y,,v])=>Math.max(y,v)))
      const tip=rest.skull.y+rig.head[1]*high
      // Allow 5 px for the gem, 4 for headwear variation and 2 for outlines.
      if(!clear)hand.y=Math.max(hand.y,tip+5+4+2-38)
    }
    if(rig.graph==='centaur'){
      // Plant between the front and rear pairs. Pivot the staff toward
      // the palm, keeping the gem beyond the projected skull.
      const fore=Math.max(points.forerightHoof.x,points.foreleftHoof.x)
      const rear=Math.min(points.hindrightHoof.x,points.hindleftHoof.x)
      const base=(fore+rear)/2-.4
      const dx=rest.skull.x-base, dy=rest.skull.y
      const clear=Math.max(...rig.head)/2+2.6
      const tangent=Math.atan2(dx,dy)+Math.asin(Math.min(.99,clear/Math.hypot(dx,dy)))
      const slope=Math.max(Math.tan(tangent),(hand.x-base)/(hand.y+36))
      hand.x=base+slope*hand.y
      staffAngle=90-Math.atan(slope)/rad
      if(rear-fore<12)failures.push('staffFoot')
    }
    const result: Points = {}
    if (fit('left',hand,result)>1e-6) failures.push('leftGrip')
    Object.assign(points,result)
  }
  if (action === 'bow') {
    // The bow and arrow share a plane in front of the ribs. Draw the
    // nock back while the other hand pushes forward, then lock the riser.
    const progress = raise
    const pull = smooth(.15,bowTiming.anchor,t)*(1-smooth(.69,.98,t))
    const length = rig.joints.rightElbow.length+rig.joints.rightWrist.length+rig.palm
    // An extended muzzle occupies the upper limb's release path. Choose
    // a 21 px string for a muzzle or hanging ice locks.
    const compact=!!request.liquid || !!request.muzzle || !!request.crest || !!request.wisps || !!request.crystals || !!request.bolts
    const radius = compact ? 10.5 : Math.min(21,rest.leftShoulder.y-6.5)
    const brace = 9
    const plane = 3.5
    const shoulder = points.leftShoulder
    const start = shoulder.x-Math.min(.82*length,Math.sqrt(Math.max(0,(.98*length)**2-7**2-(plane-shoulder.z)**2)))
    // Reserve room for the lower limb above the boot on short bodies.
    // A projecting snout limits the maximum guard height.
    const floor=9+rig.palm*1.32+1.5+4
    const shortGuard=request.muzzle && request.muzzle[2]<-.5 ? floor : Math.max(floor,shoulder.y-(request.liquid?13:request.crystals || request.bolts?14:12),radius+9+1.9)
    // A narrow shoulder span can exhaust the bow arm before the
    // drawing hand reaches the cheek. Complete the pull at the actual
    // reachable height, keeping the handle and string in one plane.
    const right=points.rightShoulder
    const reachAt=(s:Vector3,y:number)=>s.x-Math.sqrt(Math.max(0,
      (.98*length)**2-(s.y-y)**2-(s.z-plane)**2))
    // When the cheek is low the drawing hand also limits extension.
    // Include both reach circles to keep the upper limb from stretching.
    const finish = Math.max(shoulder.x-.70*length,
      request.liquid || request.crystals || request.bolts?reachAt(shoulder,shortGuard+.125):-Infinity,
      compact?reachAt(right,shortGuard+.125-4)+radius*1.70:-Infinity)
    const extension = Math.sqrt(Math.max(0,(.98*length)**2-7**2-(plane-points.rightShoulder.z)**2))
    // The short bow reaches its wood-length limit before full arm
    // extension. Leave the rigid riser in the length budget.
    const forwardLimit = Math.max(points.rightShoulder.x-extension,finish-radius*(compact?1.70:1.83))
    const readyDrop = Math.min(7,length-10.8)
    // Leave the boot, glove and four-pixel arrow rest below the shot.
    const y = compact ? shortGuard+.125*progress : shoulder.y-readyDrop+(readyDrop-3)*progress
    const lowerLimit = Math.sqrt(Math.max(0,(.97*length)**2-(readyDrop+7)**2-(plane-points.rightShoulder.z)**2))
    const lowered = Math.max(points.rightShoulder.x-lowerLimit,start-radius*1.38)
    const handle = new Vector3(lowered*(1-progress)+forwardLimit*progress,y-4-(compact?0:3)*(1-progress),plane)
    const string = new Vector3(start+(finish-start)*pull,y,plane)
    if(compact){
      // Project each target onto the forward reach at its own height.
      string.x=Math.max(string.x,reachAt(shoulder,string.y))
      // Start at brace height. The bow arm makes the draw visible even
      // while the string hand stays near the center of the chest.
      const reach=(string.x-brace)*(1-progress)+forwardLimit*progress
      handle.x=Math.max(reach,reachAt(right,handle.y))
    }
    if (arms?.rightGrip) handle.set(...arms.rightGrip)
    const result: Points = {}
    if (fit('right',handle,result)>1e-6) failures.push('rightGrip')
    if (fit('left',string,result)>1e-6) failures.push('leftGrip')
    Object.assign(points,result)
    const shelf = points.rightGrip.clone().add(new Vector3(0,4,0))
    const relaxed = shelf.clone().addScaledVector(string.clone().sub(shelf).normalize(),brace)
    // Accelerate the arrow along the string, separate at brace height
    // and carry the release velocity into a short free-flight preview.
    const duration = bowTiming.loose-bowTiming.release
    const elapsed = Math.max(0,Math.min(1,(t-bowTiming.release)/duration))
    const release = 1-Math.cos(elapsed*Math.PI/2)
    const nock = points.leftGrip.clone().lerp(relaxed,release)
    // Intersect a limb arc and a circle about the nock. Both string
    // halves keep their lengths during the draw, release and recovery.
    const aim = nock.clone().sub(shelf)
    const distance = Math.max(1e-8,aim.length())
    const along = (distance**2+brace**2)/(2*distance)
    const height2 = radius**2+brace**2-along**2
    if (height2<0 || aim.x<=0) failures.push('bowString')
    aim.divideScalar(distance)
    const normal = new Vector3(-aim.y,aim.x,0).normalize()
    const center = shelf.clone().addScaledVector(aim,along)
    const height = Math.sqrt(Math.max(0,height2))
    points.bowUpper = center.clone().addScaledVector(normal,height)
    points.bowLower = center.clone().addScaledVector(normal,-height)
    points.bowString = nock
    const air = Math.max(0,Math.min(bowTiming.clear,t)-bowTiming.loose)
    const velocity = (finish-forwardLimit-brace)*Math.PI/(2*duration)
    points.arrowTail = nock.clone().addScaledVector(aim,-air*velocity)
    points.arrowTail.y -= .5*1800*air**2
    points.arrowTip = points.arrowTail.clone().addScaledVector(aim,-Math.max(length*2.15,finish-forwardLimit+rig.palm*1.41+3))
    points.bowShelf = shelf
  }
  // Primary and support contacts are fixed on one haft. Only the support
  // position and angle may change within the grip's authored limits.
  const tool = action === 'axe' || action === 'spear'
  let toolAngle = sword ? key[5] : 180
  if(sword && (traveler || request.liquid || request.horns || request.crystals || request.bolts)){
    // Leave room for locks beside the forehead during windup.
    const limit=traveler?108:request.liquid || request.bolts?127:request.crystals?122:112
    const band=Math.max(0,10-Math.abs(toolAngle-limit))
    toolAngle=Math.max(toolAngle,limit)+band*band/40
  }
  if(sword && request.ears && request.earRadii){
    // Aim the blade outside the tangent from the grip to the leading
    // ear. Blend over a ten-degree band as the wrist enters the guard.
    const [,,u,v]=request.ears[0], radius=request.earRadii[0]
    const dx=points.skull.x+u*rig.head[0]-points.rightGrip.x
    const dy=points.skull.y+v*rig.head[1]-radius-points.rightGrip.y
    const tangent=Math.atan2(dy,dx)+Math.asin(Math.min(1,(radius+4)/Math.hypot(dx,dy)))
    // The outer whiskers reach eight pixels ahead of the nose and ten
    // below it. The edge of the blade must also clear their lower corner.
    let limit=tangent/rad
    if(request.muzzle){
      const x=points.skull.x+request.muzzle[2]*rig.head[0]-8-points.rightGrip.x
      const y=points.skull.y+request.muzzle[3]*rig.head[1]-10-points.rightGrip.y
      limit=Math.max(limit,(Math.atan2(y,x)+Math.asin(Math.min(1,2.4/Math.hypot(x,y))))/rad)
    }
    const band=Math.max(0,10-Math.abs(toolAngle-limit))
    toolAngle=Math.max(toolAngle,limit)+band*band/40
  }
  if (tool) {
    const radius = rig.span/31
    const {turn,distance}=trial ?? toolPlan(rig,action)
    // Keep room for the support elbow when the grips spread apart.
    const forward=.75*Math.max(0,distance-20)
    const primary = points.sternum.clone().add(new Vector3(-6*radius-forward-(action==='spear'?2:1)*pulse,
      -9*rig.joints.rightElbow.length/9+2*pulse, 2))
    if (arms?.rightGrip) primary.set(...arms.rightGrip)
    const preferred = action === 'axe' ? (traveler?169+6*pulse:164+22*pulse) : 174+6*pulse
    toolAngle=preferred+turn
    const contact=primary.clone().sub(axis(toolAngle,distance))
    const picks: Points = {}
    const error=fit('right',primary,picks)+fit('left',contact,picks)
    if(error>1e-6)failures.push('supportGrip')
    Object.assign(points,picks)
  }
  if(flying){
    const ground=targets ? sampleChains(rig,{action:'rest',phase:0,targets}).points : rest
    beat(rig,points,ground,t)
  }else if(rig.graph==='wing'){
    if(sword) tuck(rig,points,'right',t)
    if(tool || action==='bow' || action==='dual')for(const side of sides)tuck(rig,points,side)
    if(action==='staff' || action==='shield')tuck(rig,points,'left')
  }
  if (action !== 'bow') {
    for (const name of bowSockets) points[name] = points.rightGrip.clone()
  }
  for (const side of sides) {
    const grip = points[side+'Grip']
    const direction = action === 'dual' ? (side==='right' ? 144+50*wave : 36-50*wave)
      : action === 'staff' && side === 'left' ? staffAngle : action === 'bow' && side === 'right' ? 90 : side === 'right' || tool ? toolAngle : 180
    points[side+'Base'] = grip.clone().add(axis(direction,6))
    points[side+'Tip'] = grip.clone().add(axis(direction,side==='left'?staffReach:38))
  }
  points.staffFoot = points.leftGrip.clone()
  if (action === 'staff') {
    const shaft = points.leftTip.clone().sub(points.leftGrip)
    points.staffFoot.addScaledVector(shaft,-points.leftGrip.y/shaft.y)
  }
  if (turning) for (const point of Object.values(points)) point.applyAxisAngle(up,yaw)
  // The actual token owns world position. Never displace that anchor on a strike.
  points.ground.setScalar(0)
  const arrowOpacity = action==='bow' ? 1-smooth(bowTiming.loose,bowTiming.clear,t) : 0
  const tailMotion:number=action==='rest' || action==='restrained'?0:1
  return { action, points, failures, yaw, tailMotion, wingSpread:spread, arrowOpacity, arrowNocked: action==='bow' && t<=bowTiming.release, tool: tool ? action : undefined, gripsEnabled: !flying || spread === 0, sword: sword && t >= .14 && t <= .93 }
}

// Join grounded poses. Rotate links about their parent. Never blend world
// matrices, which would shorten the limbs. Transfer support one step at a time.
export function bridge<T extends ReturnType<typeof sampleChains>>(rig:Skeleton, from:T, to:T, phase:number, clearance=3):T {
  const a=from.points, b=to.points, points:Points={}
  const t=smooth(0,1,phase)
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
      // Give the raised leg a longer arc, keeping the other sole planted.
      const split=(a.leftSole?.y??0)>1e-6 ? .61 : (b.leftSole?.y??0)>1e-6 ? .39 : .5
      const step=smooth(0,1,liftFirst?phase/split:(phase-split)/(1-split))
      const target=a[ankle].clone().lerp(b[ankle],step)
      // A shuffle under a lowered glove needs less lift than a stride.
      // Keep full clearance for transfers of two native pixels or more.
      const travel=a[sole].distanceTo(b[sole])
      const raised=Math.max(a[sole].y,b[sole].y)>1e-6
      if(travel>1e-4 && !raised)target.y+=clearance*Math.min(1,travel/2)*Math.sin(Math.PI*step)**2
      const pole=a[id].clone().lerp(b[id],step)
      if(raised){
        // Transport both bend directions to the current hip-ankle axis.
        // Interpolating the poles directly can cross the leg and flip it.
        const reach=target.clone().sub(points[hip]).normalize()
        const direction=(p:Points)=>{
          const leg=p[ankle].clone().sub(p[hip]).normalize()
          const axis=p[id].clone().sub(p[hip])
          axis.addScaledVector(leg,-axis.dot(leg)).normalize()
          const normal=leg.clone().cross(reach)
          if(normal.length()>1e-8)axis.applyAxisAngle(normal.normalize(),leg.angleTo(reach))
          return axis
        }
        const u=direction(a),v=direction(b)
        const angle=Math.atan2(reach.dot(u.clone().cross(v)),u.dot(v))
        pole.copy(points[hip]).add(u.applyAxisAngle(reach,angle*step))
      }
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

export function sampleBody(rig: Skeleton, request: PoseRequest) {
  if(request.action==='turn' && request.wisps && rig.graph==='biped'){
    // Uncross before rotating. Return via the same two contacts so
    // the neutral pivot stance never replaces the measured guard.
    const transition=.16
    const t=Math.max(0,Math.min(1,request.phase))
    const turn=(t-transition)/(1-2*transition)
    const pivot=sampleChains(rig,{...request,phase:turn})
    const amount=Math.min(t,1-t)/transition
    const pose=amount>=1?pivot:bridge(rig,sampleChains(rig,{...request,action:'rest',phase:0}),pivot,amount)
    return {...pose,action:request.action,previousHead:undefined,stand:undefined,waiting:undefined}
  }
  if(request.action==='flight' && request.wisps && rig.graph==='biped'){
    // The local lift never moves the world anchor. Start and finish on
    // the original contacts, including a crossed, raised rear foot.
    const phase=Math.min(1,Math.max(0,request.phase))
    const airborne=smooth(.04,.36,phase)*(1-smooth(.61,.96,phase))
    const lift=airborne*(11+1.2*Math.sin(phase*Math.PI*4))
    const ground=sampleChains(rig,{...request,action:'rest',phase:0})
    for(const [name,point] of Object.entries(ground.points))if(name!=='ground')point.y+=lift
    for(const side of sides){
      const p=ground.points
      const knee=side+'Knee',ankle=side+'Ankle'
      const trail=new Vector3(2,side==='right'?1:1.6,0).multiplyScalar(airborne)
      const solved=solveLimb(p[side+'Hip'],p[ankle].clone().add(trail),p[knee],
        rig.joints[knee].length,rig.joints[ankle].length,rig.joints[knee].limit)
      if(solved.error>1e-6)ground.failures.push(ankle)
      p[knee]=solved.middle
      for(const key of [ankle,side+'Sole',side+'Toe'])p[key].add(trail)
    }
    return {...ground,action:request.action,tailMotion:airborne,previousHead:undefined,stand:undefined,waiting:undefined}
  }
  const rack = request.action === 'sword' || request.action === 'shield'
  const contact = {...request,phase:.14}
  let rest = rack ? sampleChains(rig,contact).points : undefined
  let pickupAngle=0
  if(rest){
    // A wide neutral guard may already cover the waiting handle. Reach
    // further from the shoulder while retaining the authored elbow bend.
    const base=restPose(rig).rightGrip.x
    const guard=request.armAction==='rest' && request.targets?.rightWrist
      ? Math.min(base,request.targets.rightWrist[0]+rig.joints.rightGrip.local[0]) : base
    const arm=rest.rightGrip.clone().sub(rest.rightShoulder)
    const radius=Math.hypot(arm.x,arm.y)
    const pommel=request.grips==='traveler'?11:request.heavy?2.55:2
    const distance=rest.rightShoulder.x-guard+rig.palm*1.41+pommel
    if(distance > -arm.x && radius>1e-6){
      const angle=-Math.PI+Math.acos(Math.min(.998,distance/radius))
      pickupAngle=(angle-Math.atan2(arm.y,arm.x))/rad
      rest=sampleChains(rig,contact,pickupAngle).points
    }
  }
  const pose = sampleChains(rig,request,pickupAngle)
  // Evaluate the earlier root from the same clock, including when
  // seeking backwards. Keep the extra solve out of rigid profiles.
  let previousHead:{skull:Vector3,yaw:number}|undefined
  if(request.crest && pose.tailMotion){
    const time=request.phase-.055
    const phase=time<0 && repeats(request.action)?time+1:Math.max(0,time)
    const previous=sampleChains(rig,{...request,phase},pickupAngle)
    previousHead={skull:previous.points.skull,yaw:previous.yaw}
  }
  return { ...pose, previousHead, stand:rest?.rightBase, waiting:pose.sword ? undefined : rest }
}
