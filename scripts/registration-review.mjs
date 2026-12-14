import {audit} from './pose-audit.mjs'
import {api,render,sheet,out} from './sprite-render.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const {catalog,collections,randomAppearance,palette}=api
const single='sword knife axe hammer staff spear shield club crossbow gun fist bow focus instrument bottle whip sling'.split(' ')
const double='sword hammer club axe spear staff bow crossbow gun'.split(' ')
const gear=[{},...single.map(right=>({right})),...single.map(left=>({left})),...double.map(right=>({right,both:true})),{right:'sword',left:'shield'},{left:'sword',right:'shield'}]
const armor=[undefined,'light','medium','heavy']
// Cover all pairs of factor values. Each row starts with a missing pair and
// chooses the remaining values by how many new pairs they cover.
function pairs(factors) {
 const axes=Object.keys(factors), values=Object.values(factors)
 const missing=new Set()
 const key=(a,i,b,j)=>a<b?((a*64+i)*64+b)*64+j:((b*64+j)*64+a)*64+i
 for(const [a,items] of values.entries())for(let b=a+1;b<axes.length;b++)
 items.forEach((_,i)=>values[b].forEach((_,j)=>missing.add(key(a,i,b,j))))
 const rows=[]
 while(missing.size){
  const first=missing.values().next().value
  const row=new Map([[first>>18,(first>>12)&63],[(first>>6)&63, first&63]])
  for(const [a,items] of values.entries())if(!row.has(a)){
    let best=-1,pick
    for(let n=0;n<items.length;n++){
      const i=(n+rows.length)%items.length
      let score=0
      for(const [b,j] of row)score+=Number(missing.has(key(a,i,b,j)))
      if(score>best){best=score;pick=i}
    }
    row.set(a,pick)
  }
  for(const [a,i] of row)for(const [b,j] of row)if(a<b)missing.delete(key(a,i,b,j))
  rows.push(Object.fromEntries(axes.map((name,i)=>[name,values[i][row.get(i)]])))
 }
 return rows
}
const lightness=k=>parseInt(palette[k][1].slice(1,3),16)*.3+parseInt(palette[k][1].slice(3,5),16)*.6+parseInt(palette[k][1].slice(5),16)*.1
const shades=items=>[...items].sort((a,b)=>lightness(a)-lightness(b))
const ids=process.argv.slice(2)
for(const ancestry of ids.length?ids:Object.keys(collections)){
 mkdirSync(out+'/'+ancestry,{recursive:true})
 const cases={}, overview=[], details=[]
 for(const gender of ['masculine','feminine']){
  const base={ancestry,gender}, {options:o, defaults}=catalog(base)
  const make=(look={},kit={})=>({...base,...kit,appearance:{...defaults,beard:'none',detail:'plain',...look}})
  const add=(category,p)=>(cases[gender+'-'+category]??=[]).push(p)
  for(const [i,hair] of o.hair.entries()){
   const look={hair}
   for(const outfit of o.outfit)add('outfit',make({...look,outfit}))
   for(const beard of o.beard)add('beard',make({...look,beard}))
   for(const detail of o.detail)add('mark',make({...look,detail}))
   for(const eyes of o.eyes)add('eyes',make({...look,eyes}))
   for(const dark of [true,false]){
     const p=make({hair,skin:shades(o.skin).at(dark?0:-1),dye:shades(o.dye).at(dark?-1:0),fabric:dark?'sun':'indigo',outfit:o.outfit[i]})
     add('contrast',p)
   }
   const focus=ancestry==='dwarf'&&gender==='masculine'?make({hair,dye:'pearl',fabric:'copper',skin:'honey',eyes:'umber',outfit:'vest',beard:'moustache'}):make({hair,detail:o.detail.includes('scar')?'scar':o.detail[1],outfit:o.outfit[i]})
   add('focus',focus)
   details.push(focus)
   overview.push(make({hair,outfit:o.outfit[i]}))
  }
  for(const [i,outfit] of o.outfit.entries()){
   const hair=o.hair[i]
   for(const weight of armor)add('armor',make({hair,outfit},{armor:weight}))
   for(const equipment of gear)add('grips',make({hair,outfit},equipment))
  }
  for(const {equipment,weight,...look} of pairs({...o,equipment:gear,weight:armor}))add('pairs',make(look,{...equipment,armor:weight}))
  for(let i=0;i<64;i++)add('seeded',make(randomAppearance(base,2017+i),{...gear[(i*7)%gear.length],armor:armor[i%4]}))
 }
 let count=0
 const errors=new Map()
 const group=(list,n)=>Array.from({length:Math.ceil(list.length/n)},(_,i)=>list.slice(i*n,i*n+n))
 for(const [name,list] of Object.entries(cases)){
  const grids=[]
  for(const [index,p] of list.entries()){
   const check=process.env.ART_SOURCE?null:audit(p)
   const west=render(p,false,check?.observer),east=render(p,true)
   if(!process.env.ART_SOURCE){
    for(let i=0;i<west.length;i++)assert.equal(west[i],east[i+95-2*(i%96)],name+' mirror '+index)
    for(const error of check.finish()){
      if(!errors.has(error))errors.set(error,[name,index,0])
      errors.get(error)[2]++
    }
   }
   grids.push(west,east)
   count++
  }
  if(!process.env.FAST_REVIEW)sheet(ancestry+'/'+name,group(grids,Math.min(16,grids.length)))
 }
 const rows=[...group(overview,8),...group(details,8)]
 for(const gender of ['masculine','feminine']){
 const by=k=>cases[gender+'-'+k]
 rows.push(by('contrast'),by('armor').filter((_,i)=>i%2),[1,6,40,41,42,43,44,45].map((n,i)=>by('grips')[n+gear.length*(i%4)]))
 }
 sheet(ancestry+'/inspect',rows)
 sheet(ancestry+'/focus',group(details,4),2)
 writeFileSync(out+'/'+ancestry+'/cases.json',JSON.stringify(cases))
 console.log(ancestry,count,'x2',errors.size?Object.fromEntries(errors):'ok')
 if(errors.size)process.exitCode=1
}
