import { Vector3 } from 'three'
import { restPose, sides, type Coordinate, type Points, type Skeleton } from './body'

const forward = new Vector3(0,0,1)
const rad = Math.PI / 180
const rot = (point: Vector3, degrees: number) => point.applyAxisAngle(forward, degrees * rad)
const axis = (degrees: number, length: number) => rot(new Vector3(length,0,0), degrees)
export const actions = ['rest','breathe','crouch','walk','sword','axe','spear','punch','cast','flight','brace'] as const
export type Action = typeof actions[number]
export type PoseRequest = {
  action: Action
  phase: number
  targets?: Record<string, Coordinate>
}
export const swordKeys = [
  // phase, pelvis shift, drop, upper arm, forearm, blade, contact
  [0,0,0,0,0,194],
  [.14,-1,2,-14,-24,193],
  [.28,0,1,-17,-47,143],
  [.43,1,1,-6,-64,122],
  [.54,2,2,4,-86,92],
  [.66,-3,2,-54,-52,174],
  [.74,-2,2,-49,-29,196],
  [.84,0,1,-17,-47,143],
  [.93,-1,2,-14,-24,193],
  [1,0,0,0,0,194],
] as const

function keyAt(phase: number) {
  const end = swordKeys.findIndex(row => row[0] >= phase)
  if (end <= 0) return swordKeys[0]
  const a = swordKeys[end-1], b = swordKeys[end]
  const f = (phase-a[0])/(b[0]-a[0])
  const t = f*f*(3-2*f)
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

function sampleChains(rig: Skeleton, request: PoseRequest) {
  const rest = restPose(rig)
  const points: Points = {}
  const failures: string[] = []
  const { action, targets } = request
  const t = Math.max(0, Math.min(1, request.phase))
  const wave = Math.sin(Math.PI*t)**2
  const moving = action === 'walk'
  const flying = action === 'flight' && rig.graph === 'wing'
  const sword = action === 'sword'
  const key = keyAt(t)
  const pulse = Math.sin(Math.PI*Math.min(1, Math.max(0, (t-.18)/.68)))**4
  const thrust = action === 'punch' || action === 'cast' ? pulse : 0
  const drop = action === 'axe' || action === 'spear' ? 1.8*pulse : action === 'crouch' ? 4*wave : action === 'brace' ? 1.8*wave :
    moving ? .9*Math.cos(t*2*Math.PI)**2 : sword ? key[2] : thrust
  const shift = sword ? key[1] : action === 'axe' || action === 'spear' ? -2*pulse : -2*thrust
  const lean = (action === 'breathe' ? -2*wave : drop + (sword ? -shift*2 : 3*thrust))
  const stride = 8 * Math.min(1, rig.joints.rightKnee?.length / 10 || 1)
  const lift = flying ? wave*15 : 0
  const offsets: Record<string,Vector3> = {}
  const set = (id: string, value: Vector3) => { offsets[id] = value }
  const link = (id: string) => new Vector3(...rig.joints[id].local)
  const chain = (base: string, joint: string, end: string, target: Vector3, pole: Vector3) => {
    const mid = rig.joints[joint]
    const solution = solveLimb(points[base], target, pole, mid.length, rig.joints[end].length, mid.limit)
    if (solution.error > 1e-6) failures.push(end)
    set(joint, solution.middle)
    set(end, solution.end)
  }
  for (const [id,joint] of Object.entries(rig.joints)) {
    const parent = joint.parent ? points[joint.parent] : new Vector3()
    const delta = link(id)
    if (id === 'ground') delta.set(shift, lift-drop, 0)
    if (['spine','sternum','neck','skull','crown','iris','chin'].includes(id)) rot(delta,lean)
    if (id === 'tailTip') rot(delta,12*Math.sin(2*Math.PI*t)*Number(moving))
    const side = id.includes('right') ? 'right' : 'left'
    const near = side === 'right'
    const sign = near ? 1 : -1
    const gait = (t + (near ? 0 : .5) + (id.startsWith('hind') ? .5 : 0)) % 1
    if (id.endsWith('Elbow') || id.endsWith('Wrist') || id.endsWith('Grip')) {
      const upper = id.endsWith('Elbow')
      const attack = near ? (sword ? key[upper ? 3 : 4] : (action === 'cast' ? -92 : -54)*thrust)
        : sword ? 10*wave : 12*thrust
      const flap = flying ? wave * (54+32*Math.sin(6*Math.PI*t-(upper ? 0 : .6))) * -sign : 0
      rot(delta,attack + flap + (moving ? sign*17*Math.cos(t*2*Math.PI) : 0))
    }
    if (id.endsWith('WingTip') || id.endsWith('Fan')) {
      const lag = id.endsWith('Fan') ? 1 : 1.6
      if (flying) rot(delta,-sign*wave*(35+35*Math.sin(6*Math.PI*t-lag)))
    }
    points[id] = offsets[id] ?? parent.clone().add(delta)
    if (id.endsWith('Hip')) {
      const prefix = id.slice(0,-3)
      const knee = prefix+'Knee', ankle = prefix+'Ankle'
      const contact = prefix+(rig.graph === 'centaur' ? 'Hoof' : 'Sole')
      const target = targets?.[contact]
      const position = target ? new Vector3(...target).sub(link(contact)) : rest[ankle].clone()
      if (flying) position.y += lift
      if (moving) {
        // Negative X is forward. During support the backward displacement
        // exactly cancels linear travel of one stride over half the cycle.
        position.x += stride * (gait < .5 ? 2*gait-.5 : 1.5-2*gait)
        if (gait >= .5) position.y += Math.sin((gait-.5)*Math.PI*2)**2 * 3
      }
      chain(id,knee,ankle,position,rest[knee])
    }
    if (id.endsWith('Shoulder')) {
      const wrist = side+'Wrist'
      if (targets?.[wrist] && action !== 'axe' && action !== 'spear') chain(id,side+'Elbow',wrist,new Vector3(...targets[wrist]),rest[side+'Elbow'])
    }
  }
  // Primary and support contacts are fixed on one haft. Only the support
  // position and angle may change within the grip's authored limits.
  const tool = action === 'axe' || action === 'spear'
  let toolAngle = sword ? key[5] : 180
  if (tool) {
    const radius = rig.span/31
    const primary = points.sternum.clone().add(new Vector3(-6*radius-(action==='spear'?2:1)*pulse,
      -9*rig.joints.rightElbow.length/9+2*pulse, 2))
    if (targets?.rightGrip) primary.set(...targets.rightGrip)
    const preferred = action === 'axe' ? 164+22*pulse : 174+6*pulse
    // Wide shoulders and short arms need a wider stance throughout the clip.
    const spacing = rig.span / rig.joints.rightElbow.length > 4.5 ? 14 : 12
    let best = Infinity
    let picks: Record<string,Vector3> = {}
    for (const turn of [0,5,-5,10,-10]) {
      for (const distance of [spacing,spacing-1,spacing+1,12,10,14,16]) {
        const contact = primary.clone().sub(axis(preferred+turn,distance))
        const solved: Record<string,Vector3> = {}
        let error = 0
        for (const side of sides) {
          const grip = side === 'right' ? primary : contact
          const shoulder = points[side+'Shoulder']
          const wrist = grip.clone().addScaledVector(shoulder.clone().sub(grip).normalize(),rig.palm)
          const pole = shoulder.clone().add(new Vector3(side==='right'?-6:6,-7,4))
          const elbow = rig.joints[side+'Elbow']
          const result = solveLimb(shoulder,wrist,pole,elbow.length,rig.joints[side+'Wrist'].length,elbow.limit)
          error += result.error
          solved[side+'Elbow'] = result.middle
          solved[side+'Wrist'] = result.end
          const actual = result.end.clone().sub(wrist).add(grip)
          solved[side+'Grip'] = actual
          for (const suffix of ['Palm','Thumb','Knuckles','Fan','WingTip']) {
            const id = side+suffix
            const joint = rig.joints[id]
            if (joint?.parent) solved[id] = solved[joint.parent].clone().add(link(id))
          }
        }
        if (error < best) {
          toolAngle = preferred+turn
          picks = solved
          best = error
        }
        if (best < 1e-6) break
      }
      if (best < 1e-6) break
    }
    if (best > 1e-6) failures.push('supportGrip')
    Object.assign(points,picks)
  }
  for (const side of sides) {
    const grip = points[side+'Grip']
    const direction = side === 'right' || tool ? toolAngle : 180
    points[side+'Base'] = grip.clone().add(axis(direction,6))
    points[side+'Tip'] = grip.clone().add(axis(direction,38))
  }
  // The actual token owns world position. Never displace that anchor on a strike.
  points.ground.setScalar(0)
  return { points, failures, tool: tool ? action : undefined, gripsEnabled: !flying || wave < 1e-6, sword: sword && t >= .14 && t <= .93 }
}

export function sampleBody(rig: Skeleton, request: PoseRequest) {
  const pose = sampleChains(rig,request)
  // The weapon waits at the pickup marker and stays there again on release.
  const waiting = request.action === 'sword' && !pose.sword
  const rest = waiting ? sampleChains(rig,{...request,phase:.14}).points : undefined
  return { ...pose, waiting: rest }
}
