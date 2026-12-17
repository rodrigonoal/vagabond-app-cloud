import { build } from 'esbuild'
import { writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'

// Use the same decoded atlas, masks, fitting and pixel writer as the game.
// Run with Node 24, from the repository root.
const out = process.env.ART_REVIEW || 'test-results-art/held-catalog'
mkdirSync(out, { recursive: true })
const built = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export { pairs } from './scripts/player-art/arm-matrix'
    export { raster } from './scripts/player-art/arm-contact'
    export { collections, catalog } from '@vagabond/domain/appearance'
    export { portraitHeight, equipmentWidth } from './apps/web/src/art/pixels'
  ` },
  loader: { '.txt': 'text', '.png': 'dataurl' },
  platform: 'node', bundle: true, write: false, format: 'esm',
})
const { pairs, raster, collections, catalog, portraitHeight: height, equipmentWidth: width } =
  await import('data:text/javascript;base64,' + Buffer.from(built.outputFiles[0].text).toString('base64'))
const slots = [...pairs.keys()].sort()
const cols = 21
const outfits = []
for (const ancestry of ['spark-kindled', ...Object.keys(collections).filter(a => a !== 'spark-kindled')]) {
  for (const gender of ['feminine', 'masculine']) {
    const { defaults, options } = catalog({ ancestry, gender })
    for (const outfit of options.outfit) {
      const file = [ancestry,gender,outfit].join('_')
      outfits.push([file, ancestry, gender, outfit])
      if (process.argv.length > 2 && !process.argv.includes(ancestry)) continue
      const image = new PNG({ width: cols * width, height: height * Math.ceil(slots.length / cols) })
      image.data.fill(0)
      for (const [i,key] of slots.entries()) {
        // raster verifies both finishes pixel by pixel. Only one side needs storing.
        const { west, w } = raster({ancestry, gender, appearance: {...defaults,outfit}, ...pairs.get(key)})
        const x = (i % cols) * width + (width-w)/2
        const y = Math.floor(i/cols)*height
        for(let j=0;j<west.length;j++) if(west[j]){
          image.data.writeUInt32BE(west[j]*256+255,4*((y+Math.floor(j/w))*image.width+x+j%w))
        }
      }
      writeFileSync(join(out,file+'.png'),PNG.sync.write(image,{deflateLevel:3, deflateStrategy:0, filterType:0}))
    }
    console.log(ancestry, gender, options.outfit.length, slots.length)
  }
}
writeFileSync(join(out,'index.html'),`<!doctype html><html lang="pt-BR"><meta charset="utf-8">
<title>Vagabond · Equipamentos</title>
<style>
body{margin:0;color:#f6fafc;background:#213041;font:16px system-ui}
header{position:sticky;top:0;z-index:2;padding:1em;background:#17202e;display:flex;align-items:center;gap:12px;flex-wrap:wrap}
select,input,button{padding:.45em;font:inherit}main{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;padding:8px}
figure{margin:0;background:#b8cbd3;text-align:center;color:#142030}
canvas{display:block;image-rendering:pixelated}figcaption{padding:4px;background:#d7e4ea}
</style><header><b>Vagabond Codex</b><select aria-label="Traje"></select>
<button id="next">Próximo traje</button><button id="flip">Virar</button>
<label>Zoom <input id="zoom" type="range" min="1" max="4" value="1"></label>
<input id="filter" type="search" placeholder="Filtrar equipamento" aria-label="Filtrar equipamento">
<output></output></header><main></main>
<script>
const entries=${JSON.stringify(outfits)}, slots=${JSON.stringify(slots)}, w=${width}, h=${height}, cols=${cols}
const pick=document.querySelector('select'), root=document.querySelector('main'), img=new Image()
for(const [id,a,g,o] of entries)pick.add(new Option([a,g,o].join(' · '),id))
let east=false
function render(){
  root.replaceChildren()
  slots.forEach((key,i)=>{
    if(!key.includes(document.querySelector('#filter').value.toLowerCase()))return
    const fig=document.createElement('figure'), c=document.createElement('canvas'), name=document.createElement('figcaption')
    c.width=w;c.height=h;c.style.width=w*document.querySelector('#zoom').value+'px'
    const ctx=c.getContext('2d')
    if(east)ctx.setTransform(-1,0,0,1,w,0)
    ctx.drawImage(img,(i%cols)*w,Math.floor(i/cols)*h,w,h,0,0,w,h)
    name.textContent=key.replace('.',' · ')
    fig.append(c,name);root.append(fig)
  })
  document.querySelector('output').value=root.children.length+' · '+(east?'Leste':'Oeste')+' · Esq. / Dir.'
}
img.onload=render
pick.onchange=()=>{img.src=pick.value+'.png';scrollTo(0,0)}
document.querySelector('#next').onclick=()=>{pick.selectedIndex=(pick.selectedIndex+1)%pick.length;pick.onchange()}
document.querySelector('#flip').onclick=()=>{east=!east;render()}
document.querySelector('#filter').oninput=render
document.querySelector('#zoom').onchange=render
pick.onchange()
</script></html>`)
