export function gmSeededRandom(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let bits = Math.imul(state ^ state >>> 15, state | 1)
    bits ^= bits + Math.imul(bits ^ bits >>> 7, bits | 61)
    return ((bits ^ bits >>> 14) >>> 0) / 4294967296
  }
}
export function gmLayerSeed(seed: number, revision: number, layer: number) {
  return (seed ^ Math.imul(0x9e3779b9, layer + 1) ^ Math.imul(revision, 0x85ebca6b)) >>> 0
}
