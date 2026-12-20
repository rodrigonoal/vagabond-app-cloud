import { Vector3 } from 'three'
import type { Anatomy, Profile } from './proportions'

export type Side = 'right' | 'left'
export const sides = ['right', 'left'] as const
export type Coordinate = [number, number, number]
export type Joint = {
  parent: string | null
  local: Coordinate
  length: number
  bend?: number
  limit?: [number, number]
  kind: 'pivot' | 'segment' | 'socket' | 'contact'
  order: number
}
export type Skeleton = {
  version: 1
  profile: Profile
  graph: Anatomy
  joints: Record<string, Joint>
  height: number
  span: number
  head: [number, number]
  torso: [number, number]
  palm: number
  foot: number
}

export type Dimensions = {
  height: number
  span: number
  leg: number
  hip: number
  arm: number
  hand: number
  foot: number
  head: number
  depth: number
  skullWidth: number
  eyeShift: number
  chestShift?: number
  neckShift?: number
  skullShift?: number
  chinShift?: number
  wristLift?: number
  elbowMin?: number
  elbowMax?: number
  skullHeight: number
  eyeLine: number
  neckLength: number
}
// Relative candidates. Only standard has a measured source at this stage.
const face = {skullWidth:1,eyeShift:0,skullHeight:1,eyeLine:1,neckLength:1}
export const dimensions: Record<Profile, Dimensions> = {
  standard: { ...face, height: 1, span: 1, leg: 1, hip: 1, arm: 1, hand: 1, foot: 1, head: 1, depth: 1 },
  slender: { ...face, height: 1, span: .88, leg: 1.02, hip: .96, arm: 1, hand: .96, foot: .94, head: .98, depth: .87 },
  'very-slender': { ...face, height: 1, span: .78, leg: 1.06, hip: .90, arm: .98, hand: .93, foot: .9, head: .96, depth: .8 },
  broad: { ...face, height: 1, span: 1.22, leg: 1, hip: 1.15, arm: 1.12, hand: 1.17, foot: 1.12, head: 1, depth: 1.26 },
  'short-broad': { ...face, height: .83, span: 1.17, leg: .69, hip: 1.12, arm: .86, hand: 1, foot: 1, head: .91, depth: 1.2 },
  'short-standard': { ...face, height: .83, span: 1, leg: .78, hip: .94, arm: .85, hand: .94, foot: .91, head: .89, depth: .96 },
  'short-slender': { ...face, height: .78, span: .82, leg: .74, hip: .82, arm: .79, hand: .9, foot: .84, head: .86, depth: .84 },
}

// In native pixels, +X right, +Y up, +Z toward the viewer. The visible
// ground is (48,92) in the source drawing and (48,116) on the canvas.
export function skeleton(profile: Profile, graph: Anatomy = 'biped', d = dimensions[profile]): Skeleton {
  const joints: Skeleton['joints'] = {}
  const add = (name: string, parent: string | null, local: Coordinate, order: number,
    kind: Joint['kind'] = 'pivot', bend?: number) => {
    joints[name] = { parent, local, length: Math.hypot(...local), kind, order,
      ...(bend && {bend, limit: [2, 170] as [number, number]}) }
  }
  const height = 87 * d.height
  const span = 31 * d.span
  const pelvis = 18 * d.leg
  const vertical = d.head * d.skullHeight
  const neckLength = 8 * d.arm * d.neckLength
  const chest = height - 46 * vertical - neckLength
  const rise = chest - pelvis
  add('ground', null, [0,0,0], 0)
  const withersHeight=26*d.leg
  if (graph === 'centaur') {
    add('withers','ground',[-16,withersHeight,0],0)
    add('croup','withers',[27,-1,0],0,'segment')
    add('tail','croup',[6,6,0],-2,'segment')
    add('tailArch','tail',[10,12,0],-2,'segment')
    add('tailFall','tailArch',[9,-12,0],-2,'segment')
    add('tailTip','tailFall',[-6,-15,0],-2,'segment')
    for (const end of ['fore','hind']) {
      const fore=end==='fore'
      for (const side of sides) {
        const near=side==='right'
        const prefix=end+side
        const order=near?2:-2
        const hip=prefix+'Hip'
        const leg=d.leg
        add(hip,fore?'withers':'croup',[near?7.5:-7.5,-4*leg,near?5:-5],order)
        // The fore carpus folds forward. The hind stifle leads the hock.
        if(!fore)add(prefix+'Stifle',hip,[-4,-5*leg,0],order,'segment')
        add(prefix+'Knee',fore?hip:prefix+'Stifle',fore?[-4,-8*leg,3]:[8,-6*leg,3],order,'segment',fore?-1:1)
        add(prefix+'Ankle',prefix+'Knee',fore?[5,-10*leg,-3]:[-2,1-7*leg,-3],order,'segment')
        add(prefix+'Hoof',prefix+'Ankle',[-3,-4*leg,0],order,'contact')
      }
    }
    add('pelvis','withers',[-1.5,0,0],1)
  } else add('pelvis','ground',[-1.5,pelvis,0],1)
  add('spine','pelvis',[.5,rise * .45,0],2,'segment')
  add('sternum','spine',[.5+(d.chestShift??0),rise * .55,0],2,'segment')
  add('neck','sternum',[-1.5+(d.neckShift??0),neckLength,0],3,'segment')
  add('skull','neck',[d.skullShift??0,21*vertical,0],5,'segment')
  add('crown','skull',[.5,25*vertical,0],5,'socket')
  add('chin','skull',[-7*d.head+(d.chinShift??0),-24*vertical,0],5,'socket')
  add('iris','skull',[-4.375*d.head+d.eyeShift,(25-30.625*d.eyeLine)*vertical,4],5,'socket')
  // Z is a hypothesis derived from link length and projected landmarks.
  function link(name: string, parent: string, x: number, y: number, length: number,
    sign: number, order: number, bend?: number) {
    const z2 = length*length - x*x - y*y
    if (z2 < -1e-8) throw new RangeError('Projected link exceeds length: ' + name)
    add(name,parent,[x,y,sign*Math.sqrt(Math.max(0,z2))],order,'segment',bend)
  }
  // The folded wing sockets share a center at x45 in both source vests.
  const shoulderCenter=graph==='wing'?-2.5:0
  for (const side of sides) {
    const near = side === 'right'
    const s = near ? -1 : 1
    const order = near ? 6 : -3
    const arm = d.arm
    const leg = d.leg
    const shoulder = side+'Shoulder', elbow = side+'Elbow', wrist = side+'Wrist'
    add(shoulder, 'sternum', [shoulderCenter+s*span/2, 2*arm, -s*3*d.depth], order)
    link(elbow, shoulder, s*4*arm,-7*arm,9*arm,-s,order,-s)
    link(wrist, elbow, s*(near ? 2.5 : 3)*arm,-5.5*arm+(d.wristLift??0),7.5*arm,s,order)
    if(d.elbowMin!==undefined || d.elbowMax!==undefined)joints[elbow].limit=[d.elbowMin??2,d.elbowMax??170]
    link(side+'Grip', wrist, s*(near ? 1 : 1.5)*d.hand,-4*d.hand,4.5*d.hand,-s,order+1)
    add(side+'Palm',side+'Grip',[(near ? -.39 : -.07)*d.hand,(near ? .08 : .05)*d.hand,0],order+1,'socket')
    add(side+'Thumb',side+'Grip',[-s*2*d.hand,1,1],order+1,'socket')
    add(side+'Knuckles',side+'Grip',[-6.5*d.hand,0,0],order+1,'socket')
    if (graph === 'wing') {
      // Park the primaries behind the palm. Depth stores the folded
      // length that unfolds into the flight plane (sqrt 365 and 588).
      add(side+'Fan',wrist,[s*10,3,-16],order,'segment')
      add(side+'WingTip',side+'Fan',[s*2,-19,-Math.sqrt(223)],order,'segment')
    }
    if (graph !== 'centaur') {
      const hip = side+'Hip', knee = side+'Knee', ankle = side+'Ankle'
      add(hip,'pelvis',[7*s*d.hip,-leg,-s*3],near ? 1 : -2)
      link(knee,hip,s*7.5*leg,-5.5*leg,10*leg,1,near ? 1 : -2,1)
      link(ankle,knee,0,-6*leg,8*leg,-1,near ? 1 : -2)
      add(side+'Sole',ankle,[s*2*d.foot,-5.5*leg,0],1,'contact')
      add(side+'Toe',side+'Sole',[-7*d.foot,1,0],1,'socket')
      if(graph==='wing')add(side+'Spur',side+'Sole',[7*d.foot,1,-1],1,'socket')
    }
  }
  return { version: 1, profile, graph, joints, height: height + (graph === 'centaur' ? withersHeight - pelvis : 0),
    span, head: [48*d.head*d.skullWidth,49*vertical], torso: [span, 14*d.depth], palm: 4.5*d.hand, foot: 16*d.foot }
}

export type Points = Record<string,Vector3>

export function restPose(rig: Skeleton): Points {
  const result: Points = {}
  for (const [name, joint] of Object.entries(rig.joints)) {
    const point = new Vector3(...joint.local)
    if (joint.parent) point.add(result[joint.parent])
    result[name] = point
  }
  return result
}

// Keep the boss inside the supporting palm even on the smallest hands.
export const shieldBossHeight=(rig:Skeleton)=>Math.min(4,rig.palm)
