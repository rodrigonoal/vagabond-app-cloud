import { trace } from '../battlefield/trace'
import * as THREE from 'three'
import { gmGridSize } from '@vagabond/domain/gm-grid'
import { landscapeEdge, terrainLayers } from '../battlefield/landscape'
import { reliefPlates } from '../battlefield/terrain'
import { lightPlates } from '../battlefield/lighting'
import { structures, furnishings } from '../battlefield/scenery'
import { actorBounds, doorSprites, type Appearance, type BattlefieldScene } from '../battlefield/scene'
import type { Plate } from '../battlefield/plates'
import { Movement, type Trip } from '../battlefield/motion'
import type { Aim } from '../battlefield/tactical'
import { options, type AtmosphereChange } from '../battlefield/view-options'
import { Terrain3D } from './terrain3d'
import { Lighting3D } from './lighting3d'
import { Atmosphere3D } from './atmosphere3d'
import { Composition3D } from './composition3d'
import { Spells3D } from './spells3d'

export class World3D {
  private renderer: THREE.WebGLRenderer
  private scene3d = new THREE.Scene()
  private camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 200)
  private terrain = new Terrain3D()
  private lighting = new Lighting3D()
  private atmosphere = new Atmosphere3D()
  private composition: Composition3D
  private spells = new Spells3D()
  private movement = new Movement()
  private dragOffset?: { id: number; x: number; y: number; end?: boolean }
  private aim?: Aim
  private board: HTMLElement
  private viewport: HTMLElement
  private canvas: HTMLCanvasElement
  private failed: (error: unknown) => void
  private lastView?: { width: number; height: number; boardWidth: number; x: number; y: number }
  private resize = new ResizeObserver(() => this.cameraChanged())
  private events = new AbortController()
  private frame = 0
  private stopped = false
  private lost = false
  private draws = 0
  private shadowSkip = 0
  private revision = 0
  private lastTime = performance.now()
  private elapsed = 0
  private scene?: BattlefieldScene
  private changes = new Map<number, { from: Appearance; start: number; ready: boolean; swapped: boolean; span: number }>()
  private falling = new Map<number, { look: Appearance; waitForEvent: number }>()
  private entrances = new Map<number, { queued: number; start?: number; span: number; arrival: boolean }>()
  private scenery: Plate[] = []
  private reduced = matchMedia('(prefers-reduced-motion: reduce)')

  private low = false
  private listening = false
  private built = -1
  private lastReport = -Infinity
  private charged = false
  private continuous = false
  private readonly backdropColor = new THREE.Color('rgb(' + landscapeEdge + ')')
  private lastCamPose = ''
  private lastCamProj = ''

  private readonly painted?: (scene: BattlefieldScene) => void

  constructor(canvas: HTMLCanvasElement, failed: (error: unknown) => void, low = false,
    painted?: (scene: BattlefieldScene) => void) {
    this.painted = painted
    this.low = low
    this.canvas = canvas
    this.failed = failed
    this.board = canvas.parentElement!
    this.viewport = canvas.closest<HTMLElement>('.gm-map-scroll,.gm-public-viewport')!
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !low, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, low ? 1 : 2))
    this.renderer.shadowMap.enabled = !low
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.renderer.shadowMap.autoUpdate = false
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.08
    this.composition = new Composition3D(this.board, this.invalidate)
    if (import.meta.env.DEV || import.meta.env.MODE === 'league-test') Reflect.set(canvas, 'battlefieldSample', (id: number) => ({
      actor: this.composition.sampleActor(id), sprite:this.scene?.appearances.get(id)?.sprite, swapped: this.changes.get(id)?.swapped,
      particles: this.spells.particleCount, form: this.scene?.appearances.get(id)?.form,
    }))
    this.scene3d.add(this.terrain.group, this.composition.group, this.lighting.group, this.atmosphere.group)
    this.composition.group.add(this.spells.mesh)
    // Prepare the existing particle programs once, before the first live
    // reveal or spell can stall on shader compilation during contact.
    if (this.board.closest('.gm-presentation') && options.quality !== 'off' && !this.reduced.matches)
      this.renderer.compile(this.spells.mesh, this.camera, this.scene3d)
    this.composition.effects.stateMark = mark => {
      if (!this.scene) return
      const { left, right, top, bottom } = this.camera
      // The ground is projected with positive y down. Leave room for wisps.
      if (mark.kind === 'breath') {
        if (mark.at.x < left - 1 || mark.at.x > right + 1 || mark.at.y < -top - 1 || mark.at.y > -bottom + 1) return
        this.charged = true
      }
      this.spells.mark(this.scene, mark, options.motion && !this.reduced.matches)
    }
    this.composition.effects.spatialSpell = (cast, age) => {
      if (this.scene) this.spells.draw(this.scene, cast, age)
    }
    if (trace) {
      trace.counts.contexts++
      trace.counts.observers++
      trace.stage('mount')
    }
  }

  private measureView() {
    const view = this.viewport.getBoundingClientRect()
    const board = this.board.getBoundingClientRect()
    return {
      width: this.viewport.clientWidth, height: this.viewport.clientHeight, boardWidth: board.width,
      x: board.left - view.left - this.viewport.clientLeft,
      y: board.top - view.top - this.viewport.clientTop,
    }
  }

  private cameraChanged = () => {
    this.lastView = undefined
    this.invalidate()
  }

  private syncLighting(scene: BattlefieldScene) {
    this.lighting.sync(scene, this.scenery, this.atmosphere.style(scene))
    this.renderer.shadowMap.needsUpdate = true
  }

  private impact = (event: Event) => {
    this.composition.effects.handle(event)
  }

  async start() {
    await this.composition.start()
    if (this.stopped) return
    this.listening = true
    if (trace) trace.counts.listeners += 11 // incl. the composition's flank listener
    const listener = { signal: this.events.signal }
    this.board.addEventListener('battlefield-aim', event => {
      this.aim = (event as CustomEvent<Aim | null>).detail ?? undefined
      this.invalidate()
    }, listener)
    this.board.addEventListener('battlefield-drag', event => {
      this.dragOffset = (event as CustomEvent).detail
      this.invalidate()
    }, listener)
    this.board.addEventListener('battlefield-travel', event => {
      const trip = (event as CustomEvent<Trip>).detail
      this.movement.add(trip)
      if (this.scene) this.composition.wakes.add(trip, this.scene, this.composition.pieces)
      this.invalidate()
    }, listener)
    this.board.addEventListener('battlefield-impact', this.impact, listener)
    window.addEventListener('battlefield-atmosphere', event => {
      const change = (event as CustomEvent<AtmosphereChange>).detail
      if (change.preferences && (!change.preferences.motion || change.preferences.quality === 'off')) this.composition.effects.cancel()
      this.atmosphere.change(change)
      if (this.scene && !change.cue) this.syncLighting(this.scene)
      this.invalidate()
    }, listener)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.entrances.clear()
        this.composition.effects.cancel()
        if (this.changes.size && this.scene) {
          this.changes.clear()
          this.sync({...this.scene, appearances:new Map(this.scene.appearances)})
        }
        this.stopFrame()
      }
      this.cameraChanged()
    }, listener)
    this.reduced.addEventListener('change', () => {
      if (this.reduced.matches) this.composition.effects.cancel()
      this.cameraChanged()
    }, listener)
    this.viewport.addEventListener('scroll', this.cameraChanged, listener)
    window.addEventListener('resize', this.cameraChanged, listener)
    this.canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault()
      this.lost = true
      this.stopFrame()
      this.board.dispatchEvent(new Event('battlefield-cancel'))
      this.dragOffset = undefined
      trace?.stage('lost')
      this.canvas.dataset.context = 'lost'
      this.failed(new Error('WebGL context lost'))
    }, listener)
    this.resize.observe(this.viewport)
    this.resize.observe(this.board)
  }

  sync(scene: BattlefieldScene) {
    const previous = this.scene
    const replaced = previous && previous.sceneId !== scene.sceneId
    if (replaced) {
      this.entrances.clear()
      this.changes.clear()
      this.falling.clear()
      this.aim = undefined
      this.dragOffset = undefined
      this.composition.effects.reset()
      this.composition.field.reset(this.composition.textures)
      this.composition.wakes.clear()
      this.composition.resetAtlas()
      this.atmosphere.reset()
      this.movement = new Movement()
    }
    if (previous && previous.appearances !== scene.appearances) {
      for (const id of this.entrances.keys()) {
        const look = scene.appearances.get(id)
        if (!look?.sprite || look.remains || look.noTransition || look.health === 0) this.entrances.delete(id)
      }
      for (const id of this.changes.keys()) {
        const look = scene.appearances.get(id)
        if (!look?.sprite || look.remains || look.noTransition || look.health === 0) this.changes.delete(id)
      }
      for (const id of this.falling.keys()) if (!scene.appearances.get(id)?.remains) this.falling.delete(id)
      if (options.motion && !this.reduced.matches && options.quality !== 'off' && !document.hidden) {
        for (const [id, look] of scene.appearances) {
          if (replaced && look.entering !== 'arrival') continue
          const prior = replaced ? undefined : previous.appearances.get(id)
          if (!prior && look.entering && this.entrances.size < 12) {
            const token = scene.placement.positioned.find(t => t.id === id)
            const span = Math.min(2, token?.width ?? 1, token?.height ?? 1)
            this.entrances.set(id, { queued: performance.now(), span, arrival: look.entering === 'arrival' })
          }
          if (prior?.sprite && look.sprite && look.health !== 0 && !look.noTransition && !prior.noTransition && prior.form !== look.form) {
            const pending = this.changes.get(id)
            const from = pending && !pending.swapped ? pending.from : prior
            const box = actorBounds.get(this.board)?.get(id)
            const span = Math.max(1, box?.ink?.width ?? box?.width ?? 0, box?.ink?.height ?? box?.height ?? 0)
            const change = { from, start: performance.now(), ready: false, swapped: false, span }
            this.changes.set(id, change)
            void this.composition.actors.prepare(look, scene.light.surfaces.get(id)).then(() => { change.ready = true })
          }
          if (look.remains && prior?.sprite && !prior.remains) this.falling.set(id, { look: prior, waitForEvent: performance.now() + 120 })
        }
      }
    }
    this.scene = scene
    if (!previous || replaced || previous.guides !== scene.guides || previous.lines !== scene.lines || previous.light.ground !== scene.light.ground) {
      this.composition.sync(scene)
      this.canvas.dataset.cast = scene.guides.cast?.area?.tool ?? (scene.guides.cast?.marks.length ? 'ring' : '')
      this.canvas.dataset.recipients = String(scene.guides.cast?.marks.length ?? 0)
      this.canvas.dataset.areas = scene.guides.areas.map(area => area.tool).join(',')
      this.canvas.dataset.surfaces = scene.guides.surfaces?.map(zone => zone.kind).join(' ') ?? ''
      this.canvas.dataset.reach = String(scene.guides.movement?.length ?? 0)
      this.canvas.dataset.targets = String(scene.guides.targets?.length ?? 0)
      if (import.meta.env.DEV || import.meta.env.MODE === 'league-test') Object.assign(this.canvas, { battlefieldGuides: scene.guides })
    }
    this.canvas.dataset.ambient = scene.lighting?.ambient ?? 'lit'
    this.canvas.dataset.sources = String(scene.light.lights.length)
    this.canvas.dataset.engine = 'three3d'
    this.invalidate()
    if (previous && !replaced && previous.appearances === scene.appearances && previous.placement === scene.placement &&
      previous.light === scene.light && previous.surroundings === scene.surroundings && previous.exterior === scene.exterior &&
      previous.lighting === scene.lighting && previous.surface === scene.surface && previous.background === scene.background &&
      previous.pitch === scene.pitch && previous.hex === scene.hex && previous.columns === scene.columns && previous.rows === scene.rows) {
      if (previous.atmosphere !== scene.atmosphere) this.syncLighting(scene)
      return
    }
    this.lastView = undefined
    if (trace) trace.counts.builds++
    const revision = ++this.revision
    const plates: Plate[] = []
    // Continue the perimeter gradient behind weather at very low zoom.
    this.scene3d.background = scene.surroundings ? this.backdropColor : null
    const paintedFloor = !scene.hex && !scene.background && terrainLayers(scene, plates)
    const stairs = scene.hex ? [] : reliefPlates(scene, plates)
    if (!scene.hex) {
      structures(scene, plates)
      furnishings(scene, plates, stairs)
    }
    const floorReady = this.terrain.sync(scene, paintedFloor, stairs)
    this.scenery = plates.filter(plate => plate.glow || /^prop\d+$/.test(plate.key))
    this.syncLighting(scene)
    if (this.falling.size || this.changes.size) {
      const appearances = new Map(scene.appearances)
      for (const [id, change] of this.changes) if (!change.swapped) {
        const look = appearances.get(id)!
        appearances.set(id, { ...look, sprite: change.from.sprite, rage: false, hexCaster: false, breathReady: false })
      }
      for (const [id, pending] of this.falling) appearances.set(id, { ...pending.look, health: 0 })
      scene = { ...scene, appearances }
    }
    void this.build(scene, plates, revision, floorReady).catch(error => {
      if (!this.stopped && revision === this.revision) this.failed(error)
    })
  }

  private async build(scene: BattlefieldScene, plates: Plate[], revision: number, floorReady: Promise<void>) {
    const { actors, pieces, textures, field } = this.composition
    const illumination = lightPlates(scene, plates)
    if (scene.pitch < 1 && illumination?.film.windows) {
      illumination.film.windows = illumination.film.windows.map(pane => ({ ...pane, shafts: true }))
    }
    // Movement already uses destination-relative coordinates. Bind the new
    // actor anchors without blocking them on a delayed light worker.
    const arrange = async () => {
      const boxes = await actors.arrange(scene, plates)
      if (!boxes || this.stopped || revision !== this.revision) return
      await Promise.all([floorReady, pieces.reconcile(plates, textures)])
      if (this.stopped || revision !== this.revision) return
      this.composition.bind(scene, plates, illumination?.receivers, this.lighting.shadowFixtures)
      this.renderer.shadowMap.needsUpdate = true
      actorBounds.set(this.board, boxes)
      const doors = []
      for (const { key, receiver } of plates) {
        if (receiver === undefined || !key.startsWith('wall/')) continue
        const piece = scene.placement.masonry.pieces.get(receiver)
        const sprite = piece && piece.type !== 'wall' && pieces.spriteFor(key)
        if (sprite) doors.push({ id: receiver, sprite })
      }
      doorSprites.set(this.board, doors)
      this.invalidate()
      return boxes
    }
    const [boxes] = await Promise.all([arrange(), field.sync(illumination, this.movement.trips, textures)])
    if (!boxes || this.stopped || revision !== this.revision) return
    this.canvas.dataset.actorIds = [...boxes.keys()].sort((first, second) => first - second).join(',')
    this.canvas.dataset.doors = [...scene.placement.masonry.pieces].filter(([, piece]) => piece.type !== 'wall')
      .map(([id, piece]) => `${id}=${piece.type}`).join(',')
    this.canvas.dataset.apertures = String(plates.filter(plate => plate.art.startsWith('opening/')).length)
    this.canvas.dataset.films = String(field.builds)
    if (import.meta.env.DEV) {
      const { ground, optical, organic, emission, offsets } = scene.light
      const battlefieldProfiles = new Map<number, string>()
      for (const id of boxes.keys()) {
        const sprite = scene.appearances.get(id)?.sprite
        if (sprite && 'id' in sprite) battlefieldProfiles.set(id, sprite.id)
      }
      Object.assign(this.canvas, { battlefieldProfiles, battlefieldOptics: {
        rearPanels: plates.filter(plate => plate.key.startsWith('wall/') && plate.key.includes('bay') && (plate.h ?? 0) > 1 && (plate.alpha ?? 1) > 0).length,
        sources: optical.emitters.flatMap(({ source, carrier, feet, cells }, index) => organic.has(source) ? [] :
          [{ carrier, feet, cells, point: offsets.get(index), color: source.color }]),
        relief: ground.relief ?? [], conditions: scene.light.field.cells.map(cell => cell.condition),
        casts: illumination?.casts, pass: field.endpoint && Reflect.get(field.endpoint, 'lightPass'), smooth: illumination?.smooth,
        emission: [...emission].filter(([, state]) => state.panes.some(mode => mode === 'warm' || mode === 'magic')).map(([id]) => id),
        masks: plates.filter(plate => plate.art.startsWith('mask/')).map(({ key, art }) => ({ key, art })),
      } })
    }
    this.built = revision
    this.canvas.dataset.battlefield = 'ready'
    this.canvas.dataset.uploads = String(textures.uploads + this.terrain.textures.uploads)
    this.canvas.dataset.textureBytes = String(textures.bytes + this.terrain.textures.bytes)
    this.board.dispatchEvent(new Event('battlefield-actors'))
    this.invalidate()
  }

  // Static boards also need occasional proof of a real, current frame.
  checkFrame() {
    if (performance.now() - this.lastReport >= 850) this.invalidate()
  }

  private stopFrame() {
    this.continuous = false
    if (!this.frame) return
    cancelAnimationFrame(this.frame)
    this.frame = 0
    if (trace) trace.counts.scheduled--
  }

  private invalidate = () => {
    if (!this.frame && !this.stopped && !this.lost && !document.hidden) {
      this.frame = requestAnimationFrame(this.draw)
      if (trace) trace.counts.scheduled++
    }
  }

  private draw = () => {
    this.frame = 0
    if (trace) trace.counts.scheduled--
    if (!this.scene || this.lost || this.stopped || this.canvas.dataset.battlefield !== 'ready') return
    try {
      const scene = this.scene
      const now = performance.now()
      if (this.falling.size) {
        const count = this.falling.size
        for (const [id, pending] of this.falling) {
          const until = this.composition.effects.contactTime(id) ?? pending.waitForEvent
          if (now >= until || !options.motion || this.reduced.matches || options.quality === 'off') this.falling.delete(id)
        }
        if (this.falling.size !== count) this.sync({ ...scene, appearances: new Map(scene.appearances) })
        if (this.falling.size) this.invalidate()
      }
      if (this.changes.size) {
        let refresh = false
        for (const [id, change] of this.changes) {
          const age = now - change.start
          const skip = !options.motion || this.reduced.matches || options.quality === 'off'
          if (!change.swapped && (skip || age >= 360 && (change.ready || age >= 1000))) {
            change.swapped = refresh = true
            change.start = age >= 840 ? change.start : now - 360
          }
          if (skip || now - change.start >= 840) this.changes.delete(id)
        }
        if (refresh) this.sync({ ...scene, appearances: new Map(scene.appearances) })
        if (this.changes.size) this.invalidate()
      }
      const delta = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000))
      this.lastTime = now
      const motion = options.motion && !this.reduced.matches && !this.atmosphere.style(scene)?.paused
      if (motion) this.elapsed += delta
      const view = (this.lastView ??= this.measureView())
      const { width, height, boardWidth, x, y } = view
      if (!width || !height || !boardWidth) return
      const cell = boardWidth / gmGridSize(scene.columns, scene.rows, scene.hex).width
      const dpr = Math.min(devicePixelRatio, this.low ? 1 : 2)
      if (this.renderer.getPixelRatio() !== dpr) this.renderer.setPixelRatio(dpr)
      const style = this.canvas.style
      if (style.width !== `${width}px` || style.height !== `${height}px`) this.renderer.setSize(width, height)
      const left = Math.min(0, -x) + 'px'
      const top = Math.min(0, -y) + 'px'
      if (style.left !== left) style.left = left
      if (style.top !== top) style.top = top
      const offset = Math.max(0, -x) + 'px ' + Math.max(0, -y) + 'px'
      if (style.translate !== offset) style.translate = offset
      const { pitch } = scene
      const shake = this.atmosphere.shakeOffset
      const distance = Math.max(60, scene.rows + 20)
      const camPose = `${shake.x},${shake.y},${distance},${pitch}`
      if (camPose !== this.lastCamPose) {
        this.lastCamPose = camPose
        this.camera.position.set(shake.x, distance * pitch, distance * Math.sqrt(1 - pitch ** 2) + shake.y)
        if (pitch === 1) this.camera.up.set(0, 0, -1)
        else this.camera.up.set(0, 1, 0)
        this.camera.lookAt(shake.x, 0, shake.y)
      }
      const leftBound = -x / cell
      const rightBound = (width - x) / cell
      const topBound = y / cell
      const bottomBound = -(height - y) / cell
      const farBound = distance * 3
      const camProj = `${leftBound},${rightBound},${topBound},${bottomBound},${farBound}`
      if (camProj !== this.lastCamProj) {
        this.lastCamProj = camProj
        this.camera.far = farBound
        this.camera.left = leftBound
        this.camera.right = rightBound
        this.camera.top = topBound
        this.camera.bottom = bottomBound
        this.camera.updateProjectionMatrix()
      }
      const offsets = this.movement.sample()
      if (this.dragOffset) {
        const { id, x: dx, y: dy, end } = this.dragOffset
        offsets.set(id, { x: dx, y: dy, row: 0, lip: 0, depth: 0, direction: 0, progress: end ? 1 : 0 })
        if (end) this.dragOffset = undefined
      }
      const atmosphere = this.atmosphere.update(scene, delta, now, cell, this.lighting.flames, this.composition.pieces, this.camera)
      this.charged = false
      this.spells.begin()
      const effects = this.composition.draw(scene, cell, this.aim, offsets, this.movement.trips)
      for (const [id, entrance] of this.entrances) {
        const sprite = this.composition.pieces.actor(id)
        // A new room can take longer to upload than the entire puff. Its
        // clock starts on the first frame showing the new actor.
        if (entrance.arrival && !entrance.start && this.built !== this.revision) continue
        if (!motion || document.hidden || options.quality === 'off' ||
          (entrance.arrival && !entrance.start ? !sprite?.visible : now - (entrance.start ?? entrance.queued) >= 460)) {
          this.entrances.delete(id)
          continue
        }
        if (!sprite?.visible) continue
        if (!entrance.arrival) entrance.start ??= now
        this.spells.reveal(scene, sprite.x, sprite.y, entrance.span, (now - (entrance.start ?? now)) / 460)
        this.invalidate()
      }
      for (const [id, change] of this.changes) {
        const sprite = this.composition.pieces.actor(id)
        if (!sprite?.visible) continue
        change.span = Math.max(change.span, sprite.height * .83)
        const age = Math.min(change.swapped ? 840 : 360, now - change.start)
        this.spells.transformCloud(scene, sprite.x, sprite.y, change.span, age / 840)
      }
      if (import.meta.env.DEV || import.meta.env.MODE === 'league-test') {
        const climate = this.atmosphere.style(scene)?.climate ?? 'none'
        const precipitation = String(this.atmosphere.precipitation)
        if (this.canvas.dataset.climate !== climate) this.canvas.dataset.climate = climate
        if (this.canvas.dataset.precipitation !== precipitation) this.canvas.dataset.precipitation = precipitation
      }
      this.composition.updateFilm(scene, this.elapsed, this.atmosphere.wetness)
      const wind = ((this.atmosphere.style(scene)?.wind ?? 16) / 100) * 1.4
      const lights = this.lighting.update(this.elapsed, delta, offsets, pitch, motion, this.atmosphere.lightningBoost, wind)
      this.spells.finish(this.lighting.flashLight)
      if (import.meta.env.DEV || import.meta.env.MODE === 'league-test') {
        const reveals = [...this.entrances].filter(([, entry]) => entry.start !== undefined || this.built === this.revision)
        if (reveals.length) this.canvas.dataset.reveals = reveals.map(([id]) => id).join(',')
        else if (this.canvas.dataset.reveals) delete this.canvas.dataset.reveals
        const count = this.spells.strokeCount
        if (count) this.canvas.dataset.spellInstances = String(count)
        else if (this.canvas.dataset.spellInstances) delete this.canvas.dataset.spellInstances
      }
      this.terrain.update(this.elapsed, this.lighting.ambientScalar + this.atmosphere.lightningBoost, lights)
      if (this.composition.shadowsDirty || this.lighting.shadowsDirty) {
        if (!offsets.size && !effects) {
          this.renderer.shadowMap.needsUpdate = true
          this.composition.shadowsDirty = false
          this.lighting.shadowsDirty = false
          this.shadowSkip = 0
        } else if (++this.shadowSkip >= 2) {
          this.renderer.shadowMap.needsUpdate = true
          this.composition.shadowsDirty = false
          this.lighting.shadowsDirty = false
          this.shadowSkip = 0
        }
      }
      this.renderer.render(this.scene3d, this.camera)
      trace?.frame(performance.now(), this.continuous, () => {
        const { memory, programs, render } = this.renderer.info
        let objects = 0
        this.scene3d.traverse(() => objects++)
        return { ...memory, objects, materials:this.composition.materials, particles:this.spells.particleCount, programs: programs?.length ?? 0, calls: render.calls, targets: this.lighting.shadowTargets,
          uploads: this.composition.textures.uploads + this.terrain.textures.uploads }
      })
      if (import.meta.env.DEV || import.meta.env.MODE === 'league-test') {
        Reflect.set(this.canvas, 'battlefieldAim', this.aim)
        if (import.meta.env.DEV) {
          const lamps = this.lighting.carriedOffsets()
          Reflect.set(this.canvas, 'battlefieldLamps', lamps)
          Reflect.set(this.canvas, 'battlefieldCarriers', new Map(
            [...lamps.keys()].map(id => [id, this.composition.pieces.actor(id)?.x]),
          ))
        }
      }
      if (effects) this.canvas.dataset.effects = 'true'
      else if (this.canvas.dataset.effects) delete this.canvas.dataset.effects
      if (this.movement.moving) this.canvas.dataset.moving = [...offsets.keys()].join(',')
      else if (this.canvas.dataset.moving) delete this.canvas.dataset.moving
      this.canvas.dataset.draws = String(++this.draws)
      if (this.built === this.revision && scene === this.scene && !this.renderer.getContext().isContextLost()) {
        this.lastReport = now
        this.painted?.(scene)
        // The first render of a new room can block on GPU uploads and shader
        // compilation. Only count time with a frame available to the player.
        for (const entrance of this.entrances.values()) {
          if (entrance.arrival) entrance.start ??= performance.now()
        }
      }
      this.continuous = atmosphere || effects || this.movement.moving || this.lighting.hasAnimatedLights(motion) || (motion && (this.terrain.hasWater || this.charged && options.quality !== 'off'))
      if (this.continuous) this.invalidate()
    } catch (error) {
      this.failed(error)
    }
  }

  destroy() {
    this.entrances.clear()
    if (this.stopped) return
    actorBounds.delete(this.board)
    doorSprites.delete(this.board)
    this.stopped = true
    if (import.meta.env.DEV || import.meta.env.MODE === 'league-test') Reflect.deleteProperty(this.canvas, 'battlefieldSample')
    this.changes.clear()
    this.stopFrame()
    if (trace) {
      trace.counts.contexts--
      trace.counts.observers--
      if (this.listening) trace.counts.listeners -= 11
      trace.stage('unmount')
    }
    this.events.abort()
    this.resize.disconnect()
    this.spells.destroy()
    this.composition.destroy()
    this.terrain.destroy()
    this.lighting.destroy()
    this.atmosphere.destroy()
    this.renderer.dispose()
    if (!this.lost) this.renderer.forceContextLoss()
  }
}
