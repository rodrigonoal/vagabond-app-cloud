import * as THREE from 'three'
import type { StairFlight } from '../battlefield/terrain'

const block = new THREE.Object3D()
block.rotation.order = 'YXZ'
const tint = new THREE.Color()
const stairProgramKey = () => 'terrain-stairs'

export function stairMesh(flights: StairFlight[], pitch: number) {
  const vertical = pitch === 1 ? 1 : Math.sqrt(1 - pitch * pitch)
  const counts = flights.map(flight => Math.min(10, Math.max(4, Math.round((flight.top - flight.bottom) * 9))))
  const capacity = flights.reduce((total, flight, index) => total + (flight.ladder ? counts[index] + 2 : counts[index] * 4), 0)
  const geometry = new THREE.BoxGeometry()
  const normals = geometry.getAttribute('normal')
  const positions = geometry.getAttribute('position')
  const colors = new Float32Array(normals.count * 3)
  for (let index = 0; index < normals.count; index++) {
    const offset = index * 3
    if (normals.getY(index) > .5 && positions.getZ(index) > 0) {
      colors[offset] = 1; colors[offset + 1] = 1; colors[offset + 2] = 1
    } else if (normals.getY(index) > .5) {
      colors[offset] = .57; colors[offset + 1] = .59; colors[offset + 2] = .68
    } else if (positions.getY(index) > 0) {
      colors[offset] = .52; colors[offset + 1] = .47; colors[offset + 2] = .55
    } else {
      colors[offset] = .23; colors[offset + 1] = .21; colors[offset + 2] = .3
    }
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  const material = new THREE.MeshLambertMaterial({
    vertexColors: true, transparent: true, depthTest: false, depthWrite: false, emissive: 0xffffff,
  })
  material.customProgramCacheKey = stairProgramKey
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
      'totalEmissiveRadiance *= diffuseColor.rgb;')
  }
  const mesh = new THREE.InstancedMesh(geometry, material, capacity)
  mesh.name = 'terrain-stairs'
  mesh.renderOrder = -4
  mesh.castShadow = mesh.receiveShadow = true
  mesh.layers.enable(1)
  let slot = 0
  flights.forEach(({x,y,dx,dy,top,bottom,run,width,wood,ladder}, index) => {
    const count = counts[index]
    const height = (top - bottom) / vertical
    const base = bottom / vertical
    const reverse = dy < 0 && pitch < 1 ? (top - bottom) / pitch : 0
    const length = reverse ? Math.min(run, .68) : run
    const depth = (length + reverse) / count
    const step = height / count
    const face = wood ? 0xac6c3e : 0x82859e
    const lip = wood ? 0xffbd71 : 0xe8e6db
    block.rotation.y = Math.atan2(dx,dy)
    const box = (across:number, along:number, lift:number, wide:number, tall:number, deep:number, color:number, gain:number) => {
      block.position.set(x + dx * along + dy * across, base + lift, y + dy * along - dx * across)
      block.scale.set(wide,tall,deep)
      block.updateMatrix()
      mesh.setMatrixAt(slot,block.matrix)
      mesh.setColorAt(slot++,tint.setHex(color).multiplyScalar(gain))
    }
    if (ladder) {
      const rail = Math.hypot(height,run + reverse)
      block.rotation.x = -Math.atan2(run + reverse,height)
      for (const side of [-1,1]) box(side * width / 2,reverse / 2,height / 2,.065,rail + .12,.075,face,1)
      block.rotation.x = 0
    }
    for (let order = 0; order < count; order++) {
      const tread = dy > 0 ? count - 1 - order : order
      const along = length / 2 + reverse - (tread + .5) * depth
      const lift = step * (tread + 1)
      if (ladder) box(0,along,lift - step / 2,width,.05,.065,lip,1)
      else {
        const gain = .5 + .5 * (tread + 1) / count
        const riser = dy === 0 ? lift : step
        const curb = wood ? .075 : .11
        const edging = (side: number) => box(side * (width - curb) / 2, along, lift + .04 - riser / 2,
          curb, riser + .045, depth, face, side < 0 ? 1.3 : .82)
        if (dx) edging(dx)
        box(0,along,lift - riser / 2,width,riser,depth,face,gain)
        const nose = Math.min(.055,depth * .32)
        box(0,along + (depth - nose) / 2,lift - .012,width - curb * 2,.032,nose,lip,gain)
        if (!dx) edging(-1)
        edging(dx ? -dx : 1)
      }
    }
  })
  mesh.count = slot
  mesh.instanceMatrix.needsUpdate = true
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  return mesh
}