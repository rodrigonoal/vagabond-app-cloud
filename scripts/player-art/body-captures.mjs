// Preserve actual browser samples in the order shown in the picker.
import {
  readFileSync as read,
  writeFileSync as write,
  readdirSync,
  copyFileSync,
  mkdirSync,
  existsSync,
} from 'node:fs'
import { PNG } from 'pngjs'
import { ancestryIds, sha } from './archive.mjs'
import { strict as assert } from 'node:assert'
import { api } from '../sprite-render.mjs'
const folder = process.env.VAGABOND_LAUREWIND ? 'test-results-art/laurewind/' : 'docs/sprite-studies/production/proportions/'
const results = process.argv[2] || 'test-results-art/proportions/app'
const only = process.argv.slice(3)
for (const ancestry of only.length ? only : ancestryIds) {
  assert.ok(ancestryIds.includes(ancestry))
  const candidates = readdirSync(results)
    .map((name) => results + '/' + name + '/' + ancestry + '/')
    .filter((d) => existsSync(d + 'gm.png'))
  assert.equal(candidates.length, 1, ancestry + ' browser results')
  const [src] = candidates
  const dir = folder + ancestry + '/'
  mkdirSync(dir, { recursive: true })
  const rows = ['masculine', 'feminine'].map((gender) =>
    api
      .catalog({ ancestry, gender })
      .options.outfit.filter(v => !process.env.VAGABOND_BASE_WARDROBE || v !== 'laurewind').map((_, n) => PNG.sync.read(read(src + gender + '-' + n + '.png')))
  )
  const { width: w, height: h } = rows[0][0]
  const strip = new PNG({ width: w * Math.max(...rows.map((r) => r.length)), height: 2 * h })
  for (const [j, row] of rows.entries())
    for (const [i, image] of row.entries()) {
      assert.equal(image.width, w)
      assert.equal(image.height, h)
      PNG.bitblt(image, strip, 0, 0, w, h, i * w, j * h)
    }
  write(dir + 'editor.png', PNG.sync.write(strip))
  copyFileSync(src + 'gm.png', dir + 'map.png')
  write(
    dir + 'browser.json',
    JSON.stringify(
      {
        outfits: rows.flat().length,
        cell: [w, h],
        editor: sha(read(dir + 'editor.png')),
        map: sha(read(dir + 'map.png')),
      },
      null,
      2
    ) + '\n'
  )
}
