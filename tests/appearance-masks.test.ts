import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { collections } from '@vagabond/domain/appearance'
import { plate } from '../apps/web/src/art/miniature'

// Freeze reviewed channel membership separately from pigment values. Editing a
// fixed color or its shading should never require a new mask snapshot.
for (const name of [...Object.keys(collections), 'extras', 'props']) {
  test(`reviewed recolor masks for ${name}`, () => {
    const tiles = plate(readFileSync(`apps/web/src/art/atlas/${name}.txt`, 'utf8'))
    const channels = {
      fabric: [50, 53],
      eyes: [54, 54],
      skin: [55, 57],
      dye: [58, name === 'flame-kindled' ? 60 : 61],
      scales: [62, 64],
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
