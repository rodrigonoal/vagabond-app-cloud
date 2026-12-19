import { marginX, marginY } from '../sheet/gm-perimeter'
import type { SpriteFrame } from './sprites'
import { floorLightKey, LampVisibility, type Film } from '../sheet/gm-light-film'
import { routeClocks, sampleRoute, type Trip } from './motion'
import type { Textures } from './textures'
import { renderLight } from './lighting'
import type { RasterJob } from './light-film.worker'
import workerUrl from './light-film.worker?worker&url'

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
  private disposed = false
  readonly bounds = { x: 0, y: 0, width: 0, height: 0 }
  private phase = 0
  private frames: SpriteFrame[] = []
  private timeline?: Animation
  private start = 0
  private generation = 0
  private last?: SpriteFrame
  get endpoint() { return this.last?.map.image }
  get projectedFilm() {
    if (!this.frames.length) return
    const f = this.phase * (this.frames.length - 1)
    return { start: this.frames[Math.floor(f)].map, end: this.frames[Math.ceil(f)].map, weight: f % 1 }
  }
  private lastKey = ''
  builds = 0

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

  reset(textures: Textures) {
    this.generation++
    this.discard(textures)
    this.stopWorker()
    this.attempted = false
    this.timeline = undefined
    this.visibility.reset()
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
    const count =
      trips.length && smooth
        ? Math.min(6, Math.max(trips.length > 1 ? 3 : 1, ...trips.map((t) => t.samples.length - 1)))
        : 0
    this.timeline = count ? clocks.timeline : undefined
    this.start = clocks.start
    // Keep the previous lighting under a moving carrier until its new
    // film is ready. A different board resets the field before syncing.
    this.frames = count && this.last && !this.last.disposed && textures.retain(this.lastKey) ? [this.last] : []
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
            if (this.disposed) throw new DOMException('Board closed','AbortError')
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
        if (!i && !clocks.continuing && this.last && !this.last.disposed && this.lastKey !== endKey) {
          return textures.retain(this.lastKey) ?? load(endKey, film)
        }
        const sample = filmAt(film, trips, (t) => clocks.sample(t, i / count))
        return load('film' + mx + film.lighting.profile + floorLightKey(sample), sample)
      }),
    )
    this.discard(textures, requested)
    const frames = await loading
    if (this.generation !== generation || this.disposed) return
    this.frames = frames
    this.last = frames.at(-1)
    this.lastKey = endKey
    this.bounds.x = -mx
    this.bounds.y = -my
    this.bounds.width = film.columns + 2 * mx
    this.bounds.height = film.rows + 2 * my
    this.update()
  }

  update() {
    const progress = this.timeline?.effect?.getComputedTiming().progress ?? 1
    this.phase = this.start === 1 ? 1 : Math.min(1, Math.max(0, (progress - this.start) / (1 - this.start)))
    if (this.phase >= 1) this.timeline = undefined
  }
  destroy() {
    this.generation++
    this.stopWorker()
    this.visibility.reset()
    this.disposed = true
    this.frames = []
    this.last = undefined
  }
}
