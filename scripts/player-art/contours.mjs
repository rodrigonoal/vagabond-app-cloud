// Compare opaque regions before and after the relaxed hands are hidden.
// Each grip family uses one of four combinations of these two cuff masks.
import { writeFileSync } from 'node:fs'
import { api, out, render } from '../sprite-render.mjs'
function islands(grid) {
  const segments=[]
  const seen=new Uint8Array(grid.length)
  for(let n=0;n<grid.length;n++){
    if(!grid[n]||seen[n])continue
    const queue=[n]
    seen[n]=1
    for(const k of queue)for(const d of [-97,-96,-95,-1,1,95,96,97]){
      const j=k+d
      if(!grid[j]||seen[j]||Math.abs(j%96-k%96)>1) continue
      seen[j]=1
      queue.push(j)
    }
    segments.push([n%96, Math.floor(n/96)-api.headroom,queue.length])
  }
  return segments.sort((a,b)=>b[2]-a[2]).slice(1)
}
const laurewind = process.argv.includes('--laurewind')
const ids=process.argv.slice(2).filter(v=>v!=='--laurewind')
for(const ancestry of ids.length?ids:Object.keys(api.wardrobe)){
  const residue={}
  let count=0
  for(const gender of ['masculine','feminine']){
    const b={ancestry,gender}
    const {options,defaults,additions}=api.catalog(b)
    for(const hair of options.hair)
      for(const outfit of options.outfit.filter(v=>(v==='laurewind')===laurewind))
        for(const hornShape of options.hornShape??[undefined])
          for (const tailStyle of options.tailStyle??[undefined])
            for(const gear of [{},{right:'knife'},{left:'knife'},{right:'knife',left:'knife'},{right:'bow',both:true}]){
              const appearance={...defaults,hair,outfit,detail:'plain',beard:'none',hornShape,tailStyle}
              const parts=islands(render({...b,appearance,...gear}))
              count++
              if (!parts.length)continue
              for(const p of parts){
                const key=p.join(',')
                const found=residue[key]??={count:0,examples:[],added:false}
                if(laurewind||additions.includes(hair)||additions[2]===outfit)found.added=true
                if(++found.count<=2)found.examples.push([gender,hair,outfit,hornShape,gear])
              }
            }
  }
  const report={count,residue}
  console.log(ancestry,count,Object.keys(residue).length, Object.keys(residue).filter(k=>residue[k].added).slice(0,12))
  writeFileSync(out+'/'+ancestry+'/contours.json',JSON.stringify(report,null,2)+'\n')
}
