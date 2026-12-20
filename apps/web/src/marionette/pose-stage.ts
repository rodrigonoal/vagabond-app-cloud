import type { CutoutMesh } from './cutouts'
import { shieldBossHeight } from './body'
import { vanes } from './wing'
import { BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Mesh, MeshBasicMaterial, MeshLambertMaterial,
  OrthographicCamera, Scene, Vector3, WebGLRenderer } from 'three'
import { bowLimbs } from './bow'
import { sides } from './body'
import { controls, type Control, type Mounts, type Extra } from './volumes'
import { fluidCage, liquidSurface } from './fluid'
import { Puppet } from './puppet'
import { projectProxy, type Proxy } from './proxy-bindings'
import type { sampleBody } from './solve'

export type Display = 'solid' | 'joints' | 'silhouette'
type Point = { x: number; y: number }
type Sample = ReturnType<typeof sampleBody>

// Swap the two rigid cuffs when their centers meet on screen. At a quarter
// turn their depth offsets have already separated the projected palms.
export function stoneArmOrder(pose: Sample) {
  const leftInFront = pose.action === 'turn'
    ? pose.points.leftGrip.x < pose.points.rightGrip.x
    : Math.cos(pose.yaw) < 0
  return leftInFront ? sides : ['left','right'] as const
}

// Diagnostic geometry only. All unpainted parts and bones share one buffer.
class Forms {
  private geo = new BufferGeometry()
  private positions: BufferAttribute
  private colors: BufferAttribute
  readonly mesh: Mesh<BufferGeometry, MeshBasicMaterial | MeshLambertMaterial>
  private count = 0
  private tint = new Color()
  opacity = 1
  depth = 0
  silhouette = false
  constructor(lit: boolean) {
    const capacity = lit ? 16000 : 200000
    this.positions = new BufferAttribute(new Float32Array(3*capacity),3).setUsage(DynamicDrawUsage)
    this.colors = new BufferAttribute(new Float32Array(4*capacity),4).setUsage(DynamicDrawUsage)
    const material = lit ? new MeshLambertMaterial({flatShading:true,shadowSide:DoubleSide}) : new MeshBasicMaterial()
    material.vertexColors = true
    material.transparent = true
    material.side = DoubleSide
    material.forceSinglePass = true
    material.toneMapped = false
    this.mesh = new Mesh(this.geo,material)
    this.geo.setAttribute('position',this.positions)
    this.geo.setAttribute('color',this.colors)
    this.mesh.frustumCulled = false
  }
  clear() { this.count = 0 }
  private paint(color: number) { this.tint.setHex(this.silhouette ? 0x131e24 : color) }
  private vertex(x: number, y: number) {
    if (this.count >= this.positions.count) throw new RangeError('Too many mannequin vertices')
    this.positions.setXYZ(this.count,x,y,this.depth)
    this.colors.setXYZW(this.count++,this.tint.r,this.tint.g,this.tint.b,this.opacity)
  }
  triangle(a: Point, b: Point, c: Point, color: number) {
    this.paint(color)
    this.vertex(a.x,a.y)
    this.vertex(b.x,b.y)
    this.vertex(c.x,c.y)
  }
  oval(center: Point, rx: number, ry: number, color: number) {
    this.paint(color)
    const n = rx > 10 ? 32 : 16
    let x = rx, y = 0
    for (let i=1;i<=n;i++) {
      this.vertex(center.x,center.y)
      this.vertex(center.x+x,center.y+y)
      x = rx*Math.cos(2*Math.PI*i/n)
      y = ry*Math.sin(2*Math.PI*i/n)
      this.vertex(center.x+x,center.y+y)
    }
  }
  bar(a: Point,b: Point,from: number,to: number,color: number) {
    const length = Math.hypot(b.x-a.x,b.y-a.y)
    if (!length) return
    const x = (b.y-a.y)/length, y = (a.x-b.x)/length
    this.paint(color)
    this.vertex(a.x-x*from,a.y-y*from)
    this.vertex(a.x+x*from,a.y+y*from)
    this.vertex(b.x+x*to,b.y+y*to)
    this.vertex(a.x-x*from,a.y-y*from)
    this.vertex(b.x-x*to,b.y-y*to)
    this.vertex(b.x+x*to,b.y+y*to)
  }
  finish() {
    this.geo.setDrawRange(0,this.count)
    for (const attr of [this.positions,this.colors]) {
      attr.clearUpdateRanges()
      attr.addUpdateRange(0,this.count*attr.itemSize)
      attr.needsUpdate = true
    }
  }
  dispose() {
    this.geo.dispose()
    this.mesh.material.dispose()
  }
}

export type IllustratedBody = {batch:CutoutMesh; update(pose:Sample):void}
export type Study = { illustration?: IllustratedBody; puppet: Puppet; pose: Sample; east: boolean; x: number; fluid?: 'acid'|'water'; proxies?: Proxy[]; extras?: Extra[]; heavy?: boolean; mounts?: Mounts }
export class PoseGeometry {
  reach = false
  axes = false
  private forms: Forms
  private readonly floor: number
  constructor(lit = false, floor = 44) {
    this.floor = floor
    this.forms = new Forms(lit)
  }
  get mesh() { return this.forms.mesh }
  begin() { this.forms.clear() }
  // A floor reference shared by the unpainted and illustrated studies.
  // It sits behind the guard, even while the weapon is in the hand.
  rack(base:Point,ground:number,scale:number){
    const foot={x:base.x,y:ground}
    this.forms.depth=-scale*.25
    this.forms.bar(foot,base,1.7*scale,1.7*scale,0x71624e)
    this.forms.bar({x:foot.x-5*scale,y:ground+scale},{x:foot.x+5*scale,y:ground+scale},scale,scale,0x71624e)
    this.forms.depth=0
  }
  draw(study: Study, scale: number, mode: Display, joints: boolean, phase: number, alpha: number) {
    const { puppet, pose, east, x, fluid } = study
    const { definition: rig } = puppet
    const backToFront = Math.cos(pose.yaw)<0 ? sides : ['left','right'] as const
    const draw = this.forms
    puppet.world.position.set(x,this.floor,0)
    puppet.world.scale.setScalar(scale)
    puppet.update(pose.points,east)
    const points: Record<string,Vector3> = {}
    for (const name of puppet.bones.keys()) points[name] = puppet.socket(name)
    const p = points
    const at = (point:Point, x:number, y:number) => ({x:point.x+(east?-x:x)*scale,y:point.y+y*scale})
    const bar = (a:Point,b:Point,start:number,end:number,color:number) => draw.bar(a,b,start*scale,end*scale,color)
    const oval = (center:Point,rx:number,ry:number,color:number) => draw.oval(center,rx*scale,ry*scale,color)
    const lead = 0x38766e, far = 0x49577b, core = 0x5b8583, skull = 0xf6efde, mark = 0xe39243
    draw.opacity = alpha
    draw.silhouette = mode === 'silhouette'
    const stone=study.heavy && study.extras?.includes('plates')
    const arms=stone?stoneArmOrder(pose):['left','right'] as const
    // Keep the armor simple in the posing room. These flat facets show
    // where the hinges and overlapping plates sit before illustration.
    function slab(center:Point,w:number,h:number,ink:number){
      const path=[[-.62,-1],[.62,-1],[1,-.58],[1,.58],[.62,1],[-.62,1],[-1,.58],[-1,-.58]]
        .map(([u,v])=>at(center,u*w,v*h))
      path.forEach((a,i)=>draw.triangle(a,path[(i+1)%path.length],center,ink))
    }
    const parts = controls(rig,pose,study.extras ?? [],phase,study.mounts)
    function layer(depth: Control['layer']) {
      const ink = {behind:0x544d76,body:0x785339,head:0x934356,glove:0x643a66}[depth]
      draw.opacity = alpha * (draw.silhouette ? 1 : .68)
      for (const [partIndex,part] of parts.entries()) {
        if (part.layer!==depth) continue
        const a = part.a.clone().applyMatrix4(puppet.pose.matrixWorld)
        const b = part.b.clone().applyMatrix4(puppet.pose.matrixWorld)
        if(stone && part.module==='plates' && part.root==='sternum'){
          for(let i=0;i<3;i++){
            const start=i/3,end=start+.265
            const width=(t:number)=>part.width+(part.end-part.width)*t
            bar(a.clone().lerp(b,start),a.clone().lerp(b,end),width(start),width(end),i%2?0x435673:ink)
          }
          continue
        }
        if(stone && part.module==='plates' && part.root.endsWith('Wrist'))continue
        if(stone && part.module==='pauldron'){
          slab(a,part.width,part.end*.8,ink)
          continue
        }
        if (part.module==='plates' && part.root==='sternum') {
          const left = at(a,-part.width,0), right = at(a,part.width,0)
          const base = at(b,part.end,0)
          draw.triangle(left,right,base,ink)
          draw.triangle(left,base,at(b,-part.end,0),ink)
          continue
        }
        if(part.module==='crystals' && part.root==='skull'){
          // Close the tip on the exact edge of the preceding facet.
          // Recomputing a normal from the angled tip leaves a slit.
          if(part.pointed){
            const base=parts[partIndex-1].a.clone().applyMatrix4(puppet.pose.matrixWorld)
            const length=Math.hypot(a.x-base.x,a.y-base.y)
            if(length>1e-8){
              const dx=part.width*scale*(a.y-base.y)/length
              const dy=part.width*scale*(base.x-a.x)/length
              draw.triangle({x:a.x-dx,y:a.y-dy},{x:a.x+dx,y:a.y+dy},b,ink)
            }
          }else bar(a,b,part.width,part.end,ink)
          continue
        }
        if(part.pointed){
          // A circular cap on a short, wide tail tip swallows the point.
          bar(a,b,part.width,0,ink)
          continue
        }
        bar(a,b,part.width,part.end,ink)
        oval(a,part.width,part.width,ink)
        oval(b,part.end,part.end,ink)
      }
      draw.opacity = alpha
    }
    if (mode !== 'joints' && pose.stand) {
      this.rack(pose.stand.clone().applyMatrix4(puppet.pose.matrixWorld),p.ground.y,scale)
    }
    if (mode !== 'joints' && !study.illustration) {
      layer('behind')
      const limb = (name:string, next:string, width:number, narrow:number, ink:number) => {
        bar(p[name],p[next],width,narrow,ink)
        oval(p[name],width,width,ink)
        oval(p[next],narrow,narrow,ink)
      }
      const gel=study.mounts?.liquid?.material==='acid'
      const liquid=study.mounts?.liquid && liquidSurface(rig,pose.points,study.mounts.liquid,phase,
        'approachOffset' in pose?'sequence':pose.action)
      function surface(rings:ReturnType<typeof fluidCage>,ink:number) {
        const edge = (index:number, sign:number) => {
          const ring = rings[index]
          return at(p.ground,ring.x+sign*ring.radius,ring.y)
        }
        draw.opacity = .76*alpha
        for (let i=1;i<rings.length;i++) {
          const a=edge(i-1,-1), b=edge(i-1,1), c=edge(i,1), d=edge(i,-1)
          draw.triangle(a,b,c,ink)
          draw.triangle(a,c,d,ink)
          if(liquid){
            const rim=ink===far?0x51637a:gel?0x785795:0x346775
            bar(b,c,.4,.4,rim)
            bar(a,d,.4,.4,rim)
          }else bar(b,c,1,1,0x346775)
        }
        draw.opacity = alpha
      }
      if (p.withers) {
        limb('croup','tail',4,6,far)
        limb('tail','tailArch',6,7,far)
        limb('tailArch','tailFall',7,6,far)
        limb('tailFall','tailTip',6,2,far)
        for (const end of ['fore','hind']) for (const side of backToFront) {
          const prefix = end+side
          const color = side === 'right' ? lead : far
          const hind=end==='hind'
          if(hind)limb(prefix+'Hip',prefix+'Stifle',6,4.2,color)
          limb(prefix+(hind?'Stifle':'Hip'),prefix+'Knee',hind?4.2:4.7,3,color)
          limb(prefix+'Knee',prefix+'Ankle',3,2.2,color)
          const hoof=p[prefix+'Hoof']
          bar(p[prefix+'Ankle'],at(hoof,0,2),2.3,2.9,color)
          bar(hoof,at(hoof,0,3.3),4.4,3.1,0x293d54)
        }
        limb('withers','croup',9,10,core)
        limb('withers','spine',9,rig.span*.4,core)
      } else if (liquid) {
        for(const side of backToFront)surface(liquid[side],side===backToFront[0]?far:gel?0xaa7ad1:0x52aec9)
      } else if (!fluid) for (const side of backToFront) {
        const color = side === 'right' ? lead : far
        const sole=p[side+'Sole']
        // Stop the joint caps at the underside of a short boot.
        const radius=(id:string,r:number)=>Math.max(0,Math.min(r,(p[side+id].y-sole.y)/scale))
        const knee=radius('Knee',6)
        limb(side+'Hip',side+'Knee',radius('Hip',7),knee,color)
        limb(side+'Knee',side+'Ankle',knee,radius('Ankle',5.4),color)
        if(p[side+'Spur']){
          const pad=at(sole,0,4)
          bar(p[side+'Ankle'],pad,3,3.8,0x795b36)
          const curl=Math.min(1,pose.wingSpread,Math.max(0,sole.y-p.ground.y)/(15*scale))
          for(const end of [p[side+'Toe'],at(sole,0,-6*curl),p[side+'Spur']]){
            const joint=at(end,(end.x-sole.x)*curl*(east?-1:1)*.45/scale,2.4)
            bar(pad,joint,2.6,1.9,0xc08640)
            bar(joint,end,1.9,1-.75*curl,0x513b36)
          }
        }else{
          const boot=at(sole,0,4.5)
          bar(sole,boot,rig.foot/2,rig.foot/2,0x293d54)
          oval(boot,rig.foot/2,4.5,0x293d54)
        }
      }
      // Draw a rigid cuff together with its own arm. A distant glove
      // passes behind the chest on a turn. A support grip comes forward.
      function gauntlet(side:'left'|'right') {
        const elbow=p[side+'Elbow'],wrist=p[side+'Wrist'],grip=p[side+'Grip']
        const front=side===arms[1]
        const ink=front?0x88576b:0x555070
        const radius=rig.palm*1.45
        bar(elbow.clone().lerp(wrist,.16),wrist,rig.palm*1.35,rig.palm,ink)
        slab(grip,radius,radius*.88,ink)
        bar(at(grip,-radius*.62,0),at(grip,radius*.62,0),.55,.55,0x293d54)
        // The circular pin and band show the turn of the rigid hinge.
        oval(elbow,3.8,3.8,0x293d54)
        oval(elbow,2.4,2.4,front?0xc0ad83:0x8d99a5)
      }
      function arm(side:'left'|'right') {
        const color = side === 'right' ? lead : far
        const grip = p[side+'Grip']
        const width = 1.24*rig.palm
        if (p[side+'Fan']) {
          const root=p[side+'Fan'], tip=p[side+'WingTip']
          const elbow=p[side+'Elbow'], wrist=p[side+'Wrist'], socket=p[side+'Shoulder']
          draw.triangle(elbow,root,tip,color)
          draw.triangle(elbow,wrist,tip,color)
          draw.triangle(socket,root,elbow,color)
          const rays=vanes(pose.points,side,pose.wingSpread)
          bar(wrist,root,4.6,3.8,color)
          let previous:Vector3|undefined
          for(const [i,[start,end]] of rays.entries()){
            const a=start.applyMatrix4(puppet.pose.matrixWorld)
            const b=end.applyMatrix4(puppet.pose.matrixWorld)
            const edge=a.clone().lerp(b,.74)
            const shade=i%2 ? core : color
            if(previous)draw.triangle(elbow,previous,edge,color)
            bar(a,edge,3.8,2.4,shade)
            bar(edge,b,2.4,.65,shade)
            previous=edge
          }
          bar(root,tip,.65,.65,color)
        }
        limb(side+'Shoulder',side+'Elbow',width+1,width,color)
        limb(side+'Elbow',side+'Wrist',width,width*.74,color)
        if (pose.gripsEnabled) {
          // Draw the closed fist once, above the held shaft or riser.
          // An open palm underneath would leave a second outline.
          if(pose.action==='bow' || pose.tool || (pose.action==='staff' && side==='left')){
            bar(p[side+'Wrist'],grip,width*.74,rig.palm*.67,color)
          }
          else{
            oval(grip,rig.palm*1.41,rig.palm*1.32,0xe5bc87)
            oval(p[side+'Thumb'],1.8,1.8,mark)
          }
          if(stone)gauntlet(side)
        }
      }
      // A flexible yoke bridges the sockets even when the gel pools.
      if(liquid){
        for(const side of arms)bar(p.sternum,p[side+'Shoulder'],6,rig.palm,gel?0x9e78bb:0x4297b1)
      }
      arm(arms[0])
      const width = rig.span/2
      if (fluid) {
        const rings = fluidCage(rig,pose.points,fluid,pose.action==='restrained'?0:phase)
        surface(rings,fluid==='acid'?0x71a734:0x338cbe)
      } else if (liquid) {
        surface(liquid.trunk,gel ? 0x9567b8:0x338cbe)
      } else {
        oval(p.pelvis,width*.98,7,core)
        bar(p.sternum,p.pelvis,width,width*.92,core)
        oval(p.sternum,width,7,core)
      }
      bar(p.neck,p.sternum,6,7,0x354f60)
      layer('body')
      const head = at(p.skull,0,.5*rig.head[1]/49)
      oval(head,rig.head[0]/2,rig.head[1]/2,0x40525c)
      oval(head,rig.head[0]/2-1.4,rig.head[1]/2-1.4,skull)
      oval(at(p.chin,0,5),6,4,skull)
      const facing = Math.cos(pose.yaw)
      // Keep diagnostic strokes inside the calotte even for narrow heads.
      const rx = rig.head[0]/2-1, ry = rig.head[1]/2-1
      const chord = (v:number)=>Math.sqrt(Math.max(0,1-v*v))
      const half = rx*chord((p.iris.y-head.y)/(scale*ry))
      const origin = (p.iris.x-head.x)/(east?-scale:scale)
      const eye = (x:number)=>at(head,Math.max(-half,Math.min(half,origin+x*facing)),(p.iris.y-head.y)/scale)
      bar(eye(-10),eye(21),.5,.5,0xaab8b8)
      const axis = -Math.min(11,rx*.5)*facing
      const length = Math.min(20,ry*chord(axis/rx))
      bar(at(head,axis,length),at(head,axis,-length),.5,.5,0xaab8b8)
      layer('head')
      arm(arms[1])
      layer('glove')
      if (pose.action==='bow') {
        const nock=p.bowString
        bar(p.leftElbow,p.leftWrist,rig.palm*.92,rig.palm*.72,far)
        bar(p.leftWrist,p.leftGrip,rig.palm*.72,rig.palm*.7,far)
        for (const path of bowLimbs(p,scale)) {
          for (let i=1;i<path.length;i++) {
            const radius=1.4-.8*(i-1)/(path.length-2)
            bar(path[i-1],path[i],radius+.1,radius,0x76432b)
            oval(path[i],radius,radius,0x76432b)
          }
          bar(path.at(-1)!,nock,.5,.5,0x283349)
        }
        if (pose.arrowOpacity>0) {
          draw.opacity = alpha*pose.arrowOpacity
          bar(p.arrowTail,p.arrowTip,.7,.7,0x283349)
          bar(p.arrowTip.clone().lerp(p.arrowTail,4*scale/p.arrowTip.distanceTo(p.arrowTail)),p.arrowTip,2,0,0x283349)
          draw.opacity = alpha
        }
        for (const side of sides) {
          const hand=p[side+'Grip']
          const radius=Math.min(4.5,rig.palm*1.05)
          oval(hand,radius,Math.min(3.55,radius),0xe5bc87)
          oval(at(hand,radius*.42,1),1.25,1.25,mark)
        }
      }
      if (pose.action==='staff') {
        const hand=p.leftGrip
        bar(p.staffFoot,p.leftTip,1.35,1.6,0x78462a)
        oval(p.leftTip,4,5,0x2d6875)
        const radius=Math.min(4.5,rig.palm*1.05)
        oval(hand,radius,Math.min(3.55,radius),0xe5bc87)
        oval(at(hand,-radius*.42,1),1.25,1.25,mark)
      }
      if (pose.action==='shield') {
        // Keep the grip socket on the palm even for a high-mounted strap.
        const center=at(p.leftGrip,0,15-(study.mounts?.shieldDrop??15))
        oval(center,10,15,0x35425e)
        oval(center,8.5,13,0x917456)
        const boss=shieldBossHeight(rig)
        oval(p.leftGrip,boss*.75,boss,0x35425e)
      }
      if (pose.action==='dual') for (const side of sides) {
        const grip=p[side+'Grip']
        const end=puppet.socket(side+'Grip',20)
        bar(grip,end,1.3,1.3,0x654128)
        const dx = (end.y-grip.y)*.25, dy = (grip.x-end.x)*.25
        bar({x:end.x-dx,y:end.y-dy},{x:end.x+dx,y:end.y+dy},4,5,0x35425e)
      }
      if (pose.action==='brawl') {
        bar(p.rightWrist,p.rightKnuckles,4,5,0x33405b)
        bar(p.rightGrip,p.rightKnuckles,4.7,4.7,mark)
      }
      if (pose.tool) {
        const grip = p.rightGrip, tip = p.rightTip
        const base = puppet.socket('rightGrip',-20)
        const head = puppet.socket('rightGrip',31)
        const across = (side:number)=>({x:head.x+(tip.y-head.y)*side,y:head.y-(tip.x-head.x)*side})
        // The elbow stays behind the ribs. The support hand passes in
        // front of them to hold the rear half of the same handle.
        limb('leftElbow','leftWrist',rig.palm*1.07,rig.palm*.80,far)
        limb('leftWrist','leftGrip',rig.palm*.80,rig.palm*.7,far)
        if(stone)gauntlet('left')
        bar(base,study.proxies ? grip : head,1.3,1.3,0x714124)
        if (pose.tool==='axe') bar(across(-1),across(1),5,7,0x344058)
        else bar(head,tip,3,0,0x344058)
      }
      if (((pose.sword && !study.proxies) || pose.waiting) && pose.gripsEnabled) {
        const bladePoint = (id:string) => pose.waiting
          ? pose.waiting[id].clone().applyMatrix4(puppet.pose.matrixWorld) : p[id]
        const grip = bladePoint('rightGrip'), base = bladePoint('rightBase'), tip = bladePoint('rightTip')
        bar(grip,base,1.4,1.4,0x593824)
        bar(base,tip,2.4,.15,0x35425e)
        bar(base,tip,1.2,.1,0xebb561)
        const dx = (base.y-grip.y)*.9, dy = (grip.x-base.x)*.9
        bar({x:base.x-dx,y:base.y-dy},{x:base.x+dx,y:base.y+dy},1.2,1.2,mark)
      }
      for (const part of study.proxies ?? []) {
        if (part.id==='weapon' && !(pose.tool || pose.sword)) continue
        if (!pose.gripsEnabled && part.id!=='sleeve') continue
        const polygon = projectProxy(part,puppet)
        const ink = part.id==='weapon' ? 0xbf7526 : part.id==='glove' ? 0xdab989 : 0x983f5b
        for (let i=2;i<polygon.length;i++) draw.triangle(polygon[0],polygon[i-1],polygon[i],ink)
      }
      if (parts.length && !pose.tool && pose.gripsEnabled && pose.action!=='brawl' && pose.action!=='bow' && !study.proxies) {
        const near=arms[1]
        oval(p[near+'Grip'],rig.palm*.92,rig.palm*.84,0xe5bc87)
        oval(p[near+'Thumb'],1.6,1.6,mark)
      }
      if (pose.tool) for (const side of sides) {
        oval(p[side+'Grip'],rig.palm,rig.palm*.88,0xe5bc87)
        oval(p[side+'Thumb'],1.6,1.6,mark)
      }
    }
    draw.silhouette = false
    if (mode === 'joints' || joints) {
      for (const [id,joint] of Object.entries(rig.joints)) {
        const color = id.includes('left') ? 0x5548ad : 0x154747
        if (joint.parent && joint.parent !== 'ground') bar(p[id],p[joint.parent],.48,.48,color)
        oval(p[id],1.22,1.22,joint.kind==='contact'?0x06865a:0xf8c751)
      }
      if (pose.sword || pose.tool) bar(p.rightGrip,p.rightTip,.85,.85,mark)
    }
    if (this.reach || this.axes) for (const side of sides) {
      if (this.reach) {
        const radius = rig.joints[side+'Elbow'].length + rig.joints[side+'Wrist'].length
        const center = p[side+'Shoulder']
        const arc = (i:number) => at(center,Math.cos(i*Math.PI/32)*radius,Math.sin(i*Math.PI/32)*radius)
        for (let i=0;i<64;i+=2) bar(arc(i),arc(i+1),.3,.3,0x236253)
      }
      if (this.axes) for (const part of ['Wrist','Grip','Shoulder']) {
        const pivot=p[side+part]
        const end=puppet.socket(side+part,6)
        const normal={x:pivot.x-(end.y-pivot.y), y:pivot.y+(end.x-pivot.x)}
        bar(pivot,end,.5,.5,0xa11b3a)
        bar(pivot,normal,.5,.5,0x136cb6)
      }
    }
    return points
  }
  finish() { this.forms.finish() }
  destroy() { this.forms.dispose() }
}

export class PoseStage extends PoseGeometry {
  private painted=new Set<Puppet>()
  override begin(){
    super.begin()
    for(const puppet of this.painted)this.scene.remove(puppet.world)
    this.painted.clear()
  }
  override draw(study:Study,scale:number,mode:Display,joints:boolean,phase:number,alpha:number){
    const points=super.draw(study,scale,mode,joints,phase,alpha)
    if(study.illustration){
      const {illustration,puppet,pose}=study
      illustration.update(pose)
      const mesh=illustration.batch.mesh
      mesh.material.opacity=alpha
      mesh.material.transparent=alpha<1
      mesh.material.alphaTest=alpha<1 ? .1 : .5
      if(mesh.parent!==puppet.pose)puppet.pose.add(mesh)
      this.scene.add(puppet.world)
      this.painted.add(puppet)
    }
    return points
  }
  private renderer: WebGLRenderer
  private camera = new OrthographicCamera(-1,1,1,-1,.1,80)
  private scene = new Scene()
  constructor(canvas: HTMLCanvasElement) {
    super()
    this.renderer = new WebGLRenderer({canvas,alpha:true,antialias:true})
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio,2))
    this.scene.add(this.mesh)
    this.camera.position.z = 40
  }

  resize(width: number,height: number) {
    this.renderer.setSize(width,height,false)
    this.camera.left = -width/2
    this.camera.right = width/2
    this.camera.bottom = 0
    this.camera.top = height
    this.camera.updateProjectionMatrix()
  }

  override finish() {
    super.finish()
    this.renderer.render(this.scene,this.camera)
  }
  override destroy() {
    super.destroy()
    this.renderer.dispose()
  }
}
