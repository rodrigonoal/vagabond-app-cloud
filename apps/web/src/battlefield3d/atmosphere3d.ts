import * as THREE from 'three'
import { ProjectedSprite } from '../battlefield/sprites'
import { clearAtmosphere, cueDuration, type Atmosphere, type SceneCue } from '@vagabond/domain/gm-atmosphere'
import { options, type AtmosphereChange } from '../battlefield/view-options'
import type { Plates } from '../battlefield/plates'
import type { BattlefieldScene } from '../battlefield/scene'
import type { FlameSource } from './lighting3d'

const MAX_PARTICLES = 960

// Keep particles anchored in world space while panning. Only recycle those
// that leave the camera's padded field of view.
function wrap(value: number, start: number, span: number) {
  return value - Math.floor((value - start) / span) * span
}

const particleVertex = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aAlpha;
  attribute float aShape;
  varying float shape;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vColor = aColor;
    vAlpha = aAlpha;
    shape = aShape;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize;
  }
`

const particleFragment = /* glsl */ `
  uniform float wind;
  varying float shape;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    if (shape == 1.0) c.x = (c.x - c.y * wind) * 10.0;
    if (shape == 2.0) c.y *= 2.6;
    if (shape == 3.0) c.x = (c.x + c.y * 0.6) * 2.0;
    float d = shape == 4.0 ? abs(length(c * vec2(1.0, 2.0)) - 0.35) * 7.0 : length(c);
    if (d > 0.5) discard;
    float soft = 1.0 - smoothstep(shape == 3.0 ? 0.32 : 0.08, 0.5, d);
    gl_FragColor = vec4(vColor, vAlpha * soft);
    #include <colorspace_fragment>
  }
`

type ParticleState = {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  phase: number
  size: number
}

const climateColors: Record<Atmosphere['climate'], number> = {
  none: 0xffffff,
  snow: 0xf0f6ff,
  rain: 0x9cd8f5,
  sleet: 0xc2e6ff,
  hail: 0xe6f4ff,
  ash: 0xc4b8b0,
  dust: 0xf2d9a2,
  sand: 0xe8c488,
  pollen: 0xfff099,
  leaves: 0xc98a42,
  petals: 0xffc4d6,
  spores: 0x90f5c4,
  fireflies: 0xffe46b,
  spray: 0xd4f2ff,
  mist: 0xc8dae8,
  clouds: 0xaab8cc,
  storm: 0x8cc8f0,
  forest: 0xe8f59c,
  cavern: 0x8cd8ff,
  ship: 0xd8f4ff,
  tavern: 0xffc970,
  sugarfall: 0xfff5d6,
  quiet: 0xeaf4ff,
}

export class Atmosphere3D {
  precipitation = 0
  group = new THREE.Group()
  private positions = new Float32Array(MAX_PARTICLES * 3)
  private colors = new Float32Array(MAX_PARTICLES * 3)
  private sizes = new Float32Array(MAX_PARTICLES)
  private alphas = new Float32Array(MAX_PARTICLES)
  private shapes = new Float32Array(MAX_PARTICLES)
  private particles: ParticleState[] = []
  private geometry = new THREE.BufferGeometry()
  private material: THREE.ShaderMaterial
  private points: THREE.Points
  private preview?: Atmosphere
  private cue?: { kind: SceneCue; start: number }
  private covered = new Set<number>()
  private shelterRef?: BattlefieldScene['weather']
  wetness = 0
  private reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private time = 0
  private lastCols = 0
  private lastRows = 0
  private stormFlash = 0
  private buildup = 0
  private snowCaps: ProjectedSprite[] = []
  private bursts: { x: number; y: number; z: number; r: number; g: number; b: number; start: number }[] = []
  private baseColor = new THREE.Color()
  private warmColor = new THREE.Color(0xff9f40)
  private cueColor = new THREE.Color()
  private shake = { x: 0, y: 0 }
  private cellScratch = { x: 0, y: 0 }
  private posAttr: THREE.BufferAttribute
  private colorAttr: THREE.BufferAttribute
  private sizeAttr: THREE.BufferAttribute
  private alphaAttr: THREE.BufferAttribute
  private shapeAttr: THREE.BufferAttribute

  constructor() {
    this.group.name = 'atmosphere3d'
    this.posAttr = new THREE.BufferAttribute(this.positions, 3).setUsage(THREE.DynamicDrawUsage)
    this.colorAttr = new THREE.BufferAttribute(this.colors, 3).setUsage(THREE.DynamicDrawUsage)
    this.sizeAttr = new THREE.BufferAttribute(this.sizes, 1).setUsage(THREE.DynamicDrawUsage)
    this.alphaAttr = new THREE.BufferAttribute(this.alphas, 1).setUsage(THREE.DynamicDrawUsage)
    this.shapeAttr = new THREE.BufferAttribute(this.shapes, 1).setUsage(THREE.DynamicDrawUsage)
    this.geometry.setAttribute('position', this.posAttr)
    this.geometry.setAttribute('aColor', this.colorAttr)
    this.geometry.setAttribute('aSize', this.sizeAttr)
    this.geometry.setAttribute('aAlpha', this.alphaAttr)
    this.geometry.setAttribute('aShape', this.shapeAttr)

    this.material = new THREE.ShaderMaterial({
      vertexShader: particleVertex,
      fragmentShader: particleFragment,
      uniforms: { wind: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })

    this.points = new THREE.Points(this.geometry, this.material)
    this.points.renderOrder = 100001
    this.points.frustumCulled = false
    this.group.add(this.points)

    // Seed deterministic 3D particle pool
    let s = 1337
    const rnd = () => {
      s = (s * 1664525 + 1013904223) >>> 0
      return s / 4294967296
    }
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        x: rnd(),
        y: rnd(),
        z: rnd(),
        vx: (rnd() - 0.5) * 0.4,
        vy: 0.6 + rnd() * 0.8,
        vz: (rnd() - 0.5) * 0.4,
        phase: rnd() * Math.PI * 2,
        size: 0.6 + rnd() * 0.8,
      })
    }
  }

  reset() {
    this.preview = undefined
    this.buildup = 0
    this.bursts.length = 0
    for (const patch of this.snowCaps) patch.visible = false
    this.cue = undefined
    this.stormFlash = 0
  }

  burst(x: number, y: number, z: number, colorHex: number) {
    if (!options.motion || this.reduced.matches || options.quality === 'off') return
    this.cueColor.setHex(colorHex)
    this.bursts.push({
      x,
      y,
      z,
      r: this.cueColor.r,
      g: this.cueColor.g,
      b: this.cueColor.b,
      start: performance.now(),
    })
    if (this.bursts.length > 4) this.bursts.shift()
  }

  change({ preview, cue, time, preferences }: AtmosphereChange) {
    if (cue) {
      this.cue = { kind: cue, start: performance.now() - (time === undefined ? 0 : Math.max(0, Date.now() - time)) }
    } else if (!preferences) {
      this.preview = preview
    }
  }

  get shakeOffset(): { x: number; y: number } {
    if (!this.cue || !options.motion || this.reduced.matches || (this.cue.kind !== 'tremor' && this.cue.kind !== 'shockwave')) {
      this.shake.x = 0
      this.shake.y = 0
      return this.shake
    }
    const phase = Math.min(1, (performance.now() - this.cue.start) / cueDuration)
    const decay = (1 - phase) * (1 - phase)
    this.shake.x = Math.sin(phase * 48) * 0.14 * decay
    this.shake.y = Math.cos(phase * 39) * 0.1 * decay
    return this.shake
  }

  get lightningBoost(): number {
    return this.stormFlash
  }

  style(scene: BattlefieldScene) {
    return this.preview ?? scene.atmosphere
  }

  update(
    scene: BattlefieldScene, dt: number, now: number, cellPx: number,
    flames: readonly FlameSource[], pieces: Plates, camera: THREE.OrthographicCamera,
  ): boolean {
    this.precipitation = 0
    this.wetness = 0
    for (const patch of this.snowCaps) patch.visible = false
    if (scene.hex || options.quality === 'off') {
      this.points.visible = false
      this.cue = undefined
      this.stormFlash = 0
      this.bursts.length = 0
      return false
    }

    const { weather, columns, rows } = scene
    const style = this.preview ?? scene.atmosphere ?? clearAtmosphere
    const climate = !this.preview && style.climate === 'none'
      ? weather?.rain ? 'rain' : weather?.snow ? 'snow' : weather?.fog ? 'mist' : 'none'
      : style.climate

    if (this.shelterRef !== weather) {
      this.shelterRef = weather
      this.covered = new Set(weather?.sheltered?.map((p) => p.y * 65536 + p.x))
    }

    const motion = options.motion && !style.paused && !this.reduced.matches
    if (motion) this.time += dt

    const qualityCap = options.quality === 'low' ? 180 : options.quality === 'balanced' ? 480 : MAX_PARTICLES
    const density = style.intensity / 100
    const snowAccum = style.accumulate && (climate === 'snow' || climate === 'sugarfall')
    if (!snowAccum) this.buildup = 0
    else if (scene.pitch < 1) {
      if (!this.preview && motion) this.buildup = Math.min(1, this.buildup + dt * density / 18)
      const amount = this.preview ? 0.75 : this.buildup
      const edges = pieces.snowEdges(scene.placement)
      const cap = options.quality === 'low' ? 48 : 192
      let snowUsed = 0
      for (let index = 0; index < edges.length && snowUsed < cap; index++) {
        const { sprite, across, down, width, id, cell } = edges[index]
        const seed = this.particles[Math.abs(id * 17 + Math.floor(across * 100)) % MAX_PARTICLES]
        if (sprite.destroyed || !sprite.visible || seed.y * 0.75 >= amount || this.covered.has(cell)) continue
        const left = sprite.x + (across - sprite.anchor.x) * sprite.width * Math.sign(sprite.scale.x)
        const patch = (this.snowCaps[snowUsed] ??= pieces.effect())
        snowUsed++
        patch.visible = true
        patch.anchor.set(0.5, 0.4)
        patch.position.set(left, sprite.y + (down - sprite.anchor.y) * sprite.height)
        patch.scale.set(width * (0.77 + 0.23 * seed.x), 0.024 + 0.038 * amount)
        patch.tint = seed.x > 0.5 ? 0xe5e7f5 : 0xb2c4e3
        patch.alpha = sprite.alpha * Math.min(0.68, (amount - seed.y * 0.75) * 4)
        patch.zIndex = sprite.zIndex + 0.001
      }
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      if (now - this.bursts[i].start >= 550 || !motion) this.bursts.splice(i, 1)
    }

    const burstSlots = this.bursts.length * 24
    const cueSlots = this.cue ? 96 : 0
    const low = options.quality === 'low'
    const sparkCount = scene.pitch < 1 && motion && !options.contrast
      ? flames.reduce((sum, f) => sum + (f.kind === 'hearth' ? (low ? 4 : 14) : f.kind === 'torch' ? (low ? 2 : 7) : f.kind === 'magic' ? (low ? 1 : 4) : low ? 1 : 3), 0)
      : 0
    const climateBudget = Math.max(0, Math.min(qualityCap - sparkCount - burstSlots - cueSlots, MAX_PARTICLES - sparkCount - burstSlots - cueSlots))
    const padding = climate === 'mist' || climate === 'clouds' ? 2 : 0.6
    const left = camera.left - padding
    const top = -camera.top / scene.pitch - padding
    const width = camera.right - camera.left + 2 * padding
    const depth = (camera.top - camera.bottom) / scene.pitch + 2 * padding
    const baseCount = climate === 'none' ? 0 : Math.min(climateBudget, Math.ceil(width * depth * 1.6 * density * (climate === 'quiet' ? 0.35 : 1)))

    let cueActive = false
    let cuePhase = 0
    if (this.cue) {
      cuePhase = (now - this.cue.start) / cueDuration
      if (cuePhase >= 1 || !motion) this.cue = undefined
      else cueActive = true
    }

    const total = Math.min(MAX_PARTICLES, baseCount + sparkCount + burstSlots + (cueActive ? 96 : 0))
    if (!total) {
      this.points.visible = false
      this.stormFlash = 0
      return false
    }

    this.points.visible = true
    this.lastCols = columns
    this.lastRows = rows

    const windX = (style.wind / 100) * 2.2
    this.material.uniforms.wind.value = windX * 0.24
    const isRain = climate === 'rain' || climate === 'storm' || climate === 'sleet'
    if (isRain && !options.contrast && scene.pitch < 1) this.wetness = density
    const isRising = climate === 'tavern' || climate === 'spores' || climate === 'ash' || climate === 'fireflies' || climate === 'dust'
    const isMist = climate === 'mist' || climate === 'clouds'
    const isSnow = climate === 'snow' || climate === 'sugarfall'
    const isLeaf = climate === 'petals' || climate === 'leaves'
    const isTavern = climate === 'tavern'
    const isPulse = climate === 'fireflies' || isTavern
    const checkShelter = (isRain || isSnow || climate === 'hail') && this.covered.size > 0
    const canSettle = isSnow && style.accumulate
    const baseColor = this.baseColor.setHex(climateColors[climate] ?? 0xffffff)
    const warmColor = this.warmColor
    const pxScale = Math.max(0.65, Math.min(1.6, cellPx / 52)) * Math.min(devicePixelRatio, 2)
    const slope = Math.sqrt(1 - scene.pitch * scene.pitch)
    const pitchFactor = slope > 0 ? scene.pitch / slope : 0
    const hasRelief = pitchFactor > 0 && !!scene.light.ground.relief?.length
    const alphaBase = (isMist ? 0.045 : isRain ? 0.42 : 0.68) * (options.contrast ? 0.48 : 1) * Math.min(1, 0.35 + density * 0.85)
    const t = this.time

    this.stormFlash = climate === 'storm' && options.flashes && motion
      ? Math.max(0, Math.sin(t * 0.71) - 0.965) * 28
      : 0

    const maxH = isMist ? 1.8 : 7.5
    let used = 0

    for (let i = 0; i < baseCount; i++) {
      const p = this.particles[i]

      let wx = p.x * width
      let wz = p.z * depth
      let wy: number
      if (isRain) {
        wx += t * windX * 1.4
        wy = wrap(p.y * maxH - t * 6.8 * p.vy, 0, maxH)
        wz += t * 0.4
      } else if (isRising) {
        const speed = (climate === 'fireflies' ? 0.35 : 0.75) * p.vy
        wx += Math.sin(t * 1.1 + p.phase) * 0.55 + t * windX * 0.25
        wy = wrap(p.y * 4.5 + t * speed, 0, 4.5) + 0.15
        wz += Math.cos(t * 0.9 + p.phase) * 0.45
      } else if (isMist) {
        wx += t * (0.28 + windX * 0.2)
        wy = 0.35 + p.y * 1.1
        wz += Math.sin(t * 0.3 + p.phase) * 0.2
      } else {
        wx += Math.sin(t * 1.3 + p.phase) * 0.65 + t * windX * 0.8
        wy = wrap(p.y * maxH - t * 1.25 * p.vy, 0, maxH)
        wz += Math.cos(t * 1.1 + p.phase) * 0.45
      }

      const splash = isRain && wy < 0.7
      const settled = canSettle && i % 4 === 0
      if (settled) {
        wx = p.x * width
        wz = p.z * depth
      }
      const altitude = splash || settled ? 0.05 : wy
      wx = wrap(wx, left, width)
      // In diorama view elevation projects toward the top of the screen.
      // In tactical view simulate that movement directly along the map.
      if (scene.pitch === 1 && !settled && !splash) wz -= wy
      wz = wrap(wz, top + altitude * slope / scene.pitch, depth)

      const onBoard = wx >= 0 && wx < columns && wz >= 0 && wz < rows
      if (onBoard && checkShelter && this.covered.has(Math.floor(wz) * 65536 + Math.floor(wx))) continue
      let height = 0
      if (onBoard && hasRelief) {
        this.cellScratch.x = Math.floor(wx)
        this.cellScratch.y = Math.floor(wz)
        height = scene.light.ground.shift(this.cellScratch) * pitchFactor
      }
      const o3 = used * 3
      this.positions[o3] = wx
      this.positions[o3 + 1] = height + altitude
      this.positions[o3 + 2] = wz

      const mixWarm = isTavern && i % 3 === 0 ? 0.8 : 0
      this.colors[o3] = baseColor.r * (1 - mixWarm) + warmColor.r * mixWarm
      this.colors[o3 + 1] = baseColor.g * (1 - mixWarm) + warmColor.g * mixWarm
      this.colors[o3 + 2] = baseColor.b * (1 - mixWarm) + warmColor.b * mixWarm

      const pulse = isPulse ? 0.45 + 0.55 * Math.sin(t * 3.8 + p.phase) : 1.0
      this.shapes[used] = splash ? 4 : isRain ? 1 : isMist ? 2 : isLeaf ? 3 : 0
      this.sizes[used] = (splash ? 14 - wy * 12 : isMist ? 95 : isRain ? 18 : settled ? 4 : isLeaf ? 9 : 5) * p.size * pxScale
      this.alphas[used] = alphaBase * (pulse > 0 ? pulse : 0)
      used++
    }

    this.precipitation = isRain ? used : 0

    // Rising fire sparks (faíscas), hearth smoke wisps & arcane motes
    if (sparkCount > 0) {
      const sparkLimit = Math.min(MAX_PARTICLES - burstSlots - (cueActive ? 96 : 0), qualityCap)
      let seedCursor = 0
      for (let fIdx = 0; fIdx < flames.length && used < sparkLimit; fIdx++) {
        const flame = flames[fIdx]
        const origin = flame.pos
        if (flame.size < .2) continue
        const perFlame = flame.kind === 'hearth' ? (low ? 2 : 6) : flame.kind === 'magic' ? (low ? 1 : 4) : low ? 1 : 2
        const spread = flame.kind === 'hearth' ? 0.23 : flame.kind === 'torch' ? 0.075 : 0.12
        const rise = flame.kind === 'hearth' ? 1.12 : flame.kind === 'torch' ? .5 : flame.kind === 'magic' ? 0.85 : 0.65
        for (let s = 0; s < perFlame && used < sparkLimit; s++) {
          const seed = this.particles[(seedCursor++ * 13 + fIdx * 29) % MAX_PARTICLES]
          const speed = flame.kind === 'magic' ? 0.32 + seed.vy * 0.2 : 0.62 + seed.vy * 0.55
          const phase = (t * speed + seed.y + flame.phase * 0.17) % 1
          const offset = used * 3
          const isSmoke = flame.kind === 'hearth' && s < 2
          const curl = Math.sin(phase * 7.5 + seed.phase + t * 2.2) * (0.08 + phase * 0.18)
          const driftX = windX * 0.24 * phase * phase
          this.positions[offset] = origin.x + seed.vx * spread * 2 + curl + driftX
          this.positions[offset + 1] = origin.y + phase * rise * (0.65 + seed.vy * 0.45)
          this.positions[offset + 2] = origin.z + seed.vz * spread * 1.6
          if (isSmoke) {
            this.colors[offset] = 0.32
            this.colors[offset + 1] = 0.26
            this.colors[offset + 2] = 0.24
            this.alphas[used] = Math.sin(phase * Math.PI) * 0.11
            this.shapes[used] = 2
            this.sizes[used++] = (14 + phase * 18) * pxScale * seed.size
          } else if (flame.kind === 'magic') {
            const twinkle = 0.55 + 0.45 * Math.sin(t * 9.0 + seed.phase)
            this.colors[offset] = Math.min(1, flame.color.r * 1.2)
            this.colors[offset + 1] = Math.min(1, flame.color.g * 1.2)
            this.colors[offset + 2] = Math.min(1, flame.color.b * 1.2)
            this.alphas[used] = Math.sin(phase * Math.PI) * 0.85 * twinkle
            this.shapes[used] = 0
            this.sizes[used++] = (3.5 + (1 - phase) * 2.5) * pxScale * seed.size
          } else {
            // White-gold hot core cooling to bright orange and deep ember red
            const twinkle = 0.55 + 0.45 * Math.sin(t * 18.0 + seed.phase * 3.1)
            this.colors[offset] = 1.0
            this.colors[offset + 1] = Math.max(0.18, 0.94 - phase * 0.72)
            this.colors[offset + 2] = Math.max(0.02, 0.55 - phase * 0.85)
            this.alphas[used] = Math.sin(phase * Math.PI) * 0.95 * twinkle
            this.shapes[used] = 0
            this.sizes[used++] = (flame.kind === 'hearth' ? 3.2 : 2.2) * (1 - phase * 0.45) * pxScale * seed.size
          }
        }
      }
    }

    // Combat & spell impact radial 3D spark bursts
    for (let b = 0; b < this.bursts.length; b++) {
      const burst = this.bursts[b]
      const phase = Math.min(1, (now - burst.start) / 550)
      const ease = 1 - (1 - phase) * (1 - phase)
      for (let i = 0; i < 24 && used < MAX_PARTICLES; i++) {
        const seed = this.particles[(i * 19 + b * 41) % MAX_PARTICLES]
        const angle = seed.phase + i * 0.26
        const rad = ease * (0.45 + seed.size * 0.85)
        const o3 = used * 3
        this.positions[o3] = burst.x + Math.cos(angle) * rad
        this.positions[o3 + 1] = burst.y + Math.sin(phase * Math.PI) * (0.45 + seed.vy * 0.55)
        this.positions[o3 + 2] = burst.z + Math.sin(angle) * rad * 0.8
        this.colors[o3] = Math.min(1, burst.r + (1 - phase) * 0.4)
        this.colors[o3 + 1] = Math.min(1, burst.g + (1 - phase) * 0.4)
        this.colors[o3 + 2] = Math.min(1, burst.b + (1 - phase) * 0.4)
        this.shapes[used] = 0
        this.sizes[used] = (5.5 * (1 - phase * 0.55)) * pxScale * seed.size
        this.alphas[used] = (1 - phase) * 0.95
        used++
      }
    }

    // 3D Scene Cue burst particles
    if (cueActive && this.cue) {
      const cx = this.lastCols / 2
      const cz = this.lastRows / 2
      const kind = this.cue.kind
      const cueColor = this.cueColor.setHex(
        kind === 'embers' ? 0xff9438 : kind === 'portal' ? 0xb48cff : kind === 'surge' ? 0x6ef5e8 : kind === 'bell' ? 0xffea94 : 0xe4f0ff,
      )
      for (let i = 0; i < 96 && used < MAX_PARTICLES; i++) {
        const p = this.particles[(i * 7) % MAX_PARTICLES]
        const angle = p.phase + cuePhase * 2.5
        const dist = kind === 'portal' ? 1.7 * Math.sin(cuePhase * Math.PI) : kind === 'bell' ? cuePhase * 5 : cuePhase * (kind === 'shockwave' ? 9.5 : 5.5) * p.size
        const o3 = used * 3
        this.positions[o3] = cx + Math.cos(angle) * dist
        this.positions[o3 + 1] = kind === 'debris' ? (1 - cuePhase) * 4 * p.vy : kind === 'shockwave' ? 0.12 : 0.4 + cuePhase * (kind === 'embers' ? 4.2 : 2.2) * p.vy
        this.positions[o3 + 2] = cz + Math.sin(angle) * dist
        this.colors[o3] = cueColor.r
        this.colors[o3 + 1] = cueColor.g
        this.colors[o3 + 2] = cueColor.b
        this.shapes[used] = kind === 'butterflies' || kind === 'debris' ? 3 : kind === 'extinguish' ? 2 : 0
        this.sizes[used] = (10 + 6 * p.size) * pxScale
        this.alphas[used] = (1 - cuePhase) * 0.85
        used++
      }
    }

    this.geometry.setDrawRange(0, used)
    if (used > 0) {
      this.posAttr.clearUpdateRanges()
      this.posAttr.addUpdateRange(0, used * 3)
      this.posAttr.needsUpdate = true
      this.colorAttr.clearUpdateRanges()
      this.colorAttr.addUpdateRange(0, used * 3)
      this.colorAttr.needsUpdate = true
      this.sizeAttr.clearUpdateRanges()
      this.sizeAttr.addUpdateRange(0, used)
      this.sizeAttr.needsUpdate = true
      this.alphaAttr.clearUpdateRanges()
      this.alphaAttr.addUpdateRange(0, used)
      this.alphaAttr.needsUpdate = true
      this.shapeAttr.clearUpdateRanges()
      this.shapeAttr.addUpdateRange(0, used)
      this.shapeAttr.needsUpdate = true
    }

    return motion && (baseCount > 0 || cueActive || sparkCount > 0 || this.bursts.length > 0)
  }

  destroy() {
    for (const patch of this.snowCaps) if (!patch.destroyed) patch.destroy()
    this.snowCaps.length = 0
    this.geometry.dispose()
    this.material.dispose()
  }
}
