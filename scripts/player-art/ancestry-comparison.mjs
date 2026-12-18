// Run from the repository root with ART_REVIEW set to the destination.
import {api,out,sheet} from '../sprite-render.mjs'
import {writeFileSync} from 'node:fs'
const ids=process.argv.length>2 ? process.argv.slice(2) : Object.keys(api.collections)
const W=128,H=api.portraitHeight
const data=[]
const modes=['body','mask','plain','kit']
const sexes=['masculine','feminine']
function frame(p,mode,east=false) {
  let pose,index,layer
  const grid=new Uint32Array(W*H)
  const pen=api.pixels({canvas:{width:W,height:H},clearRect(){},fillRect(x,y){
    grid[y*W+x]=parseInt(this.fillStyle.slice(1),16)
  }})
  api.miniature({...pen,pose:v=>pose=v,index:i=>index=i,layer:v=>layer=v,
    box(x,y,w,h,color){
      if(mode==='body' && layer!=='body')return
      // Expose the facial pigment mask without inventing a bald head. The
      // diagnostic omits hidden anatomy and head outlines as well as dye.
      if(mode==='mask' && layer!=='body' && !(index>=54 && index<=57))return
      pen.box(x,y,w,h,color)
    }},p)
  const bounds=pen.finish(east)
  const shift=91-pose.foot
  if(!Number.isInteger(shift))throw Error('non-integer ground')
  if(shift)grid.copyWithin(Math.max(0,shift)*W,Math.max(0,-shift)*W)
  return {grid,bounds,pose}
}
function rowsBy(items,n){
  const rows=[]
  for(let i=0;i<items.length;i+=n){
    const row=items.slice(i,i+n)
    while(row.length<n)row.push(new Uint32Array(W*H))
    rows.push(row)
  }
  return rows
}
const summaries=[[],[],[],[]]
for(const ancestry of ids){
  const rows=[],heads=[]
  for(const gender of sexes){
    const base={ancestry,gender}
    const {defaults,options:o}=api.catalog(base)
    const looks=modes.map(()=>[])
    for(const [j,outfit] of o.outfit.entries()){
      const look={...defaults,outfit,hair:o.hair[0],beard:'none',detail:'plain'}
      const plain={...base,appearance:look}
      const gear={...base,appearance:{...look,hair:o.hair[(j+1)%o.hair.length],detail:o.detail.at(-1),beard:o.beard.at(-1)},right:'sword',left:'shield'}
      for(const [k,mode] of modes.entries()){
        const {grid,pose,bounds}=frame(mode==='kit'?gear:plain,mode)
        looks[k].push(grid)
        if(j===0)summaries[k].push(grid)
        if(k===2){
          const {skullWidth,skullHeight,skullTop,shoulderY,foot}=pose.anatomy
          const {eyeX,eyeY,chin,left,right}=pose.face
          data.push({ancestry,gender,outfit,hair:look.hair,kit:gear.appearance,skullWidth,skullHeight,skullTop,shoulderY,foot,
            eyeX,eyeY,chin,left,right,neck:pose.neck,near:pose.near,far:pose.far,bounds,
            ratio:+(skullHeight/(foot-skullTop)).toFixed(3)})
        }
      }
    }
    const full=o.outfit.map(outfit=>o.hair.map(hair=>({...base,appearance:{...defaults,beard:'none',detail:'plain',hair,outfit}})))
    for(const east of [false,true])sheet(ancestry+'-'+gender+(east?'-east':'-west'),full.map(row=>row.map(p=>frame(p,'plain',east).grid)),1,W)
    for(const row of looks)rows.push(row)
    heads.push(o.hair.map(hair=>frame({...base,appearance:{...defaults,hair,detail:'plain',beard:'none'}},'plain').grid))
  }
  for(const [name,list] of [['',rows],['-heads',heads]]){
    const count=Math.max(...list.map(r=>r.length))
    for(const r of list)while(r.length<count)r.push(new Uint32Array(W*H))
    sheet(ancestry+name,list,1,W)
  }
}
for(const [i,mode] of modes.entries())sheet('all-'+mode,rowsBy(summaries[i],8),1,W)
writeFileSync(out+'/anatomy.json',JSON.stringify(data))
const gallery=ids.map(id=>'<section><h2>'+id+'</h2>'+['','-heads',...sexes.flatMap(sex=>['-west','-east'].map(f=>'-'+sex+f))].map(s=>'<details '+(!s?'open':'')+'><summary>'+(s||'Outfits')+'</summary><img loading="lazy" src="'+id+s+'.png"></details>').join('')+'</section>').join('')
writeFileSync(out+'/index.html','<!doctype html><meta charset="UTF-8"><title>Native anatomy study</title><style>body{background:#1d2733;color:#faf4db;font:16px system-ui;margin:2em}summary{cursor:pointer;padding:.5em}img{image-rendering:pixelated}body:has(input:checked) img{zoom:2}</style><h1>Native anatomy study</h1><label><input type="checkbox"> Enlarge 2×</label><p>Pairs by ancestry, masculine then feminine. Feet aligned at row 91 plus headroom.</p><p>'+ids.join(' · ')+'</p><p>Each outfit panel shows the garment alone, the facial pigment mask, the plain look, then alternate hair, accessories and equipment. Hidden scalp pixels are left blank. Full facing grids show all hair and outfit pairs.</p>'+modes.map(m=>'<h2>'+m+'</h2><img src="all-'+m+'.png">').join('')+gallery)
console.log(ids.length,'ancestries,',data.length,'garments')
