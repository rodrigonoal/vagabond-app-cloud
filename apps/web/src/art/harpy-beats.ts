import poses from './atlas/harpy-beats.json'
import { flightWidth, headroom } from './pixels'

export type HarpyPosition = 0 | 1 | 2 | 3 | 4

// Native offsets on the 120 × 120 flight canvas. The narrow bridge in
// each illustration lies behind the shoulder line. The shins trail the
// stroke by at most two pixels and disappear under the feathered hem.
const roots = [[18, 6], [13, 26], [3, 54], [12, 57], [14, 47]]
const talons = [[44, 88], [43, 88], [43, 87], [42, 86], [43, 87]]
export const flightParts = (pose: HarpyPosition) => [
  [pose, ...roots[pose]],
  [5, ...talons[pose]],
]
export const flightInset = (flightWidth - 96) / 2
export const flightRise = headroom

const rows = poses.flight.map(cell => cell.split('\n'))
const edge = new Uint32Array(new Uint8Array([36, 28, 50, 255]).buffer)[0]

// The mask stores the final visible atlas index plus one, including ink.
// This keeps plumage separate from hair even for a shared dye in old saves.
export function harpyBeat(source: ImageData, east: boolean, pose: HarpyPosition, wings: Uint8Array): ImageData {
  if (pose === 2 || !wings.some(Boolean)) return source
  const { width, height } = source
  const result = new ImageData(width, height)
  const frame = new Uint32Array(result.data.buffer)
  const original = new Uint32Array(source.data.buffer)
  const pigment = new Uint32Array(63)
  for (let i = 0; i < frame.length; i++) {
    if (wings[i]) pigment[wings[i]] = original[i]
    else if (original[i] !== edge) frame[i] = original[i]
  }
  const shade = pigment[59] || pigment[60]
  const colors: Record<string, number> = {
    '0': pigment[1], w: shade, x: shade, y: pigment[61], z: pigment[62],
    D: pigment[14], E: pigment[15], F: pigment[16],
  }
  for (const [slot, left, top] of flightParts(pose)) {
    const plate = rows[slot]
    for (let y = 0; y < plate.length; y++)
      for (let x = 0; x < plate[y].length; x++) {
        const color = colors[plate[y][x]]
        if (!color) continue
        const col = left + x + (width - flightWidth) / 2
        const i = (top + y) * width + (east ? width - 1 - col : col)
        frame[i] ||= color
      }
  }
  // Match pixels.finish after recombining the three isolated planes.
  for (let i = 0; i < frame.length; i++) {
    if (!frame[i] || frame[i] === edge) continue
    frame[i - 1] ||= edge
    frame[i + 1] ||= edge
    frame[i - width] ||= edge
    frame[i + width] ||= edge
  }
  return result
}
