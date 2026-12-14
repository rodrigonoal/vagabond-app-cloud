// Integer masks share a local origin. Empty cells leave lower layers untouched.
export const ink = '#241c32'
export const cream = '#fff3ce'
export const gold = '#ffbf52'
export function pixels(ctx: CanvasRenderingContext2D, observe?: (x: number, y: number, color: string) => void) {
  const { width, height } = ctx.canvas
  const grid = Array<string>(width * height).fill('')
  function box(x: number, y: number, w: number, h: number, color: string) {
    observe?.(x, y, color)
    for (let j = Math.max(y, 0); j < Math.min(y + h, height); j++)
      for (let i = Math.max(x, 0); i < Math.min(x + w, width); i++) grid[j * width + i] = color
  }
  function stamp(
    x: number,
    y: number,
    rows: string,
    colors: string[],
    flip = false,
    allowed?: (x: number, y: number) => boolean
  ) {
    rows.split('/').forEach((row, j) =>
      [...row].forEach((c, i) => {
        const color = c === 'x' ? ink : c === '*' ? cream : colors[Number(c)]
        if (color && (!allowed || allowed(x + i, y + j))) box(flip ? width - 1 - x - i : x + i, y + j, 1, 1, color)
      })
    )
  }
  function finish(east = false) {
    ctx.clearRect(0, 0, width, height)
    grid.forEach((value, i) => {
      const x = i % width
      if (!value && !(grid[i - width] || grid[i + width] || (x && grid[i - 1]) || (x < width - 1 && grid[i + 1])))
        return
      ctx.fillStyle = value || ink
      ctx.fillRect(east ? width - 1 - x : x, Math.floor(i / width), 1, 1)
    })
  }
  return { box, stamp, finish }
}
export type Layer = 'body' | 'head' | 'eye' | 'beard' | 'detail' | 'equipment' | 'sleeve'
export type Brush = ReturnType<typeof pixels> & {
  pose?: (value: import('./registration').Pose) => void
  grips?: (points: number[][]) => void
  layer?: (name: Layer) => void
  index?: (value: number) => void
}
