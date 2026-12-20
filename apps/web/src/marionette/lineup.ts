// A local development comparison. Never writes a token or a presentation event.
import { Group, type OrthographicCamera } from 'three'
import { headroom, portraitHeight } from '../art/pixels'
import { actorBounds, type BattlefieldScene } from '../battlefield/scene'
import type { Plates } from '../battlefield/plates'
import { elevationY } from '../battlefield3d/terrain3d'
import { profiles } from './proportions'
import { skeleton } from './body'
import { Puppet } from './puppet'
import { PoseGeometry } from './pose-stage'
import { sampleSequence, sequenceSeconds } from './sequence'
import { actions, repeats, sampleBody, type Action } from './solve'

export type StudyOptions = {
  token: number
  action?: Action | 'sequence'
  phase?: number
  east?: boolean
  playing?: boolean
}

export class StudyLineup {
  readonly root = new Group()
  private models = profiles.map(profile=>{
    const puppet = new Puppet(skeleton(profile))
    const batch = new PoseGeometry(true,0)
    const {mesh}=batch
    mesh.name='Marionette study '+profile
    mesh.receiveShadow=true
    this.root.add(mesh)
    return {profile,puppet,batch}
  })
  private state?: StudyOptions
  private dirty=false
  private phase=0

  select(request:StudyOptions) {
    this.state = {...request,action:request.action==='sequence' || request.action && actions.includes(request.action)?request.action:'rest'}
    this.phase=request.phase && Number.isFinite(request.phase)?Math.max(0,Math.min(1,request.phase)):0
    this.dirty=true
  }

  update(board: HTMLElement, scene:BattlefieldScene, camera:OrthographicCamera, pieces:Plates, delta:number) {
    const {state,root}=this
    const box=state && actorBounds.get(board)?.get(state.token)
    const peer=state && pieces.actor(state.token)
    const visible=root.visible
    root.visible=!!box && !!peer
    if(!box || !state || !peer) return {changed:visible,playing:false}
    const {pitch}=scene
    const scale=box.height/portraitHeight
    const base=box.y+(headroom+92)*scale
    const center=box.x+box.width/2
    const slope=Math.sqrt(1-pitch*pitch)
    // Recover the world row once from the source actor. A raised cell
    // under another mannequin must lift that mannequin independently.
    const anchor=scene.placement.positioned.find(marker=>marker.id===state.token)
    const sourceHeight=anchor ? elevationY(scene,anchor.x,anchor.y) : 0
    const depth=(base+(sourceHeight+.035)*slope)/pitch
    const action=state.action??'rest'
    let changed=this.dirty || !visible
    const loop=action!=='sequence' && repeats(action)
    const playing=state.playing===true && (loop||this.phase<1)
    if(playing && !this.dirty) {
      this.phase+=delta/(action==='sequence'?sequenceSeconds:action==='walk'?.9:action==='turn'?5.4:2.7)
      this.phase=loop?this.phase%1:Math.min(1,this.phase)
      this.dirty=true
    }
    camera.updateMatrixWorld()
    const samples=this.models.map(({puppet,batch,profile},i)=>{
      const {mesh}=batch
      const x=center+1.55+i*1.72
      const height=elevationY(scene,x,depth)+.035
      mesh.renderOrder=peer.zIndex
      if(this.dirty) {
        // The studio follows the walker. On a stationary table, move the
        // root instead so the stand and the supporting foot stay planted.
        const pose=action==='sequence' ? sampleSequence(puppet.definition,this.phase)
          : {...sampleBody(puppet.definition,{action,phase:this.phase}),approachOffset:0}
        const offset=pose.approachOffset*(state.east?-1:1)
        batch.begin()
        batch.draw({puppet,pose,x:offset,east:!!state.east},1,'solid',false,this.phase,1)
        batch.finish()
        changed=true
      }
      if(mesh.position.x!==x || mesh.position.z!==depth || mesh.position.y!==height ||
        mesh.scale.x!==scale || !mesh.quaternion.equals(camera.quaternion)) changed=true
      mesh.position.set(x,height,depth)
      mesh.quaternion.copy(camera.quaternion)
      mesh.scale.setScalar(scale)
      mesh.castShadow=pitch<1
      mesh.updateWorldMatrix(true,false)
      const project=(id:string)=>{
        const v=puppet.socket(id).applyMatrix4(mesh.matrixWorld).project(camera)
        return [camera.left+(v.x+1)*(camera.right-camera.left)/2,
          (1-v.y)*(camera.top-camera.bottom)/2-camera.top,v.z]
      }
      return {profile,sole:project('rightSole'),crown:project('crown'),hand:project('rightGrip'),
        height:puppet.definition.height,vertices:mesh.geometry.drawRange.count,shadows:mesh.castShadow}
    })
    this.dirty=false
    return {changed,playing,report:{action,east:!!state.east,phase:this.phase,base,scale,center,pitch,samples}}
  }

  destroy() {
    this.root.removeFromParent()
    for(const {batch} of this.models)batch.destroy()
    this.root.clear()
  }
}
