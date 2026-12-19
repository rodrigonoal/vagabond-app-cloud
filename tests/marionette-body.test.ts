import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { restPose, skeleton, sides } from '../apps/web/src/marionette/body'
import { profiles } from '../apps/web/src/marionette/proportions'
import { Puppet } from '../apps/web/src/marionette/puppet'
import { area, fluidCage } from '../apps/web/src/marionette/fluid'
import { actions, sampleBody, solveLimb } from '../apps/web/src/marionette/solve'

const reference = JSON.parse(readFileSync('docs/marionette/evidence/landmarks.json','utf8'))
const human = skeleton('standard')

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

const rigs = [...profiles.map(profile=>skeleton(profile)), skeleton('standard','wing'),skeleton('standard','centaur')]
for (const rig of rigs) describe(rig.profile+' '+rig.graph, () => {
  const original = JSON.stringify(rig)
  const rest = restPose(rig)
  it('keeps both hands on the same rigid haft through a strike', () => {
    let maxMiss = 0
    for (const action of ['axe','spear'] as const) {
      let spacing = 0
      for (let frame=0; frame<=100; frame++) {
        const {points} = sampleBody(rig, {action, phase:frame/100})
        const direction = points.rightTip.clone().sub(points.rightGrip).normalize()
        const other = points.leftGrip.clone().sub(points.rightGrip)
        const separation = -other.dot(direction)
        if (!frame) spacing = separation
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
          if (joint.kind === 'contact' && action !== 'walk' && action !== 'flight') {
            drift = Math.max(drift,points[name].distanceTo(rest[name]))
          }
        }
        if (action === 'walk' && frame < 50) {
          const id = rig.graph === 'centaur' ? 'forerightHoof' : 'rightSole'
          const stride = 8*Math.min(1,rig.joints.rightKnee?.length/10 || 1)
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
