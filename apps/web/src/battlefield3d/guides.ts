import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial } from 'three'

type Paint = { color: number | string; alpha?: number }
type Path = { points: number[]; closed: boolean }

// Tactical shapes are convex in projected map coordinates. Batch fills and
// thick line segments into one colored mesh per layer, independent of pan.
export class GuideMesh {
  readonly mesh = new Mesh(new BufferGeometry(), new MeshBasicMaterial({
    vertexColors: true, transparent: true, toneMapped: false, depthWrite: false,
    depthTest: false, side: DoubleSide, forceSinglePass: true,
  }))
  private paths: Path[] = []
  private painted = false
  private dirty = true
  private positions: number[] = []
  private colors: number[] = []
  private indices: number[] = []
  private color = new Color()
  private alpha = 1

  clear() {
    this.paths.length = this.positions.length = this.colors.length = this.indices.length = 0
    this.dirty = true
    this.painted = false
    return this
  }

  poly(points: number[], closed = true) {
    if (this.painted) this.paths.length = 0
    this.painted = false
    this.paths.push({ points, closed })
    return this
  }
  moveTo(x: number, y: number) { return this.poly([x, y], false) }
  lineTo(x: number, y: number) {
    this.paths.at(-1)!.points.push(x, y)
    return this
  }
  rect(x: number, y: number, w: number, h: number) {
    return this.poly([x, y, x + w, y, x + w, y + h, x, y + h])
  }
  circle(x: number, y: number, r: number) { return this.ellipse(x, y, r, r) }
  ellipse(x: number, y: number, rx: number, ry: number) {
    const points: number[] = []
    const count = Math.min(256, Math.max(24, Math.ceil(32 * Math.sqrt(Math.max(rx, ry)))))
    for (let i = 0; i < count; i++) {
      const angle = 2 * Math.PI * i / count
      points.push(x + rx * Math.cos(angle), y + ry * Math.sin(angle))
    }
    return this.poly(points)
  }

  private paint(style: Paint) {
    this.painted = this.dirty = true
    this.color.set(style.color)
    this.alpha = style.alpha ?? 1
  }
  private vertex(x: number, y: number) {
    this.positions.push(x, -y, 0)
    this.colors.push(this.color.r, this.color.g, this.color.b, this.alpha)
  }
  fill(style: Paint | number) {
    this.paint(typeof style === 'number' ? { color: style } : style)
    for (const { points } of this.paths) {
      const start = this.positions.length / 3
      for (let i = 0; i < points.length; i += 2) {
        this.vertex(points[i], points[i + 1])
        const end = start + i / 2
        if (i >= 4) this.indices.push(start, end - 1, end)
      }
    }
    return this
  }
  stroke(style: Paint & { width: number }) {
    this.paint(style)
    for (const { points, closed } of this.paths) {
      for (let i = 2; i < points.length + (closed ? 2 : 0); i += 2) {
        const x = points[i - 2], y = points[i - 1]
        const j = i % points.length
        const u = points[j], v = points[j + 1]
        const length = Math.hypot(u - x, v - y)
        if (!length) continue
        const dx = (y - v) * style.width / (2 * length)
        const dy = (u - x) * style.width / (2 * length)
        const n = this.positions.length / 3
        this.vertex(x + dx, y + dy)
        this.vertex(u + dx, v + dy)
        this.vertex(u - dx, v - dy)
        this.vertex(x - dx, y - dy)
        this.indices.push(n, n + 1, n + 2, n, n + 2, n + 3)
      }
    }
    return this
  }
  sync(pitch: number) {
    this.mesh.rotation.x = -Math.asin(pitch)
    if (!this.dirty) return
    this.dirty = false
    this.mesh.visible = this.indices.length > 0
    this.mesh.geometry.dispose()
    this.mesh.geometry = new BufferGeometry()
    if (!this.mesh.visible) return
    this.mesh.geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    this.mesh.geometry.setAttribute('color', new Float32BufferAttribute(this.colors, 4))
    this.mesh.geometry.setIndex(this.indices)
  }
  dispose() {
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
