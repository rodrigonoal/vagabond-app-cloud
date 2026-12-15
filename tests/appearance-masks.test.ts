import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { concealed } from '../apps/web/src/art/fitting'
import { collections, catalog, type Origin } from '@vagabond/domain/appearance'
import { plate } from '../apps/web/src/art/miniature'

test('rejects unknown pigments before converting atlas cells to bytes', () => {
  expect([...plate('0.s')[0][0]]).toEqual([0, 255, 54])
  for (const key of ['-', '=']) expect(() => plate(key)).toThrow('Invalid atlas pigment')
})

test('visible eyes belong to the illustrated head, concealed eyes stay unpainted', () => {
  for (const ancestry of Object.keys(collections) as Origin[]) {
    const tiles = plate(readFileSync('apps/web/src/art/atlas/' + ancestry + '.txt', 'utf8'))
    for (const [row, gender] of (['masculine', 'feminine'] as const).entries()) {
      const hair = catalog({ ancestry, gender }).options.hair
      hair.slice(0, 4).forEach((style, col) => {
        const hidden = concealed[ancestry]?.[row]?.includes(style)
        expect(tiles[row * 4 + col].some((line) => line.includes(54)), ancestry + ' ' + style).toBe(!hidden)
      })
    }
  }
})

test('all six Harpy suits use the civilian wings, wrist height and talon stance as anatomical references', () => {
  const bodies = plate(readFileSync('apps/web/src/art/atlas/harpy.txt', 'utf8'))
  const armor = plate(readFileSync('apps/web/src/art/atlas/armored.txt', 'utf8')).slice(66, 72)
  function bounds(tile: Uint8Array[], left: number, top: number, lo: number, hi: number, minY = 0) {
    const x: number[] = []
    const y: number[] = []
    tile.forEach((row, j) => row.forEach((v, i) => {
      if (v >= lo && v <= hi && j + top >= minY) {
        x.push(i + left)
        y.push(j + top)
      }
    }))
    expect(x.length).toBeGreaterThan(0)
    return [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)]
  }
  for (const [i, suit] of armor.entries()) {
    const base = bodies[i < 3 ? 8 : 12]
    for (const [lo, hi, minY, tolerance] of [[58, 61, 0, 1], [55, 57, 0, 2], [13, 15, 80, 2]]) {
      const expected = bounds(base, (96 - base[0].length) / 2, 91 - base.length, lo, hi, minY)
      const actual = bounds(suit, 0, 30, lo, hi, minY)
      actual.forEach((v, n) => expect(Math.abs(v - expected[n]), 'armor ' + i).toBeLessThanOrEqual(tolerance))
    }
  }
})

// Freeze reviewed channel membership separately from pigment values. Editing a
// fixed color or its shading should never require a new mask snapshot.
for (const name of [
  ...Object.keys(collections),
  'extras',
  'props',
  'armored',
  'beards',
  'journey-heads',
  'journey-bodies',
  'eyepatch',
]) {
  test(`reviewed recolor masks for ${name}`, () => {
    const tiles = plate(readFileSync(`apps/web/src/art/atlas/${name}.txt`, 'utf8'))
    const channels = {
      fabric: [50, 53],
      eyes: [54, 54],
      lightning: [69, 69],
      spines: [70, 72],
      skin: [55, 57],
      dye: [58, name === 'flame-kindled' ? 60 : 61],
      scales: [62, 64],
      ...(name === 'fiend' || name === 'draken' || name === 'journey-heads' ? { horns: [65, 68] } : {}),
    }
    // Each indexed pixel owns a single material. Only hoods use fabric
    // on heads. Only manes and feathers carry hair dye onto an outfit.
    for (const [slot, tile] of tiles.entries()) {
      const values = new Set<number>()
      for (const row of tile) for (const value of row) if (value !== 255 && value >= 50) values.add(value)
      const armored = name === 'armored' || name === 'journey-bodies'
      const owner = name.startsWith('journey-')
        ? ['spark-kindled', 'draken', 'orc', 'goblin', 'elf'][slot]
        : armored
          ? Object.keys(collections)[Math.floor(slot / 6)]
          : name
      const head = !armored && (slot < 8 || (name === 'draken' && slot >= 16 && slot < 34) || (name === 'orc' && slot === 16) || (['fiend', 'dwarf'].includes(name) && slot >= 16))
      if (name === 'draken' && slot >= 34) {
        expect([...values].some((v) => v >= 62 && v <= 72)).toBe(false)
        expect(values.has(56)).toBe(true)
      }
      if (armored) {
        expect(values.has(50) && values.has(56)).toBe(true)
        expect(values.has(63)).toBe(['draken', 'kobold', 'fiend'].includes(owner))
      }
      if (name === 'beards') expect(values.has(58)).toBe(true)
      if (name === 'props' || name === 'extras' || name === 'eyepatch') expect(values.size).toBe(0)
      for (const value of values) {
        const matches = Object.entries(channels).filter(([, [lo, hi]]) => value >= lo && value <= hi)
        if (name === 'flame-kindled' && value === 61) continue // fixed flame tip
        expect(matches).toHaveLength(1)
        const channel = matches[0][0]
        if (name === 'beards') {
          expect(channel).toBe('dye')
        } else {
          if (channel === 'horns') expect(['draken', 'fiend'].includes(owner) && head).toBe(true)
          if (channel === 'spines') expect(owner === 'draken' && !head).toBe(true)
          if (channel === 'lightning') expect(owner === 'spark-kindled' && head).toBe(true)
          if (channel === 'eyes') expect(head).toBe(true)
          if (channel === 'fabric' && head)
            expect(owner === 'goblin' && (name === 'journey-heads' ? slot === 3 : slot === 0 || slot === 4)).toBe(true)
          if (channel === 'scales') expect(!head && ['draken', 'kobold', 'fiend'].includes(owner)).toBe(true)
          if (channel === 'dye' && !head) expect(['centaur', 'harpy']).toContain(owner)
        }
      }
    }
    const masks: Record<string, string> = {}
    for (const [channel, [lo, hi]] of Object.entries(channels)) {
      const hash = createHash('sha256')
      tiles.forEach((tile, i) => {
        tile.forEach((row, y) => {
          row.forEach((value, x) => {
            if (value >= lo && value <= hi) hash.update(`${i},${x},${y}|`)
          })
        })
      })
      masks[channel] = hash.digest('hex').slice(0, 20)
    }
    expect(masks).toMatchSnapshot()
  })
}
