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
  'orc': [
    [23, 10, 65, 53, 38, 43, 39, 45, 58, 38, 47, 51, 38],
    [23, 10, 65, 53, 39, 41, 39, 43, 57, 37, 47, 51, 39],
    [29, 16, 65, 53, 42, 43, 42, 45, 57, 43, 47, 51, 33],
    [25, 14, 63, 53, 38, 39, 39, 42, 57, 36, 47, 51, 36],
    [32, 20, 60, 49, 43, 41, 44, 43, 55, 41, 47, 49, 25],
    [29, 13, 65, 50, 40, 41, 41, 43, 56, 39, 47, 49, 32],
    [31, 18, 62, 50, 42, 41, 43, 43, 55, 42, 47, 49, 30],
    [30, 23, 55, 49, 39, 40, 39, 42, 51, 41, 47, 49, 24],
  ],
  'human': [
    [33, 27, 58, 53, 37, 46, 41, 49, 51, 44, 47, 51, 26],
    [30, 27, 55, 53, 34, 46, 39, 49, 50, 44, 47, 51, 26],
    [35, 27, 60, 53, 39, 45, 42, 48, 52, 43, 47, 51, 26],
    [28, 6, 60, 53, 34, 44, 39, 47, 51, 40, 47, 51, 29],
    [33, 26, 55, 49, 38, 44, 42, 46, 51, 41, 47, 48, 22],
    [34, 25, 56, 48, 39, 43, 42, 45, 51, 41, 47, 48, 22],
    [32, 24, 56, 49, 36, 44, 41, 46, 53, 40, 47, 48, 23],
    [31, 25, 53, 48, 35, 43, 39, 45, 48, 41, 47, 48, 21],
  ],
  'elf': [
    [32, 23, 54, 46, 37, 43, 40, 44, 49, 42, 47, 46, 21],
    [32, 24, 55, 48, 36, 44, 39, 46, 48, 44, 47, 46, 23],
    [32, 25, 54, 48, 37, 44, 40, 46, 49, 44, 47, 46, 22],
    [35, 27, 56, 49, 38, 45, 42, 47, 49, 44, 47, 46, 21],
    [34, 20, 55, 42, 37, 39, 40, 40, 50, 37, 47, 43, 21],
    [32, 21, 55, 45, 37, 41, 40, 43, 50, 39, 47, 43, 22],
    [31, 21, 53, 44, 35, 40, 40, 42, 49, 39, 47, 43, 21],
    [32, 24, 51, 44, 36, 41, 40, 42, 47, 39, 47, 43, 20],
  ],
  'goblin': [
    [25, 27, 57, 60, 31, 53, 39, 55, 53, 52, 46, 59, 28],
    [24, 20, 63, 60, 29, 54, 38, 56, 55, 48, 46, 59, 34],
    [23, 18, 64, 60, 29, 53, 38, 55, 54, 48, 46, 59, 35],
    [23, 21, 61, 60, 29, 52, 37, 54, 54, 52, 46, 59, 33],
    [29, 28, 56, 56, 34, 50, 40, 52, 51, 49, 46, 56, 25],
    [27, 22, 61, 57, 32, 52, 40, 54, 54, 48, 46, 56, 32],
    [30, 27, 57, 55, 34, 48, 41, 50, 51, 47, 46, 56, 25],
    [30, 32, 54, 57, 34, 51, 40, 53, 50, 50, 46, 56, 23],
  ],
  'halfling': [
    [31, 34, 59, 63, 36, 55, 42, 57, 53, 53, 46, 61, 27],
    [31, 34, 59, 63, 35, 55, 41, 57, 53, 51, 46, 61, 27],
    [31, 34, 59, 63, 35, 55, 41, 57, 53, 52, 46, 61, 27],
    [32, 36, 58, 63, 36, 55, 42, 58, 52, 53, 46, 61, 26],
    [31, 34, 58, 62, 36, 53, 41, 55, 51, 49, 46, 58, 25],
    [32, 35, 57, 61, 36, 53, 41, 55, 51, 49, 46, 58, 24],
    [30, 34, 57, 62, 36, 53, 41, 55, 51, 49, 46, 58, 25],
    [33, 36, 55, 59, 37, 52, 41, 54, 49, 48, 46, 58, 22],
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
  'orc': [
    [46, 51, 17, 74, 78, 74, 58],
    [46, 51, 17, 74, 77, 74, 58],
    [46, 51, 18, 74, 77, 74, 58],
    [47, 51, 17, 74, 74, 74, 58],
    [47, 49, 21, 68, 72, 68, 55],
    [46, 49, 21, 67, 74, 68, 55],
    [46, 49, 22, 68, 74, 68, 55],
    [46, 49, 22, 67, 75, 68, 55],
  ],
  'human': [
    [47, 51, 25, 75, 67, 75, 61],
    [46, 51, 25, 74, 71, 74, 60],
    [47, 51, 25, 74, 70, 74, 60],
    [46, 51, 23, 75, 64, 74, 61],
    [45, 48, 29, 69, 62, 69, 57],
    [46, 48, 26, 68, 70, 68, 57],
    [46, 48, 26, 69, 69, 69, 57],
    [45, 48, 26, 70, 66, 70, 57],
  ],
  'elf': [
    [47, 46, 27, 70, 67, 70, 55],
    [48, 46, 28, 69, 67, 69, 54],
    [48, 46, 29, 69, 67, 69, 54],
    [47, 46, 27, 70, 68, 70, 55],
    [48, 43, 31, 63, 65, 64, 51],
    [48, 43, 32, 64, 65, 64, 51],
    [48, 43, 31, 64, 65, 64, 51],
    [48, 43, 30, 63, 67, 63, 51],
  ],
  'goblin': [
    [46, 59, 27, 77, 65, 77, 66],
    [46, 59, 27, 77, 67, 77, 66],
    [46, 59, 27, 76, 69, 77, 66],
    [46, 59, 27, 77, 67, 77, 66],
    [46, 56, 28, 72, 67, 73, 64],
    [47, 56, 29, 72, 67, 71, 63],
    [46, 56, 29, 71, 67, 72, 63],
    [46, 56, 29, 73, 67, 73, 64],
  ],
  'halfling': [
    [45, 61, 26, 77, 65, 77, 67],
    [46, 61, 26, 75, 69, 75, 66],
    [46, 61, 26, 75, 69, 75, 66],
    [46, 61, 29, 78, 67, 75, 67],
    [44, 58, 28, 72, 61, 72, 63],
    [45, 58, 28, 72, 66, 72, 63],
    [45, 58, 28, 73, 66, 73, 63],
    [45, 58, 28, 73, 65, 73, 63],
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
