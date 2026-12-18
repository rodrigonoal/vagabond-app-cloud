import * as THREE from 'three'
import { gmScenery } from '@vagabond/domain/gm-scenery'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { furnishing } from '../../../apps/web/src/sheet/gm-furnishing'

const columns = 16
const rows = 14
const waterY = -0.09
const bottom = -1.02
const resolution = 4
const loader = new THREE.TextureLoader()

const textures = new Map()
let pending

function texture(id, repeat = false) {
  const key = id + (repeat ? ':repeat' : '')
  if (!textures.has(key)) {
    let decode
    const ready = new Promise((resolve, reject) => {
      decode = { resolve, reject }
    })
    const url = new URL('environment/' + id + '.png', document.baseURI).href
    const map = loader.load(url, ({ image }) => {
      Promise.resolve(image.decode?.()).then(decode.resolve, decode.reject)
    }, undefined, () => decode.reject(new Error('Missing diorama art: ' + id)))
    map.colorSpace = THREE.SRGBColorSpace
    map.magFilter = THREE.NearestFilter
    map.minFilter = repeat ? THREE.NearestMipmapLinearFilter : THREE.NearestFilter
    map.generateMipmaps = repeat
    if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping
    textures.set(key, { map, ready, url })
  }
  const entry = textures.get(key)
  pending?.add(entry)
  return entry.map
}

function withTerrainAssets(build) {
  const previous = pending
  const requested = pending = new Set()
  const start = performance.now()
  try {
    const result = build()
    const stats = { geometryMs: performance.now() - start, textureCount: requested.size, textureUrls: [...requested].map(({ url }) => url) }
    const ready = Promise.all([...requested].map(({ ready }) => ready)).then(() => {
      stats.readyMs = performance.now() - start
    })
    return { ...result, ready, stats }
  } finally {
    pending = previous
  }
}

export function heightAt(x, z) {
  const cellX = Math.floor(x + 0.5)
  const cellZ = Math.floor(z + 0.5)
  if (cellX < 0 || cellX >= columns || cellZ < 0 || cellZ >= rows) return bottom
  if (cellX >= 10 && cellX <= 12) {
    if (cellZ === 8) return 0.20
    return cellX === 11 ? -0.82 : -0.34
  }
  if (cellZ === 8 && cellX === 9) return 0.06 + Math.floor((x - 8.5) * 4) * 0.035
  if (cellZ === 8 && cellX === 13) return 0.165 - Math.floor((x - 12.5) * 4) * 0.035
  if (cellZ === 4 && (cellX === 2 || cellX === 3)) {
    return 0.2 + Math.floor((x - 1.5) * 4) * 0.075
  }
  if (cellX >= 4 && cellX <= 8 && cellZ >= 3 && cellZ <= 5) return 0.9
  if (cellX === 6 && cellZ === 8) return -0.24 + Math.floor((z - 7.5) * 4) * 0.055
  if (cellX === 6 && cellZ === 7) return -0.51 + Math.floor((z - 6.5) * 4) * 0.075
  if (cellX >= 6 && cellX <= 7 && cellZ >= 6 && cellZ <= 7) return -0.76
  return 0
}

function waterAt(x, z) {
  const depth = waterY - heightAt(x, z)
  return x >= 9.5 && x < 12.5 && z >= -0.5 && z < 13.5 && depth > 0 ? depth : 0
}

function layer() {
  return { position: [], uv: [], color: [] }
}

function quad(layer, points, shade, vertical = false) {
  const [first, second] = points
  const useX = Math.abs(second[0] - first[0]) > 0.001
  const horizontal = Array.isArray(shade[0]) ? shade[0] : shade
  const high = Array.isArray(shade[0]) ? shade[1] : shade
  for (const index of [0, 1, 2, 0, 2, 3]) {
    const [x, y, z] = points[index]
    layer.position.push(x, y, z)
    if (vertical) layer.uv.push((useX ? x : z) * 0.65, y * 0.65)
    else layer.uv.push(x * 0.27, -z * 0.27)
    layer.color.push(...(index < 2 ? horizontal : high))
  }
}

function mesh(layer, material) {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(layer.position, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(layer.uv, 2))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(layer.color, 3))
  geometry.computeVertexNormals()
  const object = new THREE.Mesh(geometry, material)
  object.receiveShadow = object.castShadow = true
  return object
}

function groundKind(x, z, y) {
  if (x >= 9.5 && x < 12.5 && Math.floor(z + 0.5) === 8) return 'wood'
  if (y >= 0.15 || y < -0.07 || (x >= 8.5 && z >= 7.5 && z <= 8.5)) return 'stone'
  return 'grass'
}

function terrain(scene) {
  const floors = { grass: layer(), stone: layer(), wood: layer(), faces: layer() }
  const unit = 1 / resolution
  for (let row = 0; row < rows * resolution; row++) {
    for (let column = 0; column < columns * resolution; column++) {
      const left = column * unit - 0.5
      const front = (row + 1) * unit - 0.5
      const right = left + unit
      const back = front - unit
      const cx = left + unit / 2
      const cz = back + unit / 2
      const top = heightAt(cx, cz)
      const color = 0.95 + 0.035 * Math.sin(Math.floor(cx + 0.5) * 9.3 + Math.floor(cz + 0.5) * 4.7)
      const floor = groundKind(cx, cz, top)
      const moss = floor === 'grass' && cx > 8.9 && cz > 6 ? 0.93 : 1
      quad(floors[floor], [[left, top, front], [right, top, front], [right, top, back], [left, top, back]],
        [color * moss, color, color * 0.94])
      // The deck has its own thin boards. Keep the stream open under the bridge.
      const skirt = floor === 'wood' ? 0.10 : bottom
      const sides = [
        [left, front, right, front, cx, cz + unit],
        [right, front, right, back, cx + unit, cz],
        [right, back, left, back, cx, cz - unit],
        [left, back, left, front, cx - unit, cz],
      ]
      for (const [x0, z0, x1, z1, nx, nz] of sides) {
        const lower = Math.max(skirt, heightAt(nx, nz))
        if (lower >= top - 0.001) continue
        const shadow = lower < -0.33 ? [0.41, 0.47, 0.53] : [0.64, 0.66, 0.7]
        quad(floors[floor === 'wood' ? 'wood' : 'faces'],
          [[x0, lower, z0], [x1, lower, z1], [x1, top, z1], [x0, top, z0]],
          [shadow, [0.92, 0.9, 0.86]], true)
      }
    }
  }
  // The channels continue underneath the bridge at their respective depths.
  for (const x of [10, 11, 12]) {
    const y = x === 11 ? -0.82 : -0.34
    quad(floors.stone, [[x - 0.5, y, 8.5], [x + 0.5, y, 8.5], [x + 0.5, y, 7.5], [x - 0.5, y, 7.5]],
      [0.83, 0.91, 0.87])
  }
  const parameters = { roughness: 0.97, vertexColors: true }
  const green = new THREE.MeshStandardMaterial({ ...parameters, map: texture('grass', true), color: '#b3c393' })
  const masonry = new THREE.MeshStandardMaterial({ ...parameters, map: texture('stone', true), color: '#d8d0b1' })
  const planks = new THREE.MeshStandardMaterial({ ...parameters, map: texture('planks', true), color: '#b7a18d' })
  const result = [mesh(floors.grass, green), mesh(floors.stone, masonry),
    mesh(floors.wood, planks), mesh(floors.faces, masonry)]
  scene.add(...result)
  return result
}

function tacticalGrid(w = columns, h = rows, height = heightAt, depth = waterAt) {
  const coordinates = []
  for (let row = 0; row < h; row++) {
    for (let column = 0; column < w; column++) {
      const minX = column - 0.5
      const minZ = row - 0.5
      const top = Math.max(height(column, row), depth(column, row) ? waterY : bottom) + 0.012
      const edges = [
        [minX, minZ, minX + 1, minZ, column, row - 1],
        [minX, minZ, minX, minZ + 1, column - 1, row],
      ]
      if (column === w - 1) edges.push([minX + 1, minZ, minX + 1, minZ + 1, column + 1, row])
      if (row === h - 1) edges.push([minX, minZ + 1, minX + 1, minZ + 1, column, row + 1])
      for (const [x0, z0, x1, z1, nx, nz] of edges) {
        const adjacent = Math.max(height(nx, nz), depth(nx, nz) ? waterY : bottom) + 0.012
        const y = Math.max(top, adjacent)
        coordinates.push(x0, y, z0, x1, y, z1)
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(coordinates, 3))
  const lines = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({
    color: '#f0d9a1', transparent: true, opacity: 0.27, depthWrite: false,
  }))
  lines.renderOrder = 8
  return lines
}

function addStructures(scene) {
  const stone = new THREE.MeshStandardMaterial({ map: texture('stone', true), color: '#b8b2a1', roughness: 1 })
  const cap = new THREE.MeshStandardMaterial({ map: stone.map, color: '#d1c6a9', roughness: 0.95 })
  const wood = new THREE.MeshStandardMaterial({ map: texture('planks', true), color: '#746355', roughness: 1 })
  const box = (x, y, z, w, h, d, material = stone) => {
    const part = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material)
    part.position.set(x, y + h / 2, z)
    part.castShadow = part.receiveShadow = true
    scene.add(part)
  }
  // Two broken wall returns leave the arch and route across the dais open.
  for (const [x, z, width, tall] of [[4.29, 2.60, 1.35, 3], [7.73, 2.60, 1.55, 3], [8.36, 3.17, 0.35, 2]]) {
    for (let level = 0; level < tall; level++) {
      box(x + level * 0.045, 0.90 + level * 0.27, z, width - level * 0.21, 0.25, 0.35, level === tall - 1 ? cap : stone)
    }
    box(x, 0.90, z, width + 0.1, 0.13, 0.48)
  }
  for (const [x, z, h] of [[7.85, 4.7, 0.99], [5.60, 5.25, 0.49], [3.85, 5.29, 0.35]]) {
    const y = heightAt(x, z)
    box(x, y, z, 0.52, 0.13, 0.49)
    box(x, y + 0.12, z, 0.34, h, 0.34)
    box(x + 0.02, y + h + 0.10, z, 0.42, 0.10, 0.38, cap)
  }
  for (const z of [7.53, 8.47]) {
    box(11, 0.20, z, 3.1, 0.10, 0.08, wood)
    for (const x of [9.58, 12.42]) box(x, -0.36, z, 0.15, 0.78, 0.15, wood)
  }
}

const plates = [
  ['oak', 1, 1, 2.35, 129 / 130], ['pine', 8, 1, 2.04, 109 / 128],
  ['oak', 14, 3, 2.2, 129 / 130], ['pine', 14, 12, 1.88, 109 / 128],
  ['oak', 2, 11, 2.33, 129 / 130], ['bush', 3, 1, 0.99, 64 / 50],
  ['bush', 1, 10, 0.99, 64 / 50], ['ivyArch', 6, 2.48, 2.15, 112 / 93],
  ['altar', 5, 3, 1.34, 90 / 82], ['reeds', 9.28, 11, 0.88, 54 / 46],
  ['reeds', 12.77, 5, 0.88, 54 / 46], ['rubble', 8, 5, 0.72, 62 / 37],
  ['rubble', 5, 6, 0.96, 62 / 37], ['log', 14, 6, 1.67, 96 / 59],
  ['barrel', 7, 9, 0.58, 53 / 58], ['stump', 2, 6, 0.65, 54 / 34],
]

function addPlates(scene, maps) {
  const materials = new Map()
  const proxyMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  for (const [id, x, z, width, aspect] of plates) {
    if (!materials.has(id)) {
      maps[id] ??= texture(id)
      materials.set(id, new THREE.MeshStandardMaterial({
        map: maps[id], alphaTest: 0.5, roughness: 1, side: THREE.DoubleSide,
      }))
    }
    const y = id === 'ivyArch' ? 0.9 : heightAt(x, z)
    const height = width / aspect
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(width, height), materials.get(id))
    plate.position.set(x, y + height / 2 - 0.045, z)
    plate.receiveShadow = true
    scene.add(plate)
    if (id === 'oak' || id === 'pine') {
      const shadowShape = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 0), proxyMaterial)
      shadowShape.scale.set(0.84, 0.88, 0.49).multiplyScalar(width / 1.7)
      shadowShape.position.set(x, y + height * 0.72, z)
      shadowShape.castShadow = true
      scene.add(shadowShape)
    }
  }
}

function river(scene, reflectedTree) {
  const material = new THREE.MeshStandardMaterial({
    map: texture('water', true), roughness: 0.31, metalness: 0.04, transparent: true,
    opacity: 0.78, depthWrite: false, color: '#93bfb7',
  })
  const time = { value: 0 }
  const source = { value: new THREE.Vector3(-100, 0, 0) }
  const splashes = { value: Array.from({ length: 4 }, () => new THREE.Vector3(-100, -100, -100)) }
  const tree = { value: reflectedTree }
  let splash = 0
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { riverTime: time, riverSource: source, riverSplashes: splashes, riverTree: tree })
    shader.vertexShader = 'varying vec3 riverPosition;\n' + shader.vertexShader
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nriverPosition = (modelMatrix * vec4(position, 1.0)).xyz;')
    shader.fragmentShader = `
      varying vec3 riverPosition;
      uniform float riverTime;
      uniform vec3 riverSource;
      uniform vec3 riverSplashes[4];
      uniform sampler2D riverTree;
    ` + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      vec2 p = riverPosition.xz;
      vec2 texel = floor(p * 34.0) / 34.0;
      float bank = 1.5 - abs(p.x - 11.0);
      float wave = sin(texel.y * 20.0 + riverTime * 2.3 + cos(texel.x * 17.0));
      vec2 uv = vec2(p.x * 0.41 + 0.014 * wave, p.y * 0.41 - riverTime * 0.059);
      vec3 ink = texture2D(map, uv).rgb;
      vec3 shade = mix(vec3(0.83, 0.99, 0.97), vec3(0.42, 0.68, 0.88), smoothstep(0.46, 1.05, bank));
      diffuseColor.rgb *= ink * shade;
      diffuseColor.rgb += vec3(0.24, 0.32, 0.27) * (1.0 - smoothstep(0.02, 0.105, bank)) * (0.65 + wave * 0.23);
      diffuseColor.a *= mix(0.67, 1.0, smoothstep(0.16, 1.18, bank));
      // Reflect the illustrated oak beside the stream into its nearest bank.
      // This projects a single plate with ripple drift and keeps the extra reflection pass off the render loop.
      vec2 mirror = vec2((p.y - 2.13) / 1.85 + wave * 0.021, ((12.5 - p.x) + 0.10) / 1.65);
      if (all(greaterThan(mirror, vec2(0.0))) && all(lessThan(mirror, vec2(1.0)))) {
        vec4 oak = texture2D(riverTree, mirror);
        float weight = oak.a * (1.0 - smoothstep(0.07, 0.96, bank)) * 0.36;
        diffuseColor.rgb = mix(diffuseColor.rgb, oak.rgb * vec3(0.34, 0.53, 0.45), weight);
      }
      float torchTrail = exp(-abs(p.y - riverSource.z + wave * 0.028) * 9.0)
        * exp(-abs(p.x - riverSource.x) * 0.78);
      diffuseColor.rgb += vec3(0.24, 0.10, 0.027) * torchTrail * (0.50 + wave * 0.47);
      for (int i = 0; i < 4; i++) {
        float age = riverTime - riverSplashes[i].z;
        float dist = length(texel - riverSplashes[i].xy);
        float arc = 1.0 - smoothstep(0.013, 0.064, abs(dist - age * 0.97));
        diffuseColor.rgb += vec3(0.13, 0.17, 0.14) * arc * clamp(1.0 - age * 1.13, 0.0, 1.0);
      }
    `)
  }
  const geometry = new THREE.PlaneGeometry(3, 14)
  geometry.rotateX(-Math.PI / 2)
  const surface = new THREE.Mesh(geometry, material)
  surface.position.set(11, waterY, 6.5)
  surface.receiveShadow = true
  surface.renderOrder = 5
  scene.add(surface)
  return {
    surface,
    update(now, torch) {
      time.value = now
      if (torch) source.value.copy(torch)
    },
    ripple(x, z, now) {
      if (waterAt(x, z)) {
        splashes.value[splash].set(x, z, now)
        splash = (splash + 1) % splashes.value.length
      }
    },
  }
}

function sanctuary(scene) {
  const surfaces = terrain(scene)
  const grid = tacticalGrid()
  scene.add(grid)
  addStructures(scene)
  const maps = {}
  addPlates(scene, maps)
  const { surface, update, ripple } = river(scene, maps.oak)
  surfaces.unshift(surface)
  return {
    heightAt, grid, surfaces, waterAt, waterY, update, ripple,
    landmarks: {
      stationary: new THREE.Vector3(5, 2.045, 3.015),
      bridge: new THREE.Vector3(11, 0.20, 8),
      pit: new THREE.Vector3(6, -0.76, 6),
    },
  }
}

export function buildLandscape(scene) {
  return withTerrainAssets(() => sanctuary(scene))
}

const caveRims = new Set(['grotto', 'glacier', 'serac', 'ledge'])
const key = (x, z) => `${x},${z}`

function caveLayout(publicScene, style) {
  const { columns: w, rows: h } = publicScene.grid
  const relief = new Map((publicScene.relief ?? []).map(cell => [key(cell.x, cell.y), cell]))
  const objects = publicScene.tokens.filter(token => token.kind === 'object' && gmScenery[token.scenery])
  const shell = new Set(objects.filter(token => caveRims.has(token.scenery))
    .flatMap(token => gmFootprintCells(token)).map(({ x, y }) => key(x, y)))
  const tarn = objects.find(token => token.scenery === 'tarn')
  const water = tarn ? {
    x: tarn.x + ((tarn.width ?? 1) - 1) / 2,
    z: tarn.y + ((tarn.height ?? 1) - 1) / 2,
    w: tarn.width ?? 4, d: tarn.height ?? 3,
  } : undefined
  const step = style === 'a' ? 0.62 : 0.78
  const rimAt = (x, z) => shell.has(key(Math.floor(x + 0.5), Math.floor(z + 0.5)))
  const rampAt = (x, z) => {
    const column = Math.floor(x + 0.5)
    const row = Math.floor(z + 0.5)
    const north = relief.get(key(column, row - 1))
    return north?.edges?.south === 'ramp' && north.level > 0 ? north.level * step : 0
  }
  const poolRadius = (x, z) => water
    ? Math.hypot((x - water.x) / (water.w * 0.42), (z - water.z) / (water.d * 0.43))
    : Infinity
  const height = (x, z) => {
    const column = Math.floor(x + 0.5)
    const row = Math.floor(z + 0.5)
    if (column < 0 || column >= w || row < 0 || row >= h) return bottom
    const cell = relief.get(key(column, row))
    if (cell?.level || cell?.trim) return cell.level * step + (cell.trim === 'rise' ? 0.18 : cell.trim === 'dip' ? -0.15 : 0)
    const slope = rampAt(x, z)
    if (slope) return slope * Math.max(0, Math.min(1, row + 0.5 - z))
    if (rimAt(x, z)) return style === 'b' ? 0.23 : 0
    return 0
  }
  return { w, h, objects, water, height, rimAt, rampAt, poolRadius }
}

function caveGround(scene, { w, h, height, rimAt, rampAt }, style) {
  const ground = { snow: layer(), bedrock: layer(), face: layer() }
  const unit = 1 / resolution
  for (let row = 0; row < h * resolution; row++) {
    for (let column = 0; column < w * resolution; column++) {
      const x0 = column * unit - 0.5
      const z0 = row * unit - 0.5
      const x1 = x0 + unit
      const z1 = z0 + unit
      const cx = x0 + unit / 2
      const cz = z0 + unit / 2
      const y = height(cx, cz)
      const slope = rampAt(cx, cz)
      const yBack = y + slope * unit / 2
      const yFront = y - slope * unit / 2
      const shade = y < -0.25 ? [0.71, 0.85, 0.91] : [1, 1, 1]
      const rim = rimAt(cx, cz)
      quad(ground[rim ? 'bedrock' : 'snow'],
        [[x0, yFront, z1], [x1, yFront, z1], [x1, yBack, z0], [x0, yBack, z0]], shade)
      const edges = [
        [x0, z1, x1, z1, cx, cz + unit], [x1, z1, x1, z0, cx + unit, cz],
        [x1, z0, x0, z0, cx, cz - unit], [x0, z0, x0, z1, cx - unit, cz],
      ]
      for (const [left, near, right, far, x, z] of edges) {
        const nextSlope = rampAt(x, z)
        const low = x < -0.5 || x >= w - 0.5 || z < -0.5 || z >= h - 0.5
          ? height(Math.max(0, Math.min(w-1, x)), Math.max(0, Math.min(h-1, z))) : height(x, z)
        const upperLeft = y + slope * (cz - near)
        const upperRight = y + slope * (cz - far)
        const lowerLeft = low + nextSlope * (z - near)
        const lowerRight = low + nextSlope * (z - far)
        if (lowerLeft >= upperLeft - 0.001 && lowerRight >= upperRight - 0.001) continue
        const ridge = y >= 0.17 && !rim
        const shadow = style === 'a' ? [0.45, 0.64, 0.79] : [0.56, 0.68, 0.79]
        quad(ground[ridge ? 'face' : 'bedrock'],
          [[left, Math.min(upperLeft, lowerLeft), near], [right, Math.min(upperRight, lowerRight), far],
            [right, upperRight, far], [left, upperLeft, near]],
          [shadow, ridge ? [0.98, 1, 1] : [0.84, 0.9, 0.97]], true)
      }
    }
  }
  const material = (id, color) => {
    const map = texture(id, true)
    return new THREE.MeshStandardMaterial({ map, color, roughness: 0.98, vertexColors: true,
      emissive: '#20293b', emissiveMap: map, emissiveIntensity: 0.44 })
  }
  const surfaces = [
    mesh(ground.snow, material('snow', '#f7fbff')),
    mesh(ground.bedrock, material('bedrock', '#dde8ff')),
    mesh(ground.face, material(style === 'a' ? 'ice' : 'stone', style === 'a' ? '#b1d5e0' : '#9eb6df')),
  ]
  scene.add(...surfaces)
  return surfaces
}

function cavePlates(scene, { objects, height }, style) {
  const maps = new Map()
  const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  ghost.name = 'Occluder shadow proxy'
  const plateMaterial = id => {
    if (!maps.has(id)) {
      const map = texture(id)
      maps.set(id, new THREE.MeshStandardMaterial({
        map, emissiveMap: map, emissive: '#516481', emissiveIntensity: style === 'a' ? 0.66 : 0.48,
        alphaTest: 0.36, roughness: 0.91, side: THREE.DoubleSide,
      }))
    }
    return maps.get(id)
  }
  for (const token of objects) {
    const { scenery: id } = token
    if (id === 'tarn') continue
    const data = gmScenery[id]
    const floor = data.layer === 'floor'
    const w = token.width ?? 1
    const d = token.height ?? 1
    const x = token.x + (w - 1) / 2
    const z = token.y + (d - 1) / 2
    const width = caveRims.has(id) ? Math.max(data.width, w + 0.08) : data.width
    const artHeight = data.height * (1 / Math.cos(Math.asin(0.58)))
    const rim = caveRims.has(id)
    const originZ = rim ? id === 'ledge' ? token.y - 0.35 : token.y + d - 0.79 : z
    const bottomY = rim ? style === 'b' ? 0.21 : 0.025 : Math.max(0.02, height(x, z))
    const artwork = new THREE.Mesh(new THREE.PlaneGeometry(width, floor ? Math.max(d, data.height / 0.58) : artHeight),
      plateMaterial(id))
    artwork.scale.x = token.mirrored ? -1 : 1
    artwork.position.set(x, bottomY + (floor ? 0.023 : artHeight / 2 - 0.045), originZ)
    artwork.receiveShadow = !rim || style === 'b'
    if (floor) artwork.rotation.x = -Math.PI / 2
    scene.add(artwork)
    if (!floor && token.terrain === 'wall') {
      const proxy = new THREE.Mesh(new THREE.CylinderGeometry(width * 0.2, width * 0.38, artHeight * 0.67, 5), ghost)
      proxy.scale.z = rim ? Math.min(1.7, d * 0.62) : 0.62
      proxy.position.set(x, bottomY + artHeight * 0.31, originZ + (id === 'ledge' ? 0.23 : -0.15))
      proxy.castShadow = true
      scene.add(proxy)
    }
  }
}

function caveEdges(scene, { w, h, height, rimAt, rampAt }, style) {
  const ice = texture('cutIce')
  const edge = texture('iceEdge')
  const painted = map => new THREE.MeshStandardMaterial({
    map, roughness: 0.96, alphaTest: 0.4, emissive: '#233e61',
    emissiveMap: map, emissiveIntensity: 0.52, side: THREE.DoubleSide,
  })
  const face = painted(ice)
  const seam = painted(edge)
  for (let column = 0; column < w; column++) {
    for (let row = 0; row < h - 1; row++) {
      const top = height(column, row)
      const low = height(column, row + 1)
      if (top < 0.47 || top - low < 0.45 || rampAt(column, row + 1)) continue
      const strip = style === 'a' ? top - low + 0.05 : 0.34
      const piece = new THREE.Mesh(new THREE.PlaneGeometry(1.015, strip), face)
      piece.position.set(column, top - strip / 2 + 0.024, row + 0.51)
      piece.receiveShadow = style === 'b'
      scene.add(piece)
    }
  }
  for (let column = 1; column < w; column++) {
    for (let row = 0; row < h;) {
      const rock = rimAt(column, row)
      if (rock === rimAt(column - 1, row)) {
        row++
        continue
      }
      const start = row
      while (row < h && rimAt(column, row) === rock && rimAt(column - 1, row) !== rock) row++
      const length = row - start
      if (length < 2) continue
      const width = style === 'b' ? 0.48 : 0.53
      const piece = new THREE.Mesh(new THREE.PlaneGeometry(width, length), seam)
      piece.rotation.x = -Math.PI / 2
      piece.scale.x = rock ? 1 : -1
      piece.position.set(column - 0.50, Math.max(height(column, start), height(column - 1, start)) + 0.027,
        start + (length - 1) / 2)
      piece.receiveShadow = true
      scene.add(piece)
    }
  }
}

function cavePool(scene, layout, style) {
  const { water, poolRadius } = layout
  if (!water) return { update() {}, ripple() {} }
  const map = texture('tarn')
  const material = new THREE.MeshStandardMaterial({
    map, color: '#e9f4f9', roughness: style === 'a' ? 0.86 : 0.4,
    emissiveMap: map, emissive: '#285769', emissiveIntensity: 0.77,
    side: THREE.DoubleSide, alphaTest: 0.45, polygonOffset: true, polygonOffsetFactor: -1,
  })
  const clock = { value: 0 }
  const source = { value: new THREE.Vector3(-100, 0, 0) }
  const ripple = { value: new THREE.Vector3(-100, -100, -100) }
  if (style === 'b') material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { poolTime: clock, poolTorch: source, poolRipple: ripple })
    shader.vertexShader = 'varying vec3 poolWorld;\n' + shader.vertexShader
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\npoolWorld = (modelMatrix * vec4(position, 1.0)).xyz;')
    shader.fragmentShader = 'varying vec3 poolWorld;\nuniform float poolTime;\nuniform vec3 poolTorch;\nuniform vec3 poolRipple;\n' + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      vec2 px = floor(poolWorld.xz * 35.0) / 35.0;
      float deep = 1.0 - smoothstep(0.27, 0.59, length(vMapUv - 0.5));
      float lines = sin(px.x * 23.0 + px.y * 11.0 + poolTime * 2.3) * cos(px.y * 17.0 - poolTime * 1.3);
      float highlights = smoothstep(0.65, 1.0, lines);
      diffuseColor.rgb *= mix(vec3(1.03, 1.04, 1.04), vec3(0.81, 0.93, 1.0), deep);
      diffuseColor.rgb += vec3(0.04, 0.075, 0.12) * highlights * deep;
      float age = poolTime - poolRipple.z;
      float ring = 1.0 - smoothstep(0.015, 0.062, abs(length(px - poolRipple.xy) - age * 0.94));
      vec2 offset = abs(px - poolTorch.xz);
      vec3 torchInk = exp(-offset.x * 2.2 - offset.y * 7.6) * vec3(0.23, 0.095, 0.03);
      diffuseColor.rgb += highlights * torchInk + ring * clamp(1.0 - age, 0.0, 1.0) * vec3(0.13, 0.21, 0.24);
    `)
  }
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(water.w + 0.31, water.d + 0.40), material)
  surface.rotation.x = -Math.PI / 2
  // The encounter's tarn is frozen and supports feet at the surrounding grade.
  surface.position.set(water.x, 0.017, water.z)
  surface.receiveShadow = true
  scene.add(surface)
  return {
    surface,
    update(now, torch) {
      clock.value = now
      if (torch) source.value.copy(torch)
    },
    ripple(x, z, now) {
      if (poolRadius(x, z) < 1) ripple.value.set(x, z, now)
    },
  }
}

function iceCave(scene, publicScene, style) {
  const layout = caveLayout(publicScene, style)
  const { w, h, height, objects } = layout
  const depth = () => 0
  const surfaces = caveGround(scene, layout, style)
  const grid = tacticalGrid(w, h, height, depth)
  scene.add(grid)
  cavePlates(scene, layout, style)
  caveEdges(scene, layout, style)
  const pool = cavePool(scene, layout, style)
  if (pool.surface) surfaces.unshift(pool.surface)
  const setAtmosphere=addApron(scene, w, h, 'iceCave',new Set(),height)
  const crystal = objects.find(token => token.lights?.some(source => source.id === 'fixture')) ?? objects.find(token => token.scenery === 'crystal')
  const stationary = crystal
    ? new THREE.Vector3(crystal.x, height(crystal.x, crystal.y) + 1.12, crystal.y)
    : new THREE.Vector3(w - 3, 1.1, 4)
  return {
    heightAt: height, grid, surfaces, waterAt: depth, waterY,setAtmosphere,
    update: pool.update, ripple: pool.ripple, landmarks: { stationary },
  }
}

const white = [1, 1, 1]
const pitch = 0.58
const spriteHeight = 1 / Math.sqrt(1 - pitch * pitch)
const neighbours = [[0, 1], [1, 0], [0, -1], [-1, 0]]
const reliefSurfaces = { timber: 'wood', bridge: 'planks', earth: 'dirt', rock: 'bedrock' }
const facingVector = { north: [0,-1], east: [1,0], south: [0,1], west: [-1,0] }

function floorQuad(out, x, z, y, shade = white, size = 1) {
  const half = size / 2
  quad(out, [[x-half,y,z+half], [x+half,y,z+half], [x+half,y,z-half], [x-half,y,z-half]], shade)
}

function surfaceMaterial(id, color = '#ffffff') {
  const map = texture(id, true)
  return new THREE.MeshStandardMaterial({ map, color, roughness: 1, vertexColors: true,
    emissiveMap: map, emissive: '#544f58', emissiveIntensity: 0.22 })
}

function decorators(scene) {
  const materials = new Map()
  function plate(id, x, z, y, width, height, { mirror = false, horizontal = false, rotation = 0, dim = false } = {}) {
    const key = id + Number(dim)
    if (!materials.has(key)) {
      const map = texture(id)
      materials.set(key, new THREE.MeshStandardMaterial({
        map, emissiveMap: map, emissive: dim ? '#302e48' : '#6a6b75', emissiveIntensity: 0.18,
        color: dim ? '#b2bdbe' : '#ffffff', alphaTest: 0.37, roughness: 1,
        side: THREE.DoubleSide, polygonOffset: horizontal, polygonOffsetFactor: -1,
      }))
    }
    const object = new THREE.Mesh(new THREE.PlaneGeometry(width, height), materials.get(key))
    object.position.set(x, y + (horizontal ? 0 : height / 2), z)
    if (horizontal) object.rotation.x = -Math.PI / 2
    object.rotation.y = rotation
    object.scale.x = mirror ? -1 : 1
    object.receiveShadow = !dim
    scene.add(object)
    return object
  }
  function scenery(id, x, z, y, factor = 1, mirror = false) {
    const data = gmScenery[id]
    return plate(id, x, z, y, data.width * factor, data.height * spriteHeight * factor, { mirror, dim: true })
  }
  return { plate, scenery }
}

function addApron(scene, w, h, environment, wet = new Set(), height, riverBanks) {
  const cave = environment === 'iceCave'
  const tavern = environment === 'tavern'
  const ship = environment === 'sailingShip'
  const plate = decorators(scene)
  const apron = layer()
  const verge = layer()
  for (let z = -16; z < h + 16; z++) for (let x = -12; x < w + 12; x++) {
    if (x >= 0 && z >= 0 && x < w && z < h) continue
    const distance = Math.hypot(Math.max(-x, x-w+1, 0), Math.max(-z, z-h+1, 0))
    const ink = cave ? Math.max(.25, 1 - Math.max(0,distance-1)*.14) : Math.max(.35, 1 - Math.max(0,distance-1)*.085)
    if (tavern && x >= w * .33 && x < w * .67 && z >= h && z < h + 5) {
      floorQuad(verge, x, z, -0.045, [ink, ink, ink])
      continue
    }
    const level = cave ? height(Math.max(0,Math.min(w-1,x)),Math.max(0,Math.min(h-1,z))) : 0
    if (riverBanks && (z < 0 || z >= h)) {
      for (let j = 0;j<4;j++) {
        const pz=z-.375+j*.25
        const edges=riverBanks(pz)
        for(let i=0;i<4;i++) {
          const px=x-.375+i*.25
          const water=px>edges[0]&&px<edges[1]
          floorQuad(apron,px,pz,water?waterY-.28:0,[ink,ink,ink],.25)
        }
      }
    } else floorQuad(apron, x, z, ship ? waterY - .005 : tavern ? -0.06 : level, [ink, ink, ink])
  }
  const ground = mesh(apron, surfaceMaterial(cave ? 'bedrock' : tavern ? 'cobblestone' : ship ? 'sea' : 'grass',
    cave ? '#dde8ff' : tavern ? '#675d65' : ship ? '#8eafbe' : '#ffffff'))
  ground.castShadow = false
  scene.add(ground)
  const atmospheric={ value:new THREE.Color('#384a61') }
  const fade={value:1}
  ground.material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{dioramaHorizon:atmospheric,dioramaFade:fade})
    shader.vertexShader='varying vec3 apronPosition;\n'+shader.vertexShader
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\napronPosition = (modelMatrix * vec4(position,1.0)).xyz;')
    shader.fragmentShader='varying vec3 apronPosition;\nuniform vec3 dioramaHorizon;\nuniform float dioramaFade;\n'+shader.fragmentShader
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 outside = max(vec2(-0.5)-apronPosition.xz, apronPosition.xz-vec2(${w-.5},${h-.5}));
      float distanceFade = smoothstep(0.35, 7.7, length(max(outside,0.0)));
      outgoingLight = mix(outgoingLight, dioramaHorizon, distanceFade*dioramaFade);
      #include <opaque_fragment>
    `)
  }
  if (verge.position.length) {
    const path = mesh(verge, surfaceMaterial('dirt', '#ada08d'))
    path.castShadow = false
    scene.add(path)
  }
  if (cave) {
    for (let i = 0; i < w; i += 4) {
      const step = (i%3)*.65
      plate.scenery(i % 3 ? 'grotto' : 'glacier', i + .4 + step*.42, -2.35 - step, -.04, 1.24 + step*.15, !!(i % 3))
      if (i > 1 && i < w-2) plate.scenery(i % 3 ? 'ledge' : 'crag', i+.8-step*.2, h+1.45+step, -.04, .8+step*.1, !!(i % 3))
    }
    for (let z = 2; z < h; z += 4) {
      plate.scenery(z % 3?'grotto':'crag', -1.9-(z%3)*.38, z+(z%3)*.15, -.03, 1.03, true)
      plate.scenery(z % 3?'ledge':'glacier', w+.85+(z%3)*.7, z+.35, -.03, 1.05)
    }
  } else if (!tavern && !ship) {
    for (let i = 0; i <= w; i += 2) {
      if(!wet.has(key(i,0))) plate.scenery(i % 3 ? 'oak' : 'pine', i - .35, -1.9 - (i % 3), 0, 1.07 + (i % 3)*.07, !!(i % 3))
      if(!wet.has(key(i,h-1))) plate.scenery(i % 4 ? 'bush' : 'pine', i, h+1.25+(i%3)*.32, 0, i % 4 ? 1 : .86)
    }
    for (let z = 1; z < h; z += 3) {
      plate.scenery('oak', -1.95 - (z % 2), z, 0, 1.14, true)
      plate.scenery(z % 2 ? 'pine' : 'oak', w+1.65, z-.72, 0, 1.13)
    }
  } else if (tavern) {
    plate.scenery('barrel', -.65, h-1.6, 0, 1.02)
    plate.scenery('crate', w+.3, h-1.8, 0, 1.12)
    plate.scenery('log', -1.7, h+.6, 0, .85, true)
  }
  return (background,mode)=>{
    atmospheric.value.set(background)
    fade.value=mode==='day'?.63:mode==='dark'?1:.87
  }
}

function boardLayout(board, style, environment) {
  const { columns: w, rows: h } = board.grid
  const ship = environment === 'sailingShip'
  const tavern = environment === 'tavern'
  const list = board.tokens.filter(token => token.kind === 'object')
  const materials = new Map()
  const wet = new Set()
  const walls = new Set()
  for (const token of list) {
    for (const {x, y} of gmFootprintCells(token)) {
      const index = key(x,y)
      if (token.surface) materials.set(index, token.surface)
      if (token.terrain === 'water' || token.surface === 'sea' || token.surface === 'water' || token.scenery === 'hull') wet.add(index)
      if (!token.scenery && token.terrain === 'wall' && token.door !== 'open') walls.add(index)
    }
  }
  const relief = new Map((board.relief ?? []).map(cell => [key(cell.x, cell.y), cell]))
  const step = style === 'a' ? 0.62 : 0.79
  function depthAt(x, z) {
    if (!wet.has(key(x,z))) return 0
    if (ship) return 1.4
    return neighbours.every(([dx,dz]) => wet.has(key(x+dx,z+dz))) ? .75 : .24
  }
  const river = environment === 'crossing' || environment === 'riverTrail'
  const banks = river ? Array.from({length:h},(_,z)=>{
    const cells=Array.from({length:w},(_,x)=>x).filter(x=>wet.has(key(x,z)))
    return [cells[0]-.5,cells.at(-1)+.5]
  }) : undefined
  function riverBanks(z) {
    const floor=Math.floor(z), f=z-floor
    const smooth=f*f*(3-2*f)
    const get=i=>banks[Math.max(0,Math.min(h-1,i))]
    const a=get(floor),b=get(floor+1)
    return a.map((v,i)=>Math.round((THREE.MathUtils.lerp(v,b[i],smooth)+.075*Math.sin(z*12.7+i*19))*8)/8)
  }
  const inBoard = (x,z) => x >= 0 && x < w && z >= 0 && z < h
  function height(x, z) {
    const a = Math.floor(x + .5)
    const b = Math.floor(z + .5)
    const r = relief.get(key(a,b))
    if (!inBoard(a,b)) return bottom
    if (r?.material === 'bridge') return .16
    if (r?.level || r?.trim) return (ship ? .22 : 0) + r.level*step + (r.trim==='rise'?.15:r.trim==='dip'?-.16:0)
    for (const direction of Object.keys(facingVector)) {
      const [dx,dz] = facingVector[direction]
      const high = relief.get(key(a-dx,b-dz))
      const access = high?.edges?.[direction]
      if (high?.level > 0 && (access === 'stairs' || access === 'ramp')) {
        let progress = .5 - (x-a)*dx - (z-b)*dz
        if (access === 'stairs') progress = Math.floor(progress*4)/4
        return (ship ? .22 : 0) + step*progress
      }
    }
    const depth = depthAt(a,b)
    if (depth) return waterY-depth
    return ship ? .22 : 0
  }
  const depth = (x,z) => {
    const a = Math.floor(x+.5), b = Math.floor(z+.5)
    return relief.get(key(a,b))?.material==='bridge' ? 0 : depthAt(a,b)
  }
  return { w, h, list, wet, walls, height, depth, inBoard, relief, materials, ship, tavern, floor: board.surface ?? 'grass',
    riverBanks: banks?.every(pair=>Number.isFinite(pair[0])) ? riverBanks : undefined }
}

function boardGround(scene, layout) {
  const { w, h, ship, height, relief, depth, inBoard, materials, floor, riverBanks } = layout
  const groups = new Map()
  function group(id) {
    if (!groups.has(id)) groups.set(id, layer())
    return groups.get(id)
  }
  const size = .25
  for (let v=0; v<h*4; v++) for (let u=0; u<w*4; u++) {
    const x = (u+.5)*size-.5, z = (v+.5)*size-.5
    const a = Math.floor(u/4), b = Math.floor(v/4)
    const r = relief.get(key(a,b))
    const banks=riverBanks?.(z)
    const bank=banks&&Math.min(x-banks[0],banks[1]-x)
    const d=riverBanks && r?.material!=='bridge' ? Math.min(.78,Math.max(0,bank*.54)) : depth(x,z)
    const y=riverBanks && r?.material!=='bridge' ? d>.004 ? waterY-Math.max(.045,d) : Math.max(0,height(x,z)) : height(x,z)
    const material = d > 0 ? (ship ? 'sea' : 'dirt') : reliefSurfaces[r?.material] ?? r?.material ?? materials.get(key(a,b)) ?? floor
    const id = material === 'gap' ? 'bedrock' : riverBanks && (material==='water' || bank>-.20&&bank<=0) ? (bank>-.2?'dirt':floor)
      : material === 'sand' && floor === 'grass' ? 'dirt' : material
    const tint=riverBanks && bank>-.37 && bank<=0 ? [.82,.88,.72] : white
    if (!ship || !d && Math.abs(y-.22)>.002) floorQuad(group(id), x,z,y, d > 0 ? [.57,.72,.69] : tint, size)
    const s = size/2
    const edges = [[x-s,z+s,x+s,z+s],[x+s,z+s,x+s,z-s],[x+s,z-s,x-s,z-s],[x-s,z-s,x-s,z+s]]
    for (let i=0;i<edges.length;i++) {
      const [dx,dz] = neighbours[i]
      const nx = x + dx*size, nz = z + dz*size
      const adjacent = inBoard(Math.floor(nx+.5),Math.floor(nz+.5)) ? height(nx,nz) : (ship ? waterY-.5 : -.045)
      if (y-adjacent < .013 || ship && (y<=.22 || adjacent<waterY) || riverBanks && r?.material!=='bridge') continue
      const [x0,z0,x1,z1] = edges[i]
      const face = ship ? 'hull' : id === 'planks' || id === 'wood' ? 'oak-side' : id === 'grass' || id === 'dirt' ? 'dirt' : 'stone'
      const low = ship ? Math.max(adjacent,waterY-.66) : adjacent
      quad(group(face), [[x0,low,z0],[x1,low,z1],[x1,y,z1],[x0,y,z0]],
        [[.62,.65,.7], [.84,.87,.9]], true)
    }
  }
  const surfaces = [...groups].map(([id,out]) => mesh(out,surfaceMaterial(id)))
  scene.add(...surfaces)
  return surfaces
}

function hull(scene, { w,h,wet,list }) {
  const slices=[]
  for(let x=0;x<w;x++){
    const inland=Array.from({length:h},(_,z)=>z).filter(z=>!wet.has(key(x,z)))
    if(inland.length) slices.push({x,near:inland[0]-.5,far:inland.at(-1)+.5})
  }
  if(slices.length<4) return []
  const start=slices[0].x-.5
  const deck=layer(),timber=layer(),rail=layer()
  const near=(i,prop)=>slices[Math.min(slices.length-1,Math.max(0,i))][prop]
  const edge=(i,prop)=>(near(i-2,prop)+3*near(i-1,prop)+3*near(i,prop)+near(i+1,prop))/8
  const gate=list.find(token=>token.scenery==='gangway')
  const level=.221
  for(let index=0;index<slices.length;index++){
    const x=start+index,end=index===slices.length-1
    const north=edge(index,'near'),south=edge(index,'far')
    const tip=(edge(index+1,'near')+edge(index+1,'far'))*.5
    const afterNorth=end ? tip-.28 : edge(index+1,'near')
    const afterSouth=end ? tip+.28 : edge(index+1,'far')
    quad(deck,[[x,level,south],[x+1,level,afterSouth],[x+1,level,afterNorth],[x,level,north]],white)
    for (const [a,b,c,d,forward] of [[x,south,x+1,afterSouth,true],[x+1,afterNorth,x,north,false]]) {
      const direction=forward?-1:1
      quad(timber, [[a,waterY-.38,b+direction*.21],[c,waterY-.38,d+direction*.21],[c,level,d],[a,level,b]],
        [[.56,.65,.79],[.94,.97,.99]],true)
      if (!(forward && gate && Math.abs(gate.x-slices[index].x)<.95)) {
        quad(rail, [[a,level+.026,b],[c,level+.026,d],[c,level+.41,d],[a,level+.41,b]],white,true)
      }
    }
    if(index===0) {
      quad(timber, [[x,waterY-.38,north],[x,waterY-.38,south],[x,level,south],[x,level,north]],
        [[.56,.65,.79],[.94,.97,.99]],true)
      quad(rail, [[x,level+.026,north],[x,level+.026,south],[x,level+.41,south],[x,level+.41,north]],white,true)
    }
  }
  const deckMesh=mesh(deck,surfaceMaterial('wood'))
  const hullMesh=mesh(timber,surfaceMaterial('hull','#e3c9b9'))
  const railTex=texture('gunwale',true)
  // Keep the decorative rail's holes open for the bow and the sky beyond.
  railTex.repeat.set(1,3.8)
  const railMesh=mesh(rail,new THREE.MeshStandardMaterial({map:railTex,alphaTest:.4,roughness:.96,side:THREE.DoubleSide}))
  scene.add(deckMesh,hullMesh,railMesh)
  return [deckMesh]
}

function roomWalls(scene, layout, plates) {
  const { w,h,walls,list } = layout
  const material = new THREE.MeshStandardMaterial({ map:texture('wood',true), color:'#ab8067', roughness:1 })
  const parts = layer()
  for (const entry of walls) {
    const [x,z] = entry.split(',').map(Number)
    const rear = z===0 || walls.has(key(x,z+1)) && !walls.has(key(x,z-1)) && z<h*.55
    const side = x===0 || x===w-1 || (!walls.has(key(x+1,z)) && !walls.has(key(x-1,z)) && walls.has(key(x,z+1)))
    const y = rear ? 1.88 : side ? .75 : z===h-1 ? .33 : .56
    floorQuad(parts,x,z,y,[.78,.78,.81])
    const edges = [[x-.5,z+.5,x+.5,z+.5],[x+.5,z+.5,x+.5,z-.5],[x+.5,z-.5,x-.5,z-.5],[x-.5,z-.5,x-.5,z+.5]]
    for(let i=0;i<edges.length;i++) {
      const [dx,dz]=neighbours[i]
      if(walls.has(key(x+dx,z+dz))) continue
      const [a,b,c,d]=edges[i]
      quad(parts,[[a,0,b],[c,0,d],[c,y,d],[a,y,b]],[[.65,.59,.63],white],true)
    }
    if(rear && !walls.has(key(x,z+1))) {
      plates.plate(x%5===2?'oak-window':'oak-bay',x,z+.509,0,1.02,1.91)
      if(x%6===4) plates.plate('sconce',x+.19,z+.55,.84,.35,.77)
    } else if(!walls.has(key(x,z+1))) plates.plate('oak-sill',x,z+.506,0,1.02,y+.03)
    if(side && (!walls.has(key(x+1,z)) || !walls.has(key(x-1,z)))) {
      plates.plate('oak-side',x+(x<w/2?.506:-.506),z,0,1.02,y+.02,{rotation:Math.PI/2})
    }
  }
  const wall = mesh(parts, material)
  scene.add(wall)
  for(const entry of list.filter(t=>t.door==='open')) {
    const {x,y:z,width=1,height=1}=entry
    const side=height>width
    plates.plate(side?'sideLeaf':z===0?'archNorth':'cutSouth',x+(width-1)/2,z+(height-1)/2,.008,
      side?height:width,side?1.19:z===0?1.55:.56,{rotation:side?Math.PI/2:0})
  }
}

function boardProps(scene, layout, style, environment) {
  const { list, walls, height, ship, tavern } = layout
  const drawing = decorators(scene)
  const proxy = new THREE.MeshBasicMaterial({ colorWrite:false, depthWrite:false })
  const sourceAnchors = new Map()
  const objects = list.filter(t=>gmScenery[t.scenery])
  for (const token of objects) {
    const { id, scenery, width=1, height:span=1 } = token
    if (ship && scenery==='hull') continue
    const data = gmScenery[scenery]
    const variant=furnishing(token,objects,walls)
    const { name=scenery,width:wide=data.width,height:high=data.height,mirrored=token.mirrored,offset=0 } = variant??{}
    const x = token.x+(width-1)/2+offset
    const z = token.y+(span-1)/2
    const horizontal = data.layer==='floor'
    const floating = ship && ['skiff','eddy'].includes(scenery)
    const floor = Math.max(height(x,z),floating ? waterY+.05 : bottom)
    const base = floor + (horizontal ? .028 : .012)
    const materialHeight = high*(horizontal ? 1/pitch : spriteHeight)
    const anchorX=mirrored ? 1-data.anchor[0] : data.anchor[0]
    const plateX=x+wide*(.5-anchorX)
    const plateY=base-(horizontal ? 0 : (1-data.anchor[1])*materialHeight)
    drawing.plate(name,plateX,z,plateY,wide,materialHeight,{ mirror:mirrored,horizontal })
    if (scenery==='fireplace') sourceAnchors.set(id,new THREE.Vector3(plateX,plateY+materialHeight*.39,z+.24))
    else if (token.lights?.some(source=>source.on)) sourceAnchors.set(id,new THREE.Vector3(x,base+.5,z+.18))
    if (!horizontal && (token.terrain==='wall' || ['oak','pine','mainmast','foremast'].includes(scenery))) {
      const upright=['oak','pine','mainmast','foremast'].includes(scenery)
      const size=Math.max(.15,Math.min(wide*.37,data.contact*.43))
      const silhouette=new THREE.Mesh(new THREE.CylinderGeometry(size*.55,size,materialHeight*(upright?.76:.5),7),proxy)
      silhouette.position.set(x,base+materialHeight*(upright?.48:.25),z-.045)
      silhouette.scale.z=upright?.84:.68
      silhouette.castShadow=true
      scene.add(silhouette)
    }
  }
  if(tavern) {
    roomWalls(scene,layout,drawing)
    const bar=objects.find(token=>token.scenery==='counter')
    if(bar){
      const x=(layout.w-1)/2,z=layout.h*.54-.5
      drawing.plate(bar.x<layout.w/2?'rug-wine':'rug-teal',x,z,height(x,z)+.032,
        Math.min(layout.w*.28,5),Math.min(layout.h*.36,5),{horizontal:true})
    }
  }
  return sourceAnchors
}

function boardWater(scene, layout) {
  const { w,h,wet,ship,height,depth,riverBanks } = layout
  const clock={value:0}
  const light={value:new THREE.Vector3(-100,0,0)}
  const wave={value:new THREE.Vector3(-100,-100,-10)}
  if(!wet.size) return { update() {}, ripple() {} }
  const out=layer()
  const cells=riverBanks ? [] : ship ? Array.from({length:w*h},(_,i)=>key(i%w,Math.floor(i/w))) : wet
  for(const cell of cells) {
    const [x,z] = cell.split(',').map(Number)
    const d = Math.max(.04, waterY-height(x,z))
    floorQuad(out,x,z,waterY,ship?[.79,.93,1]:d>.45?[.6,.81,1]:[.86,.99,.93])
  }
  if (riverBanks) {
    // Narrow strips share the same world-locked bank curve as the physical
    // bed. Tint each strip across its shore, shallows and deep centre.
    for (let row=-64;row<(h+16)*4;row++) {
      const z=row/4-.5,next=z+.25
      const [a,b]=riverBanks(z),[c,d]=riverBanks(next)
      const width=b-a,after=d-c
      for (const [from,to,color] of [[0,.047,[.94,1,.94]],[.047,.17,[.76,.99,.96]],[.17,.83,[.57,.82,.98]],
        [.83,.953,[.76,.99,.96]],[.953,1,[.94,1,.94]]]) {
        const shade=1-Math.min(.62,Math.max(0,-z,z-h+1)*.07)
        quad(out,[[c+from*after,waterY,next],[c+to*after,waterY,next],[a+to*width,waterY,z],[a+from*width,waterY,z]],color.map(v=>v*shade))
      }
    }
  } else if(!ship) {
    for(let x=0;x<w;x++) for(const edge of [0,h-1]) if(wet.has(key(x,edge))) {
      const sign=edge===0?-1:1
      for(let i=1;i<=8;i++) {
        const shade=1-i*.065
        floorQuad(out,x,edge+i*sign,waterY,[shade*.76,shade,shade])
      }
    }
  }
  const material=surfaceMaterial(ship?'sea':'water', ship?'#b2c2d0':'#b0d1cb')
  material.transparent=!ship
  material.opacity=ship?1:.76
  material.depthWrite=ship
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{dioramaTime:clock,dioramaLight:light,dioramaRipple:wave})
    shader.vertexShader='varying vec3 waterPosition;\n'+shader.vertexShader
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nwaterPosition = (modelMatrix * vec4(position,1.0)).xyz;')
    shader.fragmentShader='varying vec3 waterPosition;\nuniform float dioramaTime;\nuniform vec3 dioramaLight;\nuniform vec3 dioramaRipple;\n'+shader.fragmentShader
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 p = floor(waterPosition.xz * 34.0) / 34.0;
      float shimmer = sin(p.y * 19.0 + dioramaTime * 2.4 + sin(p.x * 17.0));
      vec3 ink = texture2D(map, vMapUv + vec2(shimmer * 0.015, dioramaTime * 0.022)).rgb;
      diffuseColor.rgb *= ink;
      vec2 dist = abs(p - dioramaLight.xz);
      float glint = exp(-dist.x * 1.8 - dist.y * 5.2) * max(0.0, shimmer);
      diffuseColor.rgb += glint * vec3(0.19, 0.061, 0.013);
      float age = dioramaTime - dioramaRipple.z;
      float ring = 1.0 - smoothstep(0.025, 0.07, abs(length(p - dioramaRipple.xy) - age * 1.3));
      diffuseColor.rgb += vec3(0.14, 0.2, 0.22) * ring * clamp(1.0 - age, 0.0, 1.0);
    `)
  }
  const surface=mesh(out,material)
  surface.castShadow=false
  surface.renderOrder=5
  scene.add(surface)
  return {
    surface,
    update(now, torch) {clock.value=now;if(torch)light.value.copy(torch)},
    ripple(x,z,now) {if(depth(x,z))wave.value.set(x,z,now)},
  }
}

function illustratedBoard(scene, publicScene, style, environment) {
  const layout = boardLayout(publicScene,style,environment)
  const { w,h,depth,height,wet } = layout
  const surfaces = boardGround(scene,layout)
  if(layout.ship) surfaces.push(...hull(scene,layout))
  const sourceAnchors = boardProps(scene,layout,style,environment)
  const setAtmosphere=addApron(scene,w,h,environment,wet,undefined,layout.riverBanks)
  const water = boardWater(scene,layout)
  if(water.surface) surfaces.unshift(water.surface)
  const grid=tacticalGrid(w,h,height,depth)
  scene.add(grid)
  return { heightAt:height,waterAt:depth,waterY,grid,surfaces,sourceAnchors,setAtmosphere,
    update:water.update,ripple:water.ripple,landmarks:{stationary:sourceAnchors.values().next().value} }
}

export function buildCave(scene, _renderer, publicScene, style = 'b', environment = 'iceCave') {
  return withTerrainAssets(() => environment === 'iceCave' || environment === 'cave'
    ? iceCave(scene, publicScene, style)
    : illustratedBoard(scene, publicScene, style, environment))
}
