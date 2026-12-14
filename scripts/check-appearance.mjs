// Record the actual source indices, contacts and visible pixels during composition.
// No snapshots of the renderer's private state or browser antialiasing are needed.
export function checkAppearance(api,id,loadouts) {
 const {heads,bodies,insetEyes,miniature,catalog,randomAppearance,palette}=api
 let count=0
 const issues=new Map()
 const layers={body:1,head:2,eye:3,beard:4,detail:5,equipment:6}
 const seen=new Uint8Array(96*96), face=new Uint8Array(96*96)
 const iris=[],mark=[],whiskers=[]
 let layer,index,overlap,neck,clipped,bounds,skinCount,dyeCount,clothCount
 function box(x,y,w,h,color){
   const n=y*96+x
   if(x<0||y<0||x>=96||y>=96){clipped=layer;return}
   if(layer===1 && index>=50&&index<=53)clothCount++
   if(layer===2){
     if(seen[n]===1){overlap++;if(Math.abs(x-neck)<=7)bounds++}
     face[n]=index+1
     if(index===54)iris.push(n)
     if(index>=55&&index<=57)skinCount++
     if(index>=58&&index<=61)dyeCount++
   }
   if(layer===3&&color!==api.ink&&color!=='#10152f')iris.push(n)
   if(layer===4)whiskers.push(n)
   if(layer===5)mark.push(n)
   seen[n]=layer
 }
 const brush={layer(name){layer=layers[name];index=-1},index(i){index=i},box,
 stamp(x,y,rows,colors){rows.split('/').forEach((row,j)=>[...row].forEach((c,i)=>{
    const color=c==='x'?api.ink:c==='*'?api.cream:colors[Number(c)]
    if(color)box(x+i,y+j,1,1,color)
 }))}}
 for(const gender of ['masculine','feminine']){
  const p={ancestry:id,gender}
  const {options:o,defaults}=catalog(p)
  const sex=gender==='feminine'?1:0
  neck=bodies[id][sex][2]
  function check(appearance,gear){
   const head=sex*4+o.hair.indexOf(appearance.hair)
   const [x,y,w,h,ex,ey,jx,jy]=heads[id][head]
   seen.fill(0);face.fill(0)
   iris.length=mark.length=whiskers.length=0
   bounds=overlap=clipped=skinCount=dyeCount=clothCount=0
   miniature(brush,{...p,appearance,...gear})
   count++
   function flag(reason){
    const key=head+' '+reason
    if(!issues.has(key))issues.set(key,[0,appearance.outfit,appearance.beard,appearance.detail,loadouts.indexOf(gear)])
    issues.get(key)[0]++
   }
   if(clipped)flag('clipped layer '+clipped)
   if(overlap<8||bounds<4)flag('neck gap')
   if(y-h<0||x-w/2<0||x+w/2>96||Math.abs(jx-neck)>15)flag('head bounds')
   if(skinCount<12)flag('missing skin')
   if(!gear.armor&&!clothCount)flag('missing fabric')
   if(o.dye.length>1&&appearance.hair!=='bare'&&!dyeCount)flag('missing hair')
   if(!iris.length||!iris.some(n=>seen[n]===2||seen[n]===3))flag('hidden eye')
   if(!insetEyes.has(id)){
     if(iris.some(n=>face[n]<56||face[n]>58))flag('eye off skin')
     if(ey>=jy||ey<jy-14)flag('jaw offset')
   }else if(iris.some(n=>Math.abs(n%96-ex)>23||Math.abs(Math.floor(n/96)-ey)>10))flag('stray iris')
   if(appearance.beard!=='none'){
     if(!whiskers.some(n=>face[n])||!whiskers.some(n=>seen[n]===4))flag('beard detached')
     if(whiskers.some(n=>n<96*(ey+2)||n>=96*82||Math.abs(n%96-jx)>23))flag('beard bounds')
   }
   if(appearance.detail!=='plain'){
     if(!mark.some(n=>seen[n]===5))flag('mark hidden')
     if(appearance.detail!=='sparks'&&!mark.some(n=>face[n]))flag('mark detached')
   }
  }
  check(defaults,loadouts[0])
  let step=0
  for(const hair of o.hair)for(const outfit of o.outfit)for(const beard of o.beard)for(const detail of o.detail){
    for(const gear of loadouts){
      const look={hair,outfit,beard,detail}
      for(const field of ['skin','dye','eyes','fabric'])look[field]=o[field][step%o[field].length]
      check(look,gear);step++
    }
  }
  for(let i=0;i<64;i++)check(randomAppearance(p,87+i),loadouts[Math.floor(i/8)])
 }
 console.log(id,count,issues.size?Object.fromEntries(issues):'ok')
 return issues.size
}
