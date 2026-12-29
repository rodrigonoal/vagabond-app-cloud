import * as THREE from 'three'
import type { ProjectedSprite, SpriteFrame } from '../battlefield/sprites'
import type { Plate } from '../battlefield/plates'

export type AtlasRegion = {
  map: THREE.Texture
  u0: number
  u1: number
  vTop: number
  vBot: number
}

export class CardAtlas {
  private pages: {
    canvas: HTMLCanvasElement
    ctx: CanvasRenderingContext2D
    texture: THREE.CanvasTexture
    x: number
    y: number
    rowH: number
    dirty: boolean
  }[] = []
  private regions = new WeakMap<THREE.Texture, AtlasRegion>()
  private readonly size = 2048

  pack(map: THREE.Texture): AtlasRegion | undefined {
    const existing = this.regions.get(map)
    if (existing) return existing
    const res = map.image as HTMLImageElement | HTMLCanvasElement | ImageBitmap | undefined
    if (!res) return undefined
    const w = res instanceof HTMLImageElement ? res.naturalWidth : res.width
    const h = res instanceof HTMLImageElement ? res.naturalHeight : res.height
    if (!w || !h || w > 512 || h > 512) return undefined

    const pad = 2
    const pw = w + pad
    const ph = h + pad
    let page = this.pages[this.pages.length - 1]
    if (!page || (page.x + pw > this.size && page.y + page.rowH + ph > this.size)) {
      if (this.pages.length >= 4) return undefined
      const canvas = document.createElement('canvas')
      canvas.width = this.size
      canvas.height = this.size
      const ctx = canvas.getContext('2d')!
      ctx.imageSmoothingEnabled = false
      const texture = new THREE.CanvasTexture(canvas)
      texture.colorSpace = THREE.SRGBColorSpace
      texture.generateMipmaps = false
      texture.minFilter = THREE.NearestFilter
      texture.magFilter = THREE.NearestFilter
      page = { canvas, ctx, texture, x: 1, y: 1, rowH: 0, dirty: false }
      this.pages.push(page)
    }

    if (page.x + pw > this.size) {
      page.x = 1
      page.y += page.rowH
      page.rowH = 0
    }
    const px = page.x
    const py = page.y
    page.ctx.clearRect(px - 1, py - 1, w + 2, h + 2)
    page.ctx.drawImage(res as CanvasImageSource, px, py, w, h)
    page.x += pw
    if (ph > page.rowH) page.rowH = ph
    page.dirty = true

    const region: AtlasRegion = {
      map: page.texture,
      u0: px / this.size,
      u1: (px + w) / this.size,
      vTop: 1 - py / this.size,
      vBot: 1 - (py + h) / this.size,
    }
    this.regions.set(map, region)
    return region
  }

  commit() {
    for (const page of this.pages) {
      if (page.dirty) {
        page.texture.needsUpdate = true
        page.dirty = false
      }
    }
  }

  reset(releaseMap: (map: THREE.Texture) => void) {
    for (const page of this.pages) {
      releaseMap(page.texture)
      page.texture.dispose()
    }
    this.pages.length = 0
    this.regions = new WeakMap()
  }
}

export type Card = {
  sprite: ProjectedSprite
  plate: Plate
  original: SpriteFrame
  originalMap: THREE.Texture
  activeMap: THREE.Texture
  packed: boolean
  u0: number
  u1: number
  vTop: number
  vBot: number
  baseU0: number
  baseU1: number
  baseVTop: number
  baseVBot: number
  floor: boolean
  solid: boolean
  visible: boolean
  castShadow: boolean
  receiveShadow: boolean
  depthTest: boolean
  alphaTest: number
  fixture?: number
  renderOrder: number
  diffR: number
  diffG: number
  diffB: number
  opacity: number
  emisR: number
  emisG: number
  emisB: number
  matIdx: number
  shadowMatIdx: number
  restShadow?: boolean
  overSlot: number
  shadowSlot: number
  corners: Float32Array
  nx: number
  ny: number
  nz: number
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

function makeCardMaterial(
  map: THREE.Texture,
  alphaTest: number,
  depthTest: boolean,
  solid: boolean,
): THREE.MeshLambertMaterial {
  const mat = new THREE.MeshLambertMaterial({
    map,
    emissiveMap: map,
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 1,
    toneMapped: false,
    transparent: true,
    depthTest: solid || depthTest,
    depthWrite: solid,
    depthFunc: solid ? THREE.AlwaysDepth : THREE.LessEqualDepth,
    alphaTest,
    side: THREE.DoubleSide,
  })
  mat.customProgramCacheKey = () => (solid ? 'card-lambert-solid-v2' : 'card-lambert-v2')
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec4 aCardDiffuse;
attribute vec3 aCardEmissive;
varying vec4 vCardDiffuse;
varying vec3 vCardEmissive;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vCardDiffuse = aCardDiffuse;
vCardEmissive = aCardEmissive;`,
      )
    let frag = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec4 vCardDiffuse;
varying vec3 vCardEmissive;`,
      )
      .replace('#include <color_fragment>', 'diffuseColor *= vCardDiffuse;')
      .replace(
        '#include <emissivemap_fragment>',
        `#ifdef USE_EMISSIVEMAP
  vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
  totalEmissiveRadiance *= emissiveColor.rgb * vCardEmissive;
#else
  totalEmissiveRadiance *= vCardEmissive;
#endif`,
      )
    if (solid) {
      frag = frag.replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
#ifdef USE_MAP
  vec2 dx = normalize(dFdx(vMapUv)) * 0.045;
  vec2 dy = normalize(dFdy(vMapUv)) * 0.045;
  vec2 rim = vec2(
    texture2D(map, vMapUv - dx).a - texture2D(map, vMapUv + dx).a,
    texture2D(map, vMapUv - dy).a - texture2D(map, vMapUv + dy).a
  );
  normal = normalize(normal + vec3(rim * 1.15, 0.0));
#endif`,
      )
    }
    shader.fragmentShader = frag
  }
  return mat
}

export class CardMaterialPool {
  readonly materials: THREE.MeshLambertMaterial[] = []
  private byTexture = new Map<THREE.Texture, Map<string, number>>()
  private free: number[] = []

  get(map: THREE.Texture, alphaTest: number, depthTest: boolean, solid: boolean): number {
    let variants = this.byTexture.get(map)
    if (!variants) {
      variants = new Map()
      this.byTexture.set(map, variants)
      map.addEventListener('dispose', this.onDispose)
    }
    const key = `${alphaTest}:${depthTest ? 1 : 0}:${solid ? 1 : 0}`
    const existing = variants.get(key)
    if (existing !== undefined) return existing
    const idx = this.free.pop() ?? this.materials.length
    const recycled = this.materials[idx]
    if (recycled && recycled.depthWrite === solid) {
      recycled.map = map
      recycled.emissiveMap = map
      recycled.alphaTest = alphaTest
      recycled.depthTest = solid || depthTest
      recycled.needsUpdate = true
    } else {
      if (recycled) recycled.dispose()
      this.materials[idx] = makeCardMaterial(map, alphaTest, depthTest, solid)
    }
    variants.set(key, idx)
    return idx
  }

  private onDispose = (event: { target: THREE.Texture }) => {
    this.release(event.target)
  }

  release(map: THREE.Texture) {
    const variants = this.byTexture.get(map)
    if (!variants) return
    map.removeEventListener('dispose', this.onDispose)
    for (const idx of variants.values()) {
      const mat = this.materials[idx]
      mat.map = null
      mat.emissiveMap = null
      this.free.push(idx)
    }
    this.byTexture.delete(map)
  }

  dispose() {
    for (const map of this.byTexture.keys()) map.removeEventListener('dispose', this.onDispose)
    for (const mat of this.materials) mat.dispose()
    this.materials.length = 0
    this.byTexture.clear()
    this.free.length = 0
  }
}

export class ShadowMaterialPool {
  readonly materials: THREE.MeshBasicMaterial[] = []
  private byTexture = new Map<THREE.Texture, number>()
  private free: number[] = []

  get(map: THREE.Texture): number {
    const existing = this.byTexture.get(map)
    if (existing !== undefined) return existing
    map.addEventListener('dispose', this.onDispose)
    const idx = this.free.pop() ?? this.materials.length
    const recycled = this.materials[idx]
    if (recycled) {
      recycled.map = map
      recycled.needsUpdate = true
    } else {
      this.materials[idx] = new THREE.MeshBasicMaterial({
        map,
        alphaTest: 0.38,
        side: THREE.DoubleSide,
      })
    }
    this.byTexture.set(map, idx)
    return idx
  }

  private onDispose = (event: { target: THREE.Texture }) => {
    this.release(event.target)
  }

  release(map: THREE.Texture) {
    const idx = this.byTexture.get(map)
    if (idx === undefined) return
    map.removeEventListener('dispose', this.onDispose)
    this.materials[idx].map = null
    this.free.push(idx)
    this.byTexture.delete(map)
  }

  dispose() {
    for (const map of this.byTexture.keys()) map.removeEventListener('dispose', this.onDispose)
    for (const mat of this.materials) mat.dispose()
    this.materials.length = 0
    this.byTexture.clear()
    this.free.length = 0
  }
}

export class CardBatch {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial[]>
  private geo = new THREE.BufferGeometry()
  private capacity = 64
  private pos!: Float32Array
  private norm!: Float32Array
  private uv!: Float32Array
  private diff!: Float32Array
  private emis!: Float32Array
  private posAttr!: THREE.BufferAttribute
  private normAttr!: THREE.BufferAttribute
  private uvAttr!: THREE.BufferAttribute
  private diffAttr!: THREE.BufferAttribute
  private emisAttr!: THREE.BufferAttribute
  private dirtyMin = Infinity
  private dirtyMax = -1

  constructor(materials: THREE.MeshLambertMaterial[], renderOrder: number, receiveShadow: boolean) {
    this.init(this.capacity)
    this.geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity)
    this.mesh = new THREE.Mesh(this.geo, materials)
    this.mesh.frustumCulled = false
    this.mesh.castShadow = false
    this.mesh.receiveShadow = receiveShadow
    this.mesh.renderOrder = renderOrder
    this.mesh.visible = false
  }

  private init(capacity: number) {
    this.capacity = capacity
    this.pos = new Float32Array(capacity * 12)
    this.norm = new Float32Array(capacity * 12)
    this.uv = new Float32Array(capacity * 8)
    this.diff = new Float32Array(capacity * 16)
    this.emis = new Float32Array(capacity * 12)
    const indices = new Uint32Array(capacity * 6)
    for (let i = 0; i < capacity; i++) {
      const v = i * 4
      const idx = i * 6
      indices[idx] = v
      indices[idx + 1] = v + 3
      indices[idx + 2] = v + 2
      indices[idx + 3] = v
      indices[idx + 4] = v + 2
      indices[idx + 5] = v + 1
    }
    this.posAttr = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)
    this.normAttr = new THREE.BufferAttribute(this.norm, 3).setUsage(THREE.DynamicDrawUsage)
    this.uvAttr = new THREE.BufferAttribute(this.uv, 2).setUsage(THREE.DynamicDrawUsage)
    this.diffAttr = new THREE.BufferAttribute(this.diff, 4).setUsage(THREE.DynamicDrawUsage)
    this.emisAttr = new THREE.BufferAttribute(this.emis, 3).setUsage(THREE.DynamicDrawUsage)
    this.geo.setAttribute('position', this.posAttr)
    this.geo.setAttribute('normal', this.normAttr)
    this.geo.setAttribute('uv', this.uvAttr)
    this.geo.setAttribute('aCardDiffuse', this.diffAttr)
    this.geo.setAttribute('aCardEmissive', this.emisAttr)
    this.geo.setIndex(new THREE.BufferAttribute(indices, 1))
  }

  private writeSlot(i: number, c: Card) {
    const p12 = i * 12
    const u8 = i * 8
    const d16 = i * 16
    this.pos.set(c.corners, p12)
    const nx = c.nx, ny = c.ny, nz = c.nz
    this.norm[p12] = nx; this.norm[p12 + 1] = ny; this.norm[p12 + 2] = nz
    this.norm[p12 + 3] = nx; this.norm[p12 + 4] = ny; this.norm[p12 + 5] = nz
    this.norm[p12 + 6] = nx; this.norm[p12 + 7] = ny; this.norm[p12 + 8] = nz
    this.norm[p12 + 9] = nx; this.norm[p12 + 10] = ny; this.norm[p12 + 11] = nz

    this.uv[u8] = c.u0; this.uv[u8 + 1] = c.vTop
    this.uv[u8 + 2] = c.u1; this.uv[u8 + 3] = c.vTop
    this.uv[u8 + 4] = c.u1; this.uv[u8 + 5] = c.vBot
    this.uv[u8 + 6] = c.u0; this.uv[u8 + 7] = c.vBot

    const dr = c.diffR, dg = c.diffG, db = c.diffB, op = c.opacity
    this.diff[d16] = dr; this.diff[d16 + 1] = dg; this.diff[d16 + 2] = db; this.diff[d16 + 3] = op
    this.diff[d16 + 4] = dr; this.diff[d16 + 5] = dg; this.diff[d16 + 6] = db; this.diff[d16 + 7] = op
    this.diff[d16 + 8] = dr; this.diff[d16 + 9] = dg; this.diff[d16 + 10] = db; this.diff[d16 + 11] = op
    this.diff[d16 + 12] = dr; this.diff[d16 + 13] = dg; this.diff[d16 + 14] = db; this.diff[d16 + 15] = op

    const er = c.emisR, eg = c.emisG, eb = c.emisB
    this.emis[p12] = er; this.emis[p12 + 1] = eg; this.emis[p12 + 2] = eb
    this.emis[p12 + 3] = er; this.emis[p12 + 4] = eg; this.emis[p12 + 5] = eb
    this.emis[p12 + 6] = er; this.emis[p12 + 7] = eg; this.emis[p12 + 8] = eb
    this.emis[p12 + 9] = er; this.emis[p12 + 10] = eg; this.emis[p12 + 11] = eb
  }

  updateSlot(slot: number, c: Card) {
    if (slot < 0 || slot >= this.capacity) return
    this.writeSlot(slot, c)
    if (slot < this.dirtyMin) this.dirtyMin = slot
    if (slot > this.dirtyMax) this.dirtyMax = slot
  }

  flushSlotUpdates() {
    if (this.dirtyMax < this.dirtyMin) return
    const start = this.dirtyMin
    const count = this.dirtyMax - start + 1
    this.posAttr.clearUpdateRanges()
    this.posAttr.addUpdateRange(start * 12, count * 12)
    this.posAttr.needsUpdate = true
    this.normAttr.clearUpdateRanges()
    this.normAttr.addUpdateRange(start * 12, count * 12)
    this.normAttr.needsUpdate = true
    this.uvAttr.clearUpdateRanges()
    this.uvAttr.addUpdateRange(start * 8, count * 8)
    this.uvAttr.needsUpdate = true
    this.diffAttr.clearUpdateRanges()
    this.diffAttr.addUpdateRange(start * 16, count * 16)
    this.diffAttr.needsUpdate = true
    this.emisAttr.clearUpdateRanges()
    this.emisAttr.addUpdateRange(start * 12, count * 12)
    this.emisAttr.needsUpdate = true
    this.dirtyMin = Infinity
    this.dirtyMax = -1
  }

  rebuild(list: Card[], receiveShadow: boolean, recordSlot = false) {
    this.mesh.receiveShadow = receiveShadow
    this.dirtyMin = Infinity
    this.dirtyMax = -1
    const count = list.length
    if (!count) {
      this.mesh.visible = false
      return
    }
    if (count > 1) list.sort((a, b) => a.renderOrder - b.renderOrder || a.matIdx - b.matIdx)
    if (count > this.capacity) {
      let next = this.capacity
      while (next < count) next *= 2
      this.geo.dispose()
      this.init(next)
    }
    this.geo.clearGroups()
    let groupMat = -1
    let groupStart = 0

    for (let i = 0; i < count; i++) {
      const c = list[i]
      if (recordSlot) c.overSlot = i
      if (c.matIdx !== groupMat) {
        if (groupMat !== -1) this.geo.addGroup(groupStart * 6, (i - groupStart) * 6, groupMat)
        groupMat = c.matIdx
        groupStart = i
      }
      this.writeSlot(i, c)
    }

    this.geo.addGroup(groupStart * 6, (count - groupStart) * 6, groupMat)
    this.geo.setDrawRange(0, count * 6)
    this.posAttr.clearUpdateRanges()
    this.posAttr.addUpdateRange(0, count * 12)
    this.posAttr.needsUpdate = true
    this.normAttr.clearUpdateRanges()
    this.normAttr.addUpdateRange(0, count * 12)
    this.normAttr.needsUpdate = true
    this.uvAttr.clearUpdateRanges()
    this.uvAttr.addUpdateRange(0, count * 8)
    this.uvAttr.needsUpdate = true
    this.diffAttr.clearUpdateRanges()
    this.diffAttr.addUpdateRange(0, count * 16)
    this.diffAttr.needsUpdate = true
    this.emisAttr.clearUpdateRanges()
    this.emisAttr.addUpdateRange(0, count * 12)
    this.emisAttr.needsUpdate = true
    this.mesh.visible = true
  }

  dispose() {
    this.geo.dispose()
  }
}

export class ShadowBatch {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial[]>
  private geo = new THREE.BufferGeometry()
  private capacity = 64
  private pos!: Float32Array
  private uv!: Float32Array
  private posAttr!: THREE.BufferAttribute
  private uvAttr!: THREE.BufferAttribute
  private dirtyMin = Infinity
  private dirtyMax = -1

  constructor(materials: THREE.MeshBasicMaterial[]) {
    this.init(this.capacity)
    this.geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity)
    this.mesh = new THREE.Mesh(this.geo, materials)
    this.mesh.frustumCulled = false
    this.mesh.castShadow = true
    this.mesh.receiveShadow = false
    this.mesh.layers.set(1)
    this.mesh.visible = false
  }

  private init(capacity: number) {
    this.capacity = capacity
    this.pos = new Float32Array(capacity * 12)
    this.uv = new Float32Array(capacity * 8)
    const indices = new Uint32Array(capacity * 6)
    for (let i = 0; i < capacity; i++) {
      const v = i * 4
      const idx = i * 6
      indices[idx] = v
      indices[idx + 1] = v + 3
      indices[idx + 2] = v + 2
      indices[idx + 3] = v
      indices[idx + 4] = v + 2
      indices[idx + 5] = v + 1
    }
    this.posAttr = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)
    this.uvAttr = new THREE.BufferAttribute(this.uv, 2).setUsage(THREE.DynamicDrawUsage)
    this.geo.setAttribute('position', this.posAttr)
    this.geo.setAttribute('uv', this.uvAttr)
    this.geo.setIndex(new THREE.BufferAttribute(indices, 1))
  }

  private writeSlot(i: number, c: Card) {
    this.pos.set(c.corners, i * 12)
    const u8 = i * 8
    if (c.restShadow) {
      this.uv[u8] = c.baseU0; this.uv[u8 + 1] = c.baseVTop
      this.uv[u8 + 2] = c.baseU1; this.uv[u8 + 3] = c.baseVTop
      this.uv[u8 + 4] = c.baseU1; this.uv[u8 + 5] = c.baseVBot
      this.uv[u8 + 6] = c.baseU0; this.uv[u8 + 7] = c.baseVBot
      return
    }
    this.uv[u8] = c.u0; this.uv[u8 + 1] = c.vTop
    this.uv[u8 + 2] = c.u1; this.uv[u8 + 3] = c.vTop
    this.uv[u8 + 4] = c.u1; this.uv[u8 + 5] = c.vBot
    this.uv[u8 + 6] = c.u0; this.uv[u8 + 7] = c.vBot
  }

  updateSlot(slot: number, c: Card) {
    if (slot < 0 || slot >= this.capacity) return
    this.writeSlot(slot, c)
    if (slot < this.dirtyMin) this.dirtyMin = slot
    if (slot > this.dirtyMax) this.dirtyMax = slot
  }

  flushSlotUpdates() {
    if (this.dirtyMax < this.dirtyMin) return
    const start = this.dirtyMin
    const count = this.dirtyMax - start + 1
    this.posAttr.clearUpdateRanges()
    this.posAttr.addUpdateRange(start * 12, count * 12)
    this.posAttr.needsUpdate = true
    this.uvAttr.clearUpdateRanges()
    this.uvAttr.addUpdateRange(start * 8, count * 8)
    this.uvAttr.needsUpdate = true
    this.dirtyMin = Infinity
    this.dirtyMax = -1
  }

  rebuild(list: Card[]) {
    this.dirtyMin = Infinity
    this.dirtyMax = -1
    const count = list.length
    if (!count) {
      this.mesh.visible = false
      return
    }
    if (count > 1) list.sort((a, b) => a.shadowMatIdx - b.shadowMatIdx)
    if (count > this.capacity) {
      let next = this.capacity
      while (next < count) next *= 2
      this.geo.dispose()
      this.init(next)
    }
    this.geo.clearGroups()
    let groupMat = -1
    let groupStart = 0

    for (let i = 0; i < count; i++) {
      const c = list[i]
      c.shadowSlot = i
      if (c.shadowMatIdx !== groupMat) {
        if (groupMat !== -1) this.geo.addGroup(groupStart * 6, (i - groupStart) * 6, groupMat)
        groupMat = c.shadowMatIdx
        groupStart = i
      }
      this.writeSlot(i, c)
    }

    this.geo.addGroup(groupStart * 6, (count - groupStart) * 6, groupMat)
    this.geo.setDrawRange(0, count * 6)
    this.posAttr.clearUpdateRanges()
    this.posAttr.addUpdateRange(0, count * 12)
    this.posAttr.needsUpdate = true
    this.uvAttr.clearUpdateRanges()
    this.uvAttr.addUpdateRange(0, count * 8)
    this.uvAttr.needsUpdate = true
    this.mesh.visible = true
  }

  dispose() {
    this.geo.dispose()
  }
}
