import { marginX, marginY } from '../sheet/gm-perimeter'
import { Mesh, MeshGeometry, Shader, Texture, type Sprite } from 'pixi.js'
import { floorLightKey, LampVisibility, type Film } from '../sheet/gm-light-film'
import { routeClocks, sampleRoute, type Trip } from './motion'
import type { Textures } from './textures'
import { renderLight } from './lighting'
import { surfaceSamples, type surfaceField } from '../sheet/gm-surface-light'
import type { BattlefieldScene } from './scene'
import type { Plates } from './plates'
import { options } from './view-options'
import type { RasterJob } from './light-film.worker'
import workerUrl from './light-film.worker?worker&url'

const figureStudy = import.meta.env.DEV && typeof location!=='undefined' ? new URLSearchParams(location.search).get('figureStudy') : null

// The sampled light film has independent, premultiplied RGBA. Cross-fade it
// before blending over the painted floor to avoid double darkening.
const vertex = `
  in vec2 aPosition;
  in vec2 aUV;
  out vec2 vUV;
  uniform mat3 uProjectionMatrix;
  uniform mat3 uWorldTransformMatrix;
  uniform mat3 uTransformMatrix;
  void main(){
    vUV=aUV;
    vec3 position=uProjectionMatrix*uWorldTransformMatrix*uTransformMatrix*vec3(aPosition,1.);
    gl_Position=vec4(position.xy,0.,1.);
  }`
const fragment = `
  in vec2 vUV;
  out vec4 finalColor;
  uniform sampler2D uStart;
  uniform sampler2D uEnd;
  uniform float uWeight;
  uniform vec3 uFromTint;
  uniform vec3 uToTint;
  uniform float uOpacity;
  uniform vec4 uOpening;
  void main(){
    float opacity=uOpacity;
    if(uOpening.z>0.){
      vec2 offset=(vUV-uOpening.xy)*uOpening.zw;
      opacity=mix(uOpacity,1.,smoothstep(.18,1.,dot(offset,offset)));
    }
    finalColor=mix(texture(uStart,vUV)*vec4(uFromTint,1.),texture(uEnd,vUV)*vec4(uToTint,1.),uWeight)*opacity;
  }`

const rgb = (tint: number) => new Float32Array([(tint >> 16 & 255)/255, (tint >> 8 & 255)/255, (tint & 255)/255])
const actorFragment = `
  in vec2 vUV;
  out vec4 finalColor;
  uniform sampler2D uPose;
  uniform vec4 uFrame;
  uniform vec3 uHeadLeft, uHeadRight, uBodyLeft, uBodyRight, uFeetLeft, uFeetRight;
  uniform vec4 uView;
  void main(){
    vec2 uv=uFrame.xy+uFrame.zw*vUV;
    vec4 ink=texture(uPose,uv);
    float across=uView.x<0. ? 1.-vUV.x : vUV.x;
    float height=uv.y*2.;
    vec3 head=mix(uHeadLeft,uHeadRight,across);
    vec3 body=mix(uBodyLeft,uBodyRight,across);
    vec3 feet=mix(uFeetLeft,uFeetRight,across);
    vec3 gain=mix(mix(head,body,min(1.,height)),feet,max(0.,height-1.));
    if(uView.y>0. && ink.a>0.){
      vec3 delta=uBodyRight-uBodyLeft;
      float side=sign(dot(delta,vec3(.3,.6,.1)));
      float edge=max(0.,ink.a-texture(uPose,uv+vec2(side*uView.x,0.)).a);
      gain+=edge*max(vec3(0.),side*delta)*.45;
    }
    finalColor=vec4(min(vec3(ink.a),ink.rgb*gain),ink.a)*uView.z;
  }`

const actorShader = () => Shader.from({gl:{vertex,fragment:actorFragment},resources:{
  uPose:Texture.EMPTY.source,
  poseControl:{
    uFrame:{value:new Float32Array(4),type:'vec4<f32>'},uView:{value:new Float32Array(4),type:'vec4<f32>'},
    uHeadLeft:{value:rgb(0xffffff),type:'vec3<f32>'},uHeadRight:{value:rgb(0xffffff),type:'vec3<f32>'},
    uBodyLeft:{value:rgb(0xffffff),type:'vec3<f32>'},uBodyRight:{value:rgb(0xffffff),type:'vec3<f32>'},
    uFeetLeft:{value:rgb(0xffffff),type:'vec3<f32>'},uFeetRight:{value:rgb(0xffffff),type:'vec3<f32>'},
  },
}})
const stops=['uHeadLeft','uHeadRight','uBodyLeft','uBodyRight','uFeetLeft','uFeetRight'] as const
const blendShader = (from = 0xffffff, to = 0xffffff) => Shader.from({
  gl: { vertex, fragment },
  resources: {
    uStart: Texture.EMPTY.source,
    uEnd: Texture.EMPTY.source,
    mixControl: {
      uWeight: { value: 0, type: 'f32' },
      uFromTint: { value: rgb(from), type: 'vec3<f32>' },
      uToTint: { value: rgb(to), type: 'vec3<f32>' },
      uOpacity: { value: 1, type: 'f32' },
      uOpening: { value: new Float32Array(4), type: 'vec4<f32>' },
    },
  },
})

function filmAt(film: Film, trips: Trip[], progress: (trip: Trip) => number): Film {
  const offsets = new Map(film.offsets)
  const lights = film.lights?.map((lamp) => {
    const route = trips.find((t) => t.id === lamp.id)
    if (!route) return lamp
    const sample = sampleRoute(route.samples, progress(route))
    const point = offsets.get(lamp.index)
    const dy = sample.y / film.ground.pitch
    if (point) offsets.set(lamp.index, { x: point.x + sample.x, y: point.y + dy })
    const end = route.samples.at(-1)!
    // The projected Y includes relief. Recover the support row for ray tests.
    const delta = sample.row - end.row
    const y = lamp.y + delta
    const x = lamp.x + sample.x
    const level = film.ground.shift({ x: Math.floor(x), y: Math.floor(y) })
    const old = film.ground.shift({ x: Math.floor(lamp.x), y: Math.floor(lamp.y) })
    return { ...lamp, x, y: y + level - old }
  })
  return { ...film, lights, offsets }
}

export class LightField {
  private visibility = new LampVisibility()
  private worker?: Worker
  private attempted = false
  private ready = false
  private timeout?: number
  private active?: number
  private pending = new Map<number, {
    job: RasterJob
    key: string
    resolve: (pixels?: Uint8ClampedArray<ArrayBuffer>) => void
    reject: (error: DOMException) => void
  }>()

  private stopWorker = () => {
    window.clearTimeout(this.timeout)
    this.worker?.terminate()
    this.worker = undefined
    this.ready = false
    this.active = undefined
    for (const { resolve } of this.pending.values()) resolve()
    this.pending.clear()
  }

  private dispatch() {
    if (!this.worker || this.active !== undefined) return
    const next = this.pending.values().next().value
    if (!next) return
    this.active = next.job.id
    this.timeout = window.setTimeout(this.stopWorker, 5000)
    try {
      this.worker.postMessage(next.job)
    } catch {
      this.stopWorker()
    }
  }

  private discard(textures: Textures, keep?: Set<string>) {
    for (const [id, entry] of this.pending) {
      if (keep && (id === this.active || keep.has(entry.key))) continue
      this.pending.delete(id)
      textures.discardPending(entry.key)
      entry.reject(new DOMException('Film superseded', 'AbortError'))
    }
  }

  private raster(film:Film, mx:number, my:number, key:string) {
    if (!this.worker || !this.ready) return
    const {ground,field,columns,rows,actors,surface,lights,offsets,lighting,windows,decorations,cold} = film
    const id = this.builds
    const shifts = ground.relief?.length ? Float64Array.from({length:columns*rows},(_,index)=>
      ground.shift({x:index%columns,y:Math.floor(index/columns)})) : undefined
    const job:RasterJob = {id,mx,my,pitch:ground.pitch,relief:ground.relief,shifts,
      emitters:field.emitters.map(emitter=>({...emitter,cells:[]})),
      film:{columns,rows,actors:actors.map(({id,x,y,width,height,footprint,facing,kind,terrain,symbol,scenery,door,mirrored,surface})=>
        ({id,x,y,width,height,footprint,facing,kind,terrain,symbol,scenery,door,mirrored,surface})),
        surface,lights,offsets,lighting,windows,decorations,cold}}
    const result = new Promise<Uint8ClampedArray<ArrayBuffer> | undefined>((resolve, reject) =>
      this.pending.set(id, {job, key, resolve, reject}))
    this.dispatch()
    return result
  }
  private shader = blendShader()
  private figures = new Map<Sprite,{mesh:Mesh<MeshGeometry,Shader>;shader:Shader;target:Float32Array;from:Float32Array;since:number;settled:boolean;lastX:number;lastY:number;lastRot:number;lastPivotX:number;lastPivotY:number;lastZ:number;lastScaleX:number;lastScaleY:number;lastFrameX:number;lastFrameY:number;lastFrameW:number;lastFrameH:number;lastView0:number;lastView1:number;lastView2:number}>()
  private figureField?: ReturnType<typeof surfaceField>
  private figureQuality?: typeof options.quality

  releasePose(texture: Texture) {
    for (const {shader} of this.figures.values()) {
      if (shader.resources.uPose===texture.source) shader.resources.uPose=Texture.EMPTY.source
    }
  }

  bindFigures(scene:BattlefieldScene, pieces:Plates, field?:ReturnType<typeof surfaceField>) {
    this.figureField=field
    this.figureQuality=options.quality
    const keep=new Set<Sprite>()
    if (field && scene.pitch!==1 && field.lighting.level!=='off' && options.quality!=='off' && figureStudy!=='A') {
      for (const actor of scene.light.actors) {
        const sprite=pieces.actor(actor.id)
        if (!sprite || sprite.destroyed || !sprite.parent || !sprite.texture.width) continue
        const width=Math.abs(sprite.scale.x)*sprite.texture.source.width
        const height=Math.abs(sprite.scale.y)*sprite.texture.source.height
        const {sample,uniform}=surfaceSamples(field,actor,{
          x:sprite.x-width*sprite.anchor.x,y:(sprite.y-height*sprite.anchor.y)/scene.pitch,width,height,
        })
        if (uniform && (field.lighting.ambient??'lit')==='lit') continue
        keep.add(sprite)
        let entry=this.figures.get(sprite)
        if (!entry) {
          const shader=actorShader()
          const mesh=sprite.parent.addChild(new Mesh({geometry:this.geometry,shader}))
          entry={mesh,shader,target:new Float32Array(18),from:new Float32Array(18),since:0,settled:false,
            lastX:NaN,lastY:NaN,lastRot:NaN,lastPivotX:NaN,lastPivotY:NaN,lastZ:NaN,
            lastScaleX:NaN,lastScaleY:NaN,lastFrameX:NaN,lastFrameY:NaN,lastFrameW:NaN,lastFrameH:NaN,
            lastView0:NaN,lastView1:NaN,lastView2:NaN}
          this.figures.set(sprite,entry)
          sprite.renderable=false
        }
        entry.shader.resources.uPose=sprite.texture.source
        const target=new Float32Array(18)
        for(let index=0;index<6;index++) {
          const color=sample(index%2 ? .88 : .12,.1+Math.floor(index/2)*.42)
          for(let channel=0;channel<3;channel++) target[index*3+channel]=Math.min(1.32,color[channel]/255)
        }
        if (target.some((value,index)=>value!==entry.target[index])) {
          entry.from.set(entry.target[0] && options.motion ? entry.target : target)
          entry.target=target
          entry.since=performance.now()
          entry.settled=false
        }
      }
    }
    for(const [sprite,entry] of this.figures) {
      if (keep.has(sprite)) continue
      if (!sprite.destroyed) sprite.renderable=true
      entry.mesh.destroy()
      entry.shader.destroy()
      this.figures.delete(sprite)
    }
  }

  drawFigures(scene:BattlefieldScene,pieces:Plates) {
    if (this.figureQuality!==options.quality) this.bindFigures(scene,pieces,this.figureField)
    const now=performance.now()
    const contour=Number(options.quality!=='low' && figureStudy!=='B')
    let changing=false
    for (const [sprite,entry] of this.figures) {
      const {mesh,shader,from,target,since}=entry
      const visible=!sprite.destroyed && sprite.visible && !sprite.texture.destroyed
      if (mesh.visible!==visible) mesh.visible=visible
      if (!visible) continue
      const {source,frame}=sprite.texture
      const pos=sprite.position, anc=sprite.anchor, scl=sprite.scale
      if (entry.lastX!==pos.x || entry.lastY!==pos.y) { entry.lastX=pos.x; entry.lastY=pos.y; mesh.position.set(pos.x,pos.y) }
      if (entry.lastRot!==sprite.rotation) { entry.lastRot=sprite.rotation; mesh.rotation=sprite.rotation }
      if (entry.lastPivotX!==anc.x || entry.lastPivotY!==anc.y) { entry.lastPivotX=anc.x; entry.lastPivotY=anc.y; mesh.pivot.set(anc.x,anc.y) }
      const sx=scl.x*frame.width, sy=scl.y*frame.height
      if (entry.lastScaleX!==sx || entry.lastScaleY!==sy) {
        entry.lastScaleX=sx; entry.lastScaleY=sy
        mesh.scale.set(sx,sy)
      }
      if (entry.lastZ!==sprite.zIndex) { entry.lastZ=sprite.zIndex; mesh.zIndex=sprite.zIndex }
      if (shader.resources.uPose!==source) shader.resources.uPose=source
      const controls=shader.resources.poseControl.uniforms
      const fx=frame.x/source.width, fy=frame.y/source.height, fw=frame.width/source.width, fh=frame.height/source.height
      if (entry.lastFrameX!==fx || entry.lastFrameY!==fy || entry.lastFrameW!==fw || entry.lastFrameH!==fh) {
        entry.lastFrameX=fx; entry.lastFrameY=fy; entry.lastFrameW=fw; entry.lastFrameH=fh
        controls.uFrame[0]=fx
        controls.uFrame[1]=fy
        controls.uFrame[2]=fw
        controls.uFrame[3]=fh
      }
      const v0=Math.sign(sprite.scale.x)/source.width, v2=sprite.alpha
      if (entry.lastView0!==v0 || entry.lastView1!==contour || entry.lastView2!==v2) {
        entry.lastView0=v0; entry.lastView1=contour; entry.lastView2=v2
        controls.uView[0]=v0
        controls.uView[1]=contour
        controls.uView[2]=v2
      }
      if (!entry.settled) {
        const amount=Math.min(1,(now-since)/140)
        if (amount<1) changing=true
        else entry.settled=true
        for(let index=0;index<6;index++) {
          const color=controls[stops[index]]
          for(let channel=0;channel<3;channel++) {
            const offset=index*3+channel
            color[channel]=from[offset]+(target[offset]-from[offset])*amount
          }
        }
      }
    }
    return changing
  }
  readonly receivers = new Map<Sprite, { mesh: Mesh<MeshGeometry, Shader>; shader: Shader; art: string; end: Texture; id: number; start: number }>()
  private geometry = new MeshGeometry({
    positions: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
    uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
    indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
  })
  mesh = new Mesh({ geometry: this.geometry, shader: this.shader })
  private frames: Texture[] = []
  private timeline?: Animation
  private start = 0
  private generation = 0
  private last?: Texture
  get endpoint() { return this.last?.source.resource }
  get projectedFilm() {
    if (!this.mesh.visible || !this.frames.length) return
    const { uStart, uEnd, mixControl } = this.shader.resources
    return { start: uStart.resource, end: uEnd.resource, weight: mixControl.uniforms.uWeight }
  }
  private lastKey = ''
  builds = 0

  constructor() {
    this.mesh.zIndex = -2
    this.mesh.visible = false
  }

  private startWorker() {
    this.attempted = true
    try {
      const scope = import.meta.env.PROD && location.pathname.match(/^\/(mesa-local|liga-ruinosa)\//)?.[1]
      const worker = this.worker = new Worker(scope ? `/${scope}${workerUrl}` : workerUrl, { type: 'module' })
      this.timeout = window.setTimeout(this.stopWorker, 5000)
      worker.onmessage = ({data}) => {
        if (this.worker !== worker) return
        if (data === null && !this.ready) {
          window.clearTimeout(this.timeout)
          this.ready = true
          this.visibility.reset()
          return
        }
        if (this.active === undefined || data?.id !== this.active) return
        window.clearTimeout(this.timeout)
        this.active = undefined
        this.pending.get(data.id)?.resolve(data.pixels)
        this.pending.delete(data.id)
        this.dispatch()
      }
      const failed = (event: Event) => {
        event.preventDefault()
        if (this.worker === worker) this.stopWorker()
      }
      worker.onerror = failed
      worker.onmessageerror = failed
    } catch {
      this.stopWorker()
    }
  }

  blendReceiver(id: number, sprite: Sprite, art: string, end: Texture, tint: number, textures: Textures) {
    if (!this.timeline || !sprite.parent || (sprite.texture === end && sprite.tint === tint)) return
    const start = sprite.texture
    if (start.destroyed || !textures.retain(art)) return
    this.releaseReceiver(sprite)
    const shader = blendShader(sprite.tint, tint)
    shader.resources.uStart = start.source
    shader.resources.uEnd = end.source
    const mesh = sprite.parent.addChild(new Mesh({ geometry: this.geometry, shader }))
    mesh.zIndex = sprite.zIndex
    mesh.position.copyFrom(sprite.position)
    mesh.skew.copyFrom(sprite.skew)
    mesh.rotation = sprite.rotation
    mesh.pivot.copyFrom(sprite.anchor)
    mesh.scale.set(sprite.scale.x * start.width, sprite.scale.y * start.height)
    sprite.renderable = false
    this.receivers.set(sprite, { mesh, shader, art, end, id, start: this.start })
  }

  private releaseReceiver(sprite: Sprite) {
    const entry = this.receivers.get(sprite)
    if (!entry) return
    if (!sprite.destroyed) sprite.renderable = true
    entry.mesh.destroy()
    entry.shader.destroy()
    this.receivers.delete(sprite)
  }

  private clearFigures() {
    for (const [sprite,{mesh,shader}] of this.figures) {
      if (!sprite.destroyed) sprite.renderable=true
      mesh.destroy()
      shader.destroy()
    }
    this.figures.clear()
    this.figureField=undefined
  }

  reset(textures: Textures) {
    this.clearFigures()
    this.generation++
    this.discard(textures)
    this.stopWorker()
    this.attempted = false
    for (const sprite of this.receivers.keys()) this.releaseReceiver(sprite)
    this.timeline = undefined
    this.visibility.reset()
    this.mesh.visible = false
    this.shader.resources.uStart = this.shader.resources.uEnd = Texture.EMPTY.source
    this.last = undefined
    this.frames = []
  }

  async sync(
    input: { film: Film; smooth: boolean; extended?: boolean } | undefined,
    travel: Trip[],
    textures: Textures,
  ) {
    if (!input) return this.reset(textures)
    const generation = ++this.generation
    const { film, smooth, extended } = input
    const mx = extended ? marginX : 0,
      my = extended ? marginY : 0
    const trips = travel.filter((t) => film.lights?.some((l) => l.id === t.id))
    const clocks = routeClocks(trips)
    for (const [sprite, receiver] of this.receivers) {
      if (!clocks.timeline || this.timeline !== clocks.timeline || !textures.retain(receiver.art)) this.releaseReceiver(sprite)
    }
    const count =
      trips.length && smooth
        ? Math.min(6, Math.max(trips.length > 1 ? 3 : 1, ...trips.map((t) => t.samples.length - 1)))
        : 0
    this.timeline = count ? clocks.timeline : undefined
    this.start = clocks.start
    this.frames = []
    const endKey = 'film' + mx + film.lighting.profile + floorLightKey(film)
    const requested = new Set<string>()
    const load = (key: string, state: Film) => {
      requested.add(key)
      return textures.image(
        key,
        () => {
          if (!this.attempted && smooth) this.startWorker()
          this.builds++
          const raster = smooth && this.raster(state,mx,my,key)
          if (raster) return raster.then(pixels=>{
            if (this.mesh.destroyed) throw new DOMException('Board closed','AbortError')
            return renderLight({...state,visibility:this.visibility},smooth,extended,pixels)
          })
          return renderLight({ ...state, visibility: this.visibility }, smooth, extended)
        },
        true,
      ).ready
    }
    const loading = Promise.all(
      Array.from({ length: count + 1 }, (_, i) => {
        if (i === count) return load(endKey, film)
        if (!i && !clocks.continuing && this.last && !this.last.destroyed && this.lastKey !== endKey) {
          return textures.retain(this.lastKey) ?? load(endKey, film)
        }
        const sample = filmAt(film, trips, (t) => clocks.sample(t, i / count))
        return load('film' + mx + film.lighting.profile + floorLightKey(sample), sample)
      }),
    )
    this.discard(textures, requested)
    const frames = await loading
    if (this.generation !== generation || this.mesh.destroyed) return
    this.frames = frames
    this.last = frames.at(-1)
    this.lastKey = endKey
    this.mesh.visible = true
    this.mesh.position.set(-mx, -my * film.ground.pitch)
    this.mesh.scale.set(film.columns + 2 * mx, (film.rows + 2 * my) * film.ground.pitch)
    this.update()
  }

  update() {
    const progress = this.timeline?.effect?.getComputedTiming().progress ?? 1
    const phase = this.start === 1 ? 1 : Math.max(0, (progress - this.start) / (1 - this.start))
    for (const [sprite, entry] of this.receivers) {
      if (phase >= 1 || sprite.destroyed || sprite.texture !== entry.end) {
        this.releaseReceiver(sprite)
        continue
      }
      const uniforms = entry.shader.resources.mixControl.uniforms
      uniforms.uWeight = entry.start === 1 ? 1 : Math.max(0, (progress - entry.start) / (1 - entry.start))
      uniforms.uOpacity = sprite.alpha
      entry.mesh.visible = sprite.visible
    }
    if (!this.frames.length) return
    const f = phase * (this.frames.length - 1),
      index = Math.floor(f)
    this.shader.resources.uStart = this.frames[index].source
    this.shader.resources.uEnd = this.frames[Math.ceil(f)].source
    this.shader.resources.mixControl.uniforms.uWeight = f - index
    if (phase >= 1) this.timeline = undefined
  }
  destroy() {
    this.clearFigures()
    this.generation++
    this.stopWorker()
    for (const sprite of this.receivers.keys()) this.releaseReceiver(sprite)
    this.visibility.reset()
    this.mesh.destroy()
    this.geometry.destroy()
    this.shader.destroy()
  }
}
