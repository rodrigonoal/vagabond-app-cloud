import type { travelFrames } from '../sheet/gm-travel'
export type Trip = {id:number; samples:ReturnType<typeof travelFrames>['samples']; animation:Animation}

export function sampleRoute(samples:Trip['samples'], progress:number) {
  const end=samples.at(-1)!
  let i=1
  while(i<samples.length-1 && samples[i].offset<progress)i++
  const from=samples[i-1],to=samples[i]??end
  const p=Math.max(0,Math.min(1,(progress-from.offset)/Math.max(1e-8,to.offset-from.offset)))
  const mix=(a:number,b:number)=>a+(b-a)*p
  return {
    x:mix(from.x,to.x),y:mix(from.y,to.y),depth:mix(from.depth,to.depth)-end.depth,
    lip:mix(from.lip,to.lip)-end.lip,row:mix(from.row,to.row),direction:Math.sign(to.x-from.x),progress,
  }
}
export type Motion=ReturnType<typeof sampleRoute>

// Consume only paths accepted by useTravel. Restores, arbitrary relocation,
// drag previews and teleportation have no playback record.
export class Movement {
  private active=new Map<number,Trip>()
  add(trip:Trip) { this.active.set(trip.id,trip) }

  sample() {
    const offsets=new Map<number,Motion>()
    for(const [id,trip] of this.active){
      const progress=trip.animation.effect?.getComputedTiming().progress
      if(progress==null||progress>=1||trip.animation.playState==='idle'){
        this.active.delete(id)
        offsets.set(id,sampleRoute(trip.samples,1))
      }else offsets.set(id,sampleRoute(trip.samples,progress))
    }
    return offsets
  }
  get trips(){return [...this.active.values()]}
  get moving(){return this.active.size>0}
}
