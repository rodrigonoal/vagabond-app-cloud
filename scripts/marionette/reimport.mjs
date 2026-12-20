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
let count = 0, drift = 0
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
  dom.window.close()
  for (const action of [...actions,'sequence']) {
    if (action==='flight' && rig.graph!=='wing' && !definition.study?.wisps) continue
    for (let frame=0;frame<=60;frame++) {
      const pose = action==='sequence' ? sampleSequence(rig,frame/60,definition.study)
        : sampleBody(rig,{...definition.study,action,phase:frame/60})
      assert.deepEqual(pose.failures,[])
      for (const east of [false,true]) {
        puppet.update(pose.points,east)
        for(const part of parts) {
          if (!pose.gripsEnabled && part.id!=='sleeve') continue
          const vertices=projectProxy(part,puppet)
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
assert(drift<1e-5,'Proxy attachment drift '+drift)
console.log(count+' proxy projections across '+Object.keys(index).length+' guides. Maximum anchor drift '+drift+' px.')
