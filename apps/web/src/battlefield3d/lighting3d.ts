import * as THREE from 'three'
import type { Atmosphere } from '@vagabond/domain/gm-atmosphere'
import type { BattlefieldScene } from '../battlefield/scene'
import { options } from '../battlefield/view-options'
import { lightLayout } from '../sheet/GmLighting'
import { mineral } from '../battlefield/lighting'
import type { Plate } from '../battlefield/plates'
import { elevationY, plateLean } from './terrain3d'

type SkyPalette = {
  sky: number
  ground: number
  sun: number
  hemiIntensity: number
  sunIntensity: number
  sunDir: [number, number, number]
}

const skyPalettes: Record<Atmosphere['sky'], SkyPalette> = {
  clear: { sky: 0xfff4e0, ground: 0x5c5268, sun: 0xfff3d6, hemiIntensity: 1.05, sunIntensity: 1.25, sunDir: [10, 18, 9] },
  dawn: { sky: 0xffc699, ground: 0x453b59, sun: 0xffb074, hemiIntensity: 0.9, sunIntensity: 1.15, sunDir: [14, 11, 6] },
  sunset: { sky: 0xff9360, ground: 0x3b2a47, sun: 0xff7e42, hemiIntensity: 0.85, sunIntensity: 1.25, sunDir: [-14, 9, 7] },
  dusk: { sky: 0x6b7cb8, ground: 0x25223a, sun: 0x8ea4e8, hemiIntensity: 0.65, sunIntensity: 0.55, sunDir: [-10, 13, 8] },
  moon: { sky: 0x5e7bc4, ground: 0x161a30, sun: 0x9bc0ff, hemiIntensity: 0.5, sunIntensity: 0.6, sunDir: [8, 16, -6] },
  candle: { sky: 0x886258, ground: 0x241926, sun: 0xffb76b, hemiIntensity: 0.58, sunIntensity: 0.38, sunDir: [6, 14, 8] },
  cave: { sky: 0x364a78, ground: 0x121524, sun: 0x5d7ec4, hemiIntensity: 0.45, sunIntensity: 0.32, sunDir: [4, 16, 4] },
}

export type FlameKind = 'hearth' | 'torch' | 'candle' | 'magic'

export type FlameSource = {
  pos: THREE.Vector3
  baseX: number
  baseY: number
  baseZ: number
  kind: FlameKind
  size: number
  color: THREE.Color
  phase: number
  carrier?: number
}

const MAX_FLAMES = 48

const flameVertex = /* glsl */ `
  attribute vec3 aFlameOrigin;
  attribute vec4 aFlameMeta; // x: size, y: phase, z: kind (0=hearth,1=torch,2=candle,3=magic), w: alpha
  attribute vec3 aFlameColor;
  uniform float uTime;
  uniform float uWind;
  uniform float uPitch;
  varying vec2 vUv;
  varying vec3 vColor;
  varying vec4 vMeta;

  void main() {
    vUv = uv;
    vColor = aFlameColor;
    vMeta = aFlameMeta;
    float size = aFlameMeta.x;
    float phase = aFlameMeta.y;
    float kind = aFlameMeta.z;
    float sway = (kind < 2.5 ? (sin(uTime * 7.8 + phase) * 0.08 + sin(uTime * 13.5 + phase * 1.9) * 0.04 + uWind * 0.22) : 0.0) * uv.y * uv.y;
    float breath = 1.0 + (kind < 2.5 ? sin(uTime * 9.2 + phase * 1.3) * 0.1 + cos(uTime * 16.4 + phase) * 0.05 : sin(uTime * 3.1 + phase) * 0.08);
    vec2 local = vec2(position.x * size + sway * size, (position.y + 0.5) * size * 1.35 * breath);
    float slope = sqrt(max(0.001, 1.0 - uPitch * uPitch));
    vec3 worldPos = aFlameOrigin + vec3(local.x, local.y * slope, -local.y * uPitch);
    gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
  }
`

const flameFragment = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vColor;
  varying vec4 vMeta;

  void main() {
    float phase = vMeta.y;
    float kind = vMeta.z;
    float strength = vMeta.w;
    vec2 uv = vUv;

    if (kind > 2.5) {
      // Arcane / crystal shimmer orb
      vec2 d = (uv - vec2(0.5, 0.45)) * 2.0;
      float r = length(d);
      if (r > 1.0) discard;
      float pulse = 0.72 + 0.28 * sin(uTime * 4.5 + phase);
      float core = exp(-r * r * 5.5);
      float halo = pow(1.0 - r, 2.2) * 0.45;
      vec3 col = mix(vColor, vec3(1.0), core * 0.7);
      gl_FragColor = vec4(col, (core * 0.75 + halo) * pulse * strength);
      #include <colorspace_fragment>
      return;
    }

    // Organic multi-tongue HD-2D flame shader
    float y = uv.y;
    float wobble = sin(y * 7.5 - uTime * 11.5 + phase) * 0.14 * y + cos(y * 12.0 - uTime * 17.0 + phase * 1.7) * 0.06 * y;
    float x = (uv.x - 0.5 + wobble) * 2.0;
    float width = mix(0.62, 0.08, pow(y, 0.85)) * (kind < 0.5 ? 1.25 : kind < 1.5 ? 0.95 : 0.72);
    float dist = abs(x) / max(0.05, width);
    float body = smoothstep(1.15, 0.15, dist) * smoothstep(0.0, 0.18, y) * smoothstep(1.0, 0.28, y);

    // Secondary licking tongue for hearths/campfires & torches
    float tongue = 0.0;
    if (kind < 1.5) {
      float tx = (uv.x - 0.5 + sin(y * 9.0 - uTime * 14.0 + phase + 2.1) * 0.22 * y) * 2.0;
      tongue = smoothstep(0.9, 0.1, abs(tx) / max(0.05, width * 0.75)) * smoothstep(0.15, 0.4, y) * smoothstep(0.95, 0.35, y) * 0.55;
    }

    float flame = clamp(body + tongue, 0.0, 1.0);
    float core = smoothstep(0.75, 0.0, dist * 1.35) * smoothstep(0.05, 0.22, y) * smoothstep(0.68, 0.18, y);

    // Soft warm glow aura around the flame
    float auraR = length((uv - vec2(0.5, 0.35)) * vec2(1.9, 1.7));
    float aura = pow(max(0.0, 1.0 - auraR), 2.4) * 0.38;

    if (flame + aura < 0.015) discard;
    vec3 outerCol = mix(vec3(1.0, 0.28, 0.04), vColor, 0.55);
    vec3 midCol = mix(vColor, vec3(1.0, 0.82, 0.34), 0.65);
    vec3 innerCol = vec3(1.0, 0.97, 0.84);
    vec3 col = mix(outerCol, midCol, smoothstep(0.15, 0.65, flame));
    col = mix(col, innerCol, core);
    float alpha = clamp(flame * 0.82 + aura, 0.0, 1.0) * strength;
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`

export type ActivePointLight = {
  id: number
  light: THREE.PointLight
  baseX: number
  baseY: number
  baseZ: number
  baseIntensity: number
  haloOpacity: number
  haloSize: number
  color: THREE.Color
  flicker: boolean
  phase: number
  carrier?: number
}

const MAX_HALOS = 16

const haloVertex = /* glsl */ `
  attribute vec3 aHaloPos;
  attribute vec4 aHaloColor;
  attribute float aHaloSize;
  varying vec2 vUv;
  varying vec4 vColor;
  void main() {
    vUv = uv;
    vColor = aHaloColor;
    vec4 mvPos = modelViewMatrix * vec4(aHaloPos, 1.0);
    mvPos.xy += position.xy * aHaloSize;
    gl_Position = projectionMatrix * mvPos;
  }
`

const haloFragment = /* glsl */ `
  uniform sampler2D uMap;
  varying vec2 vUv;
  varying vec4 vColor;
  void main() {
    vec4 tex = texture2D(uMap, vUv);
    gl_FragColor = vec4(tex.rgb * vColor.rgb, tex.a * vColor.a);
    #include <colorspace_fragment>
  }
`

function makeGlowTexture(): THREE.CanvasTexture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,255,255,1.0)')
  g.addColorStop(0.22, 'rgba(255,244,214,0.65)')
  g.addColorStop(0.55, 'rgba(255,210,140,0.18)')
  g.addColorStop(1, 'rgba(255,180,90,0.0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export class Lighting3D {
  group = new THREE.Group()
  hemi = new THREE.HemisphereLight(0xfff4e0, 0x4b4358, 1.0)
  sun = new THREE.DirectionalLight(0xfff3d6, 1.2)
  private glowTexture = makeGlowTexture()
  private pool: ActivePointLight[] = []
  get shadowTargets() {
    return Number(!!this.sun.shadow.map) + this.pool.filter(entry => entry.light.shadow.map).length
  }
  readonly flashLight = new THREE.PointLight(0xffb454, 0, 10, 1.6)
  private flashFade = 0
  private activeCount = 0
  readonly flames: FlameSource[] = []
  readonly shadowFixtures = new Set<number>()
  private flameOrigins = new Float32Array(MAX_FLAMES * 3)
  private flameMetas = new Float32Array(MAX_FLAMES * 4)
  private flameColors = new Float32Array(MAX_FLAMES * 3)
  private flameOriginAttr = new THREE.InstancedBufferAttribute(this.flameOrigins, 3).setUsage(THREE.DynamicDrawUsage)
  private flameMetaAttr = new THREE.InstancedBufferAttribute(this.flameMetas, 4).setUsage(THREE.DynamicDrawUsage)
  private flameColorAttr = new THREE.InstancedBufferAttribute(this.flameColors, 3).setUsage(THREE.DynamicDrawUsage)
  private flameGeo = new THREE.InstancedBufferGeometry()
  private flameMat: THREE.ShaderMaterial
  private flameMesh: THREE.Mesh
  private haloPositions = new Float32Array(MAX_HALOS * 3)
  private haloColors = new Float32Array(MAX_HALOS * 4)
  private haloSizes = new Float32Array(MAX_HALOS)
  private haloPosAttr = new THREE.InstancedBufferAttribute(this.haloPositions, 3).setUsage(THREE.DynamicDrawUsage)
  private haloColorAttr = new THREE.InstancedBufferAttribute(this.haloColors, 4).setUsage(THREE.DynamicDrawUsage)
  private haloSizeAttr = new THREE.InstancedBufferAttribute(this.haloSizes, 1).setUsage(THREE.DynamicDrawUsage)
  private haloGeo = new THREE.InstancedBufferGeometry()
  private haloMat: THREE.ShaderMaterial
  private haloMesh: THREE.Mesh
  private skyKey = ''
  private changeLeft = 0
  private targetSky = new THREE.Color()
  private targetGround = new THREE.Color()
  private targetSun = new THREE.Color()
  private targetIntensity = 0
  private targetDirect = 0
  private diffuse = 0
  private waterLights: { pos: THREE.Vector3; color: THREE.Color; intensity: number }[] = []
  private waterLightPool = Array.from({ length: 4 }, () => ({
    pos: new THREE.Vector3(),
    color: new THREE.Color(),
    intensity: 0,
  }))
  shadowsDirty = false
  ambientScalar = 1

  constructor() {
    this.group.name = 'lighting3d'
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(1024, 1024)
    this.sun.shadow.bias = -0.0006
    this.sun.shadow.normalBias = 0.03
    this.sun.shadow.radius = 2.5
    this.sun.shadow.camera.layers.set(1)

    const baseQuad = new THREE.PlaneGeometry(1, 1)
    this.flameGeo.index = baseQuad.index
    this.flameGeo.attributes.position = baseQuad.attributes.position
    this.flameGeo.attributes.uv = baseQuad.attributes.uv
    this.flameGeo.setAttribute('aFlameOrigin', this.flameOriginAttr)
    this.flameGeo.setAttribute('aFlameMeta', this.flameMetaAttr)
    this.flameGeo.setAttribute('aFlameColor', this.flameColorAttr)
    this.flameGeo.instanceCount = 0

    this.flameMat = new THREE.ShaderMaterial({
      vertexShader: flameVertex,
      fragmentShader: flameFragment,
      uniforms: {
        uTime: { value: 0 },
        uWind: { value: 0 },
        uPitch: { value: 0.58 },
      },
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
    this.flameMesh = new THREE.Mesh(this.flameGeo, this.flameMat)
    this.flameMesh.frustumCulled = false
    this.flameMesh.renderOrder = 100000
    this.flameMesh.visible = false

    this.haloGeo.index = baseQuad.index
    this.haloGeo.attributes.position = baseQuad.attributes.position
    this.haloGeo.attributes.uv = baseQuad.attributes.uv
    this.haloGeo.setAttribute('aHaloPos', this.haloPosAttr)
    this.haloGeo.setAttribute('aHaloColor', this.haloColorAttr)
    this.haloGeo.setAttribute('aHaloSize', this.haloSizeAttr)
    this.haloGeo.instanceCount = 0

    this.haloMat = new THREE.ShaderMaterial({
      vertexShader: haloVertex,
      fragmentShader: haloFragment,
      uniforms: { uMap: { value: this.glowTexture } },
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
    })
    this.haloMesh = new THREE.Mesh(this.haloGeo, this.haloMat)
    this.haloMesh.frustumCulled = false
    this.haloMesh.renderOrder = 100000
    this.haloMesh.visible = false

    this.group.add(this.hemi, this.sun, this.sun.target, this.flashLight, this.haloMesh, this.flameMesh)
  }

  triggerFlash(x: number, y: number, z: number, color: number, intensity = 5.5, distance = 9) {
    this.flashLight.position.set(x, y + 1.1, z)
    this.flashLight.color.setHex(color)
    this.flashLight.intensity = intensity
    this.flashLight.distance = distance
    this.flashFade = 1
  }

  sync(scene: BattlefieldScene, plates: readonly Plate[], atmosphere = scene.atmosphere) {
    const { columns, rows, lighting, light, panes } = scene
    const cx = columns / 2
    const cz = rows / 2
    const span = Math.max(columns, rows) * 0.78 + 4

    this.sun.shadow.camera.left = -span
    this.sun.shadow.camera.right = span
    this.sun.shadow.camera.top = span
    this.sun.shadow.camera.bottom = -span
    this.sun.shadow.camera.near = 1
    this.sun.shadow.camera.far = span * 4 + 30
    this.sun.shadow.camera.updateProjectionMatrix()

    const ambientMode = lighting?.ambient ?? 'lit'
    const level = lighting?.level ?? 'atmospheric'
    const sky = atmosphere?.sky ?? (ambientMode === 'dark' ? 'moon' : ambientMode === 'dim' ? 'candle' : 'clear')
    const palette = skyPalettes[sky] ?? skyPalettes.clear

    const ambientMult = level === 'off' ? 1.15 : ambientMode === 'dark' ? 0.24 : ambientMode === 'dim' ? 0.56 : 1.0
    const sunMult = level === 'off' ? 0.45 : ambientMode === 'dark' ? 0.16 : ambientMode === 'dim' ? 0.48 : 1.0
    this.ambientScalar = ambientMult

    const skyKey = [scene.sceneId, sky, ambientMode, level].join(':')
    if (skyKey !== this.skyKey) {
      this.changeLeft = this.skyKey && level !== 'off' ? atmosphere?.seconds ?? 0 : 0
      this.skyKey = skyKey
      this.targetSky.setHex(palette.sky)
      this.targetGround.setHex(palette.ground)
      this.targetSun.setHex(palette.sun)
      this.targetIntensity = level === 'off' ? Math.PI : palette.hemiIntensity * ambientMult
      this.targetDirect = level === 'off' ? 0 : palette.sunIntensity * sunMult
      if (level === 'off') {
        this.targetSky.setHex(0xffffff)
        this.targetGround.setHex(0xffffff)
      }
    }
    this.sun.castShadow = level !== 'off' && scene.pitch < 1 && options.quality !== 'off'
    this.sun.position.set(cx + palette.sunDir[0], palette.sunDir[1], cz + palette.sunDir[2])
    this.sun.target.position.set(cx, 0, cz)
    this.sun.target.updateMatrixWorld()

    // Gather all real 3D point-light sources from the scene
    type LightSpec = {
      id: number
      x: number
      y: number
      z: number
      radius: number
      color: number
      intensity: number
      flicker: boolean
      shadow: boolean
      carrier?: number
      flameKind?: FlameKind
      flameSize?: number
    }
    const specs: LightSpec[] = []
    this.flames.length = 0
    const actorById = new Map(light.actors.map((a) => [a.id, a]))

    if (lighting && level !== 'off') {
      const { windows, blooms } = lightLayout(light, lighting, panes)
      const darkBoost = ambientMode === 'dark' ? 1.55 : ambientMode === 'dim' ? 1.25 : 0.78
      const softScale = level === 'soft' ? 0.75 : 1.0

      const slope = Math.sqrt(1 - scene.pitch ** 2)
      const powered = new Set(light.optical.emitters.map(e => e.carrier))
      const fixtures = new Map(plates.filter(p => /^prop\d+$/.test(p.key)).map(p => [Number(p.key.slice(4)), p]))
      // 1. Mechanical & visual lamps (torches, lanterns, hearths, braziers, campfires, candles)
      light.optical.emitters.forEach((emitter, index) => {
        const host = actorById.get(emitter.carrier)
        const scenery = host?.scenery ?? ''
        const srcId = emitter.source.id || ''
        const tree = scenery === 'yule'
        const pot = scenery === 'cookpot'
        const carried = host?.kind !== 'object' && host?.kind !== 'light'
        const fixture = fixtures.get(emitter.carrier)
        const pt = light.offsets.get(index)
        const x = pt?.x ?? light.lights[index]?.x ?? emitter.origin.x + 0.5
        const baseZ = light.lights[index]?.y ?? emitter.origin.y + 0.5
        // Project the luminous pixel onto the same plane as the upright sprite.
        // Shift the lamp along the viewing ray to avoid a point singularity on its host.
        const screenY = tree && fixture?.h ? fixture.y - fixture.h * .56 : pt && pt.y * scene.pitch
        const lift = elevationY(scene, x, baseZ)
        const foot = fixture?.y ?? (host ? (host.y + (host.height ?? 1) * .91) * scene.pitch - lift * slope : baseZ * scene.pitch)
        const standOff = carried ? .56 : pot || tree ? .55 : .44
        const rise = screenY === undefined ? 0 : foot - screenY
        const lean = plateLean(scene.pitch)
        const y = screenY === undefined ? lift + 1.05 : lift + rise * (1 - lean * scene.pitch) / Math.max(.001, slope) + standOff * scene.pitch
        const z = screenY === undefined ? baseZ : (foot + lift * slope) / scene.pitch - rise * lean + standOff * slope
        const isColdMagic =
          ['monolith', 'crystal', 'amethyst', 'stormShard', 'orrery', 'starOwl'].includes(scenery) ||
          ['moon', 'torch-frigidflame', 'moonlit-blade'].includes(srcId)
        const colorHex = parseInt((emitter.source.color || (isColdMagic ? '#84ddff' : '#ffae52')).replace('#', ''), 16) || 0xffae52
        const radius = emitter.source.beam ? 1.2 : Math.max(3.8, (emitter.feet / 5) * 1.55 + 2.6)
        const isHearth = ['fireplace', 'fire', 'cookpot', 'grainHearth', 'beacon', 'boiler'].includes(scenery) || /fire|hearth|brazier/i.test(srcId)
        const isCandle = scenery === 'altar' || /candle|lantern|lamp/i.test(srcId)
        const flameKind: FlameKind | undefined = tree || scenery === 'beacon' || scenery === 'boiler' ? undefined : isColdMagic
          ? 'magic'
          : isHearth
            ? 'hearth'
            : isCandle
              ? 'candle'
              : /torch|sconce/i.test(srcId) || !srcId
                ? 'torch'
                : undefined
        const flameSize = pot ? .12 : scenery === 'fire' ? .43 : flameKind === 'hearth' ? .46 : flameKind === 'torch' ? .21 : flameKind === 'candle' ? .16 : .42
        const isTorchOrFire = flameKind !== undefined && flameKind !== 'magic'
        specs.push({
          id: emitter.carrier * 100 + index,
          x,
          y,
          z,
          radius: tree ? 2.4 : pot ? 2.7 : carried ? Math.min(5, radius) : radius,
          color: colorHex,
          intensity: (tree ? .62 : pot ? .86 : carried ? 1.22 : isHearth ? 2.25 : 2.6) * darkBoost * softScale,
          flicker: isTorchOrFire,
          shadow: !tree && !pot,
          carrier: emitter.carrier,
          flameKind,
          flameSize,
        })
      })

      // 2. Window panes & glowing architectural openings
      for (const pane of windows) {
        if (!pane.warm && ambientMode === 'dark') continue
        const colorHex = parseInt(pane.color.replace('#', ''), 16) || (pane.warm ? 0xffbf63 : 0x9ecaff)
        specs.push({
          id: pane.id * 13 + 7,
          x: pane.x + pane.nx * 0.35,
          y: elevationY(scene, pane.x, pane.y) + (pane.lift ?? 0.9) + 0.4,
          z: pane.y + pane.ny * 0.35,
          radius: pane.radius * 2.1,
          color: colorHex,
          intensity: (pane.warm ? 2.6 : 1.7) * darkBoost * softScale,
          flicker: false,
          shadow: false,
        })
      }

      // 3. Decorative tabletop lanterns, blooms, and minerals
      for (const b of blooms) {
        if (powered.has(b.id)) continue
        const colorHex = parseInt(b.color.replace('#', ''), 16) || 0xffb548
        specs.push({
          id: b.id * 17 + 3,
          x: b.x,
          y: elevationY(scene, b.x, b.y) + (b.lift ?? 0.8),
          z: b.y,
          radius: b.radius * 1.9,
          color: colorHex,
          intensity: 1.65 * darkBoost * softScale,
          flicker: false,
          shadow: false,
        })
      }

      for (const plate of plates) {
        if (!plate.glow) continue
        const g = plate.glow
        const colorHex = parseInt(g.color.replace('#', ''), 16) || 0xffb548
        specs.push({
          id: g.id * 19 + 5,
          x: g.x,
          y: elevationY(scene, g.x, g.y) + (g.lift ?? 0.85),
          z: g.y,
          radius: g.radius * 2.1,
          color: colorHex,
          intensity: 1.15 * darkBoost * softScale,
          flicker: true,
          shadow: false,
          flameKind: 'candle',
          flameSize: 0.22,
        })
      }

      for (const actor of light.actors) {
        if (powered.has(actor.id)) continue
        if (actor.scenery !== 'amethyst' && actor.scenery !== 'crystal') continue
        const m = mineral(scene, actor.id)
        if (!m) continue
        const colorHex = parseInt(m.color.replace('#', ''), 16) || 0x89d6ff
        specs.push({
          id: actor.id * 23 + 11,
          x: m.x,
          y: elevationY(scene, m.x, m.y) + 0.75,
          z: m.y,
          radius: m.radius * 2.0,
          color: colorHex,
          intensity: 2.1 * darkBoost * softScale,
          flicker: false,
          shadow: false,
          flameKind: 'magic',
          flameSize: 0.45,
        })
      }

      // Register ALL flame & magic visuals (not limited to the 16 GPU PointLight cap)
      for (const spec of specs) {
        if (!spec.flameKind || this.flames.length >= MAX_FLAMES) continue
        this.flames.push({
          pos: new THREE.Vector3(spec.x, spec.y, spec.z),
          baseX: spec.x,
          baseY: spec.y,
          baseZ: spec.z,
          kind: spec.flameKind,
          size: spec.flameSize ?? 0.3,
          color: new THREE.Color(spec.color),
          phase: (spec.id * 1.618) % 6.283,
          carrier: spec.carrier,
        })
      }
    }

    const maxLights = options.quality === 'low' ? 8 : 16
    const maxShadowPoints = scene.pitch === 1 || options.quality === 'off' ? 0
      : options.quality === 'low' ? 1 : options.quality === 'balanced' ? 2 : options.quality === 'high' ? 4 : 3
    // Keep active torches and hearths ahead of decorative sources even
    // when a large scene exhausts the shadow map budget.
    const priority = (s: LightSpec) => s.shadow ? s.flameKind === 'hearth' || s.flameKind === 'torch' ? 2 : 1 : 0
    specs.sort((a, b) => priority(b) - priority(a))
    const active = specs.slice(0, maxLights)
    let shadowUsed = 0
    this.shadowFixtures.clear()

    for (let i = 0; i < active.length; i++) {
      const spec = active[i]
      let entry = this.pool[i]
      if (!entry) {
        const pl = new THREE.PointLight(0xffffff, 0, 8, 1.7)
        pl.shadow.mapSize.set(256, 256)
        pl.shadow.bias = -0.001
        pl.shadow.camera.near = .08
        pl.shadow.radius = 4
        pl.shadow.camera.layers.set(1)
        this.group.add(pl)
        entry = {
          id: spec.id,
          light: pl,
          baseX: 0,
          baseY: 0,
          baseZ: 0,
          baseIntensity: 0,
          haloOpacity: 0.2,
          haloSize: 1.5,
          color: new THREE.Color(),
          flicker: false,
          phase: (spec.id * 1.618) % 6.283,
        }
        this.pool.push(entry)
      }

      entry.id = spec.id
      entry.baseX = spec.x
      entry.baseY = spec.y
      entry.baseZ = spec.z
      entry.baseIntensity = spec.intensity
      entry.haloOpacity = Math.min(0.32, 0.045 + spec.intensity * 0.05)
      entry.haloSize = Math.min(2.8, 0.9 + spec.radius * 0.18)
      entry.color.setHex(spec.color)
      entry.flicker = spec.flicker
      entry.carrier = spec.carrier

      entry.light.color.copy(entry.color)
      entry.light.distance = spec.radius
      entry.light.intensity = spec.intensity
      entry.light.position.set(spec.x, spec.y, spec.z)
      entry.light.visible = true

      const wantShadow = spec.shadow && shadowUsed < maxShadowPoints
      if (wantShadow) {
        shadowUsed++
        if (spec.carrier !== undefined) this.shadowFixtures.add(spec.carrier)
      }
      entry.light.castShadow = wantShadow
      // Only this light ignores its own fixture. Other lamps and the sun
      // still cast the silhouette of the same sprite.
      entry.light.shadow.camera.userData.fixture = spec.carrier
    }

    for (let i = active.length; i < this.pool.length; i++) {
      this.pool[i].light.visible = false
      this.pool[i].light.intensity = 0
      this.pool[i].light.castShadow = false
    }
    this.activeCount = active.length
  }

  // Read actual positions after the frame update for browser diagnostics.
  carriedOffsets() {
    const positions = new Map<number, number>()
    for (const { carrier, light, baseX } of this.pool) {
      if (light.visible && carrier !== undefined) positions.set(carrier, light.position.x - baseX)
    }
    return positions
  }

  update(time: number, dt: number, offsets: ReadonlyMap<number, { x: number; y: number }>, pitch: number, motion: boolean, lightning: number, wind = 0) {
    const weight = motion && this.changeLeft > 0 ? Math.min(1, dt / this.changeLeft) : 1
    this.changeLeft = motion ? Math.max(0, this.changeLeft - dt) : 0
    this.hemi.color.lerp(this.targetSky, weight)
    this.hemi.groundColor.lerp(this.targetGround, weight)
    this.sun.color.lerp(this.targetSun, weight)
    this.diffuse = THREE.MathUtils.lerp(this.diffuse, this.targetIntensity, weight)
    this.hemi.intensity = this.diffuse + lightning * 2.5
    this.sun.intensity = THREE.MathUtils.lerp(this.sun.intensity, this.targetDirect, weight)
    const waterLights = this.waterLights
    waterLights.length = 0
    this.shadowsDirty = false

    for (let i = 0; i < this.activeCount; i++) {
      const entry = this.pool[i]
      let x = entry.baseX
      let z = entry.baseZ
      if (entry.carrier !== undefined) {
        const off = offsets.get(entry.carrier)
        if (off) {
          x += off.x
          z += off.y / Math.max(0.1, pitch)
        }
      }
      const wave = entry.flicker && motion
        ? 1 + 0.11 * Math.sin(time * 7.3 + entry.phase) + 0.06 * Math.sin(time * 14.1 + entry.phase * 2.1)
        : 1
      const intensity = entry.baseIntensity * wave
      const lp = entry.light.position
      if (lp.x !== x || lp.y !== entry.baseY || lp.z !== z) {
        lp.set(x, entry.baseY, z)
        if (entry.light.castShadow) this.shadowsDirty = true
      }
      entry.light.intensity = intensity
      const haloScale = entry.haloSize * (0.85 + 0.15 * wave)
      const o3 = i * 3
      const o4 = i * 4
      this.haloPositions[o3] = x
      this.haloPositions[o3 + 1] = entry.baseY
      this.haloPositions[o3 + 2] = z
      this.haloColors[o4] = entry.color.r
      this.haloColors[o4 + 1] = entry.color.g
      this.haloColors[o4 + 2] = entry.color.b
      this.haloColors[o4 + 3] = entry.haloOpacity
      this.haloSizes[i] = haloScale

      if (waterLights.length < 4) {
        const slot = this.waterLightPool[waterLights.length]
        slot.pos.copy(lp)
        slot.color.copy(entry.color)
        slot.intensity = intensity * 0.35
        waterLights.push(slot)
      }
    }

    this.haloMesh.visible = this.activeCount > 0
    if (this.activeCount > 0) {
      this.haloGeo.instanceCount = this.activeCount
      this.haloPosAttr.clearUpdateRanges()
      this.haloPosAttr.addUpdateRange(0, this.activeCount * 3)
      this.haloPosAttr.needsUpdate = true
      this.haloColorAttr.clearUpdateRanges()
      this.haloColorAttr.addUpdateRange(0, this.activeCount * 4)
      this.haloColorAttr.needsUpdate = true
      this.haloSizeAttr.clearUpdateRanges()
      this.haloSizeAttr.addUpdateRange(0, this.activeCount)
      this.haloSizeAttr.needsUpdate = true
    }

    // Update instanced 3D procedural flames & arcane glints (single draw call)
    const flameCount = pitch < 1 && options.quality !== 'off' ? this.flames.length : 0
    this.flameMesh.visible = flameCount > 0
    if (flameCount > 0) {
      this.flameMat.uniforms.uTime.value = motion ? time : 0
      this.flameMat.uniforms.uWind.value = wind
      this.flameMat.uniforms.uPitch.value = pitch
      const alphaScale = options.contrast ? 0.55 : 0.92
      for (let i = 0; i < flameCount; i++) {
        const f = this.flames[i]
        let fx = f.baseX
        let fz = f.baseZ
        if (f.carrier !== undefined) {
          const off = offsets.get(f.carrier)
          if (off) {
            fx += off.x
            fz += off.y / Math.max(0.1, pitch)
          }
        }
        f.pos.set(fx, f.baseY, fz)
        const o3 = i * 3
        const o4 = i * 4
        this.flameOrigins[o3] = fx
        this.flameOrigins[o3 + 1] = f.baseY - f.size * 0.22 * Math.sqrt(1 - pitch * pitch)
        this.flameOrigins[o3 + 2] = fz + f.size * 0.22 * pitch
        this.flameMetas[o4] = f.size
        this.flameMetas[o4 + 1] = f.phase
        this.flameMetas[o4 + 2] = f.kind === 'hearth' ? 0 : f.kind === 'torch' ? 1 : f.kind === 'candle' ? 2 : 3
        this.flameMetas[o4 + 3] = alphaScale
        this.flameColors[o3] = f.color.r
        this.flameColors[o3 + 1] = f.color.g
        this.flameColors[o3 + 2] = f.color.b
      }
      this.flameGeo.instanceCount = flameCount
      this.flameOriginAttr.clearUpdateRanges()
      this.flameOriginAttr.addUpdateRange(0, flameCount * 3)
      this.flameOriginAttr.needsUpdate = true
      this.flameMetaAttr.clearUpdateRanges()
      this.flameMetaAttr.addUpdateRange(0, flameCount * 4)
      this.flameMetaAttr.needsUpdate = true
      this.flameColorAttr.clearUpdateRanges()
      this.flameColorAttr.addUpdateRange(0, flameCount * 3)
      this.flameColorAttr.needsUpdate = true
    }

    if (this.flashFade > 0) {
      this.flashFade = Math.max(0, this.flashFade - dt * 2.8)
      this.flashLight.intensity = this.flashFade * this.flashFade * 6.0
    } else {
      this.flashLight.intensity = 0
    }

    return waterLights
  }

  hasAnimatedLights(motion: boolean): boolean {
    if (this.flashFade > 0) return true
    if (!motion) return false
    if (this.changeLeft > 0) return true
    if (this.flames.length > 0 && options.quality !== 'off') return true
    for (let i = 0; i < this.activeCount; i++) {
      if (this.pool[i].flicker) return true
    }
    return false
  }

  destroy() {
    this.sun.shadow.dispose()
    this.glowTexture.dispose()
    this.flameGeo.dispose()
    this.flameMat.dispose()
    this.haloGeo.dispose()
    this.haloMat.dispose()
    for (const entry of this.pool) {
      entry.light.shadow.dispose()
    }
    this.pool.length = 0
  }
}
