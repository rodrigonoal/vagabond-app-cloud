// Compare the fluids on identical joints. These are geometric measurements
// of the proxy envelopes in native units, independent of painted occlusion.
import { strict as assert } from 'node:assert'
import { readFileSync, writeFileSync } from 'node:fs'
import { liquidSurface, volume } from '../../apps/web/src/marionette/fluid.ts'
import { actions, sampleBody } from '../../apps/web/src/marionette/solve.ts'
import { sampleSequence } from '../../apps/web/src/marionette/sequence.ts'

const family=process.argv[2]
assert(['acid-kindled','water-kindled'].includes(family))
const dir='docs/marionette/'
const prefix=dir+'comparisons/'+family+'/'
const read=name=>JSON.parse(readFileSync(name+'.json'))
const round=n=>+n.toFixed(5)
const summary={}
for(const gender of ['feminine','masculine']){
  const {rig,study}=read(dir+'guides/'+family+'-'+gender)
  const {soleWidths}=read(prefix+gender+'-source').measurements.observed
  const rest=sampleBody(rig,{...study,action:'rest',phase:0})
  assert.equal(study.liquid.material+'-kindled',family)
  const result={}
  for(const material of ['acid','water']){
    const body={...study.liquid,material}
    const base=liquidSurface(rig,rest.points,body,0,'rest')
    const volumes=Object.fromEntries(Object.entries(base).map(([name,band])=>[name,volume(band)]))
    const actionsChecked={}
    let count=0,maxVolumeError=0,maxFootDrift=0,maximumStep=0
    for(const action of [...actions,'sequence']){
      if(action==='flight')continue
      const ticks=action==='sequence'?900:200
      let previous,step=0,minGap=Infinity
      const trace=[]
      for(let i=0;i<=ticks;i++){
        const phase=i/ticks
        const pose=action==='sequence'?sampleSequence(rig,phase,study):sampleBody(rig,{...study,action,phase})
        assert.deepEqual(pose.failures,[])
        const p=pose.points
        const keys=['iris','rightGrip','leftGrip','rightTip','leftTip','rightSole','leftSole']
        const original=keys.map(key=>p[key].clone())
        const bands=liquidSurface(rig,p,body,phase,action)
        for(const [j,key] of keys.entries())assert(p[key].equals(original[j]))
        for(const [part,band] of Object.entries(bands)){
          maxVolumeError=Math.max(maxVolumeError,Math.abs(volume(band)/volumes[part]-1))
          for(const [j,{x,y,radius}] of band.entries()){
            assert(Number.isFinite(x+y+radius) && radius>0 && y>=-1e-6)
            if(j)assert(y>band[j-1].y)
            if(previous){
              const prev=previous[part][j]
              step=Math.max(step,Math.hypot(Math.abs(x-prev.x)+Math.abs(radius-prev.radius),y-prev.y))
            }
          }
        }
        for(const [j,side] of ['right','left'].entries()){
          const foot=bands[side][0],sole=p[side+'Sole']
          maxFootDrift=Math.max(maxFootDrift,Math.hypot(foot.x-sole.x,foot.y-sole.y),Math.abs(2*foot.radius-soleWidths[j]))
        }
        const {trunk,right,left}=bands
        const gap=Math.abs(left[0].x-right[0].x)-left[0].radius-right[0].radius
        minGap=Math.min(minGap,gap)
        if((action==='crouch'||action==='stop') && i%10===0){
          const lower=trunk[2],middle=trunk[6],upper=trunk[10]
          trace.push([phase,lower.radius,middle.radius,upper.radius,middle.x,right[2].radius,left[2].radius].map(round))
        }
        previous=bands
        count++
      }
      maximumStep=Math.max(maximumStep,step)
      actionsChecked[action]={samples:ticks+1,maximumStep:round(step),minProjectedSoleGap:round(minGap),...(trace.length?{trace}:{})}
    }
    assert(maxVolumeError<1e-10 && maxFootDrift<1e-8)
    for(const action of ['rest','crouch','bow','staff','sword','shield'])assert(actionsChecked[action].minProjectedSoleGap>0)
    result[material]={volumes,count,maxVolumeError,maxFootDrift,maximumStep,actions:actionsChecked}
    console.log(gender,material,count,'poses',maxVolumeError,'relative volume error',round(maximumStep),'peak edge step')
  }
  summary[gender]=result
}
const data={family,unit:'native pixel',volume:'cubic native pixels per separate band before overlap',
  trace:['phase','lowerRadius','middleRadius','upperRadius','middleX','nearFootRadiusAboveSole','farFootRadiusAboveSole'],summary}
const file=prefix+'liquid.json'
if(process.argv.includes('--write'))writeFileSync(file,JSON.stringify(data,null,2)+'\n')
else assert.deepEqual(JSON.parse(readFileSync(file)),data)
