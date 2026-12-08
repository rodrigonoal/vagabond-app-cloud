// Centered row widths, from front to back, with the piece facing north.
export const gmFootprintTemplates = {
  single: [1],
  square: [2, 2],
  short: [1, 1, 1],
  compactNine: [3, 3, 3],
  longEight: [2, 2, 2, 2],
  narrowEight: [1, 1, 1, 1, 1, 1, 1, 1],
  ovalEight: [1, 3, 3, 1],
  ovalSixteen: [2, 4, 4, 4, 2],
  bulkySix: [2, 2, 2],
  broadEight: [4, 4],
  broadFifteen: [5, 5, 5],
  longTwelve: [2, 2, 2, 2, 2, 2],
  compactTwentyOne: [3, 5, 5, 5, 3],
  broadTwentyFour: [6, 6, 6, 6],
  longTwentyOne: [3, 3, 3, 3, 3, 3, 3],
  squareSixteen: [4, 4, 4, 4],
  squareTwentyFive: [5, 5, 5, 5, 5],
} as const

// Small, medium, large, huge, giant and colossal.
export const gmFootprintFamiliesBySize = {
  compact: ['single', 'single', 'square', 'compactNine', 'squareSixteen', 'compactTwentyOne'],
  bulky: ['single', 'single', 'square', 'bulkySix', 'squareSixteen', 'broadTwentyFour'],
  elongated: ['single', 'single', 'short', 'longEight', 'longTwelve', 'longTwentyOne'],
  broad: ['single', 'single', 'square', 'broadEight', 'broadFifteen', 'broadTwentyFour'],
  simple: ['single', 'single', 'square', 'compactNine', 'squareSixteen', 'squareTwentyFive'],
} as const satisfies Record<string, readonly (keyof typeof gmFootprintTemplates)[]>

export type GmFootprintFamily = keyof typeof gmFootprintFamiliesBySize
