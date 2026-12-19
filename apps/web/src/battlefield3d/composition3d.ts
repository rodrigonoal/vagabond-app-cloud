import * as THREE from 'three'
import { CanvasRenderer, Container, Graphics, type MeshSimple, type Sprite, type Texture } from 'pixi.js'
import { Actors } from '../battlefield/actors'
import { Effects } from '../battlefield/effects'
import { Wakes } from '../battlefield/immersion'
import { LightField } from '../battlefield/light-field'
import type { Motion, Trip } from '../battlefield/motion'
import { Plates, type Plate } from '../battlefield/plates'
import { actorBounds, type BattlefieldScene } from '../battlefield/scene'
import { Tactical, hexCell, type Aim } from '../battlefield/tactical'
import { Textures } from '../battlefield/textures'
import { tempo } from '../sheet/gm-living'
import { surfaceSamples, type surfaceField } from '../sheet/gm-surface-light'
import { elevationY } from './terrain3d'

type View = { x: number; y: number; width: number; height: number }
type Card = {
  sprite: Sprite
  plate: Plate
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshLambertMaterial>
  original: Texture
  pose?: Texture
  animated?: THREE.Texture
  poseMaps?: Map<Texture['source'], { map: THREE.Texture; cleanup: () => void }>
  originalMap: THREE.Texture
  floor: boolean
  placed: boolean
  lx: number
  ly: number
  lrot: number
  lsx: number
  lsy: number
  lax: number
  lay: number
  ltw: number
  lth: number
  lpitch: number
}

export class Composition3D {
  readonly group = new THREE.Group()
  readonly actors = new Actors()
  readonly pieces = new Plates()
  readonly textures = new Textures()
  readonly effects: Effects
  readonly wakes = new Wakes()
  readonly field = new LightField()
  private filmMaps = new Map<HTMLCanvasElement, THREE.CanvasTexture>()
  private exposed?: THREE.DataTexture
  private weather?: BattlefieldScene['weather']
  private film = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false,
    uniforms: {
      first: { value: null }, last: { value: null }, weight: { value: 0 },
      exposed: { value: null }, wetness: { value: 0 }, clock: { value: 0 },
    },
    vertexShader: `varying vec2 coords, ground;
      void main() {
        coords = uv;
        ground = (modelMatrix * vec4(position, 1.0)).xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `varying vec2 coords, ground;
      uniform sampler2D first, last, exposed;
      uniform float weight, wetness, clock;
      void main() {
        vec4 start = texture2D(first, coords);
        vec4 end = texture2D(last, coords);
        gl_FragColor = mix(start, end, weight);
        gl_FragColor.a *= 0.62;
        if (wetness > 0.0) {
          vec2 cell = ground / vec2(textureSize(exposed, 0));
          float wet = texture2D(exposed, cell).r * wetness;
          vec2 pixel = floor(ground * vec2(9.0, 24.0));
          float phase = fract(sin(dot(pixel, vec2(12.9898, 78.233))) * 43758.5453);
          float light = dot(gl_FragColor.rgb, vec3(0.35, 0.55, 0.1));
          float glint = wet * (0.14 + 0.86 * smoothstep(0.015, 0.35, light)) * smoothstep(0.83, 1.0, phase)
            * (0.65 + 0.35 * sin(phase * 53.0 + clock * 2.0));
          gl_FragColor.rgb += glint * (vec3(0.09, 0.14, 0.21) + 0.45 * gl_FragColor.rgb);
          gl_FragColor.a += glint * 0.21;
        }
        #include <colorspace_fragment>
      }`,
  }))
  private guides = new Tactical()
  private root = new Container()
  private grid = new Graphics()
  private gridKey = ''
  private renderer = new CanvasRenderer()
  private surface = document.createElement('canvas')
  private overlay = new THREE.CanvasTexture(this.surface)
  private plane = new THREE.PlaneGeometry()
  private ink = new THREE.Mesh(this.plane, new THREE.MeshBasicMaterial({
    map: this.overlay, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
  }))
  private cards = new Map<string, Card>()
  private dynamicCards: Card[] = []
  private plateSprites = new Set<Sprite>()
  private maps = new Map<Texture['source'], THREE.Texture>()
  private fxMaps = new Map<Texture['source'], { map: THREE.Texture; cleanup: () => void }>()
  private whiteTexture = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat)
  private fxGroup = new THREE.Group()
  private fxCapacity = 256
  private fxPos!: Float32Array
  private fxUv!: Float32Array
  private fxCol!: Float32Array
  private fxGeo = new THREE.BufferGeometry()
  private fxPosAttr!: THREE.BufferAttribute
  private fxUvAttr!: THREE.BufferAttribute
  private fxColAttr!: THREE.BufferAttribute
  private fxMaterials: THREE.ShaderMaterial[] = []
  private fxMatIndex = new Map<THREE.Texture, { normal?: number; additive?: number }>()
  private freeFxSlots: number[] = []
  private fxMesh!: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial[]>
  private fxSprites: Sprite[] = []
  private tmpColor = new THREE.Color()
  private darkTint = new THREE.Color(0xb9c7ff)
  private dirty = true
  private lastAim?: Aim
  private lastView = { x: NaN, y: NaN, width: NaN, height: NaN }
  private lastCell = NaN
  private lastGuides?: BattlefieldScene['guides']
  private lastGround?: BattlefieldScene['light']['ground']
  private lastPaused = ''
  private lastHover = ''
  private lastHex?: boolean
  private hover = ''
  private volleys = new Map<MeshSimple, THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>>()
  shadowsDirty = false

  private board: HTMLElement
  private invalidate: () => void

  constructor(board: HTMLElement, invalidate: () => void) {
    this.board = board
    this.invalidate = invalidate
    this.effects = new Effects(board, this.pieces, this.actors, invalidate, volley => this.addVolley(volley))
    this.root.addChild(this.pieces)
    this.grid.zIndex = -3
    this.pieces.addChild(this.grid, this.guides.ghost, this.guides.floor, this.guides.over, this.guides.preview)
    this.overlay.colorSpace = THREE.SRGBColorSpace
    this.overlay.generateMipmaps = false
    this.overlay.minFilter = THREE.LinearFilter
    this.whiteTexture.colorSpace = THREE.SRGBColorSpace
    this.whiteTexture.needsUpdate = true
    this.initFxBuffers(this.fxCapacity)
    this.fxGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity)
    this.fxMesh = new THREE.Mesh(this.fxGeo, this.fxMaterials)
    this.fxMesh.frustumCulled = false
    this.fxMesh.visible = false
    this.fxMesh.renderOrder = 200001
    this.fxGroup.scale.y = -1
    this.fxGroup.add(this.fxMesh)
    this.ink.renderOrder = 200000
    this.ink.visible = false
    this.film.visible = false
    this.film.renderOrder = -2
    this.film.rotation.x = -Math.PI / 2
    this.group.add(this.ink, this.film, this.fxGroup)
  }

  private initFxBuffers(capacity: number) {
    this.fxCapacity = capacity
    this.fxPos = new Float32Array(capacity * 8)
    this.fxUv = new Float32Array(capacity * 8)
    this.fxCol = new Float32Array(capacity * 16)
    const indices = new Uint32Array(capacity * 6)
    for (let i = 0; i < capacity; i++) {
      const v = i * 4
      const idx = i * 6
      indices[idx] = v
      indices[idx + 1] = v + 1
      indices[idx + 2] = v + 2
      indices[idx + 3] = v
      indices[idx + 4] = v + 2
      indices[idx + 5] = v + 3
    }
    this.fxPosAttr = new THREE.BufferAttribute(this.fxPos, 2).setUsage(THREE.DynamicDrawUsage)
    this.fxUvAttr = new THREE.BufferAttribute(this.fxUv, 2).setUsage(THREE.DynamicDrawUsage)
    this.fxColAttr = new THREE.BufferAttribute(this.fxCol, 4).setUsage(THREE.DynamicDrawUsage)
    this.fxGeo.setAttribute('position', this.fxPosAttr)
    this.fxGeo.setAttribute('uv', this.fxUvAttr)
    this.fxGeo.setAttribute('aColor', this.fxColAttr)
    this.fxGeo.setIndex(new THREE.BufferAttribute(indices, 1))
  }

  async start() {
    await this.renderer.init({ canvas: this.surface, width: 1, height: 1, backgroundAlpha: 0,
      resolution: Math.min(devicePixelRatio, 2), eventMode: 'none', antialias: false })
    this.board.addEventListener('battlefield-flank', this.focus)
    this.focus()
  }

  private focus = () => {
    this.hover = Array.from(this.board.querySelectorAll<HTMLElement>('[data-threatening]'), marker => marker.dataset.token).join(',')
    this.refresh()
  }

  private addVolley(volley: MeshSimple) {
    const { source, frame } = volley.texture
    const map = new THREE.Texture(source.resource)
    map.colorSpace = THREE.SRGBColorSpace
    map.flipY = false
    map.repeat.set(frame.width / source.width, frame.height / source.height)
    map.offset.set(frame.x / source.width, frame.y / source.height)
    map.minFilter = map.magFilter = THREE.NearestFilter
    map.generateMipmaps = false
    map.needsUpdate = true
    const geometry = new THREE.BufferGeometry()
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity)
    geometry.setAttribute('position', new THREE.BufferAttribute(volley.vertices, 2).setUsage(THREE.DynamicDrawUsage))
    geometry.setAttribute('uv', new THREE.BufferAttribute(volley.geometry.uvs, 2))
    geometry.setIndex(new THREE.BufferAttribute(volley.geometry.indices, 1))
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
      map, transparent: true, toneMapped: false, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    }))
    mesh.frustumCulled = false
    mesh.material.forceSinglePass = true
    mesh.scale.y = -1
    mesh.renderOrder = volley.zIndex
    this.volleys.set(volley, mesh)
    this.group.add(mesh)
  }

  private removeVolley(volley: MeshSimple) {
    const mesh = this.volleys.get(volley)!
    this.group.remove(mesh)
    mesh.geometry.dispose()
    mesh.material.map?.dispose()
    mesh.material.dispose()
    this.volleys.delete(volley)
  }

  private refresh = () => {
    this.dirty = true
    this.invalidate()
  }

  updateFilm(scene: BattlefieldScene, time: number, wetness: number) {
    this.field.update()
    const pair = this.field.projectedFilm
    this.film.visible = !!pair
    if (!pair) return
    const { pitch, weather, columns, rows } = scene
    const uniforms = this.film.material.uniforms
    uniforms.clock.value = time
    uniforms.wetness.value = wetness
    if (wetness && (this.weather !== weather || this.exposed?.image.width !== columns || this.exposed.image.height !== rows)) {
      this.weather = weather
      this.exposed?.dispose()
      const cells = new Uint8Array(columns * rows).fill(255)
      for (const point of weather?.sheltered ?? []) cells[point.y * columns + point.x] = 0
      this.exposed = new THREE.DataTexture(cells, columns, rows, THREE.RedFormat)
      this.exposed.needsUpdate = true
      uniforms.exposed.value = this.exposed
    }
    const { position, scale } = this.field.mesh
    this.film.position.set(position.x + scale.x / 2, 0, (position.y + scale.y / 2) / pitch)
    this.film.scale.set(scale.x, scale.y / pitch, 1)
    const { first, last, weight } = this.film.material.uniforms
    const mapFor = (canvas: HTMLCanvasElement) => {
      let texture = this.filmMaps.get(canvas)
      if (!texture) {
        texture = new THREE.CanvasTexture(canvas)
        texture.colorSpace = THREE.SRGBColorSpace
        texture.generateMipmaps = false
        texture.minFilter = THREE.LinearFilter
        this.filmMaps.set(canvas, texture)
      }
      return texture
    }
    first.value = mapFor(pair.start)
    last.value = mapFor(pair.end)
    weight.value = pair.weight
    for (const [source, texture] of this.filmMaps) if (source !== pair.start && source !== pair.end) {
      texture.dispose()
      this.filmMaps.delete(source)
    }
  }

  sync(scene: BattlefieldScene) {
    this.dirty = true
    this.guides.placement(scene.guides, scene.light.ground, this.textures, this.refresh)
  }

  private remove(card: Card) {
    this.group.remove(card.mesh)
    card.mesh.material.dispose()
    if (card.poseMaps) {
      for (const entry of [...card.poseMaps.values()]) entry.cleanup()
      card.poseMaps.clear()
    }
    this.cards.delete(card.plate.key)
  }

  private poseTexture(card: Card, source: Texture['source']): THREE.Texture {
    const maps = (card.poseMaps ??= new Map())
    const existing = maps.get(source)
    if (existing) return existing.map
    const map = new THREE.Texture(source.resource)
    map.colorSpace = THREE.SRGBColorSpace
    map.minFilter = map.magFilter = THREE.NearestFilter
    map.generateMipmaps = false
    map.needsUpdate = true
    const update = () => {
      map.needsUpdate = true
      if (card.mesh.castShadow) this.shadowsDirty = true
    }
    const cleanup = () => {
      source.off('update', update)
      source.off('destroy', cleanup)
      if (maps.get(source)?.map === map) {
        maps.delete(source)
        map.dispose()
      }
    }
    source.on('update', update)
    source.on('destroy', cleanup)
    maps.set(source, { map, cleanup })
    return map
  }

  private fxTexture(source: Texture['source']): THREE.Texture {
    const existing = this.fxMaps.get(source)
    if (existing) return existing.map
    const res = source.resource
    let map: THREE.Texture
    if (
      res instanceof HTMLCanvasElement ||
      res instanceof HTMLImageElement ||
      res instanceof ImageBitmap ||
      (typeof OffscreenCanvas !== 'undefined' && res instanceof OffscreenCanvas)
    ) {
      map = new THREE.Texture(res)
    } else if (res instanceof Uint8Array || res instanceof Uint8ClampedArray) {
      map = new THREE.DataTexture(res, source.pixelWidth || 1, source.pixelHeight || 1, THREE.RGBAFormat)
    } else {
      return this.whiteTexture
    }
    map.colorSpace = THREE.SRGBColorSpace
    map.flipY = false
    map.minFilter = map.magFilter = source.scaleMode === 'nearest' ? THREE.NearestFilter : THREE.LinearFilter
    map.generateMipmaps = false
    map.needsUpdate = true
    const update = () => { map.needsUpdate = true }
    const cleanup = () => {
      source.off('update', update)
      source.off('destroy', cleanup)
      if (this.fxMaps.get(source)?.map === map) {
        this.fxMaps.delete(source)
        const slots = this.fxMatIndex.get(map)
        if (slots) {
          for (const index of [slots.normal, slots.additive]) {
            if (index === undefined) continue
            this.fxMaterials[index].uniforms.uMap.value = null
            this.freeFxSlots.push(index)
          }
          this.fxMatIndex.delete(map)
        }
        map.dispose()
      }
    }
    source.on('update', update)
    source.on('destroy', cleanup)
    this.fxMaps.set(source, { map, cleanup })
    return map
  }

  private fxMaterial(map: THREE.Texture, additive: boolean): number {
    const slots = this.fxMatIndex.get(map) ?? {}
    const key = additive ? 'additive' : 'normal'
    const existing = slots[key]
    if (existing !== undefined) return existing
    const index = this.freeFxSlots.pop() ?? this.fxMaterials.length
    const material = this.fxMaterials[index] ?? new THREE.ShaderMaterial({
      uniforms: { uMap: { value: map } },
      vertexShader: `attribute vec4 aColor;
        varying vec2 vUv;
        varying vec4 vColor;
        void main() {
          vUv = uv;
          vColor = aColor;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy, 0.0, 1.0);
        }`,
      fragmentShader: `uniform sampler2D uMap;
        varying vec2 vUv;
        varying vec4 vColor;
        void main() {
          gl_FragColor = texture2D(uMap, vUv) * vColor;
          #include <colorspace_fragment>
        }`,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
      forceSinglePass: true,
    })
    material.uniforms.uMap.value = map
    material.blending = additive ? THREE.AdditiveBlending : THREE.NormalBlending
    this.fxMaterials[index] = material
    slots[key] = index
    this.fxMatIndex.set(map, slots)
    return index
  }

  private renderFxBatch() {
    const list = this.fxSprites
    const count = list.length
    if (!count) {
      this.fxMesh.visible = false
      return
    }
    if (count > 1) list.sort((a, b) => a.zIndex - b.zIndex)
    if (count > this.fxCapacity) {
      let next = this.fxCapacity
      while (next < count) next *= 2
      this.fxGeo.dispose()
      this.initFxBuffers(next)
    }
    this.fxGeo.clearGroups()
    const pos = this.fxPos
    const uv = this.fxUv
    const col = this.fxCol
    let quads = 0
    let groupMat = -1
    let groupStart = 0
    for (let i = 0; i < count; i++) {
      const sprite = list[i]
      const texture = sprite.texture
      const w = texture.width
      const h = texture.height
      if (!w || !h) continue
      const source = texture.source
      const map = this.fxTexture(source)
      const matIdx = this.fxMaterial(map, sprite.blendMode === 'add')
      if (matIdx !== groupMat) {
        if (groupMat !== -1) this.fxGeo.addGroup(groupStart * 6, (quads - groupStart) * 6, groupMat)
        groupMat = matIdx
        groupStart = quads
      }
      let u0 = 0, v0 = 0, u1 = 1, v1 = 1
      if (map !== this.whiteTexture && source.width && source.height) {
        const frame = texture.frame
        u0 = frame.x / source.width
        u1 = (frame.x + frame.width) / source.width
        v0 = frame.y / source.height
        v1 = (frame.y + frame.height) / source.height
      }
      sprite.updateLocalTransform()
      const { a, b, c, d } = sprite.localTransform
      const x0 = -sprite.anchor.x * w
      const x1 = x0 + w
      const y0 = -sprite.anchor.y * h
      const y1 = y0 + h
      const sx = sprite.x
      const sy = sprite.y
      const p = quads * 8
      pos[p] = sx + a * x0 + c * y0; pos[p + 1] = sy + b * x0 + d * y0
      pos[p + 2] = sx + a * x1 + c * y0; pos[p + 3] = sy + b * x1 + d * y0
      pos[p + 4] = sx + a * x1 + c * y1; pos[p + 5] = sy + b * x1 + d * y1
      pos[p + 6] = sx + a * x0 + c * y1; pos[p + 7] = sy + b * x0 + d * y1
      uv[p] = u0; uv[p + 1] = v0
      uv[p + 2] = u1; uv[p + 3] = v0
      uv[p + 4] = u1; uv[p + 5] = v1
      uv[p + 6] = u0; uv[p + 7] = v1
      const tint = typeof sprite.tint === 'number' ? sprite.tint : 0xffffff
      this.tmpColor.setHex(tint)
      const r = this.tmpColor.r, g = this.tmpColor.g, bl = this.tmpColor.b, al = sprite.alpha
      const ci = quads * 16
      col[ci] = r; col[ci + 1] = g; col[ci + 2] = bl; col[ci + 3] = al
      col[ci + 4] = r; col[ci + 5] = g; col[ci + 6] = bl; col[ci + 7] = al
      col[ci + 8] = r; col[ci + 9] = g; col[ci + 10] = bl; col[ci + 11] = al
      col[ci + 12] = r; col[ci + 13] = g; col[ci + 14] = bl; col[ci + 15] = al
      quads++
    }
    if (!quads) {
      this.fxMesh.visible = false
      return
    }
    this.fxGeo.addGroup(groupStart * 6, (quads - groupStart) * 6, groupMat)
    this.fxGeo.setDrawRange(0, quads * 6)
    this.fxPosAttr.clearUpdateRanges()
    this.fxPosAttr.addUpdateRange(0, quads * 8)
    this.fxPosAttr.needsUpdate = true
    this.fxUvAttr.clearUpdateRanges()
    this.fxUvAttr.addUpdateRange(0, quads * 8)
    this.fxUvAttr.needsUpdate = true
    this.fxColAttr.clearUpdateRanges()
    this.fxColAttr.addUpdateRange(0, quads * 16)
    this.fxColAttr.needsUpdate = true
    this.fxMesh.visible = true
  }

  bind(scene: BattlefieldScene, plates: Plate[], receivers?: ReturnType<typeof surfaceField>) {
    const retained = new Set<Texture['source']>()
    this.plateSprites.clear()
    const dark = scene.lighting?.ambient === 'dark'
    const dim = scene.lighting?.ambient === 'dim'
    const unlit = scene.lighting?.level === 'off'
    const actorById = receivers ? new Map(scene.light.actors.map((a) => [a.id, a])) : undefined
    for (const card of this.cards.values()) if (card.sprite.destroyed) this.remove(card)
    for (const plate of plates) {
      const sprite = this.pieces.spriteFor(plate.key)!
      sprite.renderable = false
      this.plateSprites.add(sprite)
      const original = sprite.texture
      const source = original.source
      retained.add(source)
      let originalMap = this.maps.get(source)
      if (!originalMap) {
        originalMap = new THREE.Texture(source.resource)
        originalMap.colorSpace = THREE.SRGBColorSpace
        originalMap.generateMipmaps = false
        originalMap.magFilter = originalMap.minFilter = plate.smooth ? THREE.LinearFilter : THREE.NearestFilter
        originalMap.needsUpdate = true
        this.maps.set(source, originalMap)
      }
      const actor = plate.key.startsWith('actor')
      const floor = !actor && plate.z <= 2 && !plate.key.startsWith('wall/')
      const relief = plate.key.startsWith('cut') || plate.key.startsWith('access')
      const glow =
        plate.key.endsWith('-light') ||
        plate.art.startsWith('mask/') ||
        (actor && plate.key.includes('/'))
      let card = this.cards.get(plate.key)
      if (!card || card.originalMap !== originalMap || card.sprite !== sprite) {
        if (card) this.remove(card)
        const material = new THREE.MeshLambertMaterial({
          map: originalMap, emissiveMap: originalMap, toneMapped: false, transparent: true,
          depthTest: floor && plate.z < 0 && !relief, depthWrite: false,
          alphaTest: plate.smooth || glow ? 0.001 : 0.04, shadowSide: THREE.DoubleSide,
        })
        const mesh = new THREE.Mesh(this.plane, material)
        mesh.matrixAutoUpdate = false
        card = {
          sprite, plate, mesh, original, originalMap, floor,
          placed: false, lx: NaN, ly: NaN, lrot: NaN, lsx: NaN, lsy: NaN,
          lax: NaN, lay: NaN, ltw: NaN, lth: NaN, lpitch: NaN,
        }
        this.cards.set(plate.key, card)
        this.group.add(mesh)
      }
      card.plate = plate
      card.original = original
      card.floor = floor
      card.placed = false
      const material = card.mesh.material
      const tint = plate.tint ?? 0xffffff
      if (glow) {
        material.color.setHex(0x000000)
        material.emissive.setHex(0xffffff)
        material.emissiveIntensity = plate.key.endsWith('-glint') ? 1.2 : dark ? 1.45 : dim ? 1.25 : 1.12
      } else if (unlit) {
        material.color.setHex(0x000000)
        material.emissive.setHex(tint)
        material.emissiveIntensity = 1
      } else if (actor) {
        const actorId = Number(plate.key.slice(5))
        const lightActor = actorById?.get(actorId)
        if (receivers && lightActor) {
          const { sample } = surfaceSamples(receivers, lightActor)
          const [r, g, b] = sample(0.5, 0.55)
          const sr = Math.min(1, r / 255)
          const sg = Math.min(1, g / 255)
          const sb = Math.min(1, b / 255)
          material.emissive.setRGB(sr, sg, sb)
          material.emissiveIntensity = dark ? 0.34 : dim ? 0.52 : 0.72
          material.color.setHex(tint).multiplyScalar(dark ? 0.85 : dim ? 0.62 : 0.34)
        } else {
          material.emissive.setHex(tint)
          if (dark) material.emissive.multiplyScalar(0.32)
          else if (dim) material.emissive.multiplyScalar(0.58)
          material.emissiveIntensity = dark ? 0.42 : dim ? 0.62 : 0.75
          material.color.setHex(tint).multiplyScalar(dark ? 0.82 : dim ? 0.58 : 0.32)
        }
      } else {
        material.color.setHex(tint).multiplyScalar(dark ? 0.9 : 0.75)
        material.emissive.setHex(tint)
        if (dark) material.emissive.multiply(this.darkTint)
        material.emissiveIntensity = dark ? 0.19 : dim ? 0.36 : 0.52
      }
      card.mesh.castShadow = !floor && scene.pitch < 1 && !glow && !plate.smooth
      card.mesh.receiveShadow = !unlit && !glow
      this.place(card, scene, false)
    }
    this.dynamicCards.length = 0
    for (const card of this.cards.values()) {
      if (card.plate.z > 0) this.dynamicCards.push(card)
    }
    for (const [source, map] of this.maps) if (!retained.has(source)) {
      map.dispose()
      this.maps.delete(source)
    }
    this.effects.sync(scene)
    this.actors.syncIdle(this.board, scene, this.pieces, this.invalidate)
    this.textures.sweep()
    this.dirty = true
  }

  private place(card: Card, scene: BattlefieldScene, trackShadow = false) {
    const { sprite, mesh, floor, originalMap } = card
    if (sprite.destroyed || !sprite.visible) {
      if (mesh.visible) {
        mesh.visible = false
        if (trackShadow && mesh.castShadow) this.shadowsDirty = true
      }
      return
    }
    if (!mesh.visible) {
      mesh.visible = true
      if (trackShadow && mesh.castShadow) this.shadowsDirty = true
    }
    const texture = sprite.texture
    const source = texture.source
    const frame = texture.frame
    if (texture !== card.pose) {
      card.pose = texture
      card.animated = source.resource !== originalMap.image || frame.height !== source.height
        ? this.poseTexture(card, source)
        : undefined
      mesh.material.map = mesh.material.emissiveMap = card.animated ?? originalMap
      if (trackShadow && mesh.castShadow) this.shadowsDirty = true
    }
    if (card.animated) {
      const ry = frame.height / source.height
      if (card.animated.repeat.y !== ry) {
        card.animated.repeat.y = ry
        card.animated.offset.y = 1 - ry
        if (trackShadow && mesh.castShadow) this.shadowsDirty = true
      }
    }
    if (mesh.renderOrder !== sprite.zIndex) mesh.renderOrder = sprite.zIndex
    if (mesh.material.opacity !== sprite.alpha) mesh.material.opacity = sprite.alpha
    const pitch = scene.pitch
    const width = texture.width
    const height = texture.height
    const sx = sprite.scale.x
    const sy = sprite.scale.y
    const ax = sprite.anchor.x
    const ay = sprite.anchor.y
    if (
      card.placed &&
      card.lx === sprite.x &&
      card.ly === sprite.y &&
      card.lrot === sprite.rotation &&
      card.lsx === sx &&
      card.lsy === sy &&
      card.lax === ax &&
      card.lay === ay &&
      card.ltw === width &&
      card.lth === height &&
      card.lpitch === pitch
    ) return
    card.placed = true
    card.lx = sprite.x
    card.ly = sprite.y
    card.lrot = sprite.rotation
    card.lsx = sx
    card.lsy = sy
    card.lax = ax
    card.lay = ay
    card.ltw = width
    card.lth = height
    card.lpitch = pitch
    const slope = Math.sqrt(1 - pitch * pitch)
    const lift = floor ? 0.01 : elevationY(scene, sprite.x, sprite.y / pitch)
    const depth = (sprite.y + lift * slope) / pitch
    const down = floor ? 1 / pitch : pitch
    const rise = floor ? 0 : slope
    sprite.updateLocalTransform()
    const { a, b, c, d } = sprite.localTransform
    const across = (0.5 - ax) * width
    const along = (0.5 - ay) * height
    const offset = b * across + d * along
    mesh.matrix.set(
      a * width, -c * height, 0, sprite.x + a * across + c * along,
      -b * width * rise, d * height * rise, floor ? 1 : pitch, lift - offset * rise,
      b * width * down, -d * height * down, rise, depth + offset * down,
      0, 0, 0, 1,
    )
    mesh.matrixWorldNeedsUpdate = true
    if (trackShadow && mesh.castShadow) this.shadowsDirty = true
  }

  draw(scene: BattlefieldScene, view: View, cell: number, aim: Aim | undefined, offsets: Map<number, Motion>, trips: Trip[]) {
    this.actors.begin()
    const fade = this.pieces.travel(offsets, scene, undefined, actorBounds.get(this.board))
    if (trips.length) this.actors.walk(this.board, this.pieces, trips, tempo(this.board))
    const wakes = this.wakes.update(scene)
    const active = this.effects.update()
    for (const [volley, mesh] of this.volleys) {
      if (volley.destroyed) this.removeVolley(volley)
      else {
        mesh.visible = volley.visible
        if (volley.visible) {
          mesh.rotation.x = -Math.asin(scene.pitch)
          mesh.geometry.attributes.position.needsUpdate = true
        }
      }
    }
    this.actors.end(this.pieces)
    for (let i = 0; i < this.dynamicCards.length; i++) {
      this.place(this.dynamicCards[i], scene, true)
    }
    if (fade || wakes || active) this.invalidate()
    const { columns, rows, lines, pitch, hex } = scene
    this.fxGroup.rotation.x = -Math.asin(pitch)
    this.fxSprites.length = 0
    const children = this.pieces.children
    for (let i = 0; i < children.length; i++) {
      const child = children[i]
      if (
        child === this.grid ||
        child === this.guides.ghost ||
        child === this.guides.floor ||
        child === this.guides.over ||
        child === this.guides.preview ||
        this.plateSprites.has(child as Sprite)
      ) continue
      child.renderable = false
      if (child.visible && 'texture' in child) this.fxSprites.push(child as Sprite)
    }
    this.renderFxBatch()
    const viewChanged =
      this.lastView.x !== view.x ||
      this.lastView.y !== view.y ||
      this.lastView.width !== view.width ||
      this.lastView.height !== view.height ||
      this.lastCell !== cell
    const guidesChanged =
      this.lastGuides !== scene.guides ||
      this.lastGround !== scene.light.ground ||
      this.lastCell !== cell ||
      this.lastPaused !== this.effects.paused ||
      this.lastHover !== this.hover ||
      this.lastHex !== hex
    const aimChanged =
      this.lastAim !== aim ||
      this.lastGround !== scene.light.ground ||
      this.lastCell !== cell
    if (!this.dirty && !guidesChanged && !aimChanged && !viewChanged) return active
    this.lastView.x = view.x
    this.lastView.y = view.y
    this.lastView.width = view.width
    this.lastView.height = view.height
    this.lastCell = cell
    this.lastGuides = scene.guides
    this.lastGround = scene.light.ground
    this.lastPaused = this.effects.paused
    this.lastHover = this.hover
    this.lastHex = hex
    this.lastAim = aim
    const key = [columns, rows, pitch, hex, lines?.color, lines?.opacity, !!lines, cell].join('/')
    if (this.gridKey !== key) {
      this.gridKey = key
      this.grid.clear()
      if (lines) {
        if (hex) {
          for (let row = 0; row < rows; row++) for (let col = 0; col < columns; col++) hexCell(this.grid, { x: col, y: row }, pitch)
        } else {
          for (let col = 0; col <= columns; col++) this.grid.moveTo(col, 0).lineTo(col, rows * pitch)
          for (let row = 0; row <= rows; row++) this.grid.moveTo(0, row * pitch).lineTo(columns, row * pitch)
        }
        this.grid.stroke({ color: lines.color ?? '#1d203b', alpha: lines.opacity ?? 0.14, width: 1 / cell })
      }
    }
    if (guidesChanged || this.dirty) this.guides.update(scene.guides, scene.light.ground, cell, this.effects.paused, this.hover, hex)
    if (aimChanged || this.dirty) this.guides.aim(aim, scene.light.ground, cell)
    const hasOverlayContent =
      !!lines ||
      this.guides.ghost.visible ||
      this.guides.floor.context.instructions.length > 0 ||
      this.guides.over.context.instructions.length > 0 ||
      this.guides.preview.context.instructions.length > 0
    this.dirty = false
    if (!hasOverlayContent) {
      this.ink.visible = false
      return active
    }
    const { x, y, width, height } = view
    if (this.renderer.width !== width * this.renderer.resolution || this.renderer.height !== height * this.renderer.resolution) {
      this.overlay.dispose()
      this.renderer.resize(width, height)
    }
    this.root.position.set(x, y)
    this.root.scale.set(cell)
    this.renderer.render({ container: this.root, clear: true })
    this.overlay.needsUpdate = true
    this.ink.visible = true
    this.ink.rotation.x = -Math.asin(pitch)
    this.ink.scale.set(width / cell, height / cell, 1)
    const center = (height / 2 - y) / cell
    this.ink.position.set((width / 2 - x) / cell, -center * Math.sqrt(1 - pitch ** 2), center * pitch)
    return active
  }

  destroy() {
    this.board.removeEventListener('battlefield-flank', this.focus)
    this.wakes.destroy()
    this.actors.begin()
    this.actors.end(this.pieces)
    this.actors.destroy()
    this.field.destroy()
    this.exposed?.dispose()
    this.film.material.dispose()
    this.film.geometry.dispose()
    for (const texture of this.filmMaps.values()) texture.dispose()
    this.effects.destroy()
    for (const volley of this.volleys.keys()) this.removeVolley(volley)
    for (const card of this.cards.values()) this.remove(card)
    for (const map of this.maps.values()) map.dispose()
    this.maps.clear()
    for (const entry of [...this.fxMaps.values()]) entry.cleanup()
    this.fxMaps.clear()
    this.fxGeo.dispose()
    for (const mat of this.fxMaterials) mat.dispose()
    this.fxMaterials.length = 0
    this.fxMatIndex.clear()
    this.whiteTexture.dispose()
    this.pieces.waterlines.destroy()
    this.root.destroy({ children: true })
    this.textures.destroy()
    this.renderer.destroy()
    this.ink.material.dispose()
    this.overlay.dispose()
    this.plane.dispose()
  }
}