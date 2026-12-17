import type { SpatialEffect } from '@vagabond/domain/gm-combat-effect'
import type { wavePlan } from './gm-wave'
import type { Ground } from './GmRelief'

const tau=Math.PI*2
const rand=(i:number)=>Math.sin(i*12.98+26)*.5+.5

// The same branch survives several frames. Re-striking it changes only the
// small forks, keeping a single ignition readable even at reduced cadence.
export function discharge(field:SpatialEffect,layout:ReturnType<typeof wavePlan>,ground:Ground,q:number) {
  const {left,top,ox,oy}=layout
  const fan=field.shape==='cone', ring=field.shape==='aura'
  const pitch=ground.pitch
  const x0=(ox-left)*q,y0=(oy-top)*q
  const vectors=field.cells.map(cell=>{
    const dx=cell.x-field.origin.x,dy=cell.y-field.origin.y
    return {dx,dy,r:Math.hypot(dx,dy),lift:(ground.shift(field.origin)-ground.shift(cell))*pitch}
  })
  const axis=Math.atan2(layout.angle===0?0:Math.sin(layout.angle)/pitch,Math.cos(layout.angle))
  const radius=Math.max(...vectors.map(v=>v.r))+.52
  const count=fan?7:Math.min(23,Math.max(11,Math.floor(radius*4)))
  const rays=Array.from({length:count},(_,i)=>{
    const a=fan ? axis+(.94*(i/(count-1)-.5)) : tau*(i+rand(i)*.45)/count
    const dx=Math.cos(a),dy=Math.sin(a)
    let reach=.46,lift=0
    for(const v of vectors){
      const d=v.dx*dx+v.dy*dy
      if(d+.48>reach && Math.abs(v.dy*dx-v.dx*dy)<.72) {reach=d+.48;lift=v.lift}
    }
    return {a,reach:reach*q,lift:lift*q}
  })
  return (ctx:CanvasRenderingContext2D,now:number)=>{
    const t=now/720
    if(t>1)return
    const phase=Math.floor(now/95)
    const power=(t>.52?Math.pow(1-t,2)*4:1)*(.78+.22*rand(phase))
    const growth=1-Math.pow(1-Math.min(1,t*2.7),3)
    const distance=radius*q*growth
    ctx.save()
    ctx.translate(x0,y0)
    ctx.scale(1,pitch)
    ctx.lineJoin='round'
    ctx.lineCap='round'
    ctx.globalCompositeOperation='lighter'
    const stroke=(path:Path2D,strength:number,thin=false)=>{
      for(const [color,width,opacity] of [['#3752da',.165,.34],['#639fff',.084,.72],['#f5faff',.035,.99]] as const){
        ctx.strokeStyle=color
        ctx.globalAlpha=Math.min(1,strength*opacity)
        ctx.lineWidth=Math.max(.85,q*width*(thin?.54:1))
        ctx.stroke(path)
      }
    }
    if(!ring){
      const r=Math.max(.36*q,distance)
      const glow=ctx.createRadialGradient(0,0,0,0,0,r)
      glow.addColorStop(0,'#e1faff')
      glow.addColorStop(.21,'#65afff9b')
      glow.addColorStop(.62,'#4445e250')
      glow.addColorStop(1,'#174ece00')
      ctx.globalAlpha=power
      ctx.fillStyle=glow
      ctx.fillRect(-r,-r,r*2,r*2)
    }
    for(const [i,{a,reach,lift}] of rays.entries()){
      const d=growth*reach
      const start=ring?.73:fan?.04:.08
      const ray=new Path2D()
      const forks=new Path2D()
      const parts=Math.max(5,Math.min(25,Math.round(d/q*5)))
      let x=Math.cos(a)*start*d,y=Math.sin(a)*start*d
      ray.moveTo(x,y)
      for(let j=1;j<=parts;j++) {
        const f=start+(1-start)*j/parts
        const n=i*263+j*31
        const turn=a+(rand(n)-.5)*.8/Math.max(1,f*reach/q)+(rand(n+phase)-.5)*.19
        x=Math.cos(turn)*d*f
        y=Math.sin(turn)*d*f+lift*f/pitch
        ray.lineTo(x,y)
        if(j%4===2 && j<parts-1){
          const branch=turn+(j%3===0?1:-1)*(.5+rand(n+phase))
          const length=q*(.3+rand(n+5)*.44)
          forks.moveTo(x,y)
          forks.lineTo(x+Math.cos(branch)*length*.55,y+Math.sin(branch)*length*.55)
          forks.lineTo(x+Math.cos(branch+.48)*length,y+Math.sin(branch+.48)*length)
        }
      }
      if(t<.69 && (phase<3 || rand(i+phase)>.26))stroke(ray,power)
      if(t>.12 && (!fan || i<count-1)){
        const end=(rays[i+1]??rays[0])
        const nextAngle=end.a+(i===count-1?tau:0)
        for(let j=1;j<=6;j++){
          const f=j/6,b=a+(nextAngle-a)*f
          const length=growth*(reach+(end.reach-reach)*f)*(1-.13*rand(phase+i+j))
          ray.lineTo(Math.cos(b)*length,Math.sin(b)*length+(lift+(end.lift-lift)*f)/pitch)
        }
        if((i+phase)%3!==1)stroke(ray,power*.46,true)
      }
      if(t>.28){
        const sparks=new Path2D()
        for(let k=0;k<4;k++){
          const b=a+(rand(i+k*35)-.5)*1.7
          const r=q*(t-.28)*(.45+rand(i*13+k))
          const sx=x+r*Math.cos(b),sy=y+r*Math.sin(b)+r*t*.38
          sparks.moveTo(sx,sy)
          sparks.lineTo(sx+q*.067*Math.cos(b),sy+q*.067*Math.sin(b))
        }
        stroke(sparks,(1-t)*1.25,true)
      }
      stroke(forks,power*.8,true)
    }
    ctx.restore()
  }
}
