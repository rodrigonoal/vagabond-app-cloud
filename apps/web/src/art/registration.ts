import type {Origin} from '@vagabond/domain/appearance'
import {bodies, heads} from './fitting'

// Landmarks on the fitted 96px plate, before attachment to an outfit.
// The nose landmark is its lower edge. Eye and ear landmarks live in fitting.ts.
type Face = [
  left:number, crown:number, right:number, chin:number, noseX:number,noseY:number,
  mouthX:number,mouthY:number, cheekX:number,cheekY:number, neckX:number,neckY:number,
  jawWidth:number
]
type Torso = [
 neckX:number,neckY:number,nearX:number,nearY:number,farX:number,farY:number,
 shoulderY:number
]
type Eight<T>=[T,T,T,T,T,T,T,T]
export const faces:Partial<Record<Origin,Eight<Face>>>={
  'dwarf': [
    [30, 30, 57, 58, 38, 53, 39, 55, 49, 53, 47, 58, 33],
    [24, 23, 60, 60, 36, 51, 37, 54, 53, 48, 47, 58, 38],
    [26, 24, 61, 60, 38, 53, 38, 55, 54, 49, 47, 58, 36],
    [29, 26, 62, 60, 40, 54, 40, 56, 54, 51, 47, 58, 33],
    [29, 26, 59, 57, 39, 50, 40, 53, 52, 48, 47, 56, 30],
    [26, 24, 58, 57, 37, 50, 39, 53, 51, 49, 47, 56, 31],
    [30, 30, 55, 56, 38, 50, 39, 52, 49, 50, 47, 56, 28],
    [30, 30, 54, 55, 38, 50, 39, 52, 49, 49, 47, 56, 27],
  ],
}
export const coats:Partial<Record<Origin,Eight<Torso>>>={
  'dwarf': [
    [47, 58, 19, 75, 74, 75, 64],
    [46, 58, 18, 74, 74, 75, 63],
    [47, 58, 18, 74, 75, 74, 64],
    [46, 58, 18, 75, 75, 75, 64],
    [49, 56, 22, 72, 72, 71, 61],
    [48, 56, 23, 71, 72, 71, 62],
    [48, 56, 23, 72, 71, 72, 62],
    [48, 56, 23, 72, 72, 72, 62],
  ],
}
// Landmarks as percentages of the individual armor plate, before fitting.
// The cropped mounted and winged poses retain the lower body of the outfit.
const suits:Eight<Torso>=[
 [51,10,12,56,89,58,25],[50,10,10,59,89,57,26],
 [49,11,11,58,88,58,25],[49,8,12,62,86,62,28],
 [50,10,10,49,89,51,25],[51,11,11,48,90,49,25],
 [50,10,11,48,89,49,24],[49,10,11,46,89,48,24]
]
export function registration(id:Origin,head:number,slot:number,suit:number){
 const sex=Number(head>=4)
 const [span,h,cx]=bodies[id][sex]
 const [,,, ,eyeX,eyeY,jx,jy]=heads[id][head]
 const grip=bodies[id][sex][3]
 const outfit=coats[id]?.[slot]??[cx,95-h,cx-20,grip,cx+20,grip,grip-9]
 const face=faces[id]?.[head]??[jx-11,jy-26,jx+14,jy,jx,jy-3,jx,jy-2,eyeX+5,eyeY+2,cx,95-h,24]
 const horse=id==='centaur',bird=id==='harpy'
 const tail=['fiend','draken','kobold','grimalkin'].includes(id)
 const width=horse?47:bird?54:tail?span*.77:span+Number([2,3,6,7].includes(suit))*6
 const height=horse?45:h
 const foot=91
 const [x,y,l,ly,r,ry,sy]=suit<0?outfit:suits[suit].map((n,i)=>Math.round(
 i%2===0&&i!==6?cx+(n/100-.5)*width:foot-h+Number(bird)*5+n/100*height))
 const [left,crown,right,chin,nx,ny,mx,my,cheekX,cheekY,ax,ay,jaw]=face
 const dx=x-ax,dy=y-ay
 const [hx,bottom,w,H,ex,ey,sideX,sideY]=heads[id][head]
 const reach=Math.min(1.05,Math.max(.78,(r-l)/47))
 const shoulder=(hand:number)=>Math.round(x+(hand-x)*.70)
 return {
   foot,neck:[x,y],reach,
   near:{x:l,y:ly,sx:shoulder(l),sy},far:{x:r,y:ry,sx:shoulder(r),sy},
   face:{x:hx+dx,bottom:bottom+dy,w,H,eyeX:ex+dx,eyeY:ey+dy,sideX:sideX+dx,sideY:sideY+dy,
     left:left+dx,top:crown+dy,right:right+dx,chin:chin+dy,
     noseX:nx+dx,noseY:ny+dy,mouthX:mx+dx,mouthY:my+dy,
     cheekX:cheekX+dx,cheekY:cheekY+dy,jaw,
     moustacheX:mx+dx,moustacheY:ny+dy,beardX:Math.round((mx*2+ax)/3)+dx,beardY:my+dy}
 }
}
export type Pose=NonNullable<ReturnType<typeof registration>>
