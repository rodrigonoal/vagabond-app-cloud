import { Group, Object3D, Vector3 } from 'three'
import type { Points, Skeleton } from './body'

const forward = new Vector3(1,0,0)

// The board owns the world transform. A reflected pose keeps the same names
// for the actor's hands. Attachment coordinates use the unrounded hierarchy.
export class Puppet {
  readonly world = new Group()
  readonly pose = new Group()
  readonly bones = new Map<string,Object3D>()
  private rig: Skeleton
  private rotations = new Map<string,number>()

  constructor(rig: Skeleton) {
    this.rig = rig
    this.world.add(this.pose)
    for (const [id,joint] of Object.entries(rig.joints)) {
      const node = new Object3D()
      node.name = id
      const parent = joint.parent ? this.bones.get(joint.parent)! : this.pose
      parent.add(node)
      this.bones.set(id,node)
    }
    for (const name of ['bowShelf','bowString','arrowTail','arrowTip','bowUpper','bowLower','staffFoot']) {
      const node = new Object3D()
      node.name = name
      this.bones.get(name==='staffFoot'?'leftGrip':'rightGrip')!.add(node)
      this.bones.set(name,node)
    }
    for (const side of ['right','left']) {
      const grip = this.bones.get(side+'Grip')!
      for (const tag of ['Base','Tip']) {
        const node = new Object3D()
        node.name = side+tag
        grip.add(node)
        this.bones.set(node.name,node)
      }
    }
  }

  update(points: Points, east: boolean) {
    this.pose.scale.x = east ? -1 : 1
    for (const [id,node] of this.bones) {
      const parent = node.parent!.name
      const parentAngle = this.rotations.get(parent) ?? 0
      const position = points[id]
      const delta = node.position.copy(position)
      if (parent) delta.sub(points[parent])
      const angle = id.endsWith('Grip')
        ? Math.atan2(points[id.replace('Grip','Tip')].y-position.y,points[id.replace('Grip','Tip')].x-position.x)
        : Math.atan2(delta.y,delta.x)
      this.rotations.set(id,angle)
      const c = Math.cos(parentAngle), s = Math.sin(parentAngle)
      delta.set(c*delta.x+s*delta.y,c*delta.y-s*delta.x,delta.z)
      node.rotation.z = angle-parentAngle
    }
    this.world.updateWorldMatrix(true,true)
  }

  socket(name: string, offset = 0, target = new Vector3()) {
    const node = this.bones.get(name)
    if (!node) throw new RangeError('Unknown attachment ' + name)
    return target.copy(forward).multiplyScalar(offset).applyMatrix4(node.matrixWorld)
  }

  get definition() { return this.rig }
}
