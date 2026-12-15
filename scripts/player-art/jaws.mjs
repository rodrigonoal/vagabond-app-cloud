import { mkdirSync } from 'node:fs'
import { api, render, sheet, out } from '../sprite-render.mjs'
const [ancestry, scale] = process.argv.slice(2)
const p = { ancestry, gender: 'masculine' }
const { options: o, defaults } = api.catalog(p)
if (o.beard.length !== (ancestry === 'dwarf' ? 7 : 5)) throw Error('Missing beard variations for ' + ancestry)
const choose = (arr, a, b) => (arr.includes(a) ? a : arr.includes(b) ? b : arr[0])
const dye = choose(o.dye, 'copper', 'sun')
const skin = choose(o.skin, 'sand', 'honey')
const grid = o.hair.map((hair, i) =>
  o.beard.map((beard, j) => {
    const appearance = {
      ...defaults,
      hair,
      skin,
      dye,
      beard,
      outfit: o.outfit[i % 4],
      detail: 'plain',
      fabric: 'teal',
    }
    return render({ ...p, appearance }, false, {
      pose({ face: f }) {
        if (j) return
        const { mouthX: x, mouthY: y } = f
        console.log(
          i,
          'jaw',
          f.jaw,
          'mouth',
          x,
          y,
          'bounds',
          f.left - x,
          f.right - x,
          'nose',
          f.noseX - x,
          f.noseY - y,
          'chin',
          f.chin - y,
          'eye',
          f.eyeX - x,
          f.eyeY - y
        )
      },
    })
  })
)
mkdirSync(out + '/' + ancestry, { recursive: true })
sheet(ancestry + '/beards', grid, Number(scale) || 2)
