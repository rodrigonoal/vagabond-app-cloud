import type { GmToken } from './gm-table'

type Category = 'wilderness' | 'ruins' | 'interior' | 'camp'
type Pair = readonly [number, number]

// Width and contact are in grid units. The anchor is normalized in the
// native illustration. Only footprint is used to initialize token geometry.
function prop(source: string, category: Category, name: [string, string], native: Pair,
  width: number, contact: number, footprint: Pair = [1, 1], anchor: Pair = [.5, 1]) {
  const height = width * native[1] / native[0]
  return {
    source, category, name, native, width, height, contact, footprint, anchor,
    orientations: ['original', 'mirror'] as const,
    overflow: {
      left: Math.max(0, width * anchor[0] - footprint[0] / 2),
      right: Math.max(0, width * (1 - anchor[0]) - footprint[0] / 2),
      top: Math.max(0, height * anchor[1] + .1 - footprint[1]),
      bottom: Math.max(0, height * (1 - anchor[1]) - .1),
    },
  }
}

export const gmScenery = {
  pillar: prop('vault', 'ruins', ['Pilar', 'Stone pillar'], [55, 86], .82, .78),
  barrel: prop('vault', 'ruins', ['Barril', 'Barrel'], [53, 58], .65, .56),
  chest: prop('vault', 'ruins', ['Baú', 'Treasure chest'], [64, 52], .85, .8),
  crate: prop('vault', 'ruins', ['Caixote', 'Crate'], [64, 62], .82, .8),
  broken: prop('vault', 'ruins', ['Muro quebrado', 'Broken wall'], [64, 59], 1, 1),
  oak: prop('woodland', 'wilderness', ['Carvalho', 'Oak tree'], [129, 130], 2.26, 1.18),
  pine: prop('woodland', 'wilderness', ['Pinheiro', 'Pine tree'], [109, 128], 1.96, .72),
  bush: prop('woodland', 'wilderness', ['Arbusto', 'Berry bush'], [64, 50], .94, .8),
  boulder: prop('woodland', 'wilderness', ['Rocha', 'Mossy boulder'], [64, 46], 1.04, .98),
  log: prop('woodland', 'wilderness', ['Tronco caído', 'Fallen log'], [96, 59], 1.68, 1.53, [2, 1]),
  stump: prop('woodland', 'wilderness', ['Toco', 'Tree stump'], [54, 34], .86, .72),
}
export type GmSceneryId = keyof typeof gmScenery
export const isScenery = (id: unknown): id is GmSceneryId =>
  typeof id === 'string' && Object.hasOwn(gmScenery, id)

export function sceneryDraft(scenery: GmSceneryId) {
  const [width, height] = gmScenery[scenery].footprint
  return { scenery, name: '', kind: 'object', color: 'ink', symbol: 'box', width, height } satisfies Omit<GmToken, 'id' | 'x' | 'y'>
}
