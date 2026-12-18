import * as THREE from 'three'
import { artKey } from './art-key'
import boardAtlas from './generated/board-portraits.png'
import boardGlow from './generated/board-glow.png'
import boardIndex from './generated/board-atlas.json'
import courseAtlas from './generated/course-portraits.png'
import courseGlow from './generated/course-glow.png'
import courseIndex from './generated/course-atlas.json'

let atlases, atlasIndex
const cache = new Map()
const shadowMaterial = new THREE.MeshBasicMaterial({
  transparent: true, opacity: .31, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
})
const shadowCanvas = document.createElement('canvas')
shadowCanvas.width = shadowCanvas.height = 64
const shadowInk = shadowCanvas.getContext('2d')
const fade = shadowInk.createRadialGradient(32,32,1,32,32,31)
fade.addColorStop(0, '#151420')
fade.addColorStop(.5,'#151420bb')
fade.addColorStop(1,'#15142000')
shadowInk.fillStyle = fade
shadowInk.fillRect(0,0,64,64)
shadowMaterial.map = new THREE.CanvasTexture(shadowCanvas)


async function decodeAtlas(url) {
  const img = new Image()
  img.src = url
  await img.decode()
  const texture = new THREE.Texture(img)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.magFilter = texture.minFilter = THREE.NearestFilter
  texture.generateMipmaps = false
  texture.needsUpdate = true
  return texture
}

export function prepareArt(course=false) {
  if(atlases) return atlases
  atlasIndex=course?courseIndex:boardIndex
  atlases=Promise.all([decodeAtlas(course?courseAtlas:boardAtlas), decodeAtlas(course?courseGlow:boardGlow)]).then(([texture, glow]) => {
    const canvas = document.createElement('canvas')
    canvas.width = atlasIndex.width
    canvas.height = atlasIndex.height
    const context = canvas.getContext('2d', {willReadFrequently:true})
    context.drawImage(texture.image,0,0)
    return { texture, glow, pixelData:context.getImageData(0,0,canvas.width,canvas.height).data }
  })
  return atlases
}

async function makeArt(actor, key) {
  const {texture,glow,pixelData}=await prepareArt()
  const frame=atlasIndex.entries[key]
  if(!frame) throw Error('Actor pose is absent from the baked atlas: ' + key)
  const {x,y,w,h,bounds,grounded,emitter,weapon}=frame
  const inkWidth=bounds.right-bounds.left
  const ratio=grounded ? 1.06/96 : (actor.profile==='ogre'||actor.profile==='alligator-crocodile' ? 1.65 : .95)/inkWidth
  const anchor=grounded ? 116 : actor.depth ? (bounds.top+bounds.bottom)/2 : bounds.bottom
  const left=grounded ? w/2 : (bounds.left+bounds.right)/2
  const geometry=new THREE.PlaneGeometry(w*ratio,h*ratio)
  geometry.translate(0,(anchor-h/2)*ratio,0)
  const uv=geometry.attributes.uv
  for(let i=0;i<uv.count;i++){
    uv.setXY(i,(x+.25+uv.getX(i)*(w-.5))/atlasIndex.width,
      1-(y+.25+(1-uv.getY(i))*(h-.5))/atlasIndex.height)
  }
  const attach=point=>point && new THREE.Vector3((point[0]-left)*ratio,(anchor-point[1])*ratio,.035)
  return {texture,geometry,pixelData,weaponMask:frame.glow?glow:undefined,emitter:attach(emitter),weapon:attach(weapon)}
}

function facingArt(actor,east) {
  const key=artKey(actor,east)
  if(!cache.has(key)) cache.set(key,makeArt(actor,key))
  return cache.get(key)
}
export async function makeActor(scene, actor, terrain) {
  const art = await Promise.all([facingArt(actor,false),facingArt(actor,true)])
  const root = new THREE.Group()
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.05*(actor.width??1),.83*(actor.height??1)),shadowMaterial)
  shadow.rotation.x=-Math.PI/2
  scene.add(root,shadow)
  const mesh = new THREE.Mesh(art[0].geometry, new THREE.MeshStandardMaterial({
    map:art[0].texture, emissive:'#ffffff', emissiveMap:art[0].weaponMask??art[0].texture,
    emissiveIntensity:art[0].weaponMask?.75:.22, roughness:1, alphaTest:.45, side:THREE.DoubleSide,
  }))
  const proxy = new THREE.Mesh(new THREE.CapsuleGeometry((actor.width??1)*.19,actor.profile==='ogre'?.88:.47,2,6),
    new THREE.MeshBasicMaterial({ colorWrite:false, depthWrite:false }))
  proxy.position.y = actor.profile==='ogre'?.68:.43
  proxy.castShadow=true
  root.add(mesh,proxy)
  const center={x:actor.x+((actor.width??1)-1)/2,y:actor.y+((actor.height??1)-1)/2}
  mesh.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
      // Preserve approved pigment ramps under localized illumination.
      outgoingLight = mix(diffuseColor.rgb * 0.67, min(outgoingLight, diffuseColor.rgb * 1.18 + 0.085), 0.50);
      #include <opaque_fragment>
    `)
  }
  const view={ ...actor, root, mesh, shadow, art, east:false }
  mesh.userData.actor=view
  poseActor(view,terrain,center.x,center.y,0,!!actor.east)
  return view
}

export function poseActor(actor, terrain, x, z, time, facing = actor.east, footHeight = terrain.heightAt(x,z)) {
  const floor = footHeight
  const wet = terrain.waterAt(x,z)
  const base = actor.flight ? Math.max(floor,0)+actor.flight+Math.sin(time*4+actor.id)*.1 :
    actor.depth && wet ? terrain.waterY - actor.depth : floor
  actor.root.position.set(x,base+.009,z)
  actor.shadow.position.set(x,Math.max(floor,wet ? terrain.waterY : floor)+.024,z)
  actor.shadow.visible = !actor.depth
  if (facing!==actor.east) {
    actor.east=facing
    const next=actor.art[Number(facing)]
    actor.mesh.geometry=next.geometry
    actor.mesh.material.map=next.texture
    actor.mesh.material.emissiveMap=next.weaponMask??next.texture
  }
  if (actor.imbue) actor.mesh.material.emissiveIntensity=.85+.35*Math.sin(time*5)
}

export function visibleInk(hit) {
  if (!hit.uv || !hit.object.userData.actor) return false
  const actor = hit.object.userData.actor
  const ink = actor.art[Number(actor.east)]
  const x = THREE.MathUtils.clamp(Math.floor(hit.uv.x*atlasIndex.width),0,atlasIndex.width-1)
  const y = THREE.MathUtils.clamp(Math.floor((1-hit.uv.y)*atlasIndex.height),0,atlasIndex.height-1)
  return ink.pixelData[(y*atlasIndex.width+x)*4+3]>114
}
