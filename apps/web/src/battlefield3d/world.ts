import * as THREE from 'three'
import { gmCellCenter, gmGridSize } from '@vagabond/domain/gm-grid'
import type { CombatEffect } from '@vagabond/domain/gm-combat-effect'
import { terrainLayers } from '../battlefield/landscape'
import { reliefPlates } from '../battlefield/terrain'
import { lightPlates } from '../battlefield/lighting'
import { structures, furnishings } from '../battlefield/scenery'
import { actorBounds, type BattlefieldScene } from '../battlefield/scene'
import type { Plate } from '../battlefield/plates'
import { Movement, type Trip } from '../battlefield/motion'
import type { Aim } from '../battlefield/tactical'
import { options, type AtmosphereChange } from '../battlefield/view-options'
import { Terrain3D, elevationY } from './terrain3d'
import { Lighting3D } from './lighting3d'
import { Atmosphere3D } from './atmosphere3d'
import type { StudyLineup, StudyOptions } from '../marionette/lineup'
import { Composition3D } from './composition3d'

const impactColors: Record<string, number> = {
  fire: 0xff8d3b, cold: 0x7ae2ff, shock: 0x99e8ff, magic: 0xb078ff, poison: 0x7ce85b, acid: 0xb7ed50,
}

export class World3D {
  private renderer: THREE.WebGLRenderer
  private scene3d = new THREE.Scene()
  private camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 200)
  private terrain = new Terrain3D()
  private lighting = new Lighting3D()
  private atmosphere = new Atmosphere3D()
  private composition: Composition3D
  private study?: StudyLineup
  private studyRequest?: StudyOptions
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
  private revision = 0
  private lastTime = performance.now()
  private elapsed = 0
  private scene?: BattlefieldScene
  private scenery: Plate[] = []
  private reduced = matchMedia('(prefers-reduced-motion: reduce)')

  constructor(canvas: HTMLCanvasElement, failed: (error: unknown) => void) {
    this.canvas = canvas
    this.failed = failed
    this.board = canvas.parentElement!
    this.viewport = canvas.closest<HTMLElement>('.gm-map-scroll,.gm-public-viewport')!
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.renderer.shadowMap.autoUpdate = false
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.08
    this.composition = new Composition3D(this.board, this.invalidate)
    this.scene3d.add(this.terrain.group, this.composition.group, this.lighting.group, this.atmosphere.group)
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
    const detail = (event as CustomEvent<CombatEffect>).detail
    if (!this.scene || !options.flashes || this.reduced.matches || detail.result === 'miss') return
    const target = this.scene.placement.positioned.find(token => detail.targets.includes(token.id))
    if (!target) return
    const point = gmCellCenter(target, this.scene.hex)
    const y = elevationY(this.scene, point.x, point.y)
    const color = impactColors[detail.damageType] ?? 0xffd280
    this.lighting.triggerFlash(point.x, y, point.y, color)
    this.atmosphere.burst(point.x, y + 0.65, point.y, color)
    this.invalidate()
  }

  async start() {
    await this.composition.start()
    const listener = { signal: this.events.signal }
    if (import.meta.env.DEV) {
      const showStudy = async (request?: StudyOptions) => {
        this.studyRequest = request
        if (!request) {
          this.study?.destroy()
          this.study = undefined
          Reflect.deleteProperty(this.canvas,'marionetteProjection')
          this.renderer.shadowMap.needsUpdate = true
        } else {
          const {StudyLineup} = await import('../marionette/lineup')
          if (this.stopped || request !== this.studyRequest) return
          if (!this.study) {
            this.study = new StudyLineup()
            this.scene3d.add(this.study.root)
          }
          this.study.select(request)
        }
        this.invalidate()
      }
      this.board.addEventListener('marionette-study',event=>{
        void showStudy((event as CustomEvent<StudyOptions>).detail)
      },listener)
      const query = new URLSearchParams(location.search)
      const token = Number(query.get('marionette'))
      const cast = query.has('cast')
      if (token>0) void showStudy({token,cast,vest:query.has('vest'),outfit:query.get('outfit')??undefined,action:cast?'sequence':'sword',playing:true})
    }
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
      if (document.hidden) this.composition.effects.cancel()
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
    }, listener)
    this.canvas.addEventListener('webglcontextrestored', () => {
      this.lost = false
      this.renderer.shadowMap.needsUpdate = true
      this.cameraChanged()
    }, listener)
    this.resize.observe(this.viewport)
    this.resize.observe(this.board)
  }

  sync(scene: BattlefieldScene) {
    const previous = this.scene
    const replaced = previous && previous.sceneId !== scene.sceneId
    if (replaced) {
      this.aim = undefined
      this.dragOffset = undefined
      this.composition.effects.reset()
      this.composition.field.reset(this.composition.textures)
      this.composition.wakes.clear()
      this.atmosphere.reset()
      this.movement = new Movement()
    }
    this.scene = scene
    if (!previous || replaced || previous.guides !== scene.guides || previous.lines !== scene.lines || previous.light.ground !== scene.light.ground) {
      this.composition.sync(scene)
      this.canvas.dataset.areas = scene.guides.areas.map(area => area.tool).join(',')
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
    const revision = ++this.revision
    const plates: Plate[] = []
    const paintedFloor = !scene.hex && !scene.background && terrainLayers(scene, plates)
    const floorReady = this.terrain.sync(scene, paintedFloor)
    if (!scene.hex) {
      reliefPlates(scene, plates)
      structures(scene, plates)
      furnishings(scene, plates)
    }
    this.scenery = plates.filter(plate => plate.glow)
    this.syncLighting(scene)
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
      this.composition.bind(scene, plates, illumination?.receivers)
      this.renderer.shadowMap.needsUpdate = true
      actorBounds.set(this.board, boxes)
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
      // The Three board has a single canvas. Allow development comparisons
      // against the neutral source of a token in this projection only.
      const battlefieldPortrait=(id:number)=>boxes.has(id)?actors.art.get(id)?.canvas.toDataURL():undefined
      Object.assign(this.canvas, { battlefieldProfiles, battlefieldPortrait, battlefieldOptics: {
        rearPanels: plates.filter(plate => plate.key.startsWith('wall/') && plate.key.includes('bay') && (plate.h ?? 0) > 1 && (plate.alpha ?? 1) > 0).length,
        sources: optical.emitters.flatMap(({ source, carrier, feet, cells }, index) => organic.has(source) ? [] :
          [{ carrier, feet, cells, point: offsets.get(index), color: source.color }]),
        relief: ground.relief ?? [], conditions: scene.light.field.cells.map(cell => cell.condition),
        casts: illumination?.casts, pass: field.endpoint && Reflect.get(field.endpoint, 'lightPass'), smooth: illumination?.smooth,
        emission: [...emission].filter(([, state]) => state.panes.some(mode => mode === 'warm' || mode === 'magic')).map(([id]) => id),
        masks: plates.filter(plate => plate.art.startsWith('mask/')).map(({ key, art }) => ({ key, art })),
      } })
    }
    this.canvas.dataset.battlefield = 'ready'
    this.canvas.dataset.uploads = String(textures.uploads + this.terrain.textures.uploads)
    this.canvas.dataset.textureBytes = String(textures.bytes + this.terrain.textures.bytes + this.composition.effects.bytes)
    this.board.dispatchEvent(new Event('battlefield-actors'))
    this.invalidate()
  }

  private invalidate = () => {
    if (!this.frame && !this.stopped && !this.lost && !document.hidden) this.frame = requestAnimationFrame(this.draw)
  }

  private draw = () => {
    this.frame = 0
    if (!this.scene || this.lost || this.stopped || this.canvas.dataset.battlefield !== 'ready') return
    try {
      const scene = this.scene
      const now = performance.now()
      const delta = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000))
      this.lastTime = now
      const motion = options.motion && !this.reduced.matches && !this.atmosphere.style(scene)?.paused
      if (motion) this.elapsed += delta
      const view = (this.lastView ??= this.measureView())
      const { width, height, boardWidth, x, y } = view
      if (!width || !height || !boardWidth) return
      const cell = boardWidth / gmGridSize(scene.columns, scene.rows, scene.hex).width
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
      this.camera.position.set(shake.x, distance * pitch, distance * Math.sqrt(1 - pitch ** 2) + shake.y)
      if (pitch === 1) this.camera.up.set(0, 0, -1)
      else this.camera.up.set(0, 1, 0)
      this.camera.lookAt(shake.x, 0, shake.y)
      this.camera.far = distance * 3
      this.camera.left = -x / cell
      this.camera.right = (width - x) / cell
      this.camera.top = y / cell
      this.camera.bottom = -(height - y) / cell
      this.camera.updateProjectionMatrix()
      const offsets = this.movement.sample()
      if (this.dragOffset) {
        const { id, x: dx, y: dy, end } = this.dragOffset
        offsets.set(id, { x: dx, y: dy, row: 0, lip: 0, depth: 0, direction: 0, progress: end ? 1 : 0 })
        if (end) this.dragOffset = undefined
      }
      const atmosphere = this.atmosphere.update(scene, delta, now, cell, this.lighting.flames, this.composition.pieces)
      const effects = this.composition.draw(scene, cell, this.aim, offsets, this.movement.trips)
      this.composition.updateFilm(scene, this.elapsed, this.atmosphere.wetness)
      const wind = ((this.atmosphere.style(scene)?.wind ?? 16) / 100) * 1.4
      const lights = this.lighting.update(this.elapsed, delta, offsets, pitch, motion, this.atmosphere.lightningBoost, wind)
      this.terrain.update(this.elapsed, this.lighting.ambientScalar + this.atmosphere.lightningBoost, lights)
      if (this.composition.shadowsDirty || this.lighting.shadowsDirty) {
        this.renderer.shadowMap.needsUpdate = true
        this.composition.shadowsDirty = false
        this.lighting.shadowsDirty = false
      }
      if (import.meta.env.DEV && this.study) {
        const {report,changed,playing}=this.study.update(this.board,scene,this.camera,this.composition,delta)
        if (changed) this.renderer.shadowMap.needsUpdate=true
        Reflect.set(this.canvas,'marionetteProjection',report)
        if (playing) this.invalidate()
      }
      this.renderer.render(this.scene3d, this.camera)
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
      if (atmosphere || effects || this.movement.moving || this.lighting.hasAnimatedLights(motion) || (motion && this.terrain.hasWater)) this.invalidate()
    } catch (error) {
      this.failed(error)
    }
  }

  destroy() {
    actorBounds.delete(this.board)
    this.stopped = true
    cancelAnimationFrame(this.frame)
    this.events.abort()
    this.resize.disconnect()
    if (import.meta.env.DEV) {
      this.study?.destroy()
      Reflect.deleteProperty(this.canvas,'marionetteProjection')
      Reflect.deleteProperty(this.canvas,'battlefieldPortrait')
    }
    this.composition.destroy()
    this.terrain.destroy()
    this.lighting.destroy()
    this.atmosphere.destroy()
    this.renderer.dispose()
  }
}
