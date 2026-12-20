import {chromium} from '@playwright/test'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

// Sample the actual uploaded triangles and atlas alpha at subpixel centers.
// Reflection preserves intersection area. The studio tests check both views.
const browser=await chromium.launch()
const out='docs/marionette/comparisons/human/'
try{
  const page=await browser.newPage()
  await page.goto((process.env.STUDIO_URL??'http://localhost:5173')+'/marionette.html?pose')
  const result=await page.evaluate(async ()=>{
    const {HumanVest,supportsVest,vestReference,costumes}=await import('/src/marionette/human-vest.ts')
    const {skeleton}=await import('/src/marionette/body.ts')
    const {sampleBody,actions}=await import('/src/marionette/solve.ts')
    const {sampleSequence,sequenceClip}=await import('/src/marionette/sequence.ts')
    const {lookup}=await import('/src/marionette/study-library.ts')
    const {fit,profile,graph}=lookup('human/masculine')
    const rig=skeleton(profile,graph,fit.proportions)
    const n=8
    const checked={}
    for(const outfit of costumes)for(const gloves of [false,true]){
      const vest=new HumanVest({...vestReference,outfit},false,gloves)
      const {geometry,material}=vest.batch.mesh
      const {position,uv}=geometry.attributes
      const canvas=material.map.image,size=canvas.width
      const rgba=canvas.getContext('2d').getImageData(0,0,size,size).data
      const frames=Object.entries(vest.art.frames)
      function mask(i){
        const x=position.getX(i),y=position.getY(i)
        const dx=position.getX(i+1)-x,dy=position.getY(i+1)-y
        const ex=position.getX(i+2)-x,ey=position.getY(i+2)-y
        const w=dx*dx+dy*dy,h=ex*ex+ey*ey
        const u=Math.round(uv.getX(i)*size),v=Math.round((1-uv.getY(i))*size)
        const entry=frames.find(([,f])=>f.x===u && f.y===v)
        if(!entry || w<1 || h<1)throw Error('Missing frame or degenerate quad')
        const [name,f]=entry
        return {name,
          x0:Math.floor(n*Math.min(x,x+dx,x+ex,x+dx+ex)),
          x1:Math.ceil(n*Math.max(x,x+dx,x+ex,x+dx+ex)),
          y0:Math.floor(n*Math.min(y,y+dy,y+ey,y+dy+ey)),
          y1:Math.ceil(n*Math.max(y,y+dy,y+ey,y+dy+ey)),
          silver(a,b){
            const color=this.offset(a,b)
            return color>=0 && rgba[color+3]>127 && rgba[color]>=113
          },
          opaque(a,b){
            const color=this.offset(a,b)
            return color>=0 && rgba[color+3]>127
          },
          offset(a,b){
            const px=(a+.5)/n-x,py=(b+.5)/n-y
            const s=(px*dx+py*dy)/w,t=(px*ex+py*ey)/h
            if(s<0||s>=1||t<0||t>=1)return -1
            const col=u+Math.floor(f.width*s),row=v+Math.floor(f.height*t)
            return 4*(row*size+col)
          },
        }
      }
      const report={}
      for(const action of [...actions.filter(supportsVest),'sequence']){
        const samples=action==='sequence'?451:101
        const contacts={},obstructions={}
        for(let i=0;i<samples;i++){
          const phase=i/(samples-1)
          const pose=action==='sequence'?sampleSequence(rig,phase,fit):sampleBody(rig,{...fit,action,phase})
          if(pose.failures.length)throw Error([action,phase,...pose.failures].join(' '))
          vest.update(pose)
          const parts={}
          for(let index=0;index<geometry.drawRange.count/6;index++){
            const item=mask(4*index)
            parts[item.name]=item
          }
          // Check the exposed metal against every later opaque layer.
          // The shield and weapon poses intentionally cover parts of a wrist.
          if(outfit==='heavy-armor' && (action==='rest' && i===0 || action==='cast' && i===52 || action==='walk' && i===30)){
            const ordered=Object.values(parts)
            for(const side of ['left','right']){
              const guard=parts[side+'Forearm']
              const later=ordered.slice(ordered.indexOf(guard)+1)
              let silver=0
              for(let y=guard.y0;y<guard.y1;y++)for(let x=guard.x0;x<guard.x1;x++){
                if(guard.silver(x,y) && !later.some(layer=>layer.opaque(x,y)))silver++
              }
              contacts[side+'Silver']={area:silver/(n*n),i}
              if(silver<16*n*n)throw Error('Occluded bracer '+[side,action,i,silver/(n*n)])
            }
          }
          function check(a,b,connected){
            const A=parts[a],B=parts[b]
            if(!A||!B)throw Error('Missing '+[a,b,action].join(' '))
            let count=0
            const end=Math.min(A.x1,B.x1),top=Math.min(A.y1,B.y1)
            for(let y=Math.max(A.y0,B.y0);y<top;y++){
              for(let x=Math.max(A.x0,B.x0);x<end;x++)if(A.opaque(x,y)&&B.opaque(x,y))count++
            }
            const area=count/(n*n),pair=a+'-'+b
            const table=connected?contacts:obstructions
            if(!table[pair]||(connected?area<table[pair].area:area>table[pair].area))table[pair]={area,i}
          }
          check('torso','belt',true)
          for(const side of ['right','left']){
            check('belt',side+'Thigh',true)
            check('torso',side+'Sleeve',true)
            check(side+'Sleeve',side+'Forearm',true)
            check(side+'Boot',side+'Thigh',true)
            if(side==='left' && pose.action==='shield')continue
            const hand=[side+'Grip',side+'Fist',side+'Open',...(side==='right'?['punch','reach']:[])].find(key=>parts[key])
            check(side+'Forearm',hand,true)
            if(hand.endsWith('Open') || hand==='reach'){
              check('head',hand,false)
              check(side+'Boot',hand,false)
              check(side+'Thigh',hand,false)
            }
          }
          for(const tool of ['sword','axe','spear','staff','shield']){
            if(!parts[tool])continue
            check('head',tool,false)
            if(tool==='axe'||tool==='spear')check('rightBoot',tool,false)
            if(tool==='staff')check('leftBoot',tool,false)
          }
          if(parts.rightGrip && parts.leftGrip)check('rightGrip','leftGrip',false)
          if(parts.sword && parts.rightFist){
            // Only the active pickup and release can touch the pommel.
            const clip=action==='sequence'?sequenceClip(phase):{action,phase}
            const transfer=(clip.action==='sword'||clip.action==='shield') &&
              (clip.phase>0 && clip.phase<.14 || clip.phase>.93 && clip.phase<1)
            if(!transfer){
              check('sword','rightFist',false)
              check('sword','rightForearm',false)
            }
          }
        }
        report[action]={samples,contacts,obstructions}
      }
      vest.dispose()
      checked[(outfit==='vest'?'':outfit+'-')+(gloves?'gloves':'bare')]=report
    }
    return {subpixels:n,unit:'square native pixels',checked}
  })
  let tested=0,bad=0
  for(const [kind,report] of Object.entries(result.checked)){
    for(const [action,{samples,contacts,obstructions}] of Object.entries(report)){
      tested+=samples
      for(const [pair,{area,i}] of Object.entries({...contacts,...obstructions})){
        if(contacts[pair]?area<=0:area>0){
          console.log(kind,action,pair,i,area)
          bad++
        }
      }
    }
  }
  console.log(tested,'samples,',bad,'failures')
  assert.equal(bad,0)
  const file=out+'vest-contacts.json'
  if(process.argv.includes('--write'))writeFileSync(file,JSON.stringify(result,null,2)+'\n')
  else assert.deepEqual(result,JSON.parse(readFileSync(file)))
}finally{
  await browser.close()
}
