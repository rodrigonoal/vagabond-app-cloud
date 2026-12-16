// Distances in world units. The shallow projection compresses rows.
export const marginX = 6,
  marginY = 10
export function extent(columns: number, rows: number) {
  return { x: -marginX, y: -marginY, width: columns + 2 * marginX, height: rows + 2 * marginY }
}

type Point = [number, number]
// Continue each contour at its real crossing. All adjacent materials share
// one smooth displacement field, so their banks cannot cross or diverge.
export function continueContour(points: Point[], w: number, h: number, straight: boolean) {
  const out: Point[] = []
  const border = ([x, y]: Point) => x === 0 || x === w || y === 0 || y === h
  for (let i = 0; i < points.length; i++) {
    const p = points[i]
    if (!border(p)) {
      out.push(p)
      continue
    }
    const [x, y] = p
    const dx = x === 0 ? -1 : x === w ? 1 : 0,
      dy = y === 0 ? -1 : y === h ? 1 : 0
    const prev = points[(i + points.length - 1) % points.length],
      next = points[(i + 1) % points.length]
    const exits = !border(prev),
      enters = !border(next)
    const length = dx ? marginX : marginY
    const phase = w * 0.71 + h * 0.23 + dx * 3.1 + dy * 1.6 + (dx ? y : x) * 0.34
    const step = (d: number): Point => {
      const bend = straight ? 0 : (d / length) * (1.15 * Math.sin(phase + d * 0.52) + 0.62 * Math.cos(phase * 0.7))
      return [x + dx * d + Math.abs(dy) * bend, y + dy * d + Math.abs(dx) * bend]
    }
    if (dx && dy) out.push([x + dx * (marginX + 2), y + dy * (marginY + 2)])
    else if (exits || enters) {
      const curve = [p, step(1), step(length * 0.45), step(length * 0.78), step(length + 2)]
      if (exits) out.push(...curve)
      if (enters) out.push(...curve.reverse())
    } else out.push(step(length + 2))
  }
  return out
}
