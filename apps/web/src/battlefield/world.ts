import { gmGridSize } from '@vagabond/domain/gm-grid'
import { Tactical, hexCell, type Aim } from './tactical'
import { Wakes } from './immersion'
import { Effects } from './effects'
import { AtmosphereLayer } from './atmosphere'
import type { AtmosphereChange } from './view-options'
import { LightField } from './light-field'
import { Movement, type Trip } from './motion'
import { tempo } from '../sheet/gm-living'
import { Actors } from './actors'
import { actorBounds } from './scene'
import { Plates, type Plate } from './plates'
import { terrainLayers } from './landscape'
import { reliefPlates } from './terrain'
import { structures, furnishings } from './scenery'
import { lightPlates } from './lighting'
import { Container, Graphics, TilingSprite, WebGLRenderer } from 'pixi.js'
import { washes } from '../sheet/gm-environment'
import { Textures } from './textures'
import type { BattlefieldScene } from './scene'

export class World {
  private renderer = new WebGLRenderer()
  private root = new Container({ isRenderGroup: true })
  private ground = new Container()
  private field = new LightField()
  private effects: Effects
  private atmosphere = new AtmosphereLayer()
  private reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private visibility = () => {
    if (document.hidden || this.reduced.matches) this.effects.cancel()
    this.cameraChanged()
  }
  private adjust = (event: Event) => {
    const change = (event as CustomEvent<AtmosphereChange>).detail
    if (change.preferences && (!change.preferences.motion || change.preferences.quality === 'off')) this.effects.cancel()
    this.atmosphere.change(change)
    this.invalidate()
  }
  private wakes = new Wakes()
  private movement = new Movement()
  private dragOffset?: { id: number; x: number; y: number; end?: boolean }
  private drag = (event: Event) => {
    this.dragOffset = (event as CustomEvent).detail
    this.invalidate()
  }
  private travel = (event: Event) => {
    const trip = (event as CustomEvent<Trip>).detail
    this.movement.add(trip)
    if (this.scene) this.wakes.add(trip, this.scene, this.pieces)
    this.invalidate()
  }
  private actors = new Actors()
  private pieces = new Plates()
  private revision = 0
  private tactical = new Tactical()
  private aim?: Aim
  private aimAt = (event:Event) => {
    this.aim = (event as CustomEvent<Aim | null>).detail ?? undefined
    this.invalidate()
  }
  private hover = ''
  private focus = () => {
    const hover = Array.from(
      this.board.querySelectorAll<HTMLElement>('[data-threatening]'),
      (m) => m.dataset.token,
    ).join(',')
    if (this.hover === hover) return
    this.hover = hover
    this.invalidate()
  }
  private guideKey = ''
  private grid = new Graphics()
  private textures = new Textures()
  private board: HTMLElement
  private viewport: HTMLElement
  private lastView?: { width: number; height: number; boardWidth: number; x: number; y: number }
  private cameraChanged = () => {
    this.lastView = undefined
    this.invalidate()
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
  private resize = new ResizeObserver(() => {
    // Scroll-follow and a resize can arrive during the same frame. The
    // earlier draw already sampled the final DOM geometry in that case.
    const last = this.lastView
    const next = this.lastView = this.measureView()
    if (last && last.width === next.width && last.height === next.height && last.boardWidth === next.boardWidth &&
      last.x === next.x && last.y === next.y) return
    // ResizeObserver runs before paint. Waiting another frame here exposes
    // a strip of the board while the player follows a GM zoom.
    cancelAnimationFrame(this.frame)
    this.draw()
  })
  private frame = 0
  private stopped = false
  private scene?: BattlefieldScene
  private floorKey = ''
  private gridKey = ''
  private draws = 0
  private lastTextureBytes = -1
  private lastRootX = NaN
  private lastRootY = NaN
  private lastRootCell = NaN
  private lost = false
  private canvas: HTMLCanvasElement
  private failed: (error: unknown) => void

  constructor(canvas: HTMLCanvasElement, failed: (error: unknown) => void) {
    this.canvas = canvas
    this.failed = failed
    this.board = canvas.parentElement!
    this.viewport = canvas.closest<HTMLElement>('.gm-map-scroll,.gm-public-viewport')!
    this.effects = new Effects(this.board, this.pieces, this.actors, this.invalidate)
    this.root.addChild(this.ground, this.pieces)
    this.grid.zIndex = -3
    this.pieces.addChild(this.grid, this.tactical.ghost, this.tactical.floor, this.tactical.over, this.tactical.preview)
    this.pieces.addChild(this.field.mesh)
    this.atmosphere.zIndex = 980
    this.pieces.addChild(this.atmosphere)
  }

  async start() {
    await this.renderer.init({
      canvas: this.canvas,
      backgroundAlpha: 0,
      autoDensity: true,
      eventMode: 'none',
      eventFeatures: { move: false, globalMove: false, click: false, wheel: false },
      antialias: false,
      resolution: Math.min(devicePixelRatio, 2),
      width: 1,
      height: 1,
    })
    this.board.addEventListener('battlefield-flank', this.focus)
    this.board.addEventListener('battlefield-aim', this.aimAt)
    this.focus()
    this.board.addEventListener('battlefield-impact', this.effects.handle)
    window.addEventListener('battlefield-atmosphere',this.adjust)
    document.addEventListener('visibilitychange',this.visibility)
    this.reduced.addEventListener('change',this.visibility)
    this.board.addEventListener('battlefield-drag', this.drag)
    this.board.addEventListener('battlefield-travel', this.travel)
    this.viewport.addEventListener('scroll', this.cameraChanged)
    window.addEventListener('resize', this.cameraChanged)
    this.canvas.addEventListener('webglcontextlost', this.loss)
    this.canvas.addEventListener('webglcontextrestored', this.restore)
    this.resize.observe(this.viewport)
    this.resize.observe(this.board)
  }

  private loss = (e: Event) => {
    e.preventDefault()
    this.lost = true
  }
  private restore = () => {
    this.lost = false
    this.invalidate()
  }

  sync(scene: BattlefieldScene) {
    this.lastView = undefined
    const previous = this.scene
    const replaced = previous && previous.sceneId !== scene.sceneId
    if (replaced) {
      this.effects.reset()
      this.aim = undefined
      this.field.reset(this.textures)
      this.wakes.clear()
      this.atmosphere.reset()
      this.movement = new Movement()
      this.invalidate()
    }
    this.scene = scene
    if (previous?.weather !== scene.weather || previous?.atmosphere !== scene.atmosphere) this.invalidate()
    if (!previous || replaced || previous.guides !== scene.guides || previous.hex !== scene.hex || previous.pitch !== scene.pitch) {
      const guideKey = JSON.stringify([scene.hex, scene.pitch, scene.guides])
      if (this.guideKey !== guideKey) {
        this.guideKey = guideKey
        this.tactical.placement(scene.guides, scene.light.ground, this.textures, this.invalidate)
        this.canvas.dataset.areas = scene.guides.areas.map((a) => a.tool).join(',')
        this.canvas.dataset.reach = String(scene.guides.movement?.length ?? 0)
        this.canvas.dataset.targets = String(scene.guides.targets?.length ?? 0)
        this.invalidate()
      }
    }
    if (
      previous && !replaced &&
      previous.appearances === scene.appearances &&
      previous.placement === scene.placement &&
      previous.light === scene.light &&
      previous.surroundings === scene.surroundings &&
      previous.exterior === scene.exterior &&
      previous.lighting === scene.lighting &&
      previous.surface === scene.surface &&
      previous.background === scene.background &&
      previous.pitch === scene.pitch &&
      previous.hex === scene.hex &&
      previous.columns === scene.columns &&
      previous.rows === scene.rows
    ) {
      if (
        previous.lines?.opacity !== scene.lines?.opacity ||
        previous.lines?.color !== scene.lines?.color ||
        !!previous.lines !== !!scene.lines
      )
        this.invalidate()
      return
    }
    const key = [scene.surface, scene.columns, scene.rows, scene.pitch, scene.hex].join('/')
    const rev = ++this.revision
    const base = scene.surface ? this.textures.image(scene.surface).ready : undefined
    const pending = key !== this.floorKey ? this.floor(scene, key, base) : undefined
    this.floorKey = key
    if (scene.guides.prop) this.textures.retain(scene.guides.prop)
    const plates: Plate[] = []
    const image = scene.background
    if (image) {
      const scale = image.scale / 100
      plates.push({
        key: 'background',
        art: image.src,
        x: image.x,
        y: image.y * scene.pitch,
        w: image.width * scale,
        h: image.height * scale * scene.pitch,
        z: -12,
        ay: 0,
        smooth: true,
      })
    }
    this.ground.visible = !image && (scene.hex || !terrainLayers(scene, plates))
    if (!scene.hex) {
      reliefPlates(scene, plates)
      structures(scene, plates)
      furnishings(scene, plates)
    }
    const illumination = lightPlates(scene, plates)
    const lights = Promise.resolve().then(() => {
      if (!this.stopped && rev === this.revision) return this.field.sync(illumination, this.movement.trips, this.textures)
    })
    const placed = Promise.all([pending, this.actors.arrange(scene, plates)])
      .then(async ([, boxes]) => {
        if (!boxes || this.stopped || rev !== this.revision) return
        await this.pieces.reconcile(plates, this.textures, this.field)
        if (this.stopped || rev !== this.revision) return
        this.field.bindFigures(scene,this.pieces,illumination?.receivers)
        this.effects.sync(scene)
        this.actors.syncIdle(this.board, scene, this.pieces, this.invalidate)
        actorBounds.set(this.board, boxes)
        this.canvas.dataset.actorIds = [...boxes.keys()].sort((a, b) => a - b).join(',')
        if (import.meta.env.DEV || import.meta.env.MODE === 'league-test') {
          const battlefieldProfiles = new Map<number, string>()
          for (const id of boxes.keys()) {
            const sprite = scene.appearances.get(id)?.sprite
            if (sprite && 'id' in sprite) battlefieldProfiles.set(id, sprite.id)
          }
          Object.assign(this.canvas, { battlefieldProfiles })
        }
        this.board.dispatchEvent(new Event('battlefield-actors'))
        this.invalidate()
        return true
      })
    void Promise.all([placed, lights])
      .then(([ready]) => {
        if (!ready || this.stopped || rev !== this.revision) return
        this.textures.sweep()
        this.canvas.dataset.battlefield = 'ready'
        this.canvas.dataset.ambient = scene.lighting?.ambient ?? 'lit'
        if (import.meta.env.DEV) {
          const {ground, optical, organic, emission, offsets, field}=scene.light
          Object.assign(this.canvas,{battlefieldOptics:{
            rearPanels:plates.filter(plate=>plate.key.startsWith('wall/') && plate.key.includes('bay') &&
              (plate.h??0)>1 && (plate.alpha??1)>0).length,
            receiverImages:()=>Promise.all(plates.flatMap(plate=>{
              if (plate.receiver===undefined || !plate.art.includes('/receiver/')) return []
              const texture=this.textures.retain(plate.art)
              if (!texture) return []
              return [texture.then(({source})=>({id:plate.receiver,art:plate.art.split('/receiver/')[0],
                image:source.resource,flip:!!plate.flip,x:plate.x,y:plate.y,width:plate.w,height:plate.h}))]
            })),
            sources:optical.emitters.flatMap(({source,carrier,feet,cells},index)=>organic.has(source) ? [] :
              [{carrier,feet,cells,point:offsets.get(index),color:source.color}]),
            relief:ground.relief ?? [], conditions:field.cells.map(cell=>cell.condition),
            casts:illumination?.casts, pass:this.field.endpoint && Reflect.get(this.field.endpoint,'lightPass'), smooth:illumination?.smooth,
            emission:[...emission].filter(([,state])=>state.panes.some(mode=>mode==='warm'||mode==='magic')).map(([id])=>id),
            masks:plates.filter(plate=>plate.art.startsWith('mask/')).map(({key,art})=>({key,art})),
          }})
        }
        this.canvas.dataset.films = String(this.field.builds)
        this.canvas.dataset.sources = String(scene.light.lights.length)
        this.canvas.dataset.doors = [...scene.placement.masonry.pieces]
          .filter(([, p]) => p.type !== 'wall')
          .map(([id, p]) => id + '=' + p.type)
          .join(',')
        this.canvas.dataset.uploads = String(this.textures.uploads)
        this.canvas.dataset.apertures = String(plates.filter((p) => p.art.startsWith('opening/')).length)
        this.invalidate()
      })
      .catch((error) => {
        if (!this.stopped && rev === this.revision) this.failed(error)
      })
  }

  private async floor(
    { surface, columns, rows, pitch, hex }: BattlefieldScene,
    key: string,
    base?: Promise<import('pixi.js').Texture>,
  ) {
    const texture = await base
    if (this.stopped || key !== this.floorKey) return
    this.ground.removeChildren().forEach((child) => child.destroy())
    if (texture && surface) {
      const size = gmGridSize(columns, rows, hex)
      const tiles = new TilingSprite({ texture, width: size.width, height: size.height * pitch })
      tiles.tileScale.set(
        (surface === 'wood' ? 7.5 : 4) / texture.width,
        ((surface === 'wood' ? 5.5 : 4) * pitch) / texture.height,
      )
      this.ground.addChild(tiles)
      this.ground.addChild(new Graphics().rect(0, 0, tiles.width, tiles.height).fill(washes[surface]))
    }
    this.invalidate()
  }

  private lines({ columns, rows, pitch, lines, hex }: BattlefieldScene, cell: number) {
    // A native GL line is one device pixel at every scale. High DPR
    // displays need a full CSS pixel, so use a stroked path there.
    const pixelLine = this.renderer.resolution === 1
    const key = [columns, rows, pitch, hex, lines?.color, lines?.opacity, !!lines, pixelLine ? 0 : cell].join('/')
    if (key === this.gridKey) return
    this.gridKey = key
    this.grid.clear()
    if (!lines) return
    if (hex) {
      for (let row = 0; row < rows; row++)
        for (let col = 0; col < columns; col++) hexCell(this.grid, { x: col, y: row }, pitch)
    } else {
      for (let i = 0; i < columns; i++) this.grid.moveTo(i, 0).lineTo(i, rows * pitch)
      for (let i = 0; i < rows; i++) this.grid.moveTo(0, i * pitch).lineTo(columns, i * pitch)
    }
    this.grid.stroke({ color: lines.color ?? '#1d203b', alpha: lines.opacity ?? 0.14, pixelLine, width: 1 / cell })
  }

  // The accessible scroll region supplies camera bounds and native touch
  // gestures. Only the visible area needs a framebuffer, even at 250%.
  private invalidate = () => {
    if (this.frame || this.stopped || this.lost || document.hidden) return
    this.frame = requestAnimationFrame(this.draw)
  }
  private draw = () => {
    this.frame = 0
    if (!this.scene || this.lost || this.stopped) return
    try {
      const { width, height, boardWidth, x, y } = this.lastView ??= this.measureView()
      if (!width || !height || !boardWidth) return
      const cell = boardWidth / gmGridSize(this.scene.columns, this.scene.rows, this.scene.hex).width
      if (this.renderer.screen.width !== width || this.renderer.screen.height !== height)
        this.renderer.resize(width, height)
      // Counter the scroll without invalidating the board's box layout.
      // A transform can extend overflow but cannot shrink the original
      // bounds. Keep a centered board's unused margin outside the scroller.
      const left = Math.min(0, -x) + 'px'
      const top = Math.min(0, -y) + 'px'
      if (this.canvas.style.left !== left) this.canvas.style.left = left
      if (this.canvas.style.top !== top) this.canvas.style.top = top
      const offset = Math.max(0, -x) + 'px ' + Math.max(0, -y) + 'px'
      if (this.canvas.style.translate !== offset) this.canvas.style.translate = offset
      if (this.lastRootX !== x || this.lastRootY !== y) {
        this.lastRootX = x
        this.lastRootY = y
        this.root.position.set(x, y)
      }
      if (this.lastRootCell !== cell) {
        this.lastRootCell = cell
        this.root.scale.set(cell)
      }
      this.lines(this.scene, cell)
      const offsets = this.movement.sample()
      if (this.dragOffset) {
        const { id, x, y, end } = this.dragOffset
        offsets.set(id, { x, y, row: 0, lip: 0, depth: 0, direction: 0, progress: end ? 1 : 0 })
        if (end) this.dragOffset = undefined
      }
      this.actors.begin()
      if (this.pieces.travel(offsets, this.scene, this.field, actorBounds.get(this.board))) this.invalidate()
      if (this.movement.moving) this.actors.walk(this.board, this.pieces, this.movement.trips, tempo(this.board))
      if (this.wakes.update(this.scene)) this.invalidate()
      this.field.update()
      if (this.atmosphere.sample(this.scene, performance.now(), this.board, this.pieces, offsets)) this.invalidate()
      const effects = this.effects.update()
      this.actors.end(this.pieces)
      if (this.field.drawFigures(this.scene,this.pieces)) this.invalidate()
      this.tactical.update(this.scene.guides, this.scene.light.ground, cell, this.effects.paused, this.hover, this.scene.hex)
      this.tactical.aim(this.aim,this.scene.light.ground,cell)
      if (import.meta.env.DEV || import.meta.env.MODE === 'league-test') {
        const battlefieldReceivers = new Map<number, number>()
        for (const { id, shader } of this.field.receivers.values()) battlefieldReceivers.set(id, shader.resources.mixControl.uniforms.uWeight)
        Object.assign(this.canvas, { battlefieldGuides: this.scene.guides, battlefieldReceivers })
      }
      if (effects) {
        this.invalidate()
        this.canvas.dataset.effects = 'true'
      } else if (this.canvas.dataset.effects) delete this.canvas.dataset.effects
      this.renderer.render(this.root)
      if (this.movement.moving) {
        this.canvas.dataset.moving = [...offsets.keys()].join(',')
        this.invalidate()
      } else if (this.canvas.dataset.moving) delete this.canvas.dataset.moving
      this.canvas.dataset.draws = String(++this.draws)
      const bytes = this.textures.bytes + this.effects.bytes
      if (bytes !== this.lastTextureBytes) {
        this.lastTextureBytes = bytes
        this.canvas.dataset.textureBytes = String(bytes)
      }
    } catch (error) {
      this.failed(error)
    }
  }

  destroy() {
    actorBounds.delete(this.board)
    this.stopped = true
    cancelAnimationFrame(this.frame)
    this.board.removeEventListener('battlefield-flank', this.focus)
    this.board.removeEventListener('battlefield-aim', this.aimAt)
    this.board.removeEventListener('battlefield-drag', this.drag)
    this.board.removeEventListener('battlefield-travel', this.travel)
    this.viewport.removeEventListener('scroll', this.cameraChanged)
    window.removeEventListener('resize', this.cameraChanged)
    this.canvas.removeEventListener('webglcontextlost', this.loss)
    this.canvas.removeEventListener('webglcontextrestored', this.restore)
    this.resize.disconnect()
    this.board.removeEventListener('battlefield-impact', this.effects.handle)
    window.removeEventListener('battlefield-atmosphere',this.adjust)
    document.removeEventListener('visibilitychange',this.visibility)
    this.reduced.removeEventListener('change',this.visibility)
    this.atmosphere.dispose()
    this.wakes.destroy()
    this.actors.begin()
    this.actors.end(this.pieces)
    this.field.destroy()
    this.actors.destroy()
    this.pieces.waterlines.destroy()
    this.effects.destroy()
    this.root.destroy({ children: true })
    this.textures.destroy()
    this.renderer.destroy()
  }
}
