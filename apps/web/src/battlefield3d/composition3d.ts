import * as THREE from 'three'
import { GuideMesh } from './guides'
import type { ProjectedSprite } from '../battlefield/sprites'
import { Actors } from '../battlefield/actors'
import { Effects } from '../battlefield/effects'
import { Wakes } from '../battlefield/immersion'
import { LightField } from '../battlefield/light-field'
import type { Motion, Trip } from '../battlefield/motion'
import { Plates, type Plate } from '../battlefield/plates'
import { actorBounds, type BattlefieldScene } from '../battlefield/scene'
import { Tactical, hexCell, type Aim } from '../battlefield/tactical'
import { Textures } from '../battlefield/textures'
import { tempo } from '../sheet/gm-travel'
import { surfaceSamples, type surfaceField } from '../sheet/gm-surface-light'
import { elevationY, plateLean } from './terrain3d'
import { CardAtlas, CardBatch, CardMaterialPool, ShadowBatch, ShadowMaterialPool, type Card } from './cards3d'

// Three copies the colour material's alpha cutoff to the shadow material
// before every draw. Reject faint fringes, and the emitter in its own cube map.
const silhouetteShadow: THREE.Mesh['onBeforeShadow'] = (_, object, __, camera, ___, depth) => {
  const owner = camera.userData.fixture
  depth.alphaTest = owner !== undefined && owner === object.userData.fixture ? 2 : .38
}

export class Composition3D {
  readonly group = new THREE.Group()
  readonly actors = new Actors()
  readonly pieces = new Plates()
  readonly textures = new Textures()
  readonly effects: Effects
  readonly wakes = new Wakes()
  readonly field = new LightField()
  private exposed?: THREE.DataTexture
  private weather?: BattlefieldScene['weather']
  // The painted floor and ambient light film both contribute colour. Receive
  // the depth maps over the film too, or the spill paints over the shadows.
  private shade = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.ShadowMaterial({
    color: 0x171427, opacity: .32, depthWrite: false, depthTest: false, toneMapped: false,
  }))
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
  private grid = new GuideMesh()
  private gridKey = ''
  private layers = [this.grid, this.guides.floor, this.guides.over, this.guides.preview, this.guides.spell, this.guides.surfaces]
  private plane = new THREE.PlaneGeometry()
  private cards = new Map<string, Card>()
  private dynamicCards: Card[] = []
  private atlas = new CardAtlas()
  get materials() { return this.cardMats.materials.length + this.shadowMats.materials.length }
  private cardMats = new CardMaterialPool()
  private shadowMats = new ShadowMaterialPool()
  private floorBackBatch = new CardBatch(this.cardMats.materials, -10, true)
  private accentBase = new WeakMap<object, [number,number,number]>()
  private floorMidBatch = new CardBatch(this.cardMats.materials, -5, true)
  private overBatch = new CardBatch(this.cardMats.materials, 1, true)
  private shadowBatch = new ShadowBatch(this.shadowMats.materials)
  private fixtureShadows = new Map<string, THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>>()
  private shadowFixtures: ReadonlySet<number> = new Set()
  private floorBackList: Card[] = []
  private floorMidList: Card[] = []
  private overList: Card[] = []
  private shadowList: Card[] = []
  private cardsDirty = false
  private staticCardsDirty = false
  private shadowBatchDirty = false
  private receiveShadows = true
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
  private fxSprites: ProjectedSprite[] = []
  private tmpColor = new THREE.Color()
  private darkTint = new THREE.Color(0xb9c7ff)
  private dirty = true
  private lastAim?: Aim
  private lastCell = NaN
  private lastGuides?: BattlefieldScene['guides']
  private lastGround?: BattlefieldScene['light']['ground']
  private lastPaused = ''
  private lastHover = ''
  private lastHex?: boolean
  private hover = ''

  shadowsDirty = false

  private board: HTMLElement
  private invalidate: () => void

  constructor(board: HTMLElement, invalidate: () => void) {
    this.board = board
    this.invalidate = invalidate
    this.effects = new Effects(board, this.pieces, this.actors, invalidate)
    this.layers.forEach(({ mesh }, index) => {
      mesh.renderOrder = mesh === this.guides.surfaces.mesh ? .4 : mesh === this.guides.spell.mesh ? 1.5 : 200000 + index
      this.group.add(mesh)
    })
    this.initFxBuffers(this.fxCapacity)
    this.fxGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity)
    this.fxMesh = new THREE.Mesh(this.fxGeo, this.fxMaterials)
    this.fxMesh.frustumCulled = false
    this.fxMesh.visible = false
    this.fxMesh.renderOrder = 200004
    this.fxGroup.scale.y = -1
    this.fxGroup.add(this.fxMesh)
    this.film.visible = false
    this.film.renderOrder = -2
    this.film.rotation.x = -Math.PI / 2
    this.shade.visible = false
    this.shade.receiveShadow = true
    this.shade.renderOrder = -1.5
    this.shade.rotation.x = -Math.PI / 2
    this.shade.material.onBeforeCompile = shader => {
      // Fade each point shadow with its own source. A small flame must not
      // cast across the entire map or darken another source's distant pool.
      const mask = THREE.ShaderChunk.shadowmask_pars_fragment
        .replace('pointLight.shadowIntensity,', `pointLight.shadowIntensity *
          (1.0 - smoothstep(0.55, min(4.4, pointLight.shadowCameraFar), length(vPointShadowCoord[i].xyz))),`)
        .replace('directionalLight.shadowIntensity,', 'directionalLight.shadowIntensity * 0.32,')
      shader.fragmentShader = shader.fragmentShader.replace('#include <shadowmask_pars_fragment>', mask)
    }
    this.group.add(
      this.floorBackBatch.mesh,
      this.floorMidBatch.mesh,
      this.overBatch.mesh,
      this.shadowBatch.mesh,
      this.film,
      this.shade,
      this.fxGroup,
    )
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
    this.board.addEventListener('battlefield-flank', this.focus)
    this.focus()
  }

  private focus = () => {
    this.hover = Array.from(this.board.querySelectorAll<HTMLElement>('[data-threatening]'), marker => marker.dataset.token).join(',')
    this.refresh()
  }

  private refresh = () => {
    this.dirty = true
    this.invalidate()
  }

  updateFilm(scene: BattlefieldScene, time: number, wetness: number) {
    this.field.update()
    const pair = this.field.projectedFilm
    this.film.visible = !!pair
    this.shade.visible = !!pair && scene.pitch < 1 && scene.lighting?.level !== 'off'
    if (!pair) return
    const { weather, columns, rows } = scene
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
    const { x, y, width, height } = this.field.bounds
    this.film.position.set(x + width / 2, 0, y + height / 2)
    this.film.scale.set(width, height, 1)
    this.shade.position.copy(this.film.position)
    this.shade.scale.copy(this.film.scale)
    uniforms.first.value = pair.start
    uniforms.last.value = pair.end
    uniforms.weight.value = pair.weight
  }

  sync(scene: BattlefieldScene) {
    this.dirty = true
    this.guides.placement(scene.guides, scene.light.ground, this.textures, this.refresh)
  }

  resetAtlas() {
    for (const card of this.cards.values()) this.remove(card)
    this.dynamicCards.length = 0
    this.atlas.reset(map => {
      this.cardMats.release(map)
      this.shadowMats.release(map)
    })
  }

  private removeFixtureShadow(key: string) {
    const mesh = this.fixtureShadows.get(key)
    if (!mesh) return
    this.group.remove(mesh)
    mesh.geometry.dispose()
    mesh.material.dispose()
    this.fixtureShadows.delete(key)
  }

  private syncFixtureShadow(card: Card) {
    const key = card.plate.key
    const need = card.visible && card.castShadow && card.fixture !== undefined && this.shadowFixtures.has(card.fixture)
    if (!need) {
      this.removeFixtureShadow(key)
      return
    }
    let mesh = this.fixtureShadows.get(key)
    if (!mesh) {
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3).setUsage(THREE.DynamicDrawUsage))
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(8), 2).setUsage(THREE.DynamicDrawUsage))
      geo.setIndex([0, 3, 2, 0, 2, 1])
      geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity)
      const mat = new THREE.MeshBasicMaterial({ map: card.activeMap, alphaTest: 0.38, side: THREE.DoubleSide })
      mesh = new THREE.Mesh(geo, mat)
      mesh.frustumCulled = false
      mesh.castShadow = true
      mesh.receiveShadow = false
      mesh.layers.set(1)
      mesh.onBeforeShadow = silhouetteShadow
      this.group.add(mesh)
      this.fixtureShadows.set(key, mesh)
    }
    mesh.userData.fixture = card.fixture
    if (mesh.material.map !== card.activeMap) {
      mesh.material.map = card.activeMap
      mesh.material.needsUpdate = true
    }
    const pos = mesh.geometry.attributes.position as THREE.BufferAttribute
    ;(pos.array as Float32Array).set(card.corners)
    pos.needsUpdate = true
    const uv = mesh.geometry.attributes.uv as THREE.BufferAttribute
    const ua = uv.array as Float32Array
    ua[0] = card.u0; ua[1] = card.vTop
    ua[2] = card.u1; ua[3] = card.vTop
    ua[4] = card.u1; ua[5] = card.vBot
    ua[6] = card.u0; ua[7] = card.vBot
    uv.needsUpdate = true
  }

  private remove(card: Card) {
    this.removeFixtureShadow(card.plate.key)
    this.cards.delete(card.plate.key)
  }

  private releaseFx = ({ target }: { target: THREE.Texture }) => {
    target.removeEventListener('dispose', this.releaseFx)
    const slots = this.fxMatIndex.get(target)
    if (!slots) return
    for (const index of [slots.normal, slots.additive]) {
      if (index === undefined) continue
      this.fxMaterials[index].uniforms.uMap.value = null
      this.freeFxSlots.push(index)
    }
    this.fxMatIndex.delete(target)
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
    map.addEventListener('dispose', this.releaseFx)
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
      const map = texture.map
      const matIdx = this.fxMaterial(map, sprite.additive)
      if (matIdx !== groupMat) {
        if (groupMat !== -1) this.fxGeo.addGroup(groupStart * 6, (quads - groupStart) * 6, groupMat)
        groupMat = matIdx
        groupStart = quads
      }
      const { width, height } = map.image
      const u0 = texture.x / width, u1 = (texture.x + w) / width
      const top = texture.y / height, bottom = (texture.y + h) / height
      const v0 = map.flipY ? 1 - top : top, v1 = map.flipY ? 1 - bottom : bottom
      const { a, b, c, d } = sprite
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
      this.tmpColor.set(sprite.tint)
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

  bind(
    scene: BattlefieldScene,
    plates: Plate[],
    receivers?: ReturnType<typeof surfaceField>,
    shadowFixtures: ReadonlySet<number> = this.shadowFixtures,
  ) {
    const dark = scene.lighting?.ambient === 'dark'
    const dim = scene.lighting?.ambient === 'dim'
    const unlit = scene.lighting?.level === 'off'
    this.receiveShadows = !unlit
    this.shadowFixtures = shadowFixtures
    const actorById = receivers ? new Map(scene.light.actors.map((a) => [a.id, a])) : undefined
    for (const card of this.cards.values()) if (card.sprite.destroyed) this.remove(card)
    for (const plate of plates) {
      const sprite = this.pieces.spriteFor(plate.key)!
      // Only an immutable source can enter the atlas. A retained plate may
      // currently display a mutable idle or action canvas.
      const original = this.pieces.baseFor(plate.key) ?? sprite.texture
      const rawMap = original.map
      const packed = !plate.smooth ? this.atlas.pack(rawMap) : undefined
      let originalMap: THREE.Texture
      let baseU0 = 0, baseU1 = 1
      let baseVTop = rawMap.flipY ? 1 : 0
      let baseVBot = rawMap.flipY ? 0 : 1
      if (packed) {
        originalMap = packed.map
        baseU0 = packed.u0
        baseU1 = packed.u1
        baseVTop = packed.vTop
        baseVBot = packed.vBot
      } else {
        originalMap = rawMap
      }
      const actor = plate.key.startsWith('actor')
      const floor = !actor && plate.z <= 2 && !plate.key.startsWith('wall/')
      const relief = plate.key.startsWith('cut') || plate.key.startsWith('access')
      const glow =
        plate.key.endsWith('-light') ||
        plate.art.startsWith('mask/') ||
        (actor && plate.key.includes('/'))
      const solid = !floor && scene.pitch < 1 && !glow && !plate.smooth
      const depthTest = solid || (floor && plate.z < 0 && !relief)
      const alphaTest = plate.smooth || glow ? 0.001 : 0.04
      const fixture = plate.receiver ?? (plate.key.startsWith('prop') ? Number.parseInt(plate.key.slice(4)) : undefined)
      let card = this.cards.get(plate.key)
      if (!card || card.originalMap !== originalMap || card.sprite !== sprite) {
        if (card) this.remove(card)
        card = {
          sprite, plate, original, originalMap, activeMap: originalMap, packed: !!packed,
          u0: baseU0, u1: baseU1, vTop: baseVTop, vBot: baseVBot,
          baseU0, baseU1, baseVTop, baseVBot,
          floor, solid,
          visible: false, castShadow: false, receiveShadow: true, depthTest, alphaTest, fixture,
          renderOrder: sprite.zIndex,
          diffR: 1, diffG: 1, diffB: 1, opacity: 1, emisR: 0, emisG: 0, emisB: 0,
          matIdx: -1, shadowMatIdx: -1, overSlot: -1, shadowSlot: -1,
          corners: new Float32Array(12), nx: 0, ny: 1, nz: 0,
          placed: false, lx: NaN, ly: NaN, lrot: NaN, lsx: NaN, lsy: NaN,
          lax: NaN, lay: NaN, ltw: NaN, lth: NaN, lpitch: NaN,
        }
        this.cards.set(plate.key, card)
      }
      card.plate = plate
      card.original = original
      card.packed = !!packed
      card.baseU0 = baseU0; card.baseU1 = baseU1; card.baseVTop = baseVTop; card.baseVBot = baseVBot
      card.u0 = baseU0; card.u1 = baseU1; card.vTop = baseVTop; card.vBot = baseVBot
      card.floor = floor
      card.solid = solid
      card.depthTest = depthTest
      card.alphaTest = alphaTest
      card.fixture = fixture
      card.placed = false
      const tint = plate.tint ?? 0xffffff
      const color = this.tmpColor
      if (glow) {
        card.diffR = 0; card.diffG = 0; card.diffB = 0
        const intensity = plate.key.endsWith('-glint') ? 1.2 : dark ? 1.45 : dim ? 1.25 : 1.12
        card.emisR = intensity; card.emisG = intensity; card.emisB = intensity
      } else if (unlit) {
        card.diffR = 0; card.diffG = 0; card.diffB = 0
        color.setHex(tint)
        card.emisR = color.r; card.emisG = color.g; card.emisB = color.b
      } else if (actor) {
        const actorId = Number(plate.key.slice(5))
        const lightActor = actorById?.get(actorId)
        color.setHex(tint)
        if (receivers && lightActor) {
          const { sample } = surfaceSamples(receivers, lightActor)
          const [r, g, b] = sample(0.5, 0.55)
          const ei = dark ? 0.34 : dim ? 0.52 : 0.72
          card.emisR = Math.min(1, r / 255) * ei
          card.emisG = Math.min(1, g / 255) * ei
          card.emisB = Math.min(1, b / 255) * ei
          const dm = dark ? 1 : dim ? 0.82 : 0.41
          card.diffR = color.r * dm; card.diffG = color.g * dm; card.diffB = color.b * dm
        } else {
          const em = (dark ? 0.32 : dim ? 0.58 : 1) * (dark ? 0.42 : dim ? 0.62 : 0.75)
          card.emisR = color.r * em; card.emisG = color.g * em; card.emisB = color.b * em
          const dm = dark ? 1 : dim ? 0.8 : 0.4
          card.diffR = color.r * dm; card.diffG = color.g * dm; card.diffB = color.b * dm
        }
      } else {
        color.setHex(tint)
        const dm = floor ? (dark ? 0.9 : 0.75) : 1
        card.diffR = color.r * dm; card.diffG = color.g * dm; card.diffB = color.b * dm
        const ei = dark ? 0.19 : dim ? 0.36 : 0.52
        if (dark) color.multiply(this.darkTint)
        card.emisR = color.r * ei; card.emisG = color.g * ei; card.emisB = color.b * ei
      }
      this.accentBase.delete(card)
      card.castShadow = solid && !unlit
      card.receiveShadow = !unlit && !glow
      card.restShadow = false
      card.activeMap = originalMap
      card.matIdx = this.cardMats.get(card.activeMap, card.alphaTest, card.depthTest, card.solid)
      card.shadowMatIdx = card.castShadow ? this.shadowMats.get(card.activeMap) : -1
      this.place(card, scene, false)
      this.syncFixtureShadow(card)
    }
    this.dynamicCards.length = 0
    for (const card of this.cards.values()) {
      if (card.plate.z > 0) this.dynamicCards.push(card)
    }
    this.atlas.commit()
    this.staticCardsDirty = true
    this.cardsDirty = true
    this.shadowBatchDirty = true
    this.flushCardBatches()
    this.effects.sync(scene)
    this.actors.syncIdle(this.board, scene, this.pieces, this.invalidate)
    this.textures.sweep()
    this.dirty = true
  }

  // League tests sample the same post-pose vertices handed to WebGL.
  sampleActor(id: number) {
    const card = this.cards.get('actor' + id)
    if (!card?.visible) return
    const mask = this.cards.get('actor' + id + '/rage') ?? this.cards.get('actor' + id + '/hexCaster')
    return {
      x: card.lx, y: card.ly, width: card.ltw, pixel: Math.abs(card.lsx),
      center: (card.corners[0] + card.corners[6]) / 2,
      root: card.sprite.x, texture: card.activeMap.uuid,
      glow: mask?.visible ? mask.lx : undefined,
      marks: this.effects.attachments(id),
    }
  }

  private flushCardBatches() {
    if (this.staticCardsDirty) {
      this.floorBackList.length = 0
      this.floorMidList.length = 0
      for (const card of this.cards.values()) {
        if (!card.visible) continue
        if (card.renderOrder < -8.25) this.floorBackList.push(card)
        else if (card.renderOrder < -2) this.floorMidList.push(card)
      }
      this.floorBackBatch.rebuild(this.floorBackList, this.receiveShadows)
      this.floorMidBatch.rebuild(this.floorMidList, this.receiveShadows)
      this.staticCardsDirty = false
    }
    if (this.cardsDirty) {
      this.overList.length = 0
      for (const card of this.cards.values()) {
        if (card.visible && card.renderOrder >= -2) this.overList.push(card)
        else card.overSlot = -1
      }
      this.overBatch.rebuild(this.overList, this.receiveShadows, true)
      this.cardsDirty = false
    } else {
      this.overBatch.flushSlotUpdates()
    }
    if (this.shadowBatchDirty) {
      this.shadowList.length = 0
      for (const card of this.cards.values()) {
        if (card.visible && card.castShadow && !(card.fixture !== undefined && this.shadowFixtures.has(card.fixture))) {
          this.shadowList.push(card)
        } else {
          card.shadowSlot = -1
        }
      }
      this.shadowBatch.rebuild(this.shadowList)
      this.shadowBatchDirty = false
    } else {
      this.shadowBatch.flushSlotUpdates()
    }
  }

  private place(card: Card, scene: BattlefieldScene, trackShadow = false) {
    const { sprite, floor } = card
    const isFixtureShadow = card.fixture !== undefined && this.shadowFixtures.has(card.fixture)
    if (sprite.destroyed || !sprite.visible) {
      if (card.visible) {
        card.visible = false
        this.cardsDirty = true
        if (trackShadow && card.castShadow) {
          this.shadowsDirty = true
          if (isFixtureShadow) this.syncFixtureShadow(card)
          else this.shadowBatchDirty = true
        }
      }
      return
    }
    if (!card.visible) {
      card.visible = true
      this.cardsDirty = true
      if (trackShadow && card.castShadow) {
        this.shadowsDirty = true
        if (isFixtureShadow) this.syncFixtureShadow(card)
        else this.shadowBatchDirty = true
      }
    }
    const texture = sprite.texture
    const rawMap = texture.map
    const sameSource = rawMap === card.original.map
    const nextMap = sameSource ? card.originalMap : rawMap
    const accent = this.effects.accents.get(sprite)
    const original = this.accentBase.get(card)
    let slotDirty = !!accent || !!original
    if (accent) {
      const base = original ?? [card.emisR,card.emisG,card.emisB] as const
      if (!original) this.accentBase.set(card,[...base])
      const light = this.tmpColor.setHex(accent.color).multiplyScalar(accent.strength)
      card.emisR = base[0]+light.r
      card.emisG = base[1]+light.g
      card.emisB = base[2]+light.b
    } else if (original) {
      ;[card.emisR,card.emisG,card.emisB]=original
      this.accentBase.delete(card)
    }
    if (nextMap !== card.activeMap) {
      card.activeMap = nextMap
      card.matIdx = this.cardMats.get(nextMap, card.alphaTest, card.depthTest, card.solid)
      // A blink or two-pixel breath fits the resting shadow. Keep those
      // casters batched on the atlas across all six faces of each point light.
      // Moving wings, action poses and cropped waterlines keep their own UVs.
      const rest = texture.idle && texture.height === card.original.height &&
        /^(breath|chest|heavy)-/.test((rawMap.image as HTMLCanvasElement).dataset?.idlePose ?? '')
      card.restShadow = rest
      const shadowMap = rest ? card.originalMap : nextMap
      const shadowIndex = card.castShadow ? this.shadowMats.get(shadowMap) : -1
      const regroup = card.shadowMatIdx !== shadowIndex
      card.shadowMatIdx = shadowIndex
      this.cardsDirty = true
      if (trackShadow && card.castShadow) {
        // Keep the new UVs ready for the next shadow pass. A blink alone
        // does not move the caster or justify redrawing every light's cube.
        if (!isFixtureShadow && regroup) this.shadowBatchDirty = true
      }
    }
    const nextU0 = sameSource ? card.baseU0 : 0
    const nextU1 = sameSource ? card.baseU1 : 1
    const nextVTop = sameSource ? card.baseVTop : (rawMap.flipY ? 1 : 0)
    const ry = rawMap.image?.height ? texture.height / rawMap.image.height : 1
    const nextVBot = sameSource
      ? card.baseVTop - (card.baseVTop - card.baseVBot) * ry
      : (rawMap.flipY ? 1 - ry : ry)
    if (card.u0 !== nextU0 || card.u1 !== nextU1 || card.vTop !== nextVTop || card.vBot !== nextVBot) {
      card.u0 = nextU0
      card.u1 = nextU1
      card.vTop = nextVTop
      card.vBot = nextVBot
      slotDirty = true
    }
    if (card.renderOrder !== sprite.zIndex) {
      card.renderOrder = sprite.zIndex
      this.cardsDirty = true
    }
    const opacity=sprite.alpha*(accent?.opacity ?? 1)
    if(card.solid && (accent || original)) {
      const fading=(accent?.opacity ?? 1)<1
      const material=this.cardMats.get(card.activeMap,fading?.01:card.alphaTest,card.depthTest,!fading)
      if(card.matIdx!==material) {
        card.matIdx=material
        this.cardsDirty=true
      }
    }
    if (card.opacity !== opacity) {
      card.opacity = opacity
      slotDirty = true
    }
    const pitch = scene.pitch
    const width = texture.width
    const height = texture.height
    const sx = sprite.scale.x
    const sy = sprite.scale.y
    const ax = sprite.anchor.x
    const ay = sprite.anchor.y
    const transformChanged = !(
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
    )
    if (transformChanged) {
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
      // Stand the plate up so shadows start at its foot. Preserve the exact
      // projected pixel height (down * pitch + rise * slope = 1).
      const down = floor ? 1 / pitch : plateLean(pitch)
      const rise = floor || !slope ? 0 : (1 - down * pitch) / slope
      const { a, b, c, d } = sprite
      const across = (0.5 - ax) * width
      const along = (0.5 - ay) * height
      const offset = b * across + d * along

      const hx = 0.5 * a * width
      const hy = -0.5 * b * width * rise
      const hz = 0.5 * b * width * down
      const vx = -0.5 * c * height
      const vy = 0.5 * d * height * rise
      const vz = -0.5 * d * height * down
      const cx = sprite.x + a * across + c * along
      const cy = lift - offset * rise
      const cz = depth + offset * down

      const corners = card.corners
      corners[0] = cx - hx + vx; corners[1] = cy - hy + vy; corners[2] = cz - hz + vz
      corners[3] = cx + hx + vx; corners[4] = cy + hy + vy; corners[5] = cz + hz + vz
      corners[6] = cx + hx - vx; corners[7] = cy + hy - vy; corners[8] = cz + hz - vz
      corners[9] = cx - hx - vx; corners[10] = cy - hy - vy; corners[11] = cz - hz - vz

      card.nx = 0
      card.ny = floor ? 1 : down
      card.nz = rise
      slotDirty = true
      if (trackShadow && card.castShadow) this.shadowsDirty = true
    }
    if (slotDirty && trackShadow) {
      if (!this.cardsDirty && card.overSlot >= 0) this.overBatch.updateSlot(card.overSlot, card)
      else this.cardsDirty = true
      if (card.castShadow) {
        if (isFixtureShadow) this.syncFixtureShadow(card)
        else if (!this.shadowBatchDirty && card.shadowSlot >= 0) this.shadowBatch.updateSlot(card.shadowSlot, card)
        else this.shadowBatchDirty = true
      }
    }
  }

  draw(scene: BattlefieldScene, cell: number, aim: Aim | undefined, offsets: Map<number, Motion>, trips: Trip[]) {
    this.actors.begin()
    this.pieces.cell = cell
    const fade = this.pieces.travel(offsets, scene, actorBounds.get(this.board))
    if (trips.length) this.actors.walk(this.board, this.pieces, trips, tempo(this.board))
    const wakes = this.wakes.update(scene)
    const active = this.effects.update()
    for (let i = 0; i < this.dynamicCards.length; i++) {
      const card=this.dynamicCards[i]
      const sprite=card.sprite
      const accent=this.effects.accents.get(sprite)
      if (!accent) {
        this.place(card,scene,true)
        continue
      }
      const angle=sprite.rotation, foot=sprite.y, width=sprite.scale.x, height=sprite.scale.y
      sprite.rotation+=accent.lean
      sprite.y-=accent.lift ?? 0
      sprite.scale.set(width*(accent.width ?? 1),height*accent.scale)
      this.place(card,scene,true)
      sprite.rotation=angle
      sprite.y=foot
      sprite.scale.set(width,height)
    }
    this.effects.restore()
    // Publish one coherent frame, including texture-only changes and the last
    // transform. A partial flush drops earlier dirty ranges before WebGL reads them.
    this.flushCardBatches()
    if (fade || wakes || active) this.invalidate()
    const { columns, rows, lines, pitch, hex } = scene
    this.fxGroup.rotation.x = -Math.asin(pitch)
    this.fxSprites.length = 0
    for (const effect of this.pieces.effects) if (effect.visible) this.fxSprites.push(effect)
    if (this.guides.ghost.visible) this.fxSprites.push(this.guides.ghost)
    this.renderFxBatch()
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
    if (!this.dirty && !guidesChanged && !aimChanged) return active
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
    for (const layer of this.layers) layer.sync(pitch)
    this.dirty = false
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
    this.shade.material.dispose()
    this.shade.geometry.dispose()
    this.film.material.dispose()
    this.film.geometry.dispose()
    this.effects.destroy()

    for (const card of this.cards.values()) this.remove(card)
    this.atlas.reset(map => {
      this.cardMats.release(map)
      this.shadowMats.release(map)
    })
    this.floorBackBatch.dispose()
    this.floorMidBatch.dispose()
    this.overBatch.dispose()
    this.shadowBatch.dispose()
    this.cardMats.dispose()
    this.shadowMats.dispose()
    for (const map of this.fxMatIndex.keys()) map.removeEventListener('dispose', this.releaseFx)
    this.fxGeo.dispose()
    for (const mat of this.fxMaterials) mat.dispose()
    this.fxMaterials.length = 0
    this.fxMatIndex.clear()
    this.pieces.destroy()
    this.guides.ghost.destroy()
    for (const layer of this.layers) layer.dispose()
    this.textures.destroy()
    this.plane.dispose()
  }
}