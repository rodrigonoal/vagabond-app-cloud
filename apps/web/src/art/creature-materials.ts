// Optical properties of the current illustration. Never infer these from attacks or resistances.
type Material = 'gel' | 'spectral' | 'water' | 'crystal' | 'electric' | 'fire' | 'molten' | 'wisp'
type Finish = { kind: Material; radius?: number; side?: number; rise?: number }
const finishes = new Map<string, Finish>()
function assign(ids: string, kind: Material, radius?: number, side = 0, rise = 0.55) {
  for (const id of ids.split(' ')) finishes.set(id, { kind, radius, side, rise })
}
assign('elemental-lesser-fire', 'fire', 3)
assign('elemental-fire', 'fire', 4)
assign('elemental-greater-fire', 'fire', 5)
assign('beetle-giant-fire hellhound nightmare skeleton-blazing-bones', 'fire', 2, 0.2, 0.7)
assign('firebat phoenix', 'fire', 2, 0.11, 0.62)
assign('efreeti', 'fire', 3, -0.08, 0.76)
assign('magmot viskyd', 'molten', 2, -0.08)
assign('will-o-wisp', 'wisp', 2)
assign(
  'black-pudding gelatinous-cube grasping-goo green-slime grey-ooze ochre-jelly ooze-blood ooze-ectoplasmic ooze-quicksilver titio-geleia carrion-clump air-bubble',
  'gel',
)
assign(
  'ghost shadow banshee wraith invisible-stalker elemental-air elemental-greater-air elemental-lesser-air vortex',
  'spectral',
)
assign('elemental-water elemental-greater-water elemental-lesser-water', 'water')
assign('ice-maw ice-maw-ancient living-statue-crystal', 'crystal')
assign('electric-eel', 'electric')
export const creatureFinish = (id?: string) => (id ? finishes.get(id) : undefined)
export function contactStrength(id?: string) {
  const kind = creatureFinish(id)?.kind
  return kind === 'spectral' ? 0.32 : kind === 'gel' || kind === 'water' ? 0.62 : 1
}

// Preserve the contour and interior linework. Only change the opaque fill of a named material.
// Use the original alpha for neighbour tests so a translucent pixel cannot propagate.
export function finishInk({ data: d, width: w }: ImageData, id: string, kind: Material) {
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue
    const r = d[i],
      g = d[i + 1],
      b = d[i + 2]
    const hi = Math.max(r, g, b),
      lo = Math.min(r, g, b)
    if (kind === 'gel' || kind === 'water' || kind === 'spectral') {
      if (
        hi < 67 ||
        lo > 169 ||
        (hi >= 241 && g > 180) ||
        !d[i - 1] ||
        !d[i + 7] ||
        !d[i - 4 * w + 3] ||
        !d[i + 4 * w + 3]
      )
        continue
      // Keep eyes, bone, icing, metallic reflections and trapped objects solid.
      if (
        (id === 'titio-geleia' && g <= r) ||
        (id === 'carrion-clump' && r > b) ||
        (id === 'ooze-quicksilver' && r > 130) ||
        (kind === 'gel' && r > g * 1.35 && r > b * 1.25 && !['ooze-blood', 'ochre-jelly'].includes(id))
      )
        continue
      d[i + 3] *= kind === 'spectral' ? 0.74 : kind === 'water' ? 0.91 : 0.84
    } else if (
      (kind === 'crystal' && b > 185 && g > 148 && r < 205) ||
      (kind === 'electric' && r > 182 && g > 165 && b < 145)
    ) {
      d[i] += 29
      d[i + 1] += 20
      d[i + 2] += 16
    } else if ((kind === 'fire' || kind === 'molten') && r > 208 && g > 54 && r > b * 1.65) {
      d[i] += 18
      d[i + 1] += 15
    }
  }
}
export function finishCreature(ctx: CanvasRenderingContext2D, id: string) {
  const c = ctx.canvas
  const material = creatureFinish(id)
  if (!material) {
    delete c.dataset.material
    return
  }
  c.dataset.material = material.kind
  const frame = ctx.getImageData(0, 0, c.width, c.height)
  finishInk(frame, id, material.kind)
  ctx.putImageData(frame, 0, 0)
  if (material.kind !== 'electric' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  // A single short glint on the yellow ridge, with no idle frame loop.
  const glint = ctx.createImageData(frame.width, frame.height)
  glint.data.set(frame.data)
  const d = glint.data
  for (let i = 0; i < d.length; i += 4)
    if (d[i] > 212 && d[i + 1] > 184 && d[i + 2] < 165) {
      d[i] = 255
      d[i + 1] = 255
      d[i + 2] = 204
    }
  let reset = 0
  const start = window.setTimeout(
    () => {
      if (!c.isConnected || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      ctx.putImageData(glint, 0, 0)
      reset = window.setTimeout(() => ctx.putImageData(frame, 0, 0), 128)
    },
    860 + (Number(c.closest<HTMLElement>('[data-token]')?.dataset.token ?? 0) % 7) * 133,
  )
  return () => {
    clearTimeout(start)
    clearTimeout(reset)
  }
}
