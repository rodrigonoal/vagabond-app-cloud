import { PNG } from 'pngjs'
import { alphabet } from './indices.mjs'
import { palette } from './index-atlas.mjs'

// A loupe for indexed source pixels. No game code, positioning, layer order,
// eye marks, gear, shadow, resampling, or inferred materials.
const swatches = [
  ...palette,
  ...'243954 287b80 287b80 6bc6ae 79a756 d5806a ffd0a1 fff1cb 692d38 692d38 bf5134 ff934b 812f4a c6455e fda07c 47283a 844436 be7650 fff0bb ffd460 c7855e f6b576 ffd5a0'
    .split(' ')
    .map((s) => [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16))),
]
export function raster(cell, markInvalid = false) {
  const rows = cell.split('\n'),
    height = rows.length,
    width = rows[0].length
  const img = new PNG({ width, height })
  img.data.fill(0)
  rows.forEach((row, y) => {
    if (row.length !== width) throw Error('Ragged plate')
    for (const [x, c] of [...row].entries()) {
      if (c === '.') continue
      const color = swatches[alphabet.indexOf(c)]
      if (!color && !markInvalid) throw Error('Unknown index ' + c)
      img.data.set(color ? [...color, 255] : [255, 0, 180, 255], (y * width + x) * 4)
    }
  })
  return img
}
export function figure(label, cell, markInvalid = false) {
  const img = raster(cell, markInvalid)
  const { width, height } = img
  return (
    '<figure><div><img alt="" width="' +
    width +
    '" height="' +
    height +
    '" style="--w:' +
    width +
    'px" src="data:image/png;base64,' +
    PNG.sync.write(img).toString('base64') +
    '"></div><figcaption>' +
    label +
    ' <small>' +
    width +
    ' × ' +
    height +
    '</small></figcaption></figure>'
  )
}
export function page(title, intro, body) {
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title><style>
:root{--zoom:2;color-scheme:dark;font:16px/1.5 system-ui;background:#10181f;color:#f7eddc}
body{max-width:1120px;margin:auto;padding:1.6rem}h1,h2{line-height:1.15;font-family:Georgia,serif}h1{font-size:clamp(2rem,4vw,3rem)}h2{font-size:1.6rem;margin-top:2rem}p{max-width:75ch;color:#ccdae0}
header{display:flex;align-items:center;gap:12px;flex-wrap:wrap;position:sticky;top:0;padding:12px 0;background:#10181f}
button{color:inherit;background:#253846;border:1px solid #6c8490;border-radius:6px;padding:.45rem .88rem;font:inherit;cursor:pointer}
button[aria-pressed=true]{color:#102431;background:#9be0ca;border-color:#9be0ca}
section{display:flex;flex-wrap:wrap;gap:8px;margin:.6rem 0 1.4rem}
figure{margin:0;text-align:center;flex:1 0 max(145px,calc(96px * var(--zoom)));border-radius:8px;background:#1f303c;overflow:hidden}
figure div{background:#91a9b0;display:grid;place-items:center;height:calc(96px * var(--zoom))}
img{width:calc(var(--w) * var(--zoom));height:auto;image-rendering:pixelated}
figcaption{padding:9px;font-size:14px}small{display:block;color:#abc9d1;font-variant-numeric:tabular-nums}a,summary{color:#92ddc2}summary{cursor:pointer}
</style><body><h1>${title}</h1><p>${intro}</p>
<header>Escala dos pixels <button aria-pressed="false">1×</button><button aria-pressed="true">2×</button><button aria-pressed="false">3×</button></header>
${body}
<script>const buttons=document.querySelectorAll('button')
buttons.forEach((b,i)=>b.onclick=()=>{document.documentElement.style.setProperty('--zoom',i+1)
buttons.forEach(t=>t.setAttribute('aria-pressed',String(t===b)))})</script></body></html>`
}
