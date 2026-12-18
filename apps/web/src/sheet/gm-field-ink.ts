import type { GmPoint } from '@vagabond/domain/gm-grid'
import type { Ground } from './GmRelief'

// Reconstruct a continuous density from the disclosed footprint. A compact kernel
// keeps holes at walls and follows each terrace independently of the grid view.
export function fieldInk(cells:readonly GmPoint[],ground:Pick<Ground,'shift'|'pitch'>,lift=0) {
  const pitch=ground.pitch
  const points=cells.map(p=>({x:p.x+.5,y:(p.y+.5-ground.shift(p))*pitch}))
  const left=Math.min(...points.map(p=>p.x))-1.3
  const top=Math.min(...points.map(p=>p.y))-1.3*pitch-lift
  const width=Math.max(...points.map(p=>p.x))-left+1.3
  const height=Math.max(...points.map(p=>p.y))-top+1.3*pitch
  const scale=Math.min(24,900/Math.max(width,height))
  const mask=document.createElement('canvas')
  const w=mask.width=Math.ceil(width*scale)
  const h=mask.height=Math.ceil(height*scale)
  const ctx=mask.getContext('2d')!
  const image=ctx.createImageData(w,h)
  const density=new Float32Array(w*h)
  const r=scale*1.28
  for (const point of points) {
    const x=(point.x-left)*scale, y=(point.y-top)*scale
    for(let j=Math.max(0,Math.floor(y-r*pitch-lift*scale));j<Math.min(h,y+r*pitch);j++){
      const v=Math.max(0,j-y,y-j-lift*scale)/(r*pitch)
      for(let i=Math.max(0,Math.floor(x-r));i<Math.min(w,x+r);i++){
        const d=1-((i-x)/r)**2-v*v
        if(d>0)density[j*w+i]+=d*d*d
      }
    }
  }
  for(let i=0;i<density.length;i++) {
    const amount=Math.max(0,Math.min(1,(density[i]-.16)*1.48))
    image.data[i*4+3]=255*amount*amount*(3-2*amount)
  }
  ctx.putImageData(image,0,0)
  return {mask,left,top,width,height}
}
