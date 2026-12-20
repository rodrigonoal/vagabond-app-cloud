import {liquidSurface} from '../../apps/web/src/marionette/fluid.ts'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {Vector3} from 'three'
import {Puppet} from '../../apps/web/src/marionette/puppet.ts'
import {actions,sampleBody,usesStance} from '../../apps/web/src/marionette/solve.ts'
import {sampleSequence} from '../../apps/web/src/marionette/sequence.ts'
import {controls} from '../../apps/web/src/marionette/volumes.ts'

const path='docs/marionette/guides/'
const read=name=>JSON.parse(readFileSync(path+name+'.json','utf8'))
const {index,revision}=read('index')
const samples=120
const tolerance=1e-6
const flightExclusion='No flight clip on this anatomy'
const total=()=>Object.values(report).reduce((sum,r)=>sum+r.count,0)
const round=value=>Number(value.toFixed(9))
const report={}
for(const id of Object.keys(index)){
  const {rig,study,origin:[ox,oy],size:[w,h]}=read(id)
  const puppet=new Puppet(rig)
  const flight=rig.graph==='wing' || !!study?.wisps
  const original=JSON.stringify({rig,study})
  const joints=Object.entries(rig.joints)
  const roots=joints.filter(([,j])=>j.kind==='contact').map(([key])=>key)
  const projection=new Vector3()
  let rigid=0,mirror=0,resting=0,support=0,outside=0,count=0
  const rest=sampleBody(rig,{...study,action:'rest',phase:0}).points
  function bounds(v,rx=0,ry=rx){
    outside=Math.max(outside,Math.abs(v.x)+rx-Math.min(ox,w-ox),v.y+ry-oy,oy-v.y+ry-h)
  }
  for(const action of [...actions,'sequence']){
    if(action==='flight' && !flight)continue
    const ticks=action==='sequence'?900:samples
    for(let i=0;i<=ticks;i++){
      const phase=i/ticks
      const pose=action==='sequence'?sampleSequence(rig,phase,study):sampleBody(rig,{...study,action,phase})
      const {points:p}=pose
      if(pose.failures.length)throw Error([id,action,i,...pose.failures].join(' '))
      rigid=Math.max(rigid,p.ground.length())
      for(const [key,{parent,length}] of joints){
        if(parent && parent!=='ground')rigid=Math.max(rigid,Math.abs(p[key].distanceTo(p[parent])-length))
      }
      if(action!=='flight' || i===0 || i===ticks)support=Math.max(support,Math.abs(Math.min(...roots.map(key=>p[key].y))))
      if(action!=='sequence' && usesStance(action)){
        for(const key of roots)resting=Math.max(resting,p[key].distanceTo(rest[key]))
      }
      // Bound the actor's sockets, skull and authored envelopes. The
      // travelling sword stand belongs to the stage outside this guide.
      for(const v of Object.values(p))bounds(v)
      bounds(p.skull,rig.head[0]/2,rig.head[1]/2)
      for(const {a,b,width,end} of controls(rig,pose,study?.extras??[],phase,study)){
        bounds(a,width)
        bounds(b,end)
      }
      if(study?.liquid){
        for(const band of Object.values(liquidSurface(rig,p,study.liquid,phase,action))){
          for(const row of band)bounds(row,row.radius,0)
        }
      }
      for(const east of [false,true]){
        puppet.update(p,east)
        for(const key of puppet.bones.keys()){
          const q=puppet.socket(key,0,projection)
          mirror=Math.max(mirror,Math.hypot(q.x-(east?-p[key].x:p[key].x),q.y-p[key].y,q.z-p[key].z))
        }
        count++
      }
    }
  }
  assert.equal(JSON.stringify({rig,study}),original)
  const errors={rigid,mirror,resting,support,outside}
  for(const [name,value] of Object.entries(errors))assert(value<tolerance,id+' '+name+' '+value)
  report[id]={count,flight:flight || flightExclusion,
    maximumError:Object.fromEntries(Object.entries(errors).map(([k,v])=>[k,round(v)]))}
}
const result={revision,actions:[...actions,'sequence'],directions:['west','east'],samplesPerAction:samples+1,
  samplesPerSequence:901,tolerance,projections:total(),guides:report}
const file='docs/marionette/evidence/motion-matrix.json'
if(process.argv.includes('--write'))writeFileSync(file,JSON.stringify(result,null,2)+'\n')
else assert.deepEqual(result,JSON.parse(readFileSync(file,'utf8')))
console.log(Object.keys(report).length+' guides, '+total()+' posed hierarchies. All errors under '+tolerance+' native pixels.')
