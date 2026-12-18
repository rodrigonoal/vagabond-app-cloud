// The non-Harpy bestiary plates are flattened. Mark the shoulder, outer
// tip and vertical extent of each exposed flight surface in plate percent.
// Sample whole columns of feathers/membrane at native pixels. Ease the
// displacement back to zero before the tail, body or horn below it.
type Wing = [shoulder: number, tip: number, top: number, bottom: number]
const pair = (x: number, top: number, bottom: number): Wing[] => [
  [x, 0, top, bottom],
  [100 - x, 100, top, bottom],
]
const bat = pair(32, 0, 100)
const dragon: Wing[] = [[59, 100, 14, 57]]
const sphinx: Wing[] = [[60, 100, 0, 79]]
const wings: Record<string, Wing[]> = {
  bat,
  'bat-giant': bat,
  'bee-giant': [[57, 100, 0, 67]],
  hawk: [[51, 100, 0, 77]],
  pteranodon: [[65, 100, 0, 100]],
  quetzalcoatlus: [
    [61, 100, 0, 84],
    [34, 0, 57, 100],
  ],
  'flying-spellbook': pair(23, 0, 70),
  gargoyle: pair(31, 0, 71),
  homunculus: [[65, 100, 0, 63]],
  amphiptere: [[60, 100, 0, 74]],
  'dragon-hatchling': dragon,
  'dragon-young': dragon,
  'dragon-ancient': [[62, 100, 24, 80]],
  'dragon-elder': [[61, 100, 31, 77]],
  'zombie-dragon': [[65, 100, 30, 86]],
  griffon: [[52, 100, 0, 66]],
  hippogriff: [[56, 100, 0, 74]],
  manticore: [[51, 77, 20, 76]],
  peryton: [[53, 100, 0, 82]],
  pseudodragon: [[58, 100, 0, 100]],
  snallygaster: [[60, 100, 0, 61]],
  stirge: [
    [56, 100, 0, 57],
    [34, 0, 0, 39],
  ],
  pixie: [[61, 100, 0, 80]],
  couatl: [[60, 100, 0, 76]],
  dethbat: pair(33, 0, 78),
  imp: [
    [64, 100, 0, 74],
    [19, 0, 24, 72],
  ],
  firebat: pair(35, 0, 100),
  roc: pair(32, 0, 89),
  wyvern: [[56, 100, 0, 64]],
  angel: [[63, 100, 0, 96]],
  byakhee: [[61, 100, 0, 77]],
  phoenix: [[57, 100, 0, 86]],
  'pit-fiend': [[69, 100, 0, 75]],
  sphinx,
  'sphinx-archon': sphinx,
  'zotz-demon': pair(31, 0, 75),
}
const frontal: Record<string, Wing[]> = {
  roc: pair(34, 0, 80),
  wyvern: pair(29, 0, 78),
  quetzalcoatlus: pair(34, 0, 100),
}
const side: Record<string, Wing[]> = {
  'dragon-hatchling': [[44, 76, 0, 68]],
  'dragon-young': [[45, 76, 0, 65]],
  'dragon-elder': [[42, 78, 0, 60]],
  'dragon-ancient': [[41, 78, 0, 63]],
  'zombie-dragon': [[38, 78, 0, 62]],
}
export function wingPose(source: ImageData, id: string, art: string, east: boolean, up: boolean, pad: number) {
  const regions = /-north$|-south$/.test(art)
    ? (frontal[id] ?? pair(30, 18, 70))
    : (/-west$/.test(art) && side[id]) || wings[id]
  if (!regions) return source
  const { width: w, height: h } = source
  const src = new Uint32Array(source.data.buffer)
  const frame = new ImageData(w, h)
  const dst = new Uint32Array(frame.data.buffer)
  dst.set(src)
  const width = w - 2 * pad,
    height = h - 2 * pad
  for (const [joint, tip, top, bottom] of regions) {
    const from = Math.round((joint * width) / 100)
    const length = (Math.abs(tip - joint) * width) / 100
    const a = top ? pad + Math.round((top * height) / 100) : 0
    const b = bottom < 100 ? pad + Math.round((bottom * height) / 100) : h
    const blend = Math.max(2, Math.round((b - a) * 0.31))
    for (let i = 0; i < length; i++) {
      const column = pad + from + Math.sign(tip - joint) * i
      const x = east ? w - 1 - column : column
      // The leading edge rises as a unit. The joint and neighboring body
      // pixels stay fixed even on plates with no gap beneath the wing.
      const falloff = tip === 0 || tip === 100 ? 1 : Math.min(1, (length - i) / (length * 0.24))
      const rise = Math.min(i * 0.235, height * 0.115, blend * 0.54) * falloff * (up ? 1 : -1)
      for (let y = a; y < b; y++) {
        const d = Math.round(rise * Math.min(1, (y - a) / blend, (b - y - 1) / blend))
        dst[y * w + x] = src[(y + d) * w + x]
      }
    }
  }
  return frame
}
