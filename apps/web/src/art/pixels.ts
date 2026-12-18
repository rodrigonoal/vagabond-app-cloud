// Integer masks share a local origin. Empty cells leave lower layers untouched.
export const ink = '#241c32'
export const cream = '#fff3ce'
export const gold = '#ffbf52'
// Preserve the original ground-relative artwork coordinates. The upper band
// holds tall ears, crests and equipment above the former square.
export const headroom = 24
export const portraitHeight = 96 + headroom
// Lateral room for the banked pose. The center 96 pixels still represent
// the same cell in the editor and on both maps.
export const flightWidth = 120
export const equipmentWidth = 128
export const bracedWidth = 192
export function pixels(
  ctx: CanvasRenderingContext2D,
  observe?: (x: number, y: number, color: string) => void,
  margin?: { top: number },
) {
  const { width, height } = ctx.canvas
  const rise = margin?.top ?? (height === portraitHeight && (width === 96 || width === flightWidth || width === equipmentWidth || width === bracedWidth) ? headroom : 0)
  const inset = rise ? (width - 96) / 2 : 0
  const grid = Array<string>(width * height).fill('')
  function box(x: number, y: number, w: number, h: number, color: string) {
    observe?.(x, y, color)
    x += inset
    y += rise
    for (let j = Math.max(y, 0); j < Math.min(y + h, height); j++)
      for (let i = Math.max(x, 0); i < Math.min(x + w, width); i++) grid[j * width + i] = color
  }
  function stamp(
    x: number,
    y: number,
    rows: string,
    colors: string[],
    flip = false,
    allowed?: (x: number, y: number) => boolean,
  ) {
    rows.split('/').forEach((row, j) =>
      [...row].forEach((c, i) => {
        const color = c === 'x' ? ink : c === '*' ? cream : colors[Number(c)]
        if (color && (!allowed || allowed(x + i, y + j)))
          box(flip ? width - 2 * inset - 1 - x - i : x + i, y + j, 1, 1, color)
      }),
    )
  }
  function finish(east = false) {
    let left = width,
      top = height,
      right = 0,
      bottom = 0
    ctx.clearRect(0, 0, width, height)
    grid.forEach((value, i) => {
      const x = i % width
      if (
        !value &&
        !(grid[i - width] || grid[i + width] || (x && grid[i - 1]) || (x < width - 1 && grid[i + 1]))
      )
        return
      ctx.fillStyle = value || ink
      const col = east ? width - 1 - x : x,
        row = Math.floor(i / width)
      left = Math.min(left, col)
      right = Math.max(right, col + 1)
      top = Math.min(top, row)
      bottom = Math.max(bottom, row + 1)
      ctx.fillRect(col, row, 1, 1)
    })
    return { left, right, top, bottom }
  }
  return { box, stamp, finish, rise, inset }
}
export type Layer = 'body' | 'head' | 'eye' | 'beard' | 'detail' | 'equipment' | 'sleeve'
export type WeaponPlate = { item: import('@vagabond/domain/sprite').Prop; right: boolean; braced?: boolean }
export type Brush = ReturnType<typeof pixels> & {
  flightParts?: (moving: boolean) => void
  weapon?: (plate: WeaponPlate, x: number, y: number, tx: number, ty: number, pigment: number) => void
  concealedWeapon?: (x: number, y: number, color: string) => void
  foreground?: (visible: (x: number, y: number) => boolean) => void
  aimLeft?: boolean
  punch?: 'left' | 'right'
  handLight?: import('@vagabond/domain/gm-lights').HandLight
  shieldSlot?: (x: number, y: number, width: number, height: number) => void
  onHand?: (right: boolean) => void
  bestiary?: boolean
  wristMask?: (test: (x: number, y: number, pigment: number) => boolean) => void
  bareHand?: 'left' | 'right'
  grapple?: boolean
  pose?: (value: import('./registration').Pose) => void
  litHands?: import('@vagabond/domain/gm-lights').LitHands
  emitter?: (source: number, x: number, y: number, gripX: number, gripY: number) => void
  luminous?: (source: number, x: number, y: number) => void
  grips?: (points: number[][]) => void
  layer?: (name: Layer) => void
  index?: (value: number) => void
  eye?: (x: number, y: number) => void
}
