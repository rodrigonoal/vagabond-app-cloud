import { controls } from '../../apps/web/src/marionette/volumes'
import { fittedIds, graphSlot } from './calibrations.mjs'
import { vanes } from '../../apps/web/src/marionette/wing'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { skeleton, restPose, sides } from '../../apps/web/src/marionette/body'
import { profiles } from '../../apps/web/src/marionette/proportions'
import { sampleBody, actions } from '../../apps/web/src/marionette/solve'
import { Puppet } from '../../apps/web/src/marionette/puppet'
import { bowLimbs } from '../../apps/web/src/marionette/bow'
import { fluidCage, liquidSurface } from '../../apps/web/src/marionette/fluid'

const source = 'docs/marionette/'
const {revision,bodies} = JSON.parse(readFileSync(source+'catalog.json','utf8'))
const {landmarks} = JSON.parse(readFileSync(source+'evidence/landmarks.json','utf8'))
const write = process.argv.includes('--write')
const folder = source+'guides/'
if (write) mkdirSync(folder,{recursive:true})
const save = (name, value) => {
  const data = (typeof value === 'string' ? value : JSON.stringify(value,null,2))+'\n'
  if (write) writeFileSync(folder+name,data)
  else assert.equal(readFileSync(folder+name,'utf8').replaceAll('\r\n','\n'),data,'Guide has drifted: '+ name)
}
const unit = 96
const rounded = n => +n.toFixed(5)
const ref = restPose(skeleton('standard'))
const residuals = Object.fromEntries(Object.entries(landmarks).map(([id,{px,method}])=>{
  const [x,y] = [ref[id].x+48,92-ref[id].y]
  return [id,{method,source:px,rig:[rounded(x),rounded(y)],delta:[rounded(x-px[0]),rounded(y-px[1])]}]
}))
assert(Object.values(residuals).every(row=>row.delta.every(x=>Math.abs(x)<=1)))
save('human-fit.json',{revision,residuals})
const forms = new Map(profiles.map(profile=>[profile,{profile,graph:'biped'}]))
for(const body of bodies) {
  const fluid = body.modules.find(m=>m==='acid'||m==='water')
  const {graph,candidate:profile} = body
  if (graph !== 'biped' || fluid) forms.set((fluid || graph)+'-'+profile,{profile,graph,fluid})
}
// Family fits are separate from the shared profiles. Keep enough metadata
// to solve the same planted stance after a guide has left the editor.
const fits={}
for(const body of bodies.filter(body=>fittedIds.has(body.id))){
  const [family,gender]=body.id.split('/')
  const prefix=source+'comparisons/'+family+'/'+gender
  const fit=JSON.parse(readFileSync(prefix+'-fit.json','utf8'))
  assert.equal(fit.revision,revision)
  assert.equal(fit.id,body.id)
  if(fit.profile!==body.candidate){
    const comparison=JSON.parse(readFileSync(prefix+'-key.json','utf8'))
    assert(comparison.parents?.includes(fit.profile),fit.id+' untested parent')
  }
  const {proportions,targets,armAction,extras,liquid,grips,shieldDrop,hairEdge,bolts,crystals,wisps,crest,horns,ears,earRadii,muzzle,tail,rigidTip,heavy}=JSON.parse(readFileSync(prefix+'-study.json','utf8')).studies[graphSlot(fit)]
  const definition={profile:fit.profile,graph:body.graph,study:{proportions,targets,armAction,extras,liquid,grips,shieldDrop,hairEdge,bolts,crystals,wisps,crest,horns,ears,earRadii,muzzle,tail,rigidTip,heavy}}
  forms.set(family+'-'+gender,definition)
  fits[body.id]=definition
}
assert.deepEqual(new Set(Object.keys(fits)),fittedIds)
save('fits.json',{revision,fits})
const samples = [
  ['rest','rest',0,false],['mirror','rest',0,true],['grip','axe',.28,false],
  ['reach','cast',.52,false],['strike','sword',.66,false],
  ['draw','bow',.6,false],['staff','staff',.52,true],
]
const index = {}
for (const [id,{profile,graph,fluid,study}] of forms) {
  const rig = skeleton(profile,graph,study?.proportions)
  const puppet = new Puppet(rig)
  const poses = [...samples]
  if (graph === 'wing') poses.push(['takeoff','flight',.13,false],['upstroke','flight',.47,false],
    ['downstroke','flight',.6,false],['glide','flight',.72,true],['landing','flight',.92,false])
  if (graph === 'centaur') poses.push(['brace','brace',.5,false],['step','walk',.75,false])
  if(study?.liquid)poses.push(['compress','crouch',.5,false],['rebound','crouch',.76,true],['brake','stop',.16,true],['settle','stop',1,false])
  if(study?.bolts)poses.push(['anticipate','punch',.345,false],['hit','punch',.52,true],['recover','punch',.82,false])
  if(study?.crystals)poses.push(['turn','turn',.25,false],['brake','stop',.35,true],['settle','stop',.58,false])
  if(study?.wisps)poses.push(['lift','flight',.25,false],['float','flight',.53,true],['landing','flight',.88,false])
  if(study?.horns || study?.crest)poses.push(['turn','turn',.25,false],['cast','staff',.52,true])
  if(study?.tail && study.ears)poses.push(['crouch','crouch',.5,false],['rise','crouch',.75,true])
  const mounts=(pose,phase)=>controls(rig,pose,study?.extras??[],phase,study)
  let halfWidth=0, top=0, bottom=0
  for(const action of actions) {
    if(action==='flight' && graph!=='wing' && !study?.wisps)continue
    for(let i=0;i<=100;i++) {
      const pose = sampleBody(rig,{...study,action,phase:i/100})
      assert.deepEqual(pose.failures,[],id+' '+action+' '+i)
      if(study?.liquid){
        const surface=liquidSurface(rig,pose.points,study.liquid,i/100,action)
        for(const band of Object.values(surface))for(const {x,y,radius} of band){
          halfWidth=Math.max(halfWidth,Math.abs(x)+radius)
          top=Math.max(top,y)
          bottom=Math.max(bottom,-y)
        }
      }
      for(const {a,b,width,end} of mounts(pose,i/100)){
        for(const [v,radius] of [[a,width],[b,end]]){
          halfWidth=Math.max(halfWidth,Math.abs(v.x)+radius)
          top=Math.max(top,v.y+radius)
          bottom=Math.max(bottom,-v.y+radius)
        }
      }
      for (const [key,v] of Object.entries(pose.points)) {
        const [rx,ry] = key==='skull' ? rig.head.map(x=>x/2) : [9,9]
        halfWidth=Math.max(halfWidth,Math.abs(v.x)+rx)
        top=Math.max(top,v.y+ry)
        bottom=Math.max(bottom,-v.y+ry)
      }
    }
  }
  const x = Math.ceil(halfWidth)+3, y = Math.ceil(top)+3
  const width = 2*x, height = y+Math.ceil(bottom)+3
  const spec = {id,version:1,revision,unit,origin:[x,y],size:[width,height],direction:'x right, y down, right arm near in west',rig,
    fluid, study, sweptPadding:3, samples:{}}
  const sheets=[]
  for(const [name,action,phase,east] of poses) {
    const pose = sampleBody(rig,{...study,action,phase})
    puppet.update(pose.points,east)
    const xy = point=>[rounded(x+point.x),rounded(y-point.y)]
    const anchors=Object.fromEntries([...puppet.bones.keys()].filter(key=>(action==='staff'||key!=='staffFoot')&&(action==='bow'||!/^(bow|arrow)/.test(key))).map(key=>{
      const pt=puppet.socket(key)
      const [a,b]=xy(pt), [u,v]=xy(puppet.socket(key,1))
      return [key,{at:[a,b],axis:[rounded(u-a),rounded(v-b)],z:rounded(pt.z)}]
    }))
    const points = key => anchors[key].at
    const segment = (a,b,extra='')=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" ${extra}/>`
    const circle = (key,r)=>`<circle cx="${points(key)[0]}" cy="${points(key)[1]}" r="${r}"/>`
    const bones = [],axes=[],joints=[],overlap=[],cuts=[]
    for(const [key,joint] of Object.entries(rig.joints)){
      const {at,axis} = anchors[key]
      const tip = at.map((v,i)=>rounded(v+axis[i]*4))
      const [a,b]=at
      if(joint.parent) bones.push(segment(points(joint.parent),at,`id="${name}-link-${key}"`))
      axes.push(segment(at,tip))
      joints.push(`<g id="${name}-${key}"><title>${key}</title>${circle(key,1)}</g>`)
      if (/Shoulder|Elbow|Wrist|Knee|Hip/.test(key)) {
        overlap.push(circle(key,4))
        cuts.push(segment([rounded(a-4*axis[1]),rounded(b+4*axis[0])],[rounded(a+4*axis[1]),rounded(b-4*axis[0])]))
      }
    }
    const liquid=study?.liquid && liquidSurface(rig,pose.points,study.liquid,phase,action)
    const ring = liquid?.trunk ?? (fluid && fluidCage(rig,pose.points,fluid,phase))
    const outer = ring && [-1,1].flatMap(sign=>(sign===1 ? [...ring].reverse() : ring)
      .map(row=>[rounded(x+(row.x+sign*row.radius)*(east?-1:1)),rounded(y-row.y)]))
    const legs=liquid && Object.fromEntries(sides.map(side=>[side,[-1,1].flatMap(sign=>
      (sign===1?[...liquid[side]].reverse():liquid[side]).map(row=>
        [rounded(x+(row.x+sign*row.radius)*(east?-1:1)),rounded(y-row.y)]))]))
    const [hx,hy]=points('skull')
    const order = Object.keys(rig.joints).sort((a,b)=>rig.joints[a].order-rig.joints[b].order)
    const bow=action==='bow'?bowLimbs(pose.points).map(path=>path.map(v=>xy(v.clone().applyMatrix4(puppet.pose.matrixWorld)))):undefined
    const feathers=graph==='wing'?sides.flatMap(side=>vanes(pose.points,side,pose.wingSpread)
      .map(ray=>ray.map(v=>xy(v.applyMatrix4(puppet.pose.matrixWorld))))):undefined
    const attachments=study?.extras && mounts(pose,phase).map(({module,root,layer,a,b,width,end,pointed})=>({
      module,root,layer,axis:[a,b].map(v=>xy(v.clone().applyMatrix4(puppet.pose.matrixWorld))),width,end,pointed,
    }))
    spec.samples[name]={action,phase,east,anchors,order,outer,legs,bow,feathers,attachments}
    const props = !pose.gripsEnabled ? [] : action==='bow'
      ? [['bowUpper','bowString'],['bowLower','bowString'],['arrowTail','arrowTip']]
        .map(([a,b])=>segment(points(a),points(b)))
        .concat(bow.flatMap(path=>path.slice(1).map((v,i)=>segment(path[i],v))))
      : action==='staff' ? [segment(points('staffFoot'),points('leftTip'))]
      : sides.map(side=>segment(points(side+'Grip'),points(side+'Tip')))
    const group=(key,attrs,children)=>`<g id="${name}-${key}" ${attrs}>${children.join('')}</g>`
    const body = [
      `<rect width="${width}" height="${height}" stroke="#87999e" stroke-width=".4"/>`,
      segment([0,y],[width,y],'stroke="#428973"'),
      `<ellipse cx="${hx}" cy="${hy}" rx="${rig.head[0]/2}" ry="${rig.head[1]/2}" stroke="#244852"/>`,
      circle('neck',4).replace('<circle','<circle stroke="#244852"'),
      outer ? `<polygon points="${outer.join(' ')}" stroke="#2888a3"/>` : '',
      ...(legs?[group('gel-legs','stroke="#2888a3"',sides.map(side=>'<polygon points="'+legs[side].join(' ')+'"/>'))]:[]),
      group('costume-envelope',`stroke="#738998" stroke-opacity=".15" stroke-linecap="round" stroke-width="${rig.span+5}"`,
        [segment(points('sternum'),points('pelvis'))]),
      ...(feathers?[group('primaries','stroke="#73518b" stroke-width=".8"',feathers.map(([a,b])=>segment(a,b)))]:[]),
      ...(attachments?[group('attachments','stroke="#73518b" stroke-width=".8"',attachments.map(({module,axis},i)=>
        segment(axis[0],axis[1],'id="'+name+'-'+module+'-'+i+'"')))]:[]),
      group('body','stroke="#345461" stroke-width=".7"',bones),
      group('underpaint','fill="#d59639" fill-opacity=".26"',overlap),
      group('cut-lines','stroke="#ab6844" stroke-dasharray="1 1" stroke-width=".5"',cuts),
      group('axes','stroke="#2a9582" stroke-width=".65"',axes),
      group('prop-sockets','stroke="#9e3796" stroke-dasharray="2 2"',props),
      group('joints','fill="#203f54"',joints),
      `<text x="4" y="9" fill="#204555" font-family="sans-serif" font-size="6">${name} · ${east?'east':'west'}</text>`,
    ]
    sheets.push(group(name,`transform="translate(${sheets.length*width} 0)"`,body))
  }
  save(id+'.json',spec)
  // Independent editable polygons in the grip artboard. Include the
  // centerline endpoints as registration witnesses for the round-trip test.
  const parts = [
    ['sleeve','rightShoulder','rightElbow',4.5,3.8],
    ['glove','rightWrist','rightGrip',3.3,4.7],
    ['weapon','rightGrip','rightTip',1.4,2.1],
  ].map(([part,start,end,r,s])=>{
    const anchors = spec.samples.grip.anchors
    const [a,b]=anchors[start].at, [c,d]=anchors[end].at
    const length=Math.hypot(c-a,d-b)
    const u=(b-d)/length,v=(c-a)/length
    const polygon=[[a,b],[a+u*r,b+v*r],[c+u*s,d+v*s],[c,d],[c-u*s,d-v*s],[a-u*r,b-v*r]]
    const coords=polygon.map(pair=>pair.map(rounded).join(',')).join(' ')
    const binding=study ? ' data-bind="'+[a,b,c,d].join(',')+'"' : ''
    return `<polygon id="${part}" data-start="${start}" data-end="${end}"${binding} points="${coords}" fill="${part==='weapon'?'#bf7526':part==='glove'?'#dab989':'#448576'}"/>`
  })
  save(id+'-parts.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" data-guide="${id}"${study?' data-profile="'+profile+'"':''} data-version="1" data-pose="grip" data-ground="${x},${y}">
${parts.join('\n')}
</svg>`)
  save(id+'.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="${width*poses.length}" height="${height}" viewBox="0 0 ${width*poses.length} ${height}" fill="none">
<title>${id} · construction guides · v1</title>
${sheets.join('\n')}
</svg>`)
  index[id] = {profile,graph,fluid,poses:poses.map(([name])=>name),height:rounded(rig.height),shoulders:rounded(rig.span),
    heightRatio:rounded(rig.height/87),widthRatio:rounded(rig.span/31)}
}
save('index.json',{revision,index})
console.log(forms.size+' rig guides, '+Object.values(index).reduce((sum,{poses})=>sum+poses.length,0)+' samples')
