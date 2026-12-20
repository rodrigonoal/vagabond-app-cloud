import {
  BoxGeometry,
  DodecahedronGeometry,
  IcosahedronGeometry,
  OctahedronGeometry,
  Quaternion,
  TetrahedronGeometry,
  Vector3,
} from 'three'
import type { BufferGeometry } from 'three'

const up = new Vector3(0, 0, 1)
export type Face = { value: number; vertices: number[]; normal: Vector3; center: Vector3; vertical: Vector3; radius: number }
export type Solid = { vertices: Vector3[]; faces: Face[]; sides: number }

function polygons(geometry: BufferGeometry) {
  const vertices: Vector3[] = []
  const planes = new Map<string, Set<number>>()
  const positions = geometry.getAttribute('position')
  const index = geometry.getIndex()
  for (let i = 0; i < (index?.count ?? positions.count); i += 3) {
    const ids = [0, 1, 2].map((j) => {
      const v = new Vector3().fromBufferAttribute(positions, index?.getX(i + j) ?? i + j).normalize()
      const id = vertices.findIndex((p) => p.distanceToSquared(v) < 1e-10)
      return id < 0 ? vertices.push(v) - 1 : id
    })
    const [a, b, c] = ids.map((id) => vertices[id])
    const key = b
      .clone()
      .sub(a)
      .cross(c.clone().sub(a))
      .normalize()
      .toArray()
      .map((n) => Math.round(n * 1e5))
      .join('/')
    const plane = planes.get(key) ?? new Set<number>()
    for (const id of ids) plane.add(id)
    planes.set(key, plane)
  }
  geometry.dispose()
  return { vertices, loops: [...planes.values()].map((plane) => [...plane]) }
}

// A pentagonal trapezohedron. Ring heights make each four-point kite planar.
function trapezohedron() {
  const h = 1.28,
    c = Math.cos(Math.PI / 5),
    offset = (h * (1 - c)) / (1 + c)
  const vertices = Array.from(
    { length: 10 },
    (_, i) => new Vector3(Math.cos((i * Math.PI) / 5) / h, Math.sin((i * Math.PI) / 5) / h, (i % 2 ? offset : -offset) / h),
  )
  vertices.push(new Vector3(0, 0, 1), new Vector3(0, 0, -1))
  const loops = Array.from({ length: 10 }, (_, i) => [10 + (i % 2), (i + 9) % 10, i, (i + 1) % 10])
  return { vertices, loops }
}

function topology(sides: number) {
  switch (sides) {
    case 3:
    case 6:
      return polygons(new BoxGeometry())
    case 4:
      return polygons(new TetrahedronGeometry())
    case 8:
      return polygons(new OctahedronGeometry())
    case 10:
      return trapezohedron()
    case 12:
      return polygons(new DodecahedronGeometry())
    case 20:
      return polygons(new IcosahedronGeometry())
    default:
      throw Error('Use numeric result')
  }
}

export function solid(sides: number): Solid {
  const { vertices, loops } = topology(sides)
  const faces = loops.map((ids, index) => {
    const center = ids.reduce((sum, id) => sum.add(vertices[id]), new Vector3()).divideScalar(ids.length)
    const a = vertices[ids[0]],
      b = vertices[ids[1]],
      c = vertices[ids[2]]
    const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize()
    if (normal.dot(center) < 0) normal.negate()
    const radial = a.clone().sub(center).normalize(),
      tangent = normal.clone().cross(radial)
    const angle = (id: number) =>
      Math.atan2(vertices[id].dot(tangent) - center.dot(tangent), vertices[id].dot(radial) - center.dot(radial))
    ids.sort((i, j) => angle(i) - angle(j))
    const vertical = vertices[ids[0]].clone().lerp(vertices[ids[1]], 0.5).sub(center).normalize()
    if (sides === 10) {
      vertical
        .copy(vertices[10 + (index % 2)])
        .sub(center)
        .normalize()
      center.addScaledVector(vertical, -0.09)
    }
    const radius = Math.min(
      ...ids.map((id, i) => {
        const p = vertices[id],
          edge = vertices[ids[(i + 1) % ids.length]].clone().sub(p).normalize()
        return center.clone().sub(p).cross(edge).length()
      }),
    )
    return { normal, center, vertices: ids, vertical, value: index + 1, radius }
  })
  // Opposite faces of a standard cube sum to seven.
  if (sides === 6 || sides === 3)
    for (let i = 0; i < 6; i++) faces[i].value = (sides === 6 ? [1, 6, 2, 5, 3, 4] : [1, 1, 2, 2, 3, 3])[i]
  if (sides === 4) for (const face of faces) face.value = 1 + vertices.findIndex((_, i) => !face.vertices.includes(i))
  return { vertices, faces, sides }
}

export function resting(model: Solid, value: number) {
  const face = model.faces.find((f) => f.value === value)
  if (!face) throw Error('Invalid result')
  if (model.sides === 4) {
    const rotation = new Quaternion().setFromUnitVectors(model.vertices[value - 1], up)
    const front = model.faces
      .find((f) => f.vertices.includes(value - 1))!
      .normal.clone()
      .applyQuaternion(rotation)
    return rotation.premultiply(new Quaternion().setFromAxisAngle(up, Math.atan2(-front.x, -front.y)))
  }
  const rotation = new Quaternion().setFromUnitVectors(face.normal, up)
  const vertical = face.vertical.clone().applyQuaternion(rotation)
  return rotation.premultiply(new Quaternion().setFromAxisAngle(up, Math.atan2(vertical.x, vertical.y)))
}

export function track(model: Solid, value: number, seed: number, index: number) {
  let state = (seed + Math.imul(index + 1, 0x9e3779b9)) >>> 0
  const next = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  const axis = new Vector3(next() - 0.5, next() - 0.5, next() - 0.5).normalize()
  const end = resting(model, value)
  const phase = next() * Math.PI * 2
  const spin = 6 + next() * 5
  const weight = 0.88 + next() * 0.12
  const samples = []
  const vertex = new Vector3()
  for (let i = 0; i <= 96; i++) {
    const t = Math.min(1, i / (96 * weight))
    const slide = (1 - t) ** 2
    const rotation = new Quaternion().setFromAxisAngle(axis, spin * slide).multiply(end)
    let support = 0
    for (const v of model.vertices) support = Math.max(support, -vertex.copy(v).applyQuaternion(rotation).z)
    const bounce =
      t < 0.46
        ? 1 - (t / 0.46) ** 2
        : t < 0.77
          ? 0.35 * (1 - ((t - 0.615) / 0.155) ** 2)
          : 0.09 * (1 - ((t - 0.885) / 0.115) ** 2)
    samples.push({ rotation, x: Math.cos(phase) * slide, y: Math.sin(phase) * slide, z: support + bounce, bounce })
  }
  return samples
}
