
import {Assets, Texture, Rectangle, Sprite, ParticleContainer, Particle} from 'pixi.js'
import {gmAreaCoverage} from '@vagabond/domain/gm-area-geometry'
import existingAtlas from '../../../apps/web/src/assets/combat-vfx.png'

const timings={
  fire:{row:0,end:810,beats:[75,155,255,410,590],tint:[1,.48,.20],spark:0xff9a55},
  shock:{row:1,end:660,beats:[66,112,185,267,395],tint:[.43,.67,1],spark:0xb6d8ff},
  slash:{row:4,end:460,beats:[46,93,135,205,296],tint:[.86,.68,.5],spark:0xffdca9},
}

export async function makeEffects(layer, project, board, cell, light) {
  const atlas=await Assets.load(existingAtlas)
  atlas.source.scaleMode='nearest'
  const frames=Object.fromEntries(Object.entries(timings).map(([name,value])=>[
    name,Array.from({length:6},(_,i)=>new Texture({source:atlas.source,frame:new Rectangle(i*96,value.row*96,96,96)})),
  ]))
  const particles=new ParticleContainer({dynamicProperties:{position:true,color:true,rotation:false,vertex:false}})
  particles.blendMode='add'
  particles.visible=false
  layer.addChild(particles)
  const casts=[]
  let ambient
  function show(name, origin, area, start) {
    particles.removeParticles(0,particles.particleChildren.length)
    const info=timings[name]
    const center=project(origin.x,origin.y)
    const shape=gmAreaCoverage({tool:'sphere',origin,steps:0,widthSteps:0,heightSteps:0,sizeFeet:10})
    const points=area?Array.from({length:board.grid.columns*board.grid.rows},(_,i)=>({
      x:i%board.grid.columns,y:Math.floor(i/board.grid.columns),
    })).filter(shape):[origin]
    for(const [i,p] of points.entries()){
      const point=project(p.x,p.y)
      const sprite=new Sprite(frames[name][0])
      sprite.anchor.set(.5,.8)
      sprite.position.set(point[0],point[1]+cell*.20)
      const distance=Math.hypot(p.x-origin.x,p.y-origin.y)
      const size=area?(distance===0?1.58:.48+(i%4)*.11):2.14
      sprite.scale.set(cell*size/96)
      if(area&&i%2)sprite.scale.x*=-1
      sprite.visible=false
      layer.addChild(sprite)
      casts.push({name,sprite,opacity:area&&distance>0?.65:1,start:start+(area ? distance*.085+i%3*.021:0)})
    }
    const sparks=Array.from({length:area?40:23},(_,i)=>{
      const particle=new Particle({texture:Texture.WHITE,tint:info.spark,scaleX:.8+((i*3)%5)*.37,
        scaleY:.65+((i*7)%7)*.4,anchorX:.5,anchorY:.5})
      particles.addParticle(particle)
      return {particle,angle:i*2.399963,reach:35+(i%9)*9}
    })
    ambient={start,info,center,sparks,name,area}
    particles.visible=true
    const empty=points.filter(p=>!board.tokens.some(t=>t.sprite&&p.x>=t.x&&p.x<t.x+(t.width??1)&&p.y>=t.y&&p.y<t.y+(t.height??1))).length
    return {total:points.length,empty}
  }
  function tick(now) {
    let i=casts.length
    while(i--){
      const {name,sprite,start,opacity}=casts[i]
      const age=(now-start)*1000,info=timings[name]
      if(age>=info.end){sprite.destroy();casts.splice(i,1);continue}
      sprite.visible=age>=0
      if(age<0)continue
      const step=info.beats.findIndex(t=>t>age)
      sprite.texture=frames[name][step<0?5:step]
      sprite.alpha=opacity*Math.min(1,Math.max(0,(info.end-age)/130))
    }
    let lit=false
    if(ambient) {
      const t=now-ambient.start
      if(t>=1.12) {
        particles.removeParticles(0,particles.particleChildren.length)
        particles.visible=false
        ambient=null
      } else {
        const {center,info,sparks,name,area}=ambient
        const progress=Math.max(0,t/1.12)
        for(const {particle,angle,reach} of sparks){
          particle.x=center[0]+Math.cos(angle)*progress*reach
          particle.y=center[1]+Math.sin(angle)*progress*reach*.58-Math.sin(progress*Math.PI)*reach*.5
          particle.alpha=Math.max(0,(1-progress)**1.5)
        }
        const intensity=name==='slash'?.16:.37
        light.place(center[0],center[1],(area?3.9:2.9)*cell,intensity*Math.max(0,1-t*1.6),now,info.tint)
        lit=true
      }
    }
    if(!lit)light.mesh.visible=false
    return casts.length>0 || ambient!==null
  }
  return {show,tick}
}
