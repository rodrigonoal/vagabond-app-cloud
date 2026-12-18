
import * as THREE from 'three'
import atlas from '../../../apps/web/src/assets/impacts.png'

const styled={
  fire:{color:'#ff9c52',row:3,life:.9,range:4.2},
  shock:{color:'#b8d7ff',row:5,life:.68,range:4.8},
}
export async function makeEffects(scene,terrain) {
  const img=new Image()
  img.src=atlas
  await img.decode()
  const arts={}
  for(const [name,{row}] of Object.entries(styled)) {
    const tile=document.createElement('canvas')
    tile.width=img.width
    tile.height=img.height/9
    tile.getContext('2d').drawImage(img,0,row*tile.height,img.width,tile.height,0,0,img.width,tile.height)
    const tex=new THREE.CanvasTexture(tile)
    tex.colorSpace=THREE.SRGBColorSpace
    tex.magFilter=tex.minFilter=THREE.NearestFilter
    arts[name]=tex
  }
  const coverGeometry=new THREE.PlaneGeometry(.91,.91).rotateX(-Math.PI/2)
  const coverMaterial=new THREE.MeshBasicMaterial({color:'#ed995a',opacity:.25,transparent:true,depthWrite:false})
  function drawArea(group,cells) {
    for(const {x,y} of cells) {
      const tile=new THREE.Mesh(coverGeometry,coverMaterial)
      const floor=terrain.heightAt(x,y)
      tile.position.set(x,Math.max(floor,terrain.waterAt(x,y)?terrain.waterY:floor)+.027,y)
      group.add(tile)
    }
  }
  const lamp=new THREE.PointLight('#ff9c52',0,4)
  scene.add(lamp)
  const material=new THREE.SpriteMaterial({depthWrite:false,toneMapped:false})
  const flare=new THREE.Sprite(material)
  const dustGeometry=new THREE.BufferGeometry()
  const count=38
  const positions=new Float32Array(count*3)
  dustGeometry.setAttribute('position',new THREE.BufferAttribute(positions,3))
  const dustMaterial=new THREE.PointsMaterial({color:'#ffd47e',size:.04,transparent:true,depthWrite:false})
  const dust=new THREE.Points(dustGeometry,dustMaterial)
  dust.frustumCulled=false
  const arcMaterial=new THREE.LineBasicMaterial({color:'#d2e8ff',transparent:true,depthWrite:false})
  const arcGeometry=new THREE.BufferGeometry()
  const arc=new THREE.Line(arcGeometry,arcMaterial)
  scene.add(flare,dust,arc)
  flare.visible=dust.visible=arc.visible=false
  let active
  function cast(type,origin,now) {
    const style=styled[type]
    const x=origin.x,z=origin.y
    const base=terrain.waterAt(x,z)?terrain.waterY:terrain.heightAt(x,z)
    active={type,now,x,z,base,style}
    flare.visible=dust.visible=true
    arc.visible=type==='shock'
    material.map=arts[type]
    material.needsUpdate=true
    lamp.color.set(style.color)
    lamp.distance=style.range
    lamp.position.set(x,base+.83,z)
    dustMaterial.color.set(style.color)
    if(type==='shock') {
      arcGeometry.setFromPoints(Array.from({length:11},(_,i)=>new THREE.Vector3(
        x+(i%2?.13:-.11)*Math.sin(i*.94),base+.07+i*.245,z+.11*Math.cos(i*1.9),
      )))
      arcGeometry.computeBoundingSphere()
    }
  }
  function update(now) {
    if(!active) return false
    const {type,now:start,x,z,base,style}=active
    const progress=Math.max(0,(now-start)/style.life)
    if(progress>=1) {
      flare.visible=dust.visible=arc.visible=false
      lamp.intensity=0
      active=undefined
      return false
    }
    const fade=(1-progress)**1.5
    flare.position.set(x,base+.42+progress*.27,z)
    flare.scale.setScalar(type==='fire'?.76+1.85*Math.sqrt(progress):1.55)
    material.opacity=fade
    lamp.intensity=36*fade
    dustMaterial.opacity=fade*.9
    arcMaterial.opacity=Math.max(0,fade*(.75+.25*Math.cos(progress*50)))
    for(let i=0;i<count;i++) {
      const angle=i*2.399963
      const radius=progress*(.46+(i%8)*.16)
      const px=x+Math.sin(angle)*radius,pz=z+Math.cos(angle)*radius
      const ground=Math.max(terrain.heightAt(px,pz),terrain.waterAt(px,pz)?terrain.waterY:-10)
      positions.set([px,Math.max(base,ground)+.08+Math.sin(progress*Math.PI)*(.25+(i%5)*.11),pz],i*3)
    }
    dustGeometry.attributes.position.needsUpdate=true
    return true
  }
  return {cast,update,drawArea}
}
