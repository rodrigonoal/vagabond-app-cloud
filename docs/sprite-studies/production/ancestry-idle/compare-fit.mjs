// Render side-by-side reviews with PNGs from scripts/player-art/ancestry-comparison.mjs.
// Run with Node 24 from the repository root.
import { readFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const local = name=>new URL('./'+name,import.meta.url)
const before=JSON.parse(readFileSync(local('before/anatomy.json')))
const after=JSON.parse(readFileSync(local('after/anatomy.json')))
const identity = ({ancestry,gender,outfit,hair,kit})=>({ancestry,gender,outfit,hair,kit})
assert.deepEqual(before.map(identity),after.map(identity))
const dir=local('comparisons/')
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch()
try {
  const page=await browser.newPage({deviceScaleFactor:1})
  await page.goto(local('before/index.html').href)
  for(const id of ['kobold','grimalkin']) {
    const groups=['masculine','feminine'].map(gender=>before.filter(row=>row.ancestry===id && row.gender===gender).map(row=>row.outfit))
    const sources=['before','after'].map(folder=>local(folder+'/'+id+'.png').href)
    for(const [name,scale] of [['table',0.5],['native',1],['double',2]]) {
      const file=id+'-'+name+'.png'
      const width=128*scale,height=120*scale,columns=Math.max(...groups.map(group=>group.length))
      const band=132
      await page.setViewportSize({width:band+columns*width,height:2*(4*height+30)})
      await page.evaluate(async({groups,sources,width,height,columns,band,id,name})=>{
        document.body.innerHTML=''
        document.head.innerHTML='<style>body{margin:0;display:grid;grid-template-columns:'+band+'px auto;background:#182533;color:#f8ecd5;font:14px Arial,sans-serif;font-variant-numeric:tabular-nums}div{display:grid;align-items:center}b{padding-left:12px}section{display:grid;grid-template-columns:repeat('+columns+','+width+'px);text-align:center;height:30px;font:13px Arial,sans-serif;align-items:center}section span{white-space:nowrap;overflow:hidden}figure{padding:0;margin:0;overflow:hidden;height:'+height+'px}img{image-rendering:pixelated;display:block;width:'+(width*columns)+'px}</style>'
        const label = text => {
          const box=document.createElement('div')
          const strong=document.createElement('b')
          strong.innerText=text
          box.appendChild(strong)
          document.body.appendChild(box)
        }
        const loaded=[]
        for(const [i,outfits] of groups.entries()){
          label(id+' · '+(i?'F':'M'))
          const header=document.createElement('section')
          for(const [index,outfit] of outfits.entries()) {
            const tag=document.createElement('span')
            tag.innerText=name==='table'?'#'+(index+1):outfit
            header.appendChild(tag)
          }
          document.body.appendChild(header)
          for(const [row,section] of [[2,'Plain'],[3,'Gear']])for(const [version,url] of sources.entries()){
            label(section+' · '+(version?'after':'before'))
            const frame=document.createElement('figure')
            const img=document.createElement('img')
            img.src=url
            img.style.marginTop=-(i*4+row)*height+'px'
            frame.appendChild(img)
            document.body.appendChild(frame)
            loaded.push(img.decode())
          }
        }
        await Promise.all(loaded)
      },{groups,sources,width,height,columns,band,id,name})
      await page.screenshot({path:fileURLToPath(new URL(file,dir))})
      console.log(file)
    }
  }
} finally {
  await browser.close()
}
