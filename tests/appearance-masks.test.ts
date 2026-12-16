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

test('all eight Harpy clothes and six suits fit the same asymmetric wing sweep and lifted rear talon', () => {
  const bodies = plate(readFileSync('apps/web/src/art/atlas/harpy.txt', 'utf8'))
  const armor = plate(readFileSync('apps/web/src/art/atlas/armored.txt', 'utf8')).slice(66, 72)
  for (const [i, body] of bodies.slice(8,16).concat(armor).entries()) {
    const near: number[] = [], far: number[] = [], lead: number[] = [], tucked: number[] = []
    body.forEach((row,y)=>row.forEach((v,x)=>{
      if (v >= 55 && v <= 57) (x < 46 ? near : far).push(y+30)
      if (v >= 13 && v <= 15 && y+30>=75) (x<46?lead:tucked).push(y+30)
    }))
    for (const hand of [near,far]) {
      expect(hand.length,'hand '+i).toBeGreaterThan(12)
      expect(Math.min(...hand)).toBeGreaterThanOrEqual(55)
      expect(Math.max(...hand)).toBeLessThanOrEqual(66)
    }
    expect(Math.max(...lead)).toBe(88)
    expect(Math.max(...tucked)).toBeGreaterThanOrEqual(78)
    expect(Math.max(...tucked)).toBeLessThanOrEqual(80)
  }
  for (const wing of bodies.slice(16,18)) {
    const rise = (left:boolean) => wing.findIndex(row=>row.some((v,x)=>v>=58&&v<=61&& (left?x<20:x>70)))
    expect(rise(false)).toBeGreaterThanOrEqual(0)
    expect(rise(true)-rise(false)).toBeGreaterThan(20)
  }
})
test('Acid hairstyles, separate legs and both visible fists share the skin palette', () => {
  const slime = plate(readFileSync('apps/web/src/art/atlas/acid-kindled.txt', 'utf8'))
  const armor = plate(readFileSync('apps/web/src/art/atlas/armored.txt', 'utf8')).slice(96, 102)
  for (const head of slime.slice(0, 8)) {
    expect(head.some(row => row.includes(56)) && head.some(row => row.includes(55))).toBe(true)
    expect(head.some(row => row.some(c => c >= 58 && c <= 61))).toBe(false)
  }
  for (const [i, body] of slime.slice(8).concat(armor).entries()) {
    for (const side of [0, 1]) {
      const area = (start: number, end: number) => body.slice(start, end)
        .some(row => row.slice(side * 48, side * 48 + 48).includes(56))
      expect(area(30, 43), 'fist ' + i).toBe(true)
      expect(area(52, 61), 'foot ' + i).toBe(true)
    }
    expect(body.slice(56, 61).every(row => row[48] === 255), 'stance ' + i).toBe(true)
  }
})

test('tied Fiend horns meet the near temple in front of the tie on all three heads', () => {
  const tiles = readFileSync('apps/web/src/art/atlas/fiend.txt', 'utf8').replaceAll('\r', '').trim().split('\n\n')
  for (const [slot, depth] of [[7, 26], [23, 26], [31, 28]]) {
    const rows = tiles[slot].split('\n')
    const near = rows.map(row => row.slice(25, 43))
    expect(near.findLastIndex(row => /[%^&]/.test(row))).toBe(depth)
    expect(near.slice(depth - 4, depth).every(row => /[%^&]{3}/.test(row))).toBe(true)
    expect(tiles[slot].match(/F/g)?.length).toBeGreaterThanOrEqual(10)
    expect(rows.slice(depth + 1).some(row => /[%^&]/.test(row))).toBe(false)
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
        // The relaxed Raijin traveling outfit starts at the second fabric shade.
        expect(values.has(name === 'journey-bodies' && slot === 0 ? 51 : 50) && values.has(56)).toBe(true)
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
