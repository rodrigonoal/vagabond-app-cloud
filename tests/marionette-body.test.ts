import { shieldBossHeight } from '../apps/web/src/marionette/body'
import { stoneArmOrder } from '../apps/web/src/marionette/pose-stage'
import { vanes } from '../apps/web/src/marionette/wing'
import { sampleSequence, sequenceSeconds } from '../apps/web/src/marionette/sequence'
import type { PoseRequest } from '../apps/web/src/marionette/solve'
import type { Skeleton } from '../apps/web/src/marionette/body'
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { restPose, skeleton, sides } from '../apps/web/src/marionette/body'
import { profiles } from '../apps/web/src/marionette/proportions'
import { Puppet } from '../apps/web/src/marionette/puppet'
import { bowLimbs } from '../apps/web/src/marionette/bow'
import { controls, extras, readMounts } from '../apps/web/src/marionette/volumes'
import { area, fluidCage, liquidSurface, volume } from '../apps/web/src/marionette/fluid'
import { actions, bowTiming, repeats, sampleBody, solveLimb } from '../apps/web/src/marionette/solve'

const reference = JSON.parse(readFileSync('docs/marionette/evidence/landmarks.json','utf8'))
const human = skeleton('standard')

const guideDir='docs/marionette/guides/'
const guideIds=Object.keys(JSON.parse(readFileSync(guideDir+'index.json','utf8')).index)
const bipedIds=guideIds.filter(id=>JSON.parse(readFileSync(guideDir+id+'.json','utf8')).rig.graph==='biped')
it.each(bipedIds)('clears both boots through turning and casting with a staff on %s',id=>{
  const {rig,study}=JSON.parse(readFileSync(guideDir+id+'.json','utf8'))
  for (const action of ['turn','staff'] as const) {
    let minimum=Infinity,largestStep=0
    let previous=sampleBody(rig,{...study,action,phase:0}).points
    for(let i=0;i<=200;i++){
      const {points,failures}=sampleBody(rig,{...study,action,phase:i/200})
      if(failures.length)throw Error(action+' '+i+' '+failures)
      for(const side of sides){
        for(const joint of ['Grip','Elbow']){
          const key=side+joint
          largestStep=Math.max(largestStep,points[key].distanceTo(previous[key]))
        }
        if(action==='staff' && side==='left')continue
        const grip=points[side+'Grip']
        for(const foot of sides){
          const sole=points[foot+'Sole']
          const x=(grip.x-sole.x)/(rig.foot/2+rig.palm*1.41)
          const y=(grip.y-sole.y-4.5)/(4.5+rig.palm*1.32)
          minimum=Math.min(minimum,Math.hypot(x,y))
        }
      }
      previous=points
    }
    expect(minimum,action).toBeGreaterThan(1.05)
    expect(largestStep,action).toBeLessThan(2)
  }
})

it.each(guideIds)('clears the sword stand through the strike and recovery on %s',id=>{
  const {rig,study}=JSON.parse(readFileSync(guideDir+id+'.json','utf8'))
  for (const action of ['sword','shield'] as const) {
    let minimum=Infinity
    for (let tick=660;tick<=840;tick++){
      const {points,stand}=sampleBody(rig,{...study,action,phase:tick/1000})
      if (!stand)throw Error('Missing stand in '+action)
      // Lowest point of the projected palm ellipse over the width of the stand.
      const offset=Math.max(0,Math.abs(points.rightGrip.x-stand.x)-1.7)
      const radius=rig.palm*1.41
      if (offset>radius) continue
      const bottom=points.rightGrip.y-rig.palm*1.32*Math.sqrt(1-(offset/radius)**2)
      minimum=Math.min(minimum,bottom-stand.y)
    }
    expect(minimum,action).toBeGreaterThan(3)
  }
})

it('retains the projected area of each fluid cage and the hand and foot anchors', () => {
  for (const fluid of ['acid','water'] as const) {
    const target = area(fluidCage(human,restPose(human),fluid,0))
    for (let frame=0;frame<=60;frame++) {
      const { points } = sampleBody(human,{action:'crouch',phase:frame/60})
      const grip = points.rightGrip.clone()
      const rings = fluidCage(human,points,fluid,frame/60)
      expect(rings[0].y).toBeCloseTo(0)
      expect(rings.every(r=>r.radius>0)).toBe(true)
      expect(area(rings)).toBeCloseTo(target,8)
      expect(points.rightGrip).toEqual(grip)
    }
  }
})

it('registers the unarmed vest in native drawing pixels before fitting equipment', () => {
  const rest = sampleBody(human, {action:'rest', phase:0})
  expect(Object.keys(reference.landmarks)).toHaveLength(25)
  for (const [id, point] of Object.entries(rest.points)) {
    const source = reference.landmarks[id]
    if (!source) continue
    expect(point.x + 48, id).toBeCloseTo(source.px[0], 8)
    expect(92 - point.y, id).toBeCloseTo(source.px[1], 8)
  }
  for (const id of Object.keys(reference.landmarks)) expect(rest.points[id]).toBeDefined()
  expect(human.span).toBe(31)
  expect(human.height).toBe(87)
})

it('preserves both link lengths and flags impossible targets including a collapsed arm', () => {
  for (const target of [new Vector3(),new Vector3(100,0,0)]) {
    const {middle,end,error} = solveLimb(new Vector3(),target,new Vector3(),9,7.5)
    expect(error).toBeGreaterThan(1)
    expect(middle.length()).toBeCloseTo(9,9)
    expect(middle.distanceTo(end)).toBeCloseTo(7.5,9)
  }
  expect(sampleBody(human,{action:'rest',phase:0,targets:{rightWrist:[200,0,0]}}).failures).toEqual(['rightWrist'])
})

const rigs = [...profiles.map(profile=>skeleton(profile)), ...(['standard','slender'] as const).flatMap(p=>[skeleton(p,'wing'),skeleton(p,'centaur')])]
for (const rig of rigs) describe(rig.profile+' '+rig.graph, () => {
  const original = JSON.stringify(rig)
  const rest = restPose(rig)
  it('brakes from the walking stride on one support pair and reaches above the eyes', () => {
    const start = sampleBody(rig,{action:'walk',phase:0}).points
    const end = sampleBody(rig,{action:'stop',phase:1}).points
    const first = sampleBody(rig,{action:'stop',phase:0}).points
    const reach = sampleBody(rig,{action:'reach',phase:.52}).points
    for (const id of Object.keys(rest)) {
      expect(first[id].distanceTo(start[id]),id).toBeLessThan(1e-8)
      expect(end[id].distanceTo(rest[id]),id).toBeLessThan(1e-8)
    }
    const contact = rig.graph==='centaur'?'forerightHoof':'rightSole'
    for (let i=0;i<=60;i++) {
      const p=sampleBody(rig,{action:'stop',phase:i/60}).points
      expect(p[contact].y).toBeCloseTo(0,8)
    }
    expect(reach.rightGrip.y).toBeGreaterThan(reach.iris.y)
  })
  it('pivots around alternating contacts without exchanging anatomical sides', () => {
    const contacts=Object.keys(rig.joints).filter(id=>rig.joints[id].kind==='contact')
    let previous = sampleBody(rig,{action:'turn',phase:0}).points
    let slip = 0
    for (let i=1;i<=480;i++) {
      const {points} = sampleBody(rig,{action:'turn',phase:i/480})
      slip = Math.max(slip,Math.min(...contacts.map(id=>points[id].distanceTo(previous[id]))))
      if (i===240) for (const side of sides) {
        const id=side+'Grip'
        expect(points[id].x).toBeCloseTo(-rest[id].x,8)
        expect(points[id].z).toBeCloseTo(-rest[id].z,8)
      }
      previous=points
    }
    expect(slip).toBeLessThan(1e-8)
  })
  if (rig.graph==='wing') it('folds at landing and clears occupied hands through flight',()=>{
    for (const phase of [0,1]) {
      const landed = sampleBody(rig,{action:'flight',phase})
      expect(landed.gripsEnabled).toBe(true)
      for (const id of Object.keys(rest)) expect(landed.points[id].distanceTo(rest[id])).toBeLessThan(1e-8)
    }
    const glide = sampleBody(rig,{action:'flight',phase:.72})
    expect(glide.gripsEnabled).toBe(false)
    // The original glide spans 114 native pixels on a 120 px carrier.
    const span=glide.points.leftWingTip.x-glide.points.rightWingTip.x
    expect(span).toBeGreaterThan(105)
    expect(span).toBeLessThan(118)
    expect(glide.points.leftSole.y).toBeGreaterThan(14)
  })
  it('loads the elbow and leads the strike with the knuckles',()=>{
    for (const action of ['punch','brawl'] as const) {
      const angle = (phase:number) => {
        const p=sampleBody(rig,{action,phase}).points
        return p.rightShoulder.sub(p.rightElbow).angleTo(p.rightWrist.sub(p.rightElbow))*180/Math.PI
      }
      expect(angle(.23)).toBeLessThan(angle(0)-30)
      expect(angle(.52)).toBeGreaterThan(150)
      expect(angle(1)).toBeCloseTo(angle(0),8)
      const p=sampleBody(rig,{action,phase:.52}).points
      expect(p.rightGrip.x-p.rightKnuckles.x).toBeGreaterThan(rig.palm*1.41)
    }
  })
  it('keeps secondary volumes bound, clear of the floor and frozen under restraint',()=>{
    const locked=sampleBody(rig,{action:'restrained',phase:0})
    const parts=controls(rig,locked,[...extras],0)
    expect(controls(rig,locked,[...extras],.72)).toEqual(parts)
    expect(new Set(parts.map(p=>p.module)).size).toBe(extras.length-(rig.graph==='centaur'?2:0))
    let floor=0,stretch=0
    for (const action of actions) {
      if (action==='flight' && rig.graph!=='wing') continue
      for (let frame=0;frame<=60;frame++) {
        const phase=frame/60
        const pose=sampleBody(rig,{action,phase})
        const grip=pose.points.rightGrip.clone()
        const volumes=controls(rig,pose,[...extras],phase)
        for (const v of volumes) {
          if (!pose.points[v.root]) throw Error(v.root)
          if (v.module==='tail') stretch=Math.max(stretch,Math.abs(8-v.a.distanceTo(v.b)))
          const flat=v.module==='plates' && v.root==='sternum'
          floor=Math.min(floor,v.a.y-(flat?0:v.width),v.b.y-(flat?0:v.end))
        }
        stretch=Math.max(stretch,grip.distanceTo(pose.points.rightGrip))
      }
    }
    expect(floor).toBeGreaterThan(-1e-8)
    expect(stretch).toBeLessThan(1e-8)
  })
  it('keeps the bowstring taut and the arrow seated through release in both facings',()=>{
    const puppet=new Puppet(rig)
    const begin=sampleBody(rig,{action:'bow',phase:0}).points
    const radius=begin.bowString.distanceTo(begin.bowUpper)
    const wood=radius+5.5
    const limb=begin.bowShelf.distanceTo(begin.bowUpper)
    const initial=begin.bowString.distanceTo(begin.arrowTip)
    let drift=0, headroom=Infinity, margin=Infinity, reach=0
    for (let frame=0;frame<=200;frame++) {
      const phase=frame/200
      const pose=sampleBody(rig,{action:'bow',phase})
      const p=pose.points
      if (pose.failures.length)throw Error(pose.failures.join(','))
      expect(pose.arrowNocked).toBe(phase<=bowTiming.release)
      for(const path of bowLimbs(p)) {
        const length=path.slice(1).reduce((s,v,i)=>s+v.distanceTo(path[i]),0)
        drift=Math.max(drift,Math.abs(wood-length),Math.abs(path[1].x-p.bowShelf.x))
        for (const point of path) margin=Math.min(margin,point.y)
      }
      drift=Math.max(drift,Math.abs(p.arrowTip.distanceTo(p.arrowTail)-initial))
      if (phase<=bowTiming.loose) {
        drift=Math.max(drift,p.arrowTail.distanceTo(p.bowString))
      } else if (phase<bowTiming.clear) {
        if(p.arrowTail.x>=p.bowString.x || pose.arrowOpacity<=0) throw Error('Arrow did not leave the string')
      } else if (pose.arrowOpacity!==0) throw Error('Arrow persisted in recovery')
      if (phase===bowTiming.anchor) {
        expect(p.bowString.x).toBeGreaterThan(begin.bowString.x)
        expect(p.bowString.y).toBeGreaterThan(begin.bowString.y)
        reach=p.bowString.distanceTo(p.chin)
      }
      if (phase>=bowTiming.loose) {
        drift=Math.max(drift,Math.abs(9-p.bowString.distanceTo(p.bowShelf)))
      }
      for (const east of [false,true]) {
        puppet.update(p,east)
        const nock=puppet.socket('bowString'),shelf=puppet.socket('bowShelf')
        const top=puppet.socket('bowUpper'),bottom=puppet.socket('bowLower')
        drift=Math.max(drift,puppet.socket('rightGrip',4).distanceTo(shelf))
        for (const end of [top,bottom]) {
          drift=Math.max(drift,Math.abs(nock.distanceTo(end)-radius),Math.abs(shelf.distanceTo(end)-limb))
        }
        // Compare in projection with the same skull center as the posing room.
        const center=puppet.socket('skull')
        center.y+=.5*rig.head[1]/49
        const axis=top.sub(nock)
        const t=Math.max(0,Math.min(1,center.clone().sub(nock).dot(axis)/axis.lengthSq()))
        const closest=nock.clone().addScaledVector(axis,t)
        headroom=Math.min(headroom,Math.hypot(center.x-closest.x,center.y-closest.y)-rig.head[1]/2)
        margin=Math.min(margin,bottom.y)
        if (!pose.arrowNocked) continue
        const tip=puppet.socket('arrowTip').sub(nock)
        const length=tip.length()
        const rest=shelf.sub(nock)
        drift=Math.max(drift,Math.abs(length-initial),tip.normalize().cross(rest).length(),nock.distanceTo(puppet.socket('leftGrip')))
        margin=Math.min(margin,length-rest.length())
      }
    }
    expect(repeats('bow')).toBe(false)
    expect(reach).toBeLessThan(8)
    expect(headroom).toBeGreaterThan(1)
    expect(margin).toBeGreaterThan(1)
    expect(drift).toBeLessThan(1e-8)
  })
  it('plants the staff and separates the arrow from the drawing hand after release', () => {
    const braced = sampleBody(rig,{action:'bow',phase:.6}).points
    const staff = sampleBody(rig,{action:'staff',phase:0}).points
    let drift = 0, separation = Infinity, bottom = Infinity, clearance = Infinity
    for (let frame=0;frame<=100;frame++) {
      const phase = frame/100
      const p = sampleBody(rig,{action:'bow',phase}).points
      const cast = sampleBody(rig,{action:'staff',phase}).points
      clearance = Math.min(clearance,cast.leftTip.x-cast.skull.x-rig.head[0]/2-4)
      drift = Math.max(drift,Math.abs(cast.staffFoot.y),cast.staffFoot.distanceTo(staff.staffFoot))
      for (const [id,joint] of Object.entries(rig.joints)) {
        if(joint.kind!=='contact') continue
        const radius = id.endsWith('Hoof') ? 4 : rig.foot/2
        drift = Math.max(drift,radius+1.35-Math.abs(cast[id].x-cast.staffFoot.x))
      }
      bottom = Math.min(bottom,p.bowLower.y)
      separation = Math.min(separation,p.leftGrip.distanceTo(p.rightGrip))
      if (phase<=.63) drift = Math.max(drift,p.bowString.distanceTo(p.leftGrip))
      if (phase>=.42 && phase<=.78) drift = Math.max(drift,p.rightGrip.distanceTo(braced.rightGrip))
      drift = Math.max(drift,cast.leftGrip.distanceTo(staff.leftGrip),cast.leftTip.distanceTo(staff.leftTip))
    }
    expect(drift).toBeLessThan(1e-8)
    expect(clearance).toBeGreaterThanOrEqual(2.49)
    expect(bottom).toBeGreaterThan(0)
    expect(separation).toBeGreaterThan(8)
    const after = sampleBody(rig,{action:'bow',phase:.7}).points
    expect(after.bowString.distanceTo(after.leftGrip)).toBeGreaterThan(10)
  })
  it('keeps both hands on the same rigid haft through a strike', () => {
    let maxMiss = 0
    for (const action of ['axe','spear'] as const) {
      let spacing = 0
      for (let frame=0; frame<=100; frame++) {
        const {points} = sampleBody(rig, {action, phase:frame/100})
        const direction = points.rightTip.clone().sub(points.rightGrip).normalize()
        const other = points.leftGrip.clone().sub(points.rightGrip)
        const separation = -other.dot(direction)
        if (!frame) {
          spacing = separation
          expect(spacing-2*rig.palm*1.45).toBeGreaterThan(.64)
        }
        maxMiss = Math.max(maxMiss, Math.abs(spacing-separation), 10-separation, separation-16, other.cross(direction).length())
      }
    }
    expect(maxMiss).toBeLessThan(1e-8)
    const impossible = sampleBody(rig,{action:'axe',phase:.3,targets:{rightGrip:[-140,0,0]}})
    expect(impossible.failures).toContain('supportGrip')
  })
  it('mirrors each socket once after parent transforms and elevation', () => {
    const puppet = new Puppet(rig)
    const { points } = sampleBody(rig, {action:'sword',phase:.66})
    puppet.world.position.set(13,7,2)
    puppet.world.scale.setScalar(1.17 / 96)
    for (const east of [false,true]) {
      puppet.update(points,east)
      for (const [id, point] of Object.entries(points)) {
        const expected = point.clone()
        if (east) expected.x *= -1
        expected.multiplyScalar(1.17 / 96).add(puppet.world.position)
        expect(puppet.socket(id).distanceTo(expected),id).toBeLessThan(1e-8)
      }
      expect(puppet.socket('rightGrip',38).distanceTo(puppet.socket('rightTip'))).toBeLessThan(1e-8)
    }
    expect(()=>puppet.socket('missing')).toThrow()
  })
  it('resets to its serialized rest transform', () => {
    const saved = JSON.parse(original)
    expect(restPose(saved)).toEqual(rest)
    expect(rest.crown.y).toBeCloseTo(rig.height)
    for (const side of sides) {
      expect(rest[side+'Shoulder']).toBeDefined()
      expect(!!rest[side+'WingTip']).toBe(rig.graph === 'wing')
    }
    const contacts = Object.values(rig.joints).filter(j=>j.kind==='contact')
    expect(contacts).toHaveLength(rig.graph === 'centaur' ? 4 : 2)
  })
  for (const action of actions) {
    if (action === 'flight' && rig.graph !== 'wing') continue
    it('holds rigid links and stationary contacts during '+action, () => {
      let drift = 0
      const failed = new Set<string>()
      for (let frame=0;frame<=100;frame++) {
        const {points,failures} = sampleBody(rig,{ action, phase:frame/100 })
        failures.forEach(name=>failed.add(name))
        for (const [name,joint] of Object.entries(rig.joints)) {
          if (joint.parent && joint.parent !== 'ground') {
            drift = Math.max(drift,Math.abs(points[name].distanceTo(points[joint.parent])-joint.length))
          }
          if (joint.kind === 'contact' && !['walk','flight','turn','stop'].includes(action)) {
            drift = Math.max(drift,points[name].distanceTo(rest[name]))
          }
        }
        if (action === 'walk' && frame < 50) {
          const id = rig.graph === 'centaur' ? 'forerightHoof' : 'rightSole'
          const stride = rig.graph==='centaur'?5:8*Math.min(1,rig.joints.rightKnee.length/10)
          drift = Math.max(drift,Math.abs(points[id].x-rest[id].x-stride*(2*frame/100-.5)),Math.abs(points[id].y))
        }
      }
      expect([...failed]).toEqual([])
      expect(drift).toBeLessThan(1e-8)
      expect(JSON.stringify(rig)).toBe(original)
      expect(sampleBody(rig,{action,phase:.42})).toEqual(sampleBody(JSON.parse(original),{action,phase:.42}))
    })
  }
})

for(const gender of ['feminine','masculine']) {
  it('retains the elf '+gender+' shoulder span, hand targets and planted stance',()=>{
    const study=JSON.parse(readFileSync('docs/marionette/comparisons/elf/'+gender+'-study.json','utf8'))
    const female=gender==='feminine'
    const profile=female?'very-slender':'slender'
    const {proportions,targets}=study.studies[profile]
    const base=skeleton(profile)
    const rig=skeleton(profile,'biped',proportions)
    const atRest=sampleBody(rig,{action:'rest',phase:0,targets})
    expect(atRest.failures).toEqual([])
    expect(rig.span).toBe(base.span)
    expect(rig.head[0]).toBeCloseTo(female?35:37,8)
    expect(atRest.points.iris.x+48).toBeCloseTo(female?44.5:45.12,5)
    expect(rig.height).toBe(female?84:82)
    expect(92-atRest.points.chin.y).toBeCloseTo(female?44:48)
    expect(92-atRest.points.iris.y).toBeCloseTo(female?33.7:37.73)
    const palms=female?[[31.55,63.33],[66.17,62.54]]:[[27.8,68.8],[67.64,68.67]]
    for(const [index,side] of sides.entries()){
      const point=atRest.points[side+'Palm']
      expect(point.x+48).toBeCloseTo(palms[index][0],5)
      expect(92-point.y).toBeCloseTo(palms[index][1],5)
      for (const link of ['Knee','Ankle','Elbow','Wrist']) {
        const name=side+link
        expect(rig.joints[name].length).toBe(base.joints[name].length)
      }
    }
    const stance=Object.fromEntries(Object.entries(targets).filter(([id])=>!id.endsWith('Wrist'))) as Record<string,[number,number,number]>
    let drift=0
    for (const action of actions) {
      if(action==='flight')continue
      for(let i=0;i<=100;i++){
        const pose=sampleBody(rig,{action,phase:i/100,targets,armAction:study.studies[profile].armAction})
        if(action!=='rest'){
          const free=sampleBody(rig,{action,phase:i/100,targets:stance})
          drift=Math.max(drift,pose.points.rightGrip.distanceTo(free.points.rightGrip),pose.points.leftGrip.distanceTo(free.points.leftGrip))
        }
        if(pose.failures.length)throw Error(action+' '+i+' '+pose.failures)
        const moving=['walk','turn','stop'].includes(action)
        const expected=moving ? sampleBody(rig,{action,phase:i/100}).points : undefined
        if(moving) drift=Math.max(drift,Math.abs(Math.min(pose.points.leftSole.y,pose.points.rightSole.y)))
        for(const side of sides){
          const id=side+'Sole'
          drift=Math.max(drift,pose.points[id].distanceTo(expected?.[id] ?? new Vector3(...stance[id])))
        }
      }
    }
    expect(drift).toBeLessThan(1e-8)
  })
}

function checkSequence(rig:Skeleton,study?:Pick<PoseRequest,'targets'|'armAction'>){
  const pose=(seconds:number)=>sampleSequence(rig,seconds/sequenceSeconds,study)
  const model=new Puppet(rig)
  const stand=pose(sequenceSeconds).stand
  let previous=pose(0), distance=0, support=0, drift=0
  const contacts=Object.keys(rig.joints).filter(id=>/Sole$|Hoof$/.test(id))
  for(let i=1;i<=sequenceSeconds*120;i++){
    const frame=pose(i/120)
    if(frame.failures.length)throw Error(i+' '+frame.failures)
    const p=frame.points
    if(i/120>=2.6)drift=Math.max(drift,frame.stand.distanceTo(stand))
    model.update(p,i%2===0)
    support=Math.max(support,Math.abs(Math.min(...contacts.map(id=>p[id].y))))
    for(const [id,{parent,length}] of Object.entries(rig.joints)){
      if(parent && parent!=='ground')drift=Math.max(drift,Math.abs(p[id].distanceTo(p[parent])-length))
      distance=Math.max(distance,p[id].distanceTo(previous.points[id]))
    }
    previous=frame
  }
  expect(distance).toBeLessThan(1)
  expect(support).toBeLessThan(1e-8)
  expect(drift).toBeLessThan(1e-8)
  // The stand and the current support contact are both fixed in world space.
  for(const prefix of rig.graph==='centaur'?['fore','hind']:['']){
    for(const side of sides){
      const late=(side==='left')!==(prefix==='hind')
      const id=prefix+side+(prefix?'Hoof':'Sole')
      const start=1.1+(late?.45:0)
      const relative=(time:number)=>{
        const frame=pose(time)
        return frame.points[id].x-frame.stand.x
      }
      for(let i=1;i<=30;i++)expect(relative(start+i*.015)).toBeCloseTo(relative(start),7)
      if(!late)for(let i=1;i<=30;i++)expect(relative(2+i*.02)).toBeCloseTo(relative(2),7)
    }
  }
  const before=pose(0)
  for(const id of Object.keys(rig.joints))expect(previous.points[id].distanceTo(before.points[id])).toBeLessThan(1e-8)
  for(const time of [.3,1.1,2,2.6,3.4,3.9,3.9+.14*2.7,3.9+.93*2.7,6.6,7.1]){
    const a=pose(time-1e-8),b=pose(time+1e-8)
    for(const id of Object.keys(rig.joints))expect(a.points[id].distanceTo(b.points[id])).toBeLessThan(.0001)
    for(const id of ['rightGrip','rightTip'])expect((a.waiting??a.points)[id].distanceTo((b.waiting??b.points)[id])).toBeLessThan(.0001)
  }
}

for(const rig of rigs)it('transfers support through the walk and sword sequence for '+rig.profile+' '+rig.graph,()=>{
  checkSequence(rig)
})
for(const gender of ['feminine','masculine'])it('blends the elf '+gender+' hand and foot targets into motion',()=>{
  const data=JSON.parse(readFileSync('docs/marionette/comparisons/elf/'+gender+'-study.json','utf8'))
  const profile=gender==='feminine'?'very-slender':'slender'
  const study=data.studies[profile]
  checkSequence(skeleton(profile,'biped',study.proportions),study)
})

const registeredBipeds=[
  ['dwarf','feminine','short-standard',31,74,13],
  ['dwarf','masculine','short-broad',38.75,76,15],
  ['orc','feminine','broad',37.82,83,16],
  ['orc','masculine','broad',40.30,81,16],
  ['halfling','feminine','short-slender',27,66,13],
  ['halfling','masculine','short-slender',30,65,13],
  ['goblin','feminine','short-slender',27,71,13],
  ['goblin','masculine','short-slender',29,70,13],
  ['kobold','feminine','short-standard',27,72,13],
  ['kobold','masculine','short-standard',29,72,13],
  ['fiend','feminine','slender',26,75,13],
  ['fiend','masculine','standard',28,73,13],
  ['human','feminine','slender',27.28,81,14],
  ['human','masculine','standard',31,87,14],
  ['water-kindled','feminine','standard',28,73,13],
  ['water-kindled','masculine','standard',31,71,13],
  ['acid-kindled','feminine','standard',28,78,13],
  ['acid-kindled','masculine','standard',31,75,13],
  ['spark-kindled','feminine','slender',25,78,12],
  ['spark-kindled','masculine','slender',27,77,12],
  ['frost-kindled','feminine','standard',31,76,13],
  ['frost-kindled','masculine','standard',34,75,13],
  ['air-kindled','feminine','very-slender',25,78,13],
  ['air-kindled','masculine','slender',25,76,13],
  ['flame-kindled','feminine','slender',31,74,13],
  ['flame-kindled','masculine','standard',34,71,13],
  ['changeling','feminine','slender',28,80,13],
  ['changeling','masculine','standard',31,81,14],
  ['draken','feminine','standard',27,77,14],
  ['draken','masculine','standard',29,76,14],
  ['ratman','feminine','short-slender',16,69,12],
  ['ratman','masculine','short-standard',22,66,12],
  ['grimalkin','feminine','slender',31,83,14],
  ['grimalkin','masculine','standard',34,82,14],
  ['lepus','feminine','short-standard',26,66,13],
  ['lepus','masculine','short-standard',27,65,13],
  ['golem','feminine','broad',36,92,18.2],
  ['golem','masculine','broad',40,98,22.1],
] as const
for(const [family,gender,profile,span,height,spacingPx] of registeredBipeds){
  const prefix='docs/marionette/comparisons/'+family+'/'+gender
  const source=JSON.parse(readFileSync(prefix+'-source.json','utf8'))
  const project=JSON.parse(readFileSync(prefix+'-study.json','utf8'))
  const study=project.studies[profile]
  const rig=skeleton(profile,'biped',study.proportions)
  if(family==='golem')it('keeps the '+gender+' front cuff continuous through both sides of the turn',()=>{
    let previous:Vector3|undefined
    const changes:number[]=[]
    let front='right'
    for(let i=0;i<132;i++){
      const frame=sampleBody(rig,{...study,action:'turn',phase:i/131})
      const near=stoneArmOrder(frame)[1]
      const grip=frame.points[near+'Grip']
      if(near!==front)changes.push(i)
      if(previous)expect(Math.hypot(grip.x-previous.x,grip.y-previous.y)).toBeLessThan(2.5)
      previous=grip
      front=near
    }
    expect(changes).toEqual([28,104])
  })
  if(family==='golem')it('holds the '+gender+' stone hinges, braking supports and plate widths',()=>{
    const stop=(heavy:boolean)=>sampleBody(rig,{...study,action:'stop',phase:.79,heavy}).points
    const light=stop(false),loaded=stop(true)
    expect(light.pelvis.y-loaded.pelvis.y).toBeCloseTo(1.65)
    const guard=sampleBody(rig,{...study,action:'rest',phase:0}).points
    const {skullX,chinX}=source.measurements.estimated
    expect(guard.skull.x+48).toBeCloseTo(skullX)
    expect(guard.chin.x+48).toBeCloseTo(chinX)
    for(const side of sides){
      const sole=side+'Sole'
      expect(light[sole].distanceTo(loaded[sole])).toBeLessThan(1e-8)
      expect(rig.joints[side+'Elbow'].limit).toEqual([30,162])
    }
    let low=180,high=0,space=Infinity,elbowGap=Infinity,drift=0
    for(const action of [...actions,'sequence'] as const){
      if(action==='flight')continue
      for(let tick=0;tick<=100;tick++){
        const phase=tick/100
        const frame=action==='sequence'?sampleSequence(rig,phase,study):sampleBody(rig,{...study,action,phase})
        if(frame.failures.length)throw Error(action+' '+frame.failures)
        const p=frame.points
        if(action==='axe' || action==='spear'){
          space=Math.min(space,p.leftGrip.x-p.rightGrip.x-2.9*rig.palm)
          drift=Math.max(drift,Math.abs(p.rightGrip.distanceTo(p.leftGrip)-spacingPx))
        }
        for(const side of sides){
          const elbow=p[side+'Elbow'],grip=p[side+'Grip']
          const angle=p[side+'Shoulder'].clone().sub(elbow).angleTo(p[side+'Wrist'].clone().sub(elbow))*180/Math.PI
          low=Math.min(low,angle)
          high=Math.max(high,angle)
          if(action==='walk'||action==='stop')elbowGap=Math.min(elbowGap,Math.hypot(grip.x-elbow.x,grip.y-elbow.y))
        }
      }
    }
    expect(low).toBeGreaterThanOrEqual(30-1e-6)
    expect(high).toBeLessThanOrEqual(162+1e-6)
    expect(space).toBeGreaterThanOrEqual(1)
    expect(drift).toBeLessThan(1e-8)
    expect(elbowGap).toBeGreaterThan(rig.palm*1.3)
  })
  if (family==='kobold')it('keeps the '+gender+' kobold snout and tail registered',()=>{
    const mounts=readMounts(study)
    const {estimated,observed}=source.measurements
    const rest=sampleBody(rig,{...study,action:'rest',phase:0})
    const parts=controls(rig,rest,study.extras??[],0,mounts)
    const at=(p:Vector3)=>[48+p.x,92-p.y].map(n=>+n.toFixed(2))
    expect(at(rest.points.skull)[0]).toBe(estimated.skullX)
    expect(at(rest.points.chin)).toEqual(observed.chinEdge)
    const [snout,...tail]=parts
    expect(at(snout.a)).toEqual(estimated.snoutRoot)
    expect(at(snout.b.clone().addScaledVector(snout.b.clone().sub(snout.a).normalize(),snout.end))).toEqual(observed.snout.tip.center)
    expect(tail[0].a).toEqual(rest.points.pelvis)
    expect(at(tail[0].b)).toEqual(observed.tail.firstSeen.center)
    expect(at(tail[tail.length-1].b)).toEqual(observed.tail.tip.center)
  })
  if(study.muzzle || study.crest || study.wisps || study.crystals || study.bolts || study.liquid)it('holds the '+family+' '+gender+' short bow clear through release',()=>{
    const mounts=readMounts(study)
    const rest=sampleBody(rig,{...study,action:'rest',phase:0})
    const parts=controls(rig,rest,study.extras??[],0,mounts)
    let drift=0,floor=Infinity,gap=Infinity
    const radius=10.5
    let lowerGap=Infinity,draw=0
    for(let i=0;i<=200;i++){
      const phase=i/200
      const pose=sampleBody(rig,{...study,action:'bow',phase})
      expect(pose.failures).toEqual([])
      const p=pose.points
      const moved=controls(rig,pose,study.extras??[],phase,mounts)
      moved.forEach(({a,b,width,end},j)=>{
        drift=Math.max(drift,Math.abs(a.distanceTo(b)-parts[j].a.distanceTo(parts[j].b)))
        floor=Math.min(floor,a.y-width,b.y-end)
      })
      const grip=p.rightGrip,sole=p.rightSole
      const x=(grip.x-sole.x)/(rig.foot/2+rig.palm*1.41)
      const y=(grip.y-sole.y-4.5)/(4.5+rig.palm*1.32)
      gap=Math.min(gap,Math.hypot(x,y))
      if(pose.arrowNocked)drift=Math.max(drift,p.bowString.distanceTo(p.leftGrip))
      const pull=p.bowShelf.distanceTo(p.bowString)
      if(!i || phase>=bowTiming.loose)drift=Math.max(drift,Math.abs(pull-9))
      draw=Math.max(draw,pull-9)
      const limbs=bowLimbs(p)
      limbs[1].forEach((v,j)=>{
        const dx=2*Math.abs(v.x-sole.x)/rig.foot
        if(dx>1)return
        const boot=sole.y+4.5+4.5*Math.sqrt(1-dx**2)
        const edge=1.4-.8*Math.max(0,j-1)/(limbs[1].length-2)
        lowerGap=Math.min(lowerGap,v.y-boot-edge)
      })
      for(const path of limbs){
        const wood=path.slice(1).reduce((s,v,j)=>s+v.distanceTo(path[j]),0)
        drift=Math.max(drift,Math.abs(wood-radius-5.5),Math.abs(path[path.length-1].distanceTo(p.bowString)-radius))
        for(const v of path)floor=Math.min(floor,v.y)
      }
    }
    expect(floor).toBeGreaterThan(2)
    expect(lowerGap).toBeGreaterThan(1)
    expect(draw).toBeCloseTo(8.85,6)
    expect(gap).toBeGreaterThan(1.1)
    expect(drift).toBeLessThan(1e-6)
  })
  if(study.liquid){
    it('clears the entire '+family+' '+gender+' rear leg with the inclined staff for every crest',()=>{
      const cuts=Object.keys(source.gel)
      expect(cuts).toHaveLength(6)
      for(const cut of cuts){
        const fit=cut===source.cleanest.hair?study:
          JSON.parse(readFileSync(prefix+'-gel-'+cut+'.json','utf8')).studies[profile]
        const body=skeleton(profile,'biped',fit.proportions)
        let clearance=Infinity
        for(let i=0;i<=200;i++){
          const phase=i/200
          const {points:p,failures}=sampleBody(body,{...fit,phase,action:'staff'})
          expect(failures).toEqual([])
          const shaft=p.leftTip.clone().sub(p.staffFoot)
          const length=Math.hypot(shaft.x,shaft.y)
          // Project each edge onto the shaft normal. Include the maximum
          // wood radius along its whole length and the ink on the leg.
          for(const {x,y,radius} of liquidSurface(body,p,fit.liquid,phase,'staff').left){
            const dx=p.staffFoot.x-x-radius,dy=y-p.staffFoot.y
            clearance=Math.min(clearance,(dx*shaft.y+dy*shaft.x)/length-1.6-.4)
          }
        }
        expect(clearance,cut).toBeGreaterThan(0)
      }
    })
    it('conserves the '+family+' '+gender+' trunk and individual leg volumes without disturbing a socket',()=>{
      const body=readMounts(study).liquid!
      expect(body.material+'-kindled').toBe(family)
      expect(()=>readMounts({liquid:{...body,rearScale:NaN}})).toThrow()
      expect(()=>readMounts({liquid:{...body,material:'tar' as 'acid'}})).toThrow()
      const start=sampleBody(rig,{...study,action:'rest',phase:0})
      const rest=liquidSurface(rig,start.points,body,0,'rest')
      const widths=source.measurements.observed.soleWidths
      const base=volume(rest.trunk)
      let error=0,gap=Infinity
      for(const action of ['walk','stop','turn','crouch','bow','staff','sword','restrained'] as const){
        for(let i=0;i<=100;i++){
          const phase=i/100
          const {points:p}=sampleBody(rig,{...study,action,phase})
          const sockets=['iris','leftGrip','rightGrip','rightTip','leftTip','staffFoot','bowString','rightSole','leftSole']
          const before=sockets.map(key=>p[key].clone())
          const bands=liquidSurface(rig,p,body,phase,action)
          error=Math.max(error,Math.abs(volume(bands.trunk)/base-1))
          for(const [j,key] of sockets.entries())error=Math.max(error,before[j].distanceTo(p[key]))
          for(const [j,side] of sides.entries()){
            const leg=bands[side],sole=p[side+'Sole']
            error=Math.max(error,Math.abs(volume(leg)/volume(rest[side])-1),Math.abs(leg[0].radius*2-widths[j]),
              Math.hypot(sole.x-leg[0].x,sole.y-leg[0].y))
          }
          if(action==='crouch'){
            const {left,right}=bands
            gap=Math.min(gap,...right.slice(0,7).map((r,k)=>left[k].x-left[k].radius-r.x-r.radius))
          }
          if(action==='restrained' && i===60)expect(bands).toEqual(liquidSurface(rig,p,body,0,action))
        }
      }
      expect(error).toBeLessThan(1e-8)
      expect(gap).toBeGreaterThan(2)
    })
    it('synchronizes the '+family+' '+gender+' fluid impulse with each local action on the timeline',()=>{
      for(const [action,time,duration] of [['walk',1.1,.9],['stop',2,.6],['sword',3.9,2.7]] as const){
        for(const t of [.02,.16,.4,.52,.7,.98]){
          const phase=(time+t*duration)/sequenceSeconds
          const {points:p}=sampleSequence(rig,phase,study)
          const inClip=liquidSurface(rig,p,study.liquid,phase,'sequence')
          const isolated=liquidSurface(rig,p,study.liquid,t,action)
          for(const part of ['trunk','left','right'] as const){
            for(const [i,row] of inClip[part].entries()){
              expect(row.x).toBeCloseTo(isolated[part][i].x,8)
              expect(row.radius).toBeCloseTo(isolated[part][i].radius,8)
            }
          }
        }
      }
    })
    it('distinguishes viscous recovery and a traveling wave on identical '+family+' '+gender+' joints',()=>{
      const p=sampleBody(rig,{...study,action:'crouch',phase:.5}).points
      function measure(material:'acid'|'water',t:number){
        return liquidSurface(rig,p,{...study.liquid,material},t,'crouch')
      }
      const acid=measure('acid',0)
      const peak=measure('acid',.5)
      expect(peak.trunk[2].radius).toBeGreaterThan(acid.trunk[2].radius+1)
      expect(peak.trunk[10].radius).toBeLessThan(acid.trunk[10].radius-1)
      for(const side of sides)expect(peak[side][2].radius).toBeGreaterThan(acid[side][2].radius)
      const displacement=(m:'acid'|'water',t:number)=>measure(m,t).trunk[2].radius-measure(m,0).trunk[2].radius
      expect(displacement('acid',.75)).toBeLessThan(-.1)
      expect(Math.abs(displacement('water',.75))).toBeLessThan(.05)
      const water=measure('water',.25)
      expect(water.trunk[3].x-water.trunk[6].x).toBeGreaterThan(1)
      for(const material of ['acid','water'] as const)expect(measure(material,1)).toEqual(measure(material,0))
    })
  }
  if(family==='spark-kindled'){
    it('replays the spark-kindled '+gender+' windup, contact and early recovery from any seek',()=>{
      for(const action of ['punch','brawl','cast','staff'] as const){
        const poseAt=(phase:number,fast=true)=>sampleBody(rig,{...study,bolts:fast?study.bolts:undefined,action,phase}).points
        const hit=poseAt(.52)
        const guard=poseAt(0)
        expect(hit.rightGrip.distanceTo(guard.rightGrip)).toBeGreaterThan(10)
        const windup=poseAt(.345)
        expect(hit.rightShoulder.distanceTo(poseAt(.52,false).rightShoulder)).toBeLessThan(1e-6)
        if(action==='punch' || action==='brawl'){
          expect(hit.rightGrip.distanceTo(poseAt(.52,false).rightGrip)).toBeLessThan(1e-6)
          expect(windup.rightElbow.distanceTo(poseAt(.24,false).rightElbow)).toBeLessThan(1e-6)
        }else{
          // The lower casting arc keeps the palm below the long hair.
          const hand=action==='staff'?(gender==='feminine'?[18.81,64.66]:[17.95,66.65])
            :(gender==='feminine'?[17.19,61.51]:[16.33,63.5])
          expect([48+hit.rightGrip.x,92-hit.rightGrip.y].map(n=>+n.toFixed(2))).toEqual(hand)
          expect(poseAt(.51).rightGrip.x).toBeGreaterThan(hit.rightGrip.x)
          expect(poseAt(.53).rightGrip.x).toBeGreaterThan(hit.rightGrip.x)
        }
        for(const phase of [.82,.96,.17,1,.07,.83]){
          const settled=poseAt(phase)
          for(const [name,point] of Object.entries(guard))expect(settled[name].distanceTo(point)).toBeLessThan(1e-6)
        }
        expect(poseAt(.345).rightGrip.toArray()).toEqual(windup.rightGrip.toArray())
        expect(poseAt(.52).rightGrip.toArray()).toEqual(hit.rightGrip.toArray())
      }
    })
    it('preserves spark-kindled '+gender+' bolt axes and the covered iris across cuts',()=>{
      expect(()=>readMounts({bolts:[[[0,0,1],[0,1,1]]]})).toThrow()
      expect(()=>readMounts({bolts:study.bolts,wisps:[]})).toThrow()
      let points=0,branches=0
      const dir=new Vector3(0,1,0)
      for(const name of Object.keys(source.bolts)){
        const fit=name===source.cleanest.hair?study:
          JSON.parse(readFileSync(prefix+'-bolts-'+name+'.json','utf8')).studies[profile]
        const mounts=readMounts(fit)
        const model=skeleton(profile,'biped',fit.proportions)
        const rest=sampleBody(model,{...fit,action:'rest',phase:0})
        const at=(p:Vector3)=>[48+p.x,92-p.y].map(n=>+n.toFixed(2))
        expect(at(rest.points.iris)).toEqual(source.cleanCuts[name].iris.center)
        const frozen=controls(model,rest,['wisp'],0,mounts)
        const axes=source.bolts[name].axes
        const exact=axes.flatMap((axis:{estimatedCenterline:number[][]})=>axis.estimatedCenterline)
        expect(frozen.map(({b,end})=>[...at(b),end])).toEqual(exact)
        expect(frozen.filter(part=>part.pointed)).toHaveLength(axes.length)
        points+=exact.length
        branches+=axes.length
        let drift=0
        for(const action of ['turn','punch','cast','bow','staff','sword'] as const)for(let tick=0;tick<=40;tick++){
          const phase=tick/40
          const pose=sampleBody(model,{...fit,action,phase})
          expect(pose.failures).toEqual([])
          controls(model,pose,['wisp'],phase,mounts).forEach(({b},i)=>{
            const local=b.clone().sub(pose.points.skull).applyAxisAngle(dir,-pose.yaw)
            drift=Math.max(drift,local.distanceTo(frozen[i].b.clone().sub(rest.points.skull)))
          })
        }
        expect(drift).toBeLessThan(1e-6)
      }
      expect([branches,points]).toEqual(gender==='feminine'?[18,82]:[16,70])
    })
  }
  if(family==='frost-kindled'){
    it('sets frost-kindled '+gender+' feet before the standard stop without moving the planted sole',()=>{
      const stop=(phase:number,ice=true)=>sampleBody(rig,{...study,crystals:ice?study.crystals:undefined,action:'stop',phase}).points
      const ready=stop(.58),end=stop(1)
      for(const id of Object.keys(rig.joints))expect(ready[id].distanceTo(end[id])).toBeLessThan(1e-8)
      expect(stop(.58,false).leftSole.distanceTo(end.leftSole)).toBeGreaterThan(1)
      expect(ready.leftSole.y).toBeCloseTo(0,8)
      expect(ready.rightSole.y).toBeCloseTo(0,8)
      const reach=(time:number)=>{
        const frame=sampleSequence(rig,time/sequenceSeconds,study)
        return frame.points.rightSole.x-frame.stand.x
      }
      for(let i=0;i<60;i++)expect(reach(2+i/100)).toBeCloseTo(reach(2),7)
    })
    it('rigidly mounts all frost-kindled '+gender+' shards and clears the mantle on both sides',()=>{
      expect(()=>readMounts({crystals:[[[0,0,1],[0,1,1]]]})).toThrow()
      expect(()=>readMounts({bowNeck:1})).toThrow()
      expect(()=>readMounts({crystals:study.crystals,bowNeck:90})).toThrow()
      const cuts=Object.keys(source.crystals)
      expect(cuts).toHaveLength(6)
      const up=new Vector3(0,1,0)
      for(const name of cuts){
        const fit=name===source.cleanest.hair?study:
          JSON.parse(readFileSync(prefix+'-crystals-'+name+'.json','utf8')).studies[profile]
        const mounts=readMounts(fit)
        const model=skeleton(profile,'biped',fit.proportions)
        const rest=sampleBody(model,{...fit,action:'rest',phase:0})
        const at=(p:Vector3)=>[48+p.x,92-p.y].map(n=>+n.toFixed(2))
        expect(at(rest.points.iris)).toEqual(source.cleanCuts[name].iris.center)
        const frozen=controls(model,rest,['crystals'],0,mounts)
        expect(frozen).toHaveLength(9)
        for(const [j,{b,end}] of frozen.entries()){
          const path=source.crystals[name].axes[Math.floor(j/3)].estimatedCenterline
          expect([...at(b),end]).toEqual(path[j%3])
        }
        let drift=0,gap=Infinity
        for(const action of ['turn','stop','bow','staff','sword','shield','crouch'] as const){
          for(let tick=0;tick<=60;tick++){
            const phase=tick/60
            const pose=sampleBody(model,{...fit,action,phase})
            if(pose.failures.length)throw Error([name,action,tick,...pose.failures].join(' '))
            const [cloak,collar,...parts]=controls(model,pose,['cloak','collar','crystals'],phase,mounts)
            for(const [i,{a,b,end}] of parts.entries()){
              for(const [key,point] of [['a',a],['b',b]] as const){
                const expected=frozen[i][key].clone().sub(rest.points.skull).applyAxisAngle(up,pose.yaw).add(pose.points.skull)
                drift=Math.max(drift,point.distanceTo(expected))
              }
              for(const layer of [cloak,collar]){
                gap=Math.min(gap,b.y-end-Math.max(layer.a.y+layer.width,layer.b.y+layer.end))
              }
            }
          }
        }
        expect(drift).toBeLessThan(1e-8)
        expect(gap).toBeGreaterThan(8)
      }
    })
  }
  if(family==='air-kindled'){
    it('matches air-kindled '+gender+' locks and fabric to their own moving roots',()=>{
      expect(()=>readMounts({wisps:[{root:'skull',path:[[0,0,1],[0,0,2]]}]})).toThrow()
      expect(()=>readMounts({wisps:[{root:'spine',path:[[0,0,1],[0,1,Infinity]]}]})).toThrow()
      const mounts=readMounts(study)
      const strands=mounts.wisps!
      const sourcePaths=source.measurements.estimated.wisps
      expect(strands.length).toBe(gender==='feminine'?4:3)
      const up=new Vector3(0,1,0)
      let drift=0,flex=0,step=0
      for(const action of ['rest','restrained','flight','turn','sequence'] as const){
        // Sample at least 60 Hz in the studio, including both transfers.
        const frames=action==='turn'?480:action==='sequence'?450:300
        let last:Vector3[]=[]
        for(let i=0;i<=frames;i++){
          const phase=i/frames
          const pose=action==='sequence'?sampleSequence(rig,phase,study):sampleBody(rig,{...study,action,phase})
          const parts=controls(rig,pose,['wisp'],phase,mounts)
          let cursor=0
          for(const [index,{root,path}] of strands.entries()){
            const measured=sourcePaths[index]
            const at=(x:number,y:number)=>new Vector3(x,y,0).applyAxisAngle(up,pose.yaw).add(pose.points[root])
            let previous=at(path[0][0],path[0][1])
            for(let j=1;j<path.length;j++,cursor++){
              const {a,b,width,end}=parts[cursor]
              const [x,y]=path[j]
              const [u,v]=path[j-1]
              drift=Math.max(drift,a.distanceTo(previous),Math.abs(a.distanceTo(b)-Math.hypot(x-u,y-v)))
              if(!i && action==='rest'){
                const native=(point:Vector3,r:number)=>[48+point.x,92-point.y,r].map(n=>+n.toFixed(4))
                expect(root).toBe(measured.root)
                expect(native(a,width)).toEqual(measured.estimatedCenterline[j-1])
                expect(native(b,end)).toEqual(measured.estimatedCenterline[j])
              }
              if(action==='rest' || action==='restrained')drift=Math.max(drift,b.distanceTo(at(x,y)))
              if(action==='flight')flex=Math.max(flex,b.distanceTo(at(x,y)))
              if(last[cursor])step=Math.max(step,last[cursor].distanceTo(b))
              previous=b
            }
          }
          if(parts.length!==cursor)throw Error('Missing strand')
          last=parts.map(part=>part.b)
        }
      }
      expect(drift).toBeLessThan(1e-8)
      expect(step).toBeLessThan(1.6)
      expect(flex).toBeGreaterThan(2)
    })
    it('lifts the air-kindled '+gender+' stance and restores the measured contacts on landing',()=>{
      const rest=sampleBody(rig,{...study,action:'rest',phase:0}).points
      const state=JSON.stringify(study)
      const flight=(phase:number)=>sampleBody(rig,{...study,action:'flight',phase})
      let drift=0,step=0,highest=0,knee=Infinity
      let previous=rest
      for(let i=0;i<=900;i++){
        const frame=flight(i/900)
        if(frame.failures.length)throw Error(frame.failures.join(','))
        const p=frame.points
        for(const [id,{parent,length}] of Object.entries(rig.joints)){
          if(parent && parent!=='ground')drift=Math.max(drift,Math.abs(p[id].distanceTo(p[parent])-length))
          if(i===0 || i===900)drift=Math.max(drift,p[id].distanceTo(rest[id]))
          step=Math.max(step,p[id].distanceTo(previous[id]))
        }
        drift=Math.max(drift,p.ground.length())
        highest=Math.max(highest,p.pelvis.y-rest.pelvis.y)
        for(const side of sides){
          const sole=side+'Sole'
          drift=Math.max(drift,rest[sole].y-p[sole].y)
          if(i===450)expect(p[sole].y-rest[sole].y).toBeGreaterThan(10)
        }
        const {points:q}=sampleSequence(rig,i/900,study)
        knee=Math.min(knee,...sides.map(side=>q[side+'Knee'].y-q[side+'Ankle'].y))
        previous=p
      }
      expect(drift).toBeLessThan(1e-8)
      expect(step).toBeLessThan(.08)
      expect(knee).toBeGreaterThan(2)
      expect(highest).toBeGreaterThan(11)
      for(const phase of [0,1]){
        const pivot=sampleBody(rig,{...study,action:'turn',phase})
        for(const id of Object.keys(rig.joints))expect(pivot.points[id].distanceTo(rest[id])).toBeLessThan(1e-8)
      }
      expect(JSON.stringify(study)).toBe(state)
    })
  }
  if(family==='flame-kindled'){
    it('keeps the flame-kindled '+gender+' knees above the ankles throughout low stances',()=>{
      let gap=Infinity
      for(const action of ['crouch','shield','sword','bow'] as const)for(let i=0;i<=200;i++){
        const {points:p}=sampleBody(rig,{...study,action,phase:i/200})
        for(const side of sides)gap=Math.min(gap,p[side+'Knee'].y-p[side+'Ankle'].y)
      }
      expect(gap).toBeGreaterThan(2)
    })
    it('matches '+gender+' crest contours at rest and locks them under restraint',()=>{
      expect(()=>readMounts({crest:[[[0,0,1],[0,1,1]]]})).toThrow()
      expect(()=>readMounts({crest:[[[0,0,1],[0,0,1],[0,1,2]]]})).toThrow()
      const mounts=readMounts(study)
      const rest=sampleBody(rig,{...study,action:'rest',phase:0})
      const parts=controls(rig,rest,['crest'],0,mounts)
      expect(parts).toHaveLength(4)
      const native=(v:Vector3)=>[48+v.x,92-v.y].map(n=>+n.toFixed(3))
      for(const i of [0,1]){
        const original=source.measurements.estimated.crest[i]
        const base=parts[2*i],tip=parts[2*i+1]
        expect([native(base.a),native(base.b),native(tip.b)]).toEqual([original.estimatedBase,original.mid,original.tip])
        expect([base.width,tip.end]).toEqual([original.radii[0],original.radii[2]])
        expect(base.end).toBeLessThanOrEqual(original.radii[1])
        expect(tip.a.distanceTo(tip.b)-base.end).toBeGreaterThanOrEqual(1.499)
      }
      for(const phase of [.05,.49,.93]){
        const still=sampleBody(rig,{...study,action:'restrained',phase})
        const frozen=controls(rig,still,['crest'],phase,mounts)
        for(const [i,{a,b}] of frozen.entries()){
          expect(b.clone().sub(a).distanceTo(parts[i].b.clone().sub(parts[i].a))).toBeLessThan(1e-8)
        }
      }
    })
    it('keeps '+gender+' crest ties on the skull through turns and delayed secondary motion',()=>{
      const up=new Vector3(0,1,0)
      let lag=0,drift=0,jump=0,clearance=Infinity
      for(const action of ['turn','staff','sequence'] as const){
        let last:Vector3[]=[]
        for(let i=0;i<=600;i++){
          const phase=i/600
          const pose=action==='sequence'?sampleSequence(rig,phase,study):sampleBody(rig,{...study,action,phase})
          const parts=controls(rig,pose,['crest'],phase,study)
          const synchronous=controls(rig,{...pose,previousHead:undefined},['crest'],phase,study)
          for(const [n,{a,b,width,end}] of parts.entries()){
            const chain=study.crest[Math.floor(n/2)]
            const [x,y]=chain[n%2], [u,v]=chain[n%2+1]
            const anchor=n%2?parts[n-1].b:new Vector3(x*rig.head[0],y*rig.head[1],0)
              .applyAxisAngle(up,pose.yaw).add(pose.points.skull)
            drift=Math.max(drift,a.distanceTo(anchor),Math.abs(a.distanceTo(b)-Math.hypot((u-x)*rig.head[0],(v-y)*rig.head[1])))
            if(last[n])jump=Math.max(jump,last[n].distanceTo(b))
            if(n%2)lag=Math.max(lag,synchronous[n].b.distanceTo(b))
            if(action==='staff'){
              const gem=pose.points.leftTip
              clearance=Math.min(clearance,gem.x-pose.points.skull.x-study.hairEdge*rig.head[0]-5)
              for(let k=0;k<=20;k++){
                const v=a.clone().lerp(b,k/20)
                clearance=Math.min(clearance,Math.hypot(gem.x-v.x,gem.y-v.y)-width-(end-width)*k/20-5)
              }
            }
          }
          last=parts.map(part=>part.b)
        }
      }
      expect(clearance).toBeGreaterThan(1.5)
      expect(drift).toBeLessThan(1e-8)
      expect(lag).toBeGreaterThan(2)
      expect(lag).toBeLessThan(6)
      expect(jump).toBeLessThan(1)
    })
  }
  if(family==='changeling')it('retains the changeling '+gender+' attachment names across shape endpoints',()=>{
    const initial=sampleBody(rig,{...study,action:'rest',phase:0})
    const at=(id:string)=>[48+initial.points[id].x,92-initial.points[id].y].map(n=>+n.toFixed(5))
    expect(sides.map(side=>at(side+'Shoulder'))).toEqual(source.measurements.estimated.shoulders)
    expect(at('neck')[0]).toBe(source.measurements.estimated.neck[0])
    expect(at('chin')[0]).toBe(source.measurements.estimated.chinX)
    const shield=source.gear.court.estimates.find((e:{loadout:{left?:string}})=>e.loadout.left==='shield')
    expect(readMounts(study).shieldDrop).toBe(23)
    if(gender==='masculine'){
      expect(shield.full.bbox[3]+1-shield.grips[0][1]).toBe(study.shieldDrop)
      expect(shield.belowGround.n).toBe(4)
    }
    const outer=source.cleanCuts[source.cleanest.hair].headBounds[2]+1
    expect(readMounts(study).hairEdge).toBeCloseTo((outer-at('skull')[0])/rig.head[0])
    expect(()=>readMounts({hairEdge:-1})).toThrow()
    let margin=Infinity
    for(let i=0;i<=200;i++){
      const {points:p}=sampleBody(rig,{...study,action:'staff',phase:i/200})
      const edge=p.skull.x-initial.points.skull.x+outer-48
      margin=Math.min(margin,p.leftTip.x-edge-5)
    }
    expect(margin).toBeGreaterThan(1.5)
    const sourceModel=new Puppet(rig)
    const sockets=['ground','pelvis','sternum','neck','skull','rightGrip','leftGrip','rightPalm','leftPalm']
    const frame=sampleBody(rig,{...study,action:'sword',phase:.54})
    for(const east of [false,true]){
      sourceModel.update(frame.points,east)
      const original=sockets.map(key=>sourceModel.socket(key))
      for(const id of guideIds){
        const {rig:other,study:calibration}=JSON.parse(readFileSync(guideDir+id+'.json','utf8'))
        const alternate=new Puppet(other)
        const pose=sampleBody(other,{...calibration,action:'sword',phase:.54})
        alternate.update(pose.points,east)
        for(const [index,key] of sockets.entries()){
          const joint=pose.points[key].clone()
          if(east)joint.x*=-1
          expect(alternate.socket(key).distanceTo(joint)).toBeLessThan(1e-8)
          expect(sourceModel.socket(key).distanceTo(original[index])).toBeLessThan(1e-8)
        }
      }
    }
  })
  if(family==='fiend')it('keeps the fiend '+gender+' arrowhead rigid through the step and strike',()=>{
    const mounts=readMounts(study)
    expect(mounts.rigidTip).toBe(true)
    expect(()=>readMounts({rigidTip:true})).toThrow()
    const samples=mounts.tail!.slice(-2)
    const length=Math.hypot(samples[0][0]+samples[1][0],samples[0][1]+samples[1][1])
    let drift=0
    for(let i=0;i<=300;i++){
      const phase=i/300
      const pose=sampleSequence(rig,phase,study)
      const [base,tip]=controls(rig,pose,['tail'],phase,mounts).slice(-2)
      drift=Math.max(drift,Math.abs(base.a.distanceTo(tip.b)-length))
    }
    expect(drift).toBeLessThan(1e-8)
  })
  if(family==='fiend')it('clears the fiend '+gender+' glove at the staff and supports both knees in the strike',()=>{
    let gap=Infinity,knee=Infinity
    for(let i=0;i<=200;i++){
      const phase=i/200
      const cast=sampleBody(rig,{...study,action:'staff',phase})
      const {points:p}=sampleBody(rig,{...study,action:'sword',phase})
      const [base,tip]=controls(rig,cast,['tail'],phase,study).slice(-2)
      if(!tip.pointed || tip.width<=base.end)throw Error('Missing triangular tail tip')
      const palm=cast.points.leftGrip
      for(const [point,radius] of [[tip.a,tip.width],[tip.b,tip.end]] as const){
        gap=Math.min(gap,Math.hypot(point.x-palm.x,point.y-palm.y)-rig.palm*1.41-radius)
      }
      for(const side of sides)knee=Math.min(knee,p[side+'Knee'].y-p[side+'Ankle'].y)
    }
    expect(gap).toBeGreaterThan(1)
    expect(knee).toBeGreaterThan(1)
  })
  if(study.tail && study.extras.includes('tail'))it('blends the '+family+' '+gender+' tail through each transition to and from rest',()=>{
    for(const ticks of [179,900]){
      let peak=0
      let previous:Vector3|undefined
      for(let i=0;i<=ticks;i++){
        const phase=i/ticks
        const frame=sampleSequence(rig,phase,study)
        const chain=controls(rig,frame,study.extras,phase,study).filter(part=>part.module==='tail')
        const tip=chain[chain.length-1].b
        if(previous)peak=Math.max(peak,previous.distanceTo(tip))
        previous=tip
        if(i===0 || i===ticks)expect(frame.tailMotion).toBe(0)
      }
      expect(peak*ticks/sequenceSeconds).toBeLessThan(24)
    }
  })
  if(study.ears && study.tail)it('keeps '+family+' '+gender+' ears, muzzle and curled tail registered through the crouch',()=>{
    const mounts=readMounts(study)
    const {observed}=source.measurements
    const {samples,origin:[x,y]}=JSON.parse(readFileSync(guideDir+family+'-'+gender+'.json','utf8'))
    const rest=sampleBody(rig,{...study,action:'rest',phase:0})
    const parts=controls(rig,rest,study.extras??[],0,mounts)
    const at=(p:Vector3)=>[48+p.x,92-p.y].map(n=>+n.toFixed(2))
    expect(parts.map(part=>part.module)).toEqual(['ears','ears','muzzle',...observed.tail.estimatedCenterline.map(()=>'tail')])
    for(const i of [0,1]){
      expect(at(parts[i].a)).toEqual(observed.ears[i].estimatedBase)
      const tip=parts[i].b.clone()
      tip.y+=study.earRadii?.[i]??0
      expect(at(tip)).toEqual(observed.ears[i].tip)
    }
    const nose=parts[2]
    expect(at(nose.b.clone().addScaledVector(nose.b.clone().sub(nose.a).normalize(),nose.end))).toEqual(observed.nose.center)
    const knots=observed.tail.estimatedCenterline
    expect(parts.slice(3).map(p=>at(p.b))).toEqual(knots)
    for(const [i,[u,v]] of knots.entries()){
      expect(samples.rest.attachments[i+3].axis[1]).toEqual([x+u-48,y+v-92])
      expect(samples.mirror.attachments[i+3].axis[1]).toEqual([x+48-u,y+v-92])
    }
    expect(samples.crouch.phase).toBe(.5)
    expect(samples.rise.phase).toBe(.75)
    expect(()=>readMounts({tail:[[1,2],[2,1,-1]]})).toThrow()
    let drift=0,floor=Infinity,bend=Infinity
    for(const action of ['walk','turn','crouch','restrained'] as const)for(let i=0;i<=200;i++){
      const phase=i/200
      const pose=sampleBody(rig,{...study,action,phase})
      const moved=controls(rig,pose,study.extras??[],phase,mounts)
      for(const [index,{a,b,width,end}] of moved.entries()){
        const {a:start,b:finish}=parts[index]
        drift=Math.max(drift,Math.abs(a.distanceTo(b)-start.distanceTo(finish)))
        if(index<3)continue
        drift=Math.max(drift,a.distanceTo(index===3?pose.points.pelvis:moved[index-1].b))
        floor=Math.min(floor,a.y-width,b.y-end)
        if(action==='restrained')drift=Math.max(drift,b.distanceTo(finish))
      }
      if(action==='crouch')for(const side of sides){
        const {points:p}=pose
        drift=Math.max(drift,p[side+'Sole'].distanceTo(rest.points[side+'Sole']))
        bend=Math.min(bend,p[side+'Knee'].y-p[side+'Ankle'].y)
      }
    }
    expect(drift).toBeLessThan(1e-8)
    expect(floor).toBeGreaterThan(1)
    expect(bend).toBeGreaterThan(1)
  })
  if(family==='draken' || family==='fiend')it('registers the '+family+' '+gender+' shoulder line, neck, forks and optional tail',()=>{
    const pose=sampleBody(rig,{...study,action:'rest',phase:0})
    const at=(p:Vector3)=>[48+p.x,92-p.y].map(n=>+n.toFixed(5))
    const {estimated,observed}=source.measurements
    expect(sides.map(side=>at(pose.points[side+'Shoulder']))).toEqual(estimated.shoulders)
    expect(at(pose.points.neck)[0]).toBe(estimated.neck[0])
    expect(at(pose.points.skull)[0]).toBe(estimated.skullX)
    expect(study.extras.includes('tail')).toBe(source.defaults.tailStyle!=='tailless')
    expect(study.extras).not.toContain('muzzle')
    expect(study.extras).not.toContain('hock')
    expect(()=>readMounts({horns:[[[0,0,2],[0,0,1]]]})).toThrow()
    expect(()=>readMounts({horns:[[[0,0,2],[0,1,-1]]]})).toThrow()
    const tail=controls(rig,pose,['tail'],0,readMounts(study))
    expect(tail.map(part=>at(part.b))).toEqual(observed.tail.estimatedCenterline)
    expect(Object.keys(source.hornCuts)).toHaveLength(3)
    for(const shape of Object.keys(source.hornCuts)){
      const option=shape===source.defaults.hornShape?study:
        JSON.parse(readFileSync(prefix+'-horns-'+shape+'.json','utf8')).studies[profile]
      const optionRig=skeleton(profile,'biped',option.proportions)
      const optionPose=sampleBody(optionRig,{...option,action:'rest',phase:0})
      const eye=optionPose.points.iris
      expect([48+eye.x,92-eye.y].map(n=>+n.toFixed(2))).toEqual(source.hornCuts[shape].iris.center)
      const mounts=readMounts(option)
      const expected=source.hornCuts[shape].horns.flatMap((h:{estimatedAxis:number[][],branch?:number[][]})=>
        [...h.estimatedAxis,...(h.branch?.slice(1)??[])])
      const parts=controls(rig,pose,['horns'],0,mounts)
      expect(parts.map(part=>at(part.b))).toEqual(expected)
      // Each visible branch starts inside the skull or at a preceding joint.
      for(const [index,{a}] of parts.entries()){
        const delta=a.clone().sub(pose.points.skull)
        const inside=Math.hypot(delta.x/rig.head[0],delta.y/rig.head[1])<.5
        expect(inside || parts.slice(0,index).some(({b})=>b.distanceTo(a)<1e-8)).toBe(true)
      }
      let drift=0
      for(let tick=0;tick<=100;tick++){
        const phase=tick/100
        const frame=sampleBody(rig,{...option,action:'turn',phase})
        const horns=controls(rig,frame,['horns'],phase,mounts)
        for(const [i,{a,b}] of horns.entries()){
          drift=Math.max(drift,Math.abs(a.distanceTo(b)-parts[i].a.distanceTo(parts[i].b)),
            Math.abs(b.distanceTo(frame.points.skull)-parts[i].b.distanceTo(pose.points.skull)))
        }
      }
      expect(drift).toBeLessThan(1e-8)
    }
  })
  if(family==='ratman')it('separates the '+gender+' round ears from the sword and planted staff',()=>{
    const mounts=readMounts(study)
    expect(()=>readMounts({earRadii:[7,7]})).toThrow()
    expect(()=>readMounts({...mounts,earRadii:[0,7]})).toThrow()
    expect(mounts.earRadii?.[0]).toBeLessThan(mounts.earRadii![1])
    let clearance=Infinity,bend=Infinity
    for(const action of ['sword','shield','staff'] as const)for(let tick=0;tick<=200;tick++){
      const phase=tick/200
      const pose=sampleBody(rig,{...study,action,phase})
      const {points:p}=pose
      const parts=controls(rig,pose,study.extras??[],phase,mounts)
      for(const side of sides) bend=Math.min(bend,p[side+'Knee'].y-p[side+'Ankle'].y)
      if(action==='staff'){
        const {b,end}=parts[1]
        clearance=Math.min(clearance,Math.hypot(p.leftTip.x-b.x,p.leftTip.y-b.y)-end-5)
      }else if(pose.sword){
        const {b,end}=parts[0]
        const d=p.rightTip.clone().sub(p.rightGrip),v=b.clone().sub(p.rightGrip)
        const t=Math.max(0,Math.min(1,(v.x*d.x+v.y*d.y)/(d.x*d.x+d.y*d.y)))
        clearance=Math.min(clearance,Math.hypot(v.x-d.x*t,v.y-d.y*t)-end-1.6)
      }
    }
    expect(bend).toBeGreaterThan(1)
    expect(clearance).toBeGreaterThan(1)
  })
  if(family==='lepus')it('holds both '+gender+' long ear anchors through the turn and keeps the staff outside the ear',()=>{
    const {samples,origin:[x,y]}=JSON.parse(readFileSync(guideDir+family+'-'+gender+'.json','utf8'))
    const mounts=readMounts(study)
    const ears=source.measurements.observed.ears
    const rest=sampleBody(rig,{...study,action:'rest',phase:0})
    const parts=controls(rig,rest,study.extras??[],0,mounts)
    expect(parts).toHaveLength(4)
    for(const i of [0,1]){
      const {estimatedBase,tip}=ears[i]
      for(const [j,[u,v]] of [estimatedBase,tip].entries()){
        const part=i*2+j
        expect(samples.rest.attachments[part].axis[j]).toEqual([x+u-48,y+v-92])
        expect(samples.mirror.attachments[part].axis[j]).toEqual([x+48-u,y+v-92])
      }
    }
    let drift=0,clearance=Infinity
    for(const action of ['walk','sword','turn','staff','restrained'] as const)for(let tick=0;tick<=100;tick++){
      const phase=tick/100
      const pose=sampleBody(rig,{...study,action,phase})
      const moved=controls(rig,pose,study.extras??[],phase,mounts)
      for(const i of [0,1]){
        const {a,b}=moved[i*2],tip=moved[i*2+1].b
        drift=Math.max(drift,b.distanceTo(moved[i*2+1].a),
          Math.abs(a.distanceTo(tip)-parts[i*2].a.distanceTo(parts[i*2+1].b)),
          Math.abs(a.distanceTo(pose.points.skull)-parts[i*2].a.distanceTo(rest.points.skull)))
        if(action==='staff')for(let t=0;t<=100;t++){
          const point=a.clone().lerp(tip,t/100),gem=pose.points.leftTip
          clearance=Math.min(clearance,Math.hypot(point.x-gem.x,point.y-gem.y)-7-5)
        }
      }
    }
    expect(drift).toBeLessThan(1e-8)
    expect(clearance).toBeGreaterThan(1)
  })
  if (family==='goblin')it('mounts the '+gender+' ears independently at native scale and in the mirrored guide',()=>{
    const mounts=readMounts(study)
    const cut=source.ears[source.cleanest.hair]
    const {samples,origin:[x,y]}=JSON.parse(readFileSync(guideDir+family+'-'+gender+'.json','utf8'))
    const rest=sampleBody(rig,{...study,action:'rest',phase:0})
    const parts=controls(rig,rest,study.extras??[],0,mounts)
    expect(parts).toHaveLength(2)
    for(const [i,{a,b,root}] of parts.entries()){
      const {tipSkin,baseEstimate}=i===0?cut.short:cut.long
      expect(root).toBe('skull')
      for(const [j,point] of [a,b].entries()){
        const [u,v]=j===0?baseEstimate:tipSkin
        expect(48+point.x).toBeCloseTo(u)
        expect(92-point.y).toBeCloseTo(v)
        expect(samples.rest.attachments[i].axis[j]).toEqual([x+u-48,y+v-92])
        expect(samples.mirror.attachments[i].axis[j]).toEqual([x+48-u,y+v-92])
      }
    }
    let drift=0
    for(const action of ['walk','sword','turn','staff'] as const)for(let tick=0;tick<=100;tick++){
      const pose=sampleBody(rig,{...study,action,phase:tick/100})
      const moved=controls(rig,pose,study.extras,tick/100,mounts)
      moved.forEach(({a,b},i)=>{
        drift=Math.max(drift,Math.abs(a.distanceTo(b)-parts[i].a.distanceTo(parts[i].b)),
          Math.abs(a.distanceTo(pose.points.skull)-parts[i].a.distanceTo(rest.points.skull)))
      })
    }
    expect(drift).toBeLessThan(1e-8)
    const high=Math.min(...Object.values(source.ears).map(row=>(row as {long:{bbox:number[]}}).long.bbox[1]))
    const top=92-high-rest.points.skull.y
    let clearance=Infinity
    for(let i=0;i<=100;i++){
      const {points}=sampleBody(rig,{...study,action:'staff',phase:i/100})
      clearance=Math.min(clearance,points.leftTip.y-5-points.skull.y-top)
    }
    expect(clearance).toBeGreaterThan(1)
  })
  it('joins the calibrated '+family+' '+gender+' stance to a planted walk and strike',()=>{
    checkSequence(rig,study)
  })
  it('separates the '+family+' '+gender+' glove and boot through the approach and strike',()=>{
    let separation=Infinity
    for(let i=0;i<=600;i++){
      const {points}=sampleSequence(rig,i/600,study)
      for(const side of sides){
        const hand=points[side+'Grip'], sole=points[side+'Sole']
        const x=(hand.x-sole.x)/(rig.foot/2+rig.palm*1.41)
        const y=(hand.y-sole.y-4.5)/(4.5+rig.palm*1.32)
        separation=Math.min(separation,Math.hypot(x,y))
      }
    }
    expect(separation).toBeGreaterThan(1.05)
  })
  it('registers '+family+' '+gender+' at the unarmed vest and isolated head',()=>{
    const pose=sampleBody(rig,{...study,action:'rest',phase:0})
    expect(rig.span).toBeCloseTo(span)
    expect(rig.height).toBe(height)
    const at=(id:string)=>[48+pose.points[id].x,92-pose.points[id].y].map(value=>+value.toFixed(2))
    expect(at('iris')).toEqual(source.cleanCuts[source.cleanest.hair].iris.center)
    const vest=source.results[family==='ratman'?'scarf':family==='changeling'?'court':family==='frost-kindled'?'coat':'vest']
    expect(vest.archiveMismatch).toBe(0)
    if(family==='human' && gender==='feminine'){
      // Use the rest targets selected across the four civilian outfits.
      const trial=JSON.parse(readFileSync('docs/marionette/comparisons/human/vest-trial.json','utf8')).studies.slender
      for(const [side,palm] of [['right',vest.near],['left',vest.far]] as const){
        expect(study.targets[side+'Wrist']).toEqual(trial.targets[side+'Wrist'])
        expect(Math.max(...at(side+'Palm').map((v,i)=>Math.abs(v-palm.center[i])))).toBeLessThan(1)
      }
    }else{
      expect(at('rightPalm')).toEqual(vest.near.center)
      expect(at('leftPalm')).toEqual(vest.far.center)
    }
    for(const [index,side] of sides.entries()){
      // In crossed stances the two boots share a run of ink. The
      // isolated sole mask still gives a center and a bottom edge.
      const support=source.measurements?.observed?.soleCenters?.[index]
      // The last row of the Draken claws is fragmented. Measure each
      // complete sole above the claws, including the raised rear foot.
      const contact=family==='human' || family==='draken' || family==='fiend' || family==='changeling' || family==='flame-kindled' || family==='air-kindled' || family==='frost-kindled' || family==='spark-kindled' || study.liquid?undefined:vest.ground.find(([,runs]:[number,number[][]])=>runs.length>index)
      const key=side+'Sole'
      const [center,edge]=contact
        ? [(contact[1][index][0]+contact[1][index][1]+1)/2,contact[0]+1]
        : support
      // Air keeps the crossed rear boot aloft in the actual guard.
      const floating=family==='air-kindled'
      expect(at(key)).toEqual([center,floating?edge:92])
      if (edge!==92 && !floating){
        const reference=JSON.parse(readFileSync(prefix+'-reference-stance.json','utf8')).studies[profile]
        const sole=sampleBody(rig,{...reference,action:'rest',phase:0}).points[key]
        expect(48+sole.x).toBeCloseTo(center)
        expect(92-sole.y).toBeCloseTo(edge)
      }
    }
  })
  it('keeps the '+family+' '+gender+' shield off the floor without losing the palm',()=>{
    let bottom=Infinity
    for(let i=0;i<=200;i++){
      const frame=sampleBody(rig,{...study,action:'shield',phase:i/200})
      expect(frame.failures).toEqual([])
      bottom=Math.min(bottom,frame.points.leftGrip.y-(study.shieldDrop??15))
    }
    expect(bottom).toBeGreaterThan(2)
    expect(shieldBossHeight(rig)).toBeLessThanOrEqual(rig.palm)
    expect(shieldBossHeight(rig)).toBeGreaterThanOrEqual(family==='ratman'?2.9:family==='spark-kindled'?3.69:4)
  })
  it('keeps the '+family+' '+gender+' staff planted beyond the fitted boot through casting',()=>{
    const original=sampleBody(rig,{...study,action:'staff',phase:0}).points
    let clearance=Infinity,drift=0
    for(let i=0;i<=100;i++){
      const frame=sampleBody(rig,{...study,action:'staff',phase:i/100})
      expect(frame.failures).toEqual([])
      const p=frame.points
      const shaft=p.leftTip.clone().sub(p.staffFoot)
      const bootEdge=p.leftSole.x+rig.foot/2
      const x=p.staffFoot.x+shaft.x*9/shaft.y
      clearance=Math.min(clearance,x-bootEdge-1.6,p.leftTip.x-p.skull.x-rig.head[0]/2-4)
      drift=Math.max(drift,p.staffFoot.distanceTo(original.staffFoot),p.leftTip.distanceTo(original.leftTip),
        p.leftGrip.distanceTo(original.leftGrip),Math.abs(p.staffFoot.y))
    }
    expect(drift).toBeLessThan(1e-8)
    expect(clearance).toBeGreaterThan(1)
  })
  it('retains the '+family+' '+gender+' elbow silhouette through walking and braking',()=>{
    let gap=Infinity
    for(const action of ['walk','stop'] as const)for(let i=0;i<=100;i++){
      const {points:p}=sampleBody(rig,{...study,action,phase:i/100})
      for(const side of sides){
        const grip=p[side+'Grip'],elbow=p[side+'Elbow']
        gap=Math.min(gap,Math.hypot(grip.x-elbow.x,grip.y-elbow.y))
      }
    }
    expect(gap).toBeGreaterThan(4)
  })
  it('keeps the '+family+' '+gender+' hand clear of the rack and arrowhead',()=>{
    const arrow=sampleBody(rig,{...study,action:'bow',phase:.61}).points
    expect(arrow.rightGrip.x-arrow.arrowTip.x-rig.palm*1.41).toBeGreaterThan(2.99)
    let gap=Infinity
    for(let i=0;i<=300;i++){
      const time=i/300*sequenceSeconds
      if(time>3.9 && time<6.6)continue
      const pose=sampleSequence(rig,i/300,study)
      const delta=pose.points.rightGrip.clone().sub(pose.waiting!.rightGrip)
      gap=Math.min(gap,Math.hypot(delta.x,delta.y)-rig.palm*1.41)
    }
    expect(gap).toBeGreaterThan(1.5)
    for(let i=66;i<=84;i++){
      const frame=sampleBody(rig,{...study,action:'sword',phase:i/100})
      expect(frame.points.rightBase.y-frame.stand!.y).toBeGreaterThan(3)
    }
  })
  for(const action of ['axe','spear'] as const)it('retains the support hand through the '+family+' '+gender+' '+action,()=>{
    const at=(phase:number)=>sampleBody(rig,{...study,action,phase})
    let last=at(0).points
    const spacing=last.rightGrip.distanceTo(last.leftGrip)
    if(family==='orc'||family==='golem')expect(spacing-2*rig.palm*1.45).toBeGreaterThan(.7)
    if(action==='axe')expect(spacing).toBeCloseTo(spacingPx,6)
    let travel=0,drift=0
    for(let i=1;i<=1000;i++){
      const frame=at(i/1000)
      if(frame.failures.length)throw Error(i+' '+frame.failures)
      const p=frame.points
      for(const id of ['leftGrip','rightGrip','leftElbow','rightElbow','rightTip']){
        travel=Math.max(travel,p[id].distanceTo(last[id]))
      }
      drift=Math.max(drift,Math.abs(p.rightGrip.distanceTo(p.leftGrip)-spacing))
      last=p
    }
    expect(travel).toBeLessThan(.15)
    expect(drift).toBeLessThan(1e-8)
  })
}

for(const gender of ['feminine','masculine']){
  const name='harpy/'+gender
  const prefix='docs/marionette/comparisons/'+name
  const source=JSON.parse(readFileSync(prefix+'-source.json','utf8'))
  const {rig,study}=JSON.parse(readFileSync('docs/marionette/guides/harpy-'+gender+'.json','utf8'))
  const sample=(action:PoseRequest['action'],phase:number)=>sampleBody(rig,{...study,action,phase})
  const base=sample('rest',0).points
  it('aligns the '+name+' shoulder, hand and talon landmarks',()=>{
    const point=(key:string)=>[base[key].x+48,92-base[key].y].map(v=>+v.toFixed(2))
    expect(point('iris')).toEqual(source.cleanCuts[source.cleanest.hair].iris.center)
    for(const [index,side] of sides.entries()){
      expect(point(side+'Shoulder')).toEqual([index?56:34,55])
      expect(point(side+'Palm')).toEqual(source.folded[index].hand.center)
      expect(point(side+'Sole')).toEqual([index?58.5:32.5,92])
      expect(point(side+'Spur')[0]-point(side+'Toe')[0]).toBeGreaterThan(16)
    }
  })
  it('preserves the landing on '+name+' and clears occupied grips throughout the flight',()=>{
    const original=JSON.stringify(study)
    let low=Infinity,high=-Infinity,west=Infinity,east=-Infinity,drift=0
    for(let i=0;i<=1000;i++){
      const frame=sample('flight',i/1000)
      if(frame.failures.length)throw Error(frame.failures.join(','))
      const p=frame.points
      if(i===0 || i===1000)for(const id of Object.keys(rig.joints)){
        expect(p[id].distanceTo(base[id]),id).toBeLessThan(1e-8)
      }
      if(i>20 && i<1000 && frame.gripsEnabled)throw Error('Grip during flight '+i)
      for(const side of sides){
        const tip=p[side+'WingTip']
        low=Math.min(low,tip.y)
        high=Math.max(high,tip.y)
        west=Math.min(west,tip.x)
        east=Math.max(east,tip.x)
        for(const suffix of ['Elbow','Wrist','Fan','WingTip']){
          const id=side+suffix,joint=rig.joints[id]
          drift=Math.max(drift,Math.abs(p[id].distanceTo(p[joint.parent])-joint.length))
        }
      }
    }
    const glide=sample('flight',.72).points
    expect(glide.leftSole.x-glide.rightSole.x).toBeCloseTo(19,8)
    expect(glide.leftSole.y-glide.rightSole.y).toBeCloseTo(2,8)
    for(const side of sides){
      expect(glide[side+'Sole'].y-glide[side+'Toe'].y).toBeGreaterThan(6)
    }
    const bounds=source.flight.map((item:{wing:{bbox:number[]}})=>item.wing.bbox) as number[][]
    const edge=(axis:number)=>Math.min(...bounds.map(r=>r[axis]))
    const end=(axis:number)=>Math.max(...bounds.map(r=>r[axis]))
    expect(Math.abs(west+48-edge(0))).toBeLessThan(1)
    expect(Math.abs(east+48-end(2))).toBeLessThan(1)
    expect(Math.abs(92-high-edge(1))).toBeLessThan(4)
    expect(Math.abs(92-low-end(3))).toBeLessThan(4)
    expect(drift).toBeLessThan(1e-8)
    expect(JSON.stringify(study)).toBe(original)
  })
  it('keeps the free wing outside the torso and folds behind the '+name+' sword',()=>{
    checkSequence(rig,study)
    let previous=sample('sword',0).points,velocity=0,clearance=Infinity,far=Infinity
    for(let i=1;i<=1000;i++){
      const {points:p,sword}=sample('sword',i/1000)
      velocity=Math.max(velocity,p.rightWingTip.distanceTo(previous.rightWingTip))
      if(sword)clearance=Math.min(clearance,p.rightWingTip.x-p.rightGrip.x)
      far=Math.min(far,p.leftWingTip.x-p.leftShoulder.x)
      previous=p
    }
    for(let i=48;i<=80;i++){
      const frame=sampleSequence(rig,i/179,study)
      const grip=frame.waiting!.rightGrip
      for(const [a,b] of vanes(frame.points,'right',0)){
        const line=b.sub(a).setZ(0)
        const offset=grip.clone().sub(a).setZ(0)
        const t=Math.max(0,Math.min(1,offset.dot(line)/line.lengthSq()))
        expect(line.multiplyScalar(t).distanceTo(offset)).toBeGreaterThan(7)
      }
    }
    expect(velocity).toBeLessThan(.4)
    expect(clearance).toBeGreaterThan(10)
    expect(far).toBeGreaterThan(12)
  })
}

for(const gender of ['feminine','masculine']){
  const name='centaur/'+gender
  const prefix='docs/marionette/comparisons/'+name
  const source=JSON.parse(readFileSync(prefix+'-source.json','utf8'))
  const {rig,study}=JSON.parse(readFileSync('docs/marionette/guides/centaur-'+gender+'.json','utf8'))
  const sample=(action:PoseRequest['action'],phase=0)=>sampleBody(rig,{...study,action,phase})
  const base=sample('rest').points
  const feet=['foreleftHoof','forerightHoof','hindleftHoof','hindrightHoof']
  it('distinguishes the '+name+' raised source hooves from the planted guard',()=>{
    const trot=JSON.parse(readFileSync(prefix+'-trot.json','utf8')).studies[name]
    const lifted=sampleBody(rig,{...trot,action:'rest',phase:0})
    expect(lifted.failures).toEqual([])
    expect(lifted.points.foreleftHoof.y).toBeCloseTo(gender==='feminine'?7:6)
    expect(lifted.points.hindleftHoof.y).toBeCloseTo(gender==='feminine'?4:5)
    expect(lifted.points.foreleftKnee.x).toBeLessThan(base.withers.x-9)
    const at=(key:string)=>[base[key].x+48,92-base[key].y].map(x=>+x.toFixed(2))
    expect(at('iris')).toEqual(source.cleanCuts.crop.iris.center)
    expect(at('rightPalm')).toEqual(source.results.vest.near.center)
    expect(at('leftPalm')).toEqual(source.results.vest.far.center)
    expect(rig.span).toBeCloseTo(gender==='feminine'?19:23)
    expect(base.croup.x-base.withers.x).toBeCloseTo(27)
    expect(base.tailArch.y-base.croup.y).toBeGreaterThan(15)
    for(const id of feet)expect(base[id].y).toBeCloseTo(0)
  })
  it('braces the forequarters and keeps all four '+name+' contacts through the strike',()=>{
    checkSequence(rig,study)
    const brace=sample('brace',.5).points
    const angle=(p:typeof base)=>p.croup.y-p.withers.y
    expect(angle(brace)-angle(base)).toBeGreaterThan(2)
    expect(angle(sample('sword',.6).points)-angle(base)).toBeGreaterThan(2)
    let drift=0,separation=Infinity,rack=Infinity
    for(let i=0;i<=900;i++){
      const frame=sampleSequence(rig,i/900,study)
      const p=frame.points
      for(const id of feet){
        if(i>=408)drift=Math.max(drift,p[id].distanceTo(base[id]))
      }
      for(let j=1;j<feet.length;j++){
        separation=Math.min(separation,p[feet[j]].x-p[feet[j-1]].x)
      }
      const time=i/120
      if(time>=3.9+.63*2.7 && time<=3.9+.84*2.7){
        const x=Math.max(0,Math.abs(p.rightGrip.x-frame.stand.x)-1.7)
        const y=Math.max(0,p.rightGrip.y-frame.stand.y)
        rack=Math.min(rack,Math.hypot(x/1.41,y/1.32)-rig.palm)
      }
    }
    expect(drift).toBeLessThan(1e-8)
    expect(separation).toBeGreaterThan(9)
    expect(rack).toBeGreaterThan(1.5)
  })
  it('anchors the '+name+' staff between the fore and hind hooves',()=>{
    const staff=sample('staff').points
    let clearance=Infinity,drift=0
    for(let i=0;i<=100;i++){
      const pose=sample('staff',i/100)
      expect(pose.failures).toEqual([])
      const p=pose.points
      for(const id of ['leftGrip','leftTip','staffFoot'])drift=Math.max(drift,p[id].distanceTo(staff[id]))
      for(const id of feet)clearance=Math.min(clearance,Math.abs(p[id].x-p.staffFoot.x)-4.4-1.6)
      expect(p.leftTip.x-p.skull.x-rig.head[0]/2-4).toBeGreaterThan(2.49)
    }
    expect(drift).toBeLessThan(1e-8)
    expect(clearance).toBeGreaterThan(.3)
  })
}
