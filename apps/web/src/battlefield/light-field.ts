import { marginX, marginY } from '../sheet/gm-perimeter'
import { Mesh, MeshGeometry, Shader, Texture, type Sprite } from 'pixi.js'
import { floorLightKey, LampVisibility, type Film } from '../sheet/gm-light-film'
import { routeClocks, sampleRoute, type Trip } from './motion'
import type { Textures } from './textures'
import { renderLight } from './lighting'
import type { RasterJob } from './light-film.worker'
import workerUrl from './light-film.worker?worker&url'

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

  reset(textures: Textures) {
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
    this.generation++
    this.stopWorker()
    for (const sprite of this.receivers.keys()) this.releaseReceiver(sprite)
    this.visibility.reset()
    this.mesh.destroy()
    this.geometry.destroy()
    this.shader.destroy()
  }
}
