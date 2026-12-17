import { memo, useEffect, useRef } from 'react'
import type { GmEncounter } from '@vagabond/domain/gm-table'

// A bounded, independent overlay. Never invalidate the map or any of its sprites for a flake.
export const GmWeather = memo(function GmWeather({weather,columns,rows,pitch}:{
  weather?:GmEncounter['weather']; columns:number; rows:number; pitch:number
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const {snow,fog,sheltered} = weather ?? {}
  useEffect(()=>{
    const canvas=ref.current
    const ctx=canvas?.getContext('2d')
    if(!canvas||!ctx)return
    const scale=Math.min(60,1600/Math.max(columns,rows*pitch))
    const w=canvas.width=Math.ceil(columns*scale)
    const h=canvas.height=Math.ceil(rows*scale*pitch)
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame=0, last=-100
    const vapor=document.createElement('canvas')
    vapor.width=vapor.height=192
    const c=vapor.getContext('2d')!
    const cloud=c.createRadialGradient(96,96,0,96,96,96)
    cloud.addColorStop(0,'rgba(226,237,251,.24)')
    cloud.addColorStop(.58,'rgba(205,224,242,.12)')
    cloud.addColorStop(1,'rgba(175,200,226,0)')
    c.fillStyle=cloud
    c.fillRect(0,0,192,192)
    let seed=21771
    const rng=()=> (seed=(seed*16807)%2147483647)/2147483647
    const dust=Array.from({length:Math.min(1800,Math.max(52,columns*rows*3))},()=>({x:rng(),y:rng(),z:rng()}))
    const draw=(now:number)=>{
      if(!motion.matches)frame=requestAnimationFrame(draw)
      if(now-last<40 && !motion.matches)return
      last=now
      const t=motion.matches?0:now/1000
      ctx.clearRect(0,0,w,h)
      if(fog) {
        ctx.globalAlpha=.62
        ctx.fillStyle='rgba(180,202,222,.09)'
        ctx.fillRect(0,0,w,h)
        for(let i=0;i<34;i++){
          const {x,y,z}=dust[i]
          const width=w*(.32+.66*z)
          const height=h*(.18+.34*z)
          const left=((x+t*(.004+.005*z))%1)*w-width*.5
          const top=(y+.05*Math.sin(t*.16+i))*h-height*.5
          ctx.drawImage(vapor,left,top,width,height)
          ctx.drawImage(vapor,left+(left<0?w:-w),top,width,height)
        }
      }
      ctx.globalAlpha=1
      if(snow){
        ctx.save()
        if(sheltered?.length) {
          ctx.beginPath()
          ctx.rect(0,0,w,h)
          for(const cell of sheltered)ctx.rect(cell.x*scale,cell.y*scale*pitch,scale,scale*pitch)
          ctx.clip('evenodd')
        }
        ctx.fillStyle='#f8fdff'
        for(const p of dust){
          const speed=(.28+p.z*.62)*scale
          const x=(p.x*w+speed*.27*t+Math.sin(t*1.35+p.y*17)*speed*.18+w)%w
          const y=(p.y*h+t*speed)%h
          ctx.globalAlpha=.38+p.z*.54
          ctx.beginPath()
          ctx.arc(x,y,.5+p.z*p.z*1.65,0,2*Math.PI)
          ctx.fill()
        }
        ctx.restore()
      }
    }
    const start=()=>{cancelAnimationFrame(frame);last=-100;draw(performance.now())}
    start()
    motion.addEventListener('change',start)
    return ()=>{cancelAnimationFrame(frame);motion.removeEventListener('change',start)}
  },[snow,fog,sheltered,columns,rows,pitch])
  return snow||fog ? <canvas ref={ref} className="gm-weather" data-snow={snow||undefined} data-fog={fog||undefined}
    style={{position:'absolute',inset:0,width:'100%',height:'100%',zIndex:9000,pointerEvents:'none',maskImage: fog ? 'linear-gradient(transparent,black 7%,black 93%,transparent), linear-gradient(90deg,transparent,black 5%,black 95%,transparent)' : undefined,maskComposite:'intersect'}} aria-hidden="true"/> : null
})
