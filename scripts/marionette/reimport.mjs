import { readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { JSDOM } from 'jsdom'
import { Puppet } from '../../apps/web/src/marionette/puppet'
import { actions, sampleBody } from '../../apps/web/src/marionette/solve'
import { skeleton } from '../../apps/web/src/marionette/body'
import { sampleSequence } from '../../apps/web/src/marionette/sequence'
import { projectProxy, registerProxy, readProxies } from '../../apps/web/src/marionette/proxy-bindings'

const folder = 'docs/marionette/guides/'
const read = file=>readFileSync(folder+file,'utf8')
const {index,revision} = JSON.parse(read('index.json'))
let count = 0, drift = 0, editDrift = 0, edited = 0, mirrorDrift = 0
for (const name of Object.keys(index)) {
  const definition = JSON.parse(read(name+'.json'))
  assert.equal(definition.revision,revision)
  const {rig,samples} = definition
  const puppet = new Puppet(rig)
  const dom = new JSDOM(read(name+'-parts.svg'),{contentType:'image/svg+xml'})
  const doc = dom.window.document
  const art = doc.documentElement
  assert.equal(art.dataset.guide,name)
  assert.equal(art.dataset.version,String(rig.version))
  const {anchors} = samples[art.dataset.pose]
  const parts = [...doc.querySelectorAll('polygon')].map(part=>registerProxy(part,anchors))
  assert.deepEqual(parts.map(p=>p.id),['sleeve','glove','weapon'])
  if (definition.study) {
    const imported=readProxies(read(name+'-parts.svg'),skeleton(rig.profile,rig.graph),rig.profile,new dom.window.DOMParser())
    assert.deepEqual(imported,parts)
  }
  // Change each contour independently without moving its two witnesses.
  // Use the studio importer for shared and fitted boards alike. A contour
  // drawn off axis must survive the round trip, including its handedness.
  const parser=new dom.window.DOMParser()
  const originals=readProxies(dom.serialize(),rig,name,parser)
  const [ox,oy]=definition.origin
  assert.equal(art.dataset.pose,'grip')
  const grip=sampleBody(rig,{...definition.study,action:samples.grip.action,phase:samples.grip.phase})
  const shapes=[...doc.querySelectorAll('polygon')]
  const modified=[]
  for(const [index,shape] of shapes.entries()){
    const saved=shape.getAttribute('points')
    const points=saved.split(' ').map(pair=>pair.split(',').map(Number))
    points[1][0]+=index+.5
    points[4][1]-=index+1
    shape.setAttribute('points',points.map(pair=>pair.join(',')).join(' '))
    const imported=readProxies(dom.serialize(),rig,name,parser)
    for(const [i,part] of imported.entries()){
      if(i===index)assert.notDeepEqual(part,originals[i])
      else assert.deepEqual(part,originals[i])
    }
    const part=imported[index]
    for(const east of [false,true]){
      puppet.update(grip.points,east)
      const vertices=projectProxy(part,puppet)
      assert.equal(vertices.length,points.length)
      for(const [i,[x,y]] of points.entries()){
        const v=vertices[i]
        editDrift=Math.max(editDrift,Math.hypot((east?-v.x:v.x)+ox-x,oy-v.y-y))
      }
    }
    modified.push(part)
    shape.setAttribute('points',saved)
    edited++
  }
  dom.window.close()
  const allParts=parts.concat(modified)
  for (const action of [...actions,'sequence']) {
    if (action==='flight' && rig.graph!=='wing' && !definition.study?.wisps) continue
    for (let frame=0;frame<=60;frame++) {
      const pose = action==='sequence' ? sampleSequence(rig,frame/60,definition.study)
        : sampleBody(rig,{...definition.study,action,phase:frame/60})
      assert.deepEqual(pose.failures,[])
      const west=new Map()
      for (const east of [false,true]) {
        puppet.update(pose.points,east)
        for(const part of allParts) {
          if (!pose.gripsEnabled && part.id!=='sleeve') continue
          const vertices=projectProxy(part,puppet)
          if(!east)west.set(part,vertices)
          else {
            const other=west.get(part)
            for(const [i,v] of vertices.entries()){
              mirrorDrift=Math.max(mirrorDrift,Math.hypot(v.x+other[i].x,v.y-other[i].y))
            }
          }
          for(const [id,n] of [[part.start,0],[part.end,3]]) {
            const point=pose.points[id]
            const x=east?-point.x:point.x
            drift=Math.max(drift,Math.hypot(vertices[n].x-x,vertices[n].y-point.y))
          }
          assert(vertices.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)))
          count++
        }
      }
    }
  }
}
assert(editDrift<.0001,'Edited contour drift '+editDrift)
assert(drift<1e-5,'Proxy attachment drift '+drift)
assert(mirrorDrift<1e-8,'Proxy reflection drift '+mirrorDrift)
console.log(edited+' independent edits in both facings. Maximum contour drift '+editDrift+' px.')
console.log('Maximum reflection drift '+mirrorDrift+' px.')
console.log(count+' proxy projections across '+Object.keys(index).length+' guides. Maximum anchor drift '+drift+' px.')
