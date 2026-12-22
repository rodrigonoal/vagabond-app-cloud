import * as THREE from 'three'
import { gmGridSize } from '@vagabond/domain/gm-grid'
import { washes } from '../sheet/gm-environment'
import { surfaces } from '../sheet/GmRelief'
import { marginX, marginY } from '../sheet/gm-perimeter'
import type { BattlefieldScene } from '../battlefield/scene'
import type { StairFlight } from '../battlefield/terrain'
import { stairMesh } from './stairs3d'
import { Textures3D } from './textures3d'

const WATER_MATERIALS = new Set(['water', 'sea', 'shallow', 'eddy', 'puddle', 'tarn'])

const surfaceTints: Record<string, number> = {
  wood: 0xd8c3a5,
  stone: 0xc8ccd6,
  grass: 0xbad39c,
  snow: 0xe6eff8,
  sand: 0xe8d9b0,
  earth: 0xcab59a,
  mud: 0x9b8a78,
  water: 0x6ea6bf,
  sea: 0x4c82a8,
  ice: 0xcce8f8,
}

const waterVertex = /* glsl */ `
  uniform float uTime;
  attribute vec4 shore;
  varying vec4 vShore;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vShore = shore;
    vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
    float wave = sin(wp.x * 2.4 + uTime * 1.9) * cos(wp.z * 2.1 - uTime * 1.4) * 0.025
               + sin((wp.x + wp.z) * 4.1 + uTime * 2.7) * 0.012;
    wp.y += wave;
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const waterFragment = /* glsl */ `
  uniform float uTime;
  uniform vec2 uExtent;
  uniform vec3 uDeepColor;
  uniform vec3 uShallowColor;
  uniform vec3 uHighlightColor;
  uniform float uAmbient;
  uniform vec3 uLightPos[4];
  uniform vec3 uLightCol[4];
  uniform float uLightInt[4];
  varying vec4 vShore;
  varying vec2 vUv;
  varying vec3 vWorldPos;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 p = vWorldPos.xz;
    float n1 = noise(p * vec2(1.35, 4.0) + vec2(uTime * 0.45, -uTime * 0.25));
    float n2 = noise(p * vec2(3.1, 8.5) - vec2(uTime * 0.3, uTime * 0.52));
    float caustic = pow(clamp(n1 * 0.6 + n2 * 0.55, 0.0, 1.0), 2.4);

    vec3 col = mix(uDeepColor, uShallowColor, 0.35 + caustic * 0.55);
    col *= (0.45 + 0.55 * uAmbient);

    // Subtle crisp pixel-friendly ripple bands
    float band = smoothstep(0.68, 0.91, n1 * n2 * 1.65);
    col += uHighlightColor * band * (0.18 + 0.14 * uAmbient);

    // Dynamic point-light water reflections (broken strokes)
    vec3 refl = vec3(0.0);
    for (int i = 0; i < 4; i++) {
      if (uLightInt[i] <= 0.01) continue;
      vec2 d = p - uLightPos[i].xz;
      float dist = length(d);
      float atten = 1.0 / (1.0 + dist * dist * 0.22);
      float glint = smoothstep(0.45, 0.92, noise(vec2(p.x * 5.0 + uTime * 1.4, p.y * 11.0 - uTime * 1.8)));
      refl += uLightCol[i] * uLightInt[i] * atten * (0.12 + 0.55 * glint);
    }
    col += refl;

    vec4 edges = mix(vec4(1.0), vec4(vUv.x, 1.0 - vUv.x, 1.0 - vUv.y, vUv.y), vShore);
    float bank = min(min(edges.x, edges.y), min(edges.z, edges.w));
    // Keep foam and ripples inside the illustrated, irregular shoreline.
    float distanceIn = bank + (n1 - 0.5) * 0.18;
    float shoreFade = smoothstep(0.08, 0.53, distanceIn);
    float foam = (1.0 - smoothstep(0.15, 0.34, distanceIn)) * smoothstep(0.36, 0.86, n2);
    col = mix(col, uHighlightColor * (0.35 + 0.65 * uAmbient), foam);
    // Ease the moving film into the continuous painted water beyond the play area.
    vec2 inset = min(p, uExtent - p);
    float apron = smoothstep(0.0, 2.4, min(inset.x, inset.y) * (0.75 + 0.55 * n1));
    gl_FragColor = vec4(col, shoreFade * apron * (0.16 + band * 0.17 + foam * 0.34));
    #include <colorspace_fragment>
  }
`

// Shared by the sprite plane and the light anchored to its painted flame.
export function plateLean(pitch: number) {
  return pitch === 1 ? 1 : pitch * .25
}

const elevationCell = { x: 0, y: 0 }

export function elevationY(scene: BattlefieldScene, x: number, z: number): number {
  if (scene.pitch >= 0.999 || !scene.light.ground.relief?.length) return 0
  const cosAlpha = Math.sqrt(Math.max(0.001, 1 - scene.pitch * scene.pitch))
  elevationCell.x = Math.floor(x)
  elevationCell.y = Math.floor(z)
  const shift = scene.light.ground.shift(elevationCell)
  return (shift * scene.pitch) / cosAlpha
}

export class Terrain3D {
  group = new THREE.Group()
  private disposables: { dispose(): void }[] = []
  private waterMaterial?: THREE.ShaderMaterial
  private stairMeshObj?: THREE.InstancedMesh
  private stairMaterial?: THREE.MeshLambertMaterial
  readonly textures = new Textures3D()
  private ready = Promise.resolve()
  get hasWater() { return !!this.waterMaterial }
  private key = ''
  private stairKey = ''
  private lastInputs?: {
    columns: number; rows: number; pitch: number; hex: boolean
    surface: BattlefieldScene['surface']; background: BattlefieldScene['background']
    surroundings: boolean; relief: BattlefieldScene['light']['ground']['relief']
    placement: BattlefieldScene['placement']; paintedFloor: boolean
  }

  constructor() {
    this.group.name = 'terrain3d'
  }

  private clearStairs() {
    if (!this.stairMeshObj) return
    this.group.remove(this.stairMeshObj)
    this.stairMeshObj.geometry.dispose()
    this.stairMaterial?.dispose()
    this.stairMeshObj.dispose()
    this.stairMeshObj = undefined
    this.stairMaterial = undefined
  }

  private clear() {
    this.clearStairs()
    while (this.group.children.length) this.group.remove(this.group.children[0])
    for (const item of this.disposables) item.dispose()
    this.disposables.length = 0
    this.waterMaterial = undefined
  }

  private syncStairs(stairs: StairFlight[], pitch: number, bounce: number) {
    const nextStairKey = stairs.length ? `${pitch}:${stairs.map(s => `${s.x},${s.y},${s.dx},${s.dy},${s.width},${s.run},${s.top},${s.bottom},${s.wood ? 1 : 0},${s.ladder ? 1 : 0}`).join(';')}` : ''
    if (nextStairKey === this.stairKey) {
      if (this.stairMaterial) this.stairMaterial.emissiveIntensity = bounce
      return
    }
    this.stairKey = nextStairKey
    this.clearStairs()
    if (!stairs.length) return
    const steps = stairMesh(stairs, pitch)
    this.stairMeshObj = steps
    this.stairMaterial = steps.material
    this.stairMaterial.emissiveIntensity = bounce
    this.group.add(steps)
  }

  sync(scene: BattlefieldScene, paintedFloor: boolean, stairs: StairFlight[]) {
    const { columns, rows, pitch, hex, surface, background, surroundings, light, placement } = scene
    const ambient = scene.lighting?.ambient
    const bounce = ambient === 'dark' ? .19 : ambient === 'dim' ? .36 : .52
    const prev = this.lastInputs
    if (prev && prev.columns === columns && prev.rows === rows && prev.pitch === pitch && prev.hex === hex &&
      prev.surface === surface && prev.background === background && prev.surroundings === !!surroundings &&
      prev.relief === light.ground.relief && prev.placement === placement && prev.paintedFloor === paintedFloor) {
      this.syncStairs(stairs, pitch, bounce)
      return this.ready
    }
    this.lastInputs = {
      columns, rows, pitch, hex, surface, background, surroundings: !!surroundings,
      relief: light.ground.relief, placement, paintedFloor,
    }
    const reliefSig = light.ground.relief?.map((c) => `${c.x},${c.y},${c.level},${c.trim ?? ''},${c.material ?? ''}`).join(';') ?? ''
    const waterCells: { x: number; z: number; y: number }[] = []
    if (!hex) {
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < columns; col++) {
          const material = placement.terrain(col, row, true) ?? surface
          if (material && WATER_MATERIALS.has(material)) {
            waterCells.push({ x: col + 0.5, z: row + 0.5, y: elevationY(scene, col, row) })
          }
        }
      }
    }
    const nextKey = JSON.stringify([columns, rows, pitch, hex, surface, background, !!surroundings, reliefSig, paintedFloor, waterCells])
    if (nextKey === this.key) {
      this.syncStairs(stairs, pitch, bounce)
      return this.ready
    }
    this.key = nextKey
    this.stairKey = ''
    this.clear()
    const textures = this.textures
    textures.beginSweep()

    const size = gmGridSize(columns, rows, hex)
    const cosAlpha = pitch < 0.999 ? Math.sqrt(Math.max(0.001, 1 - pitch * pitch)) : 1

    // 1. Extended surroundings backdrop plane so the diorama sits inside a grounded world
    const padX = surroundings ? marginX : 4
    const padZ = surroundings ? marginY : 4
    const room = !surroundings && !background && !hex && pitch < 1 && !!surface
    const baseGeo = new THREE.PlaneGeometry(size.width + padX * 2, size.height + padZ * 2,
      room ? columns + padX * 2 : 1, room ? rows + padZ * 2 : 1)
    baseGeo.rotateX(-Math.PI / 2)
    if (room) {
      // Let the cast shadows and warm spill fall away into the stage backdrop.
      const points = baseGeo.getAttribute('position')
      const colors = new Float32Array(points.count * 4)
      for (let i = 0; i < points.count; i++) {
        const d = Math.hypot(Math.max(0, Math.abs(points.getX(i)) - size.width / 2),
          Math.max(0, Math.abs(points.getZ(i)) - size.height / 2))
        colors.set([1, 1, 1, 1 - THREE.MathUtils.smoothstep(d, 0, 3.6)], i * 4)
      }
      baseGeo.setAttribute('color', new THREE.BufferAttribute(colors, 4))
    }
    const baseColor = surface ? (surfaceTints[surface] ?? 0x8b867d) : 0x68657a
    const baseMat = new THREE.MeshLambertMaterial({
      color: new THREE.Color(baseColor).multiplyScalar(0.55),
      emissive: surface ? 0 : 0x292737,
      transparent: room, vertexColors: room, depthWrite: !room,
    })
    const baseMesh = new THREE.Mesh(baseGeo, baseMat)
    baseMesh.position.set(size.width / 2, -0.06, size.height / 2)
    baseMesh.renderOrder = -20
    baseMesh.receiveShadow = true
    this.group.add(baseMesh)
    this.disposables.push(baseGeo, baseMat)

    // 2. Main board floor (either custom underlay or tiled registered surface texture)
    if (background) {
      const scale = background.scale / 100
      const w = background.width * scale
      const h = background.height * scale
      const geo = new THREE.PlaneGeometry(w, h)
      geo.rotateX(-Math.PI / 2)
      const tex = textures.image(background.src, undefined, true, false).texture
      const mat = new THREE.MeshLambertMaterial({ map: tex })
      const mesh = new THREE.Mesh(geo, mat)
      mesh.position.set(background.x + w / 2, -0.01, background.y + h / 2)
      mesh.receiveShadow = true
      this.group.add(mesh)
      this.disposables.push(geo, mat)
    } else if (surface && !paintedFloor) {
      const geo = new THREE.PlaneGeometry(size.width, size.height)
      geo.rotateX(-Math.PI / 2)
      const tex = textures.image(surface, undefined, false, true).texture
      const repeatX = size.width / (surface === 'wood' ? 7.5 : 4)
      const repeatZ = size.height / (surface === 'wood' ? 5.5 : 4)
      tex.repeat.set(repeatX, repeatZ)
      const mat = new THREE.MeshLambertMaterial({
        map: tex,
        color: 0xffffff,
      })
      const mesh = new THREE.Mesh(geo, mat)
      mesh.position.set(size.width / 2, 0, size.height / 2)
      mesh.receiveShadow = true
      this.group.add(mesh)
      this.disposables.push(geo, mat)

      // Subtle surface wash tint plane matching 2D art direction
      const wash = washes[surface]
      if (wash) {
        const wGeo = new THREE.PlaneGeometry(size.width, size.height)
        wGeo.rotateX(-Math.PI / 2)
        const wMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(wash.slice(0, 7)),
          transparent: true,
          opacity: wash.length === 9 ? parseInt(wash.slice(7, 9), 16) / 255 : 0.15,
          depthWrite: false,
        })
        const wMesh = new THREE.Mesh(wGeo, wMat)
        wMesh.position.set(size.width / 2, 0.002, size.height / 2)
        this.group.add(wMesh)
        this.disposables.push(wGeo, wMat)
      }
    }

    // 3. True 3D Extruded Relief Prisms (instanced per material for 1 draw call each)
    if (!hex && pitch < 0.999 && light.ground.relief?.length) {
      const raisedGroups = new Map<string, { x: number; y: number; h: number }[]>()
      const pits: { x: number; y: number; depth: number }[] = []

      for (const cell of light.ground.relief) {
        const shift = light.ground.shift(cell)
        const h = (shift * pitch) / cosAlpha
        if (Math.abs(h) < 0.02) continue
        if (h > 0) {
          const matName = surfaces[cell.material]
          let list = raisedGroups.get(matName)
          if (!list) {
            list = []
            raisedGroups.set(matName, list)
          }
          list.push({ x: cell.x, y: cell.y, h })
        } else {
          pits.push({ x: cell.x, y: cell.y, depth: Math.min(1.2, Math.abs(h)) })
        }
      }

      if (raisedGroups.size || pits.length) {
        const boxGeo = new THREE.BoxGeometry(1, 1, 1)
        const normals = boxGeo.attributes.normal
        const vColors = new Float32Array(normals.count * 3)
        for (let i = 0; i < normals.count; i++) {
          const isTop = normals.getY(i) > 0.5
          vColors[i * 3] = isTop ? 1 : 0.62
          vColors[i * 3 + 1] = isTop ? 1 : 0.58
          vColors[i * 3 + 2] = isTop ? 1 : 0.55
        }
        boxGeo.setAttribute('color', new THREE.BufferAttribute(vColors, 3))
        this.disposables.push(boxGeo)
        const dummy = new THREE.Object3D()

        for (const [matName, list] of raisedGroups) {
          const topTex = textures.image(matName, undefined, false, false).texture
          const mat = new THREE.MeshLambertMaterial({ map: topTex, vertexColors: true })
          const inst = new THREE.InstancedMesh(boxGeo, mat, list.length)
          for (let i = 0; i < list.length; i++) {
            const item = list[i]
            dummy.position.set(item.x + 0.5, item.h / 2, item.y + 0.5)
            dummy.scale.set(1.002, item.h, 1.002)
            dummy.updateMatrix()
            inst.setMatrixAt(i, dummy.matrix)
          }
          inst.instanceMatrix.needsUpdate = true
          inst.castShadow = true
          inst.receiveShadow = true
          inst.layers.enable(1)
          this.group.add(inst)
          this.disposables.push(mat, inst)
        }

        if (pits.length) {
          const pitMat = new THREE.MeshLambertMaterial({ color: 0x161824 })
          const inst = new THREE.InstancedMesh(boxGeo, pitMat, pits.length)
          for (let i = 0; i < pits.length; i++) {
            const item = pits[i]
            dummy.position.set(item.x + 0.5, -item.depth / 2 + 0.005, item.y + 0.5)
            dummy.scale.set(0.98, item.depth, 0.98)
            dummy.updateMatrix()
            inst.setMatrixAt(i, dummy.matrix)
          }
          inst.instanceMatrix.needsUpdate = true
          inst.receiveShadow = true
          this.group.add(inst)
          this.disposables.push(pitMat, inst)
        }
      }
    }

    this.syncStairs(stairs, pitch, bounce)

    // 4. True Animated 3D Water Surface across water/sea/shallow cells
    if (!hex) {
      if (waterCells.length) {
        const cellGeo = new THREE.PlaneGeometry(1, 1, 4, 4)
        cellGeo.rotateX(-Math.PI / 2)
        const waterMat = new THREE.ShaderMaterial({
          vertexShader: waterVertex,
          fragmentShader: waterFragment,
          transparent: true,
          depthWrite: false,
          uniforms: {
            uTime: { value: 0 },
            uExtent: { value: new THREE.Vector2(columns, rows) },
            uDeepColor: { value: new THREE.Color(surface === 'sea' ? 0x133856 : 0x1c4b68) },
            uShallowColor: { value: new THREE.Color(0x3a8ca8) },
            uHighlightColor: { value: new THREE.Color(0xd2f4ff) },
            uAmbient: { value: 1.0 },
            uLightPos: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] },
            uLightCol: { value: [new THREE.Color(), new THREE.Color(), new THREE.Color(), new THREE.Color()] },
            uLightInt: { value: [0, 0, 0, 0] },
          },
        })
        const inst = new THREE.InstancedMesh(cellGeo, waterMat, waterCells.length)
        inst.renderOrder = -8.25
        const wet = new Set(waterCells.map(cell => Math.floor(cell.z) * columns + Math.floor(cell.x)))
        const bank = (col: number, row: number) => Number(col >= 0 && col < columns && row >= 0 && row < rows && !wet.has(row * columns + col))
        const shore = new Float32Array(waterCells.length * 4)
        const dummy = new THREE.Object3D()
        waterCells.forEach((cell, idx) => {
          const col = Math.floor(cell.x), row = Math.floor(cell.z)
          shore.set([bank(col - 1, row), bank(col + 1, row), bank(col, row - 1), bank(col, row + 1)], idx * 4)
          dummy.position.set(cell.x, cell.y + 0.03, cell.z)
          dummy.updateMatrix()
          inst.setMatrixAt(idx, dummy.matrix)
        })
        cellGeo.setAttribute('shore', new THREE.InstancedBufferAttribute(shore, 4))
        inst.instanceMatrix.needsUpdate = true
        this.group.add(inst)
        this.waterMaterial = waterMat
        this.disposables.push(cellGeo, waterMat, inst)
      }
    }
    textures.sweep()
    this.ready = textures.loaded()
    return this.ready
  }

  update(
    time: number,
    ambientLevel: number,
    lights: readonly { pos: THREE.Vector3; color: THREE.Color; intensity: number }[],
  ) {
    if (!this.waterMaterial) return
    this.waterMaterial.uniforms.uTime.value = time
    this.waterMaterial.uniforms.uAmbient.value = ambientLevel
    const posArr = this.waterMaterial.uniforms.uLightPos.value as THREE.Vector3[]
    const colArr = this.waterMaterial.uniforms.uLightCol.value as THREE.Color[]
    const intArr = this.waterMaterial.uniforms.uLightInt.value as number[]
    for (let i = 0; i < 4; i++) {
      const l = lights[i]
      if (l) {
        posArr[i].copy(l.pos)
        colArr[i].copy(l.color)
        intArr[i] = l.intensity
      } else {
        intArr[i] = 0
      }
    }
  }

  destroy() {
    this.textures.destroy()
    this.clear()
  }
}
