// A local development comparison. Never writes a token or a presentation event.
import { Group, type OrthographicCamera } from 'three'
import { headroom, portraitHeight } from '../art/pixels'
import { actorBounds, type BattlefieldScene } from '../battlefield/scene'
import type { Composition3D } from '../battlefield3d/composition3d'
import { elevationY } from '../battlefield3d/terrain3d'
import { profiles } from './proportions'
import { cast, lookup, type Entry } from './study-library'
import { skeleton } from './body'
import { Puppet } from './puppet'
import { HumanVest, supportsVest, vestReference, isCostume, type Costume } from './human-vest'
import { PoseGeometry } from './pose-stage'
import { sampleSequence, sequenceSeconds } from './sequence'
import { actions, repeats, sampleBody, type Action } from './solve'

export type StudyOptions = {
  token: number
  action?: Action | 'sequence'
  phase?: number
  east?: boolean
  playing?: boolean
  cast?: boolean
  vest?: boolean
  outfit?: string
}

export class StudyLineup {
  readonly root = new Group()
  private models: (Entry & {puppet:Puppet; batch:PoseGeometry; skin?:HumanVest})[]=[]
  private populate(names:readonly string[],outfit:Costume) {
    const chosen=names.map(lookup)
    for(const {batch,skin} of this.models){batch.destroy();skin?.dispose()}
    this.root.clear()
    this.models=chosen.map(entry=>{
      const puppet=new Puppet(skeleton(entry.profile,entry.graph,entry.fit?.proportions))
      const batch=new PoseGeometry(true,0)
      batch.mesh.name='Marionette study '+entry.name
      batch.mesh.receiveShadow=true
      const skin=entry.name==='human/masculine'?new HumanVest({...vestReference,outfit},true):undefined
      if(skin){
        skin.batch.mesh.receiveShadow=true
        puppet.pose.add(batch.mesh,skin.batch.mesh)
        this.root.add(puppet.world)
      }else this.root.add(batch.mesh)
      return {...entry,puppet,batch,skin}
    })
  }
  private state?: StudyOptions
  private dirty=false
  private phase=0

  select(request:StudyOptions) {
    const vest=!!request.vest && (request.action==='sequence'||supportsVest(request.action??'rest'))
    const outfit=vest && isCostume(request.outfit)?request.outfit:'vest'
    if(!this.state || this.state.outfit!==outfit || !!this.state.cast!==!!request.cast || !!this.state.vest!==vest){
      this.populate(vest?['human/masculine']:request.cast?cast:profiles,outfit)
    }
    this.state = {...request,vest,outfit,action:request.action==='sequence' || request.action && actions.includes(request.action)?request.action:'rest'}
    this.phase=request.phase && Number.isFinite(request.phase)?Math.max(0,Math.min(1,request.phase)):0
    this.dirty=true
  }

  update(board: HTMLElement, scene:BattlefieldScene, camera:OrthographicCamera, composition:Composition3D, delta:number) {
    const {state,root}=this
    const box=state && actorBounds.get(board)?.get(state.token)
    const peer=state && composition.pieces.actor(state.token)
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
    const samples=this.models.map(({puppet,batch,name,profile,graph,fit,skin},i)=>{
      const mesh=skin?.batch.mesh??batch.mesh
      const model=skin?puppet.world:mesh
      // Match the source actor's cell registration under the tactical overlay.
      const x=center+(skin?2:1.55)+i*(state.cast?1.95:1.72)
      const height=elevationY(scene,x,depth)+.035
      mesh.renderOrder=peer.zIndex
      if(skin){
        batch.mesh.renderOrder=peer.zIndex-.01
        const source=composition.actorMaterial(state.token)
        if(source)skin.batch.lightFrom(source)
      }
      if(this.dirty) {
        // The studio follows the walker. On a stationary table, move the
        // root instead so the stand and the supporting foot stay planted.
        const pose=action==='sequence' ? sampleSequence(puppet.definition,this.phase,fit)
          : {...sampleBody(puppet.definition,{action,phase:this.phase,targets:fit?.targets,armAction:fit?.armAction,grips:fit?.grips,shieldDrop:fit?.shieldDrop}),approachOffset:0}
        const offset=pose.approachOffset*(state.east?-1:1)
        if(skin){
          puppet.pose.position.x=offset
          puppet.update(pose.points,!!state.east)
          batch.begin()
          if(pose.stand)batch.rack(pose.stand,pose.points.ground.y,1)
          batch.finish()
          skin.update(pose)
        }else{
          batch.begin()
          batch.draw({puppet,pose,x:offset,east:!!state.east},1,'solid',false,this.phase,1)
          batch.finish()
        }
        changed=true
      }
      if(model.position.x!==x || model.position.z!==depth || model.position.y!==height ||
        model.scale.x!==scale || !model.quaternion.equals(camera.quaternion)) changed=true
      model.position.set(x,height,depth)
      model.quaternion.copy(camera.quaternion)
      model.scale.setScalar(scale)
      mesh.castShadow=pitch<1
      model.updateWorldMatrix(true,!!skin)
      const project=(id:string)=>{
        const v=puppet.socket(id)
        if(!skin)v.applyMatrix4(mesh.matrixWorld)
        v.project(camera)
        return [camera.left+(v.x+1)*(camera.right-camera.left)/2,
          (1-v.y)*(camera.top-camera.bottom)/2-camera.top,v.z]
      }
      const support=graph==='centaur'?['forerightHoof','foreleftHoof','hindrightHoof','hindleftHoof']:['rightSole','leftSole']
      const contacts=support.map(project)
      return {name,profile,graph,contacts,sole:contacts[0],crown:project('crown'),hand:project('rightGrip'),
        height:puppet.definition.height,vertices:mesh.geometry.drawRange.count,shadows:mesh.castShadow}
    })
    this.dirty=false
    return {changed,playing,report:{action,outfit:state.outfit,vest:!!state.vest,cast:!!state.cast,east:!!state.east,phase:this.phase,base,scale,center,pitch,samples}}
  }

  destroy() {
    this.root.removeFromParent()
    for(const {batch,skin} of this.models){batch.destroy();skin?.dispose()}
    this.root.clear()
  }
}
