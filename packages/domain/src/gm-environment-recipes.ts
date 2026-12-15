import type { Recipe } from './gm-environment-builder'

type Plan = Parameters<NonNullable<Recipe['compose']>>[0]

// Keep the outer channel continuous even where the high-water mark steps inland.
function inlet({columns:w,rows:h,place,shape,detail,pick,region}:Plan,cave:boolean) {
  const lip=Math.floor(h*.62)
  const pinch=Math.floor(w*(.3+shape()*.4))
  const radius=2+Math.floor(shape()*3)
  const tide=Array.from({length:w},(_,x)=>lip+Number(x<3||x>=w-4)
    -Number(Math.abs(x-pinch)<=radius)-Number(Math.abs(x-pinch)<2))
  const water=(x:number,y:number)=>y>=tide[x]
  for(let x=0;x<w-1;){
    const rock=cave?pick({grotto:4,crag:3,glacier:2}):pick({crag:3,snowRock:1})
    const width=w-x<=4?w-x:rock==='crag'?3:2
    place(rock,x,0,'solid',detail()<.5,[width,2])
    x+=width
  }
  if(cave) {
    for(const x of [0,w-2]){
      place('grotto',x,2,'solid',x===0)
      place('ledge',x,4)
    }
    place('crystal',3,3)
    place('stalagmite',w-5,4)
    place('scree',w-6,5,'free')
    place('crag',Math.floor(w/2)-1,3)
    place('tarn',4,4,'difficult')
  } else {
    place('crag',0,3)
    place('snowRock',w-5,4)
    place('tarn',pinch<w/2?w-10:5,3,'difficult')
    place('snow-pine',w-2,3)
    place('drift',1,4,'free')
    place('snowRock',3,lip-3)
  }
  place('floes',1,h-3,'free')
  place('floes',w-4,h-2,'free',true)
  region(water,'sea','water',(x)=>x>0&&x%3===0?'ice-shelf':'strand')
}

// Stepped corners close the polygon. Low south courses leave the entry open.
export function towerShell({columns:w,rows:h,place}:Plan) {
  const mid=Math.floor(w/2)
  for(let x=4;x<=w-6;x+=2) {
    place(x===mid-mid%2?'portal':x%4?'lancet':'rampart',x,0)
    if(x+1<mid-1||x>mid) place('snow-wall',x,h-1)
  }
  for(const x of [0,w-2]) {
    const inset=x?x-2:x+2
    for(let y=0;y<h;y++) {
      const d=Math.min(y,h-1-y)
      if(d<2) place(y===1?'lancet':'rampart',inset,y)
      place(d<2||y>=h-3?'snow-wall':'rampart',x,y)
    }
  }
  if(w%2) {
    place('pillar',w-5,0)
    place('pillar',w-5,h-1)
  }
}

// Weight tables are relative. Reserve open routes before placing optional dressing.
export const environmentRecipes = {
  frozenCoast: {
    name:['Costa Congelada','Frozen coastline'],version:1,benchmark:32,min:[20,16],aspect:.78,
    habitat:'outdoor',ground:'snow',water:true,required:['crag','tarn','snowRock','strand','floes'],
    compose(plan) { inlet(plan,false) },
  },
  seaCave: {
    name:['Gruta Marinha','Frozen sea cavern'],version:1,benchmark:32,min:[20,16],aspect:.8,
    habitat:'underground',ground:'ice',water:true,required:['grotto','crag','crystal','strand','floes'],
    compose(plan) { inlet(plan,true) },
  },
  snowyLight: {
    name:['Farol Nevado','Snowy lighthouse'],version:1,benchmark:32,min:[18,15],aspect:.79,
    habitat:'outdoor',ground:'frost',water:true,required:['lighthouse','stoneSteps','snow-wall','streetlamp','strand'],
    compose({columns:w,rows:h,place,shape,pick,detail,region}) {
      const center = Math.floor(w/2)+Math.floor(shape()*3)-1
      const left = shape()<.5
      const tide = Math.floor(shape()*2)
      const water = (x:number,y:number) => y>=h-3-Number(x<3+tide || x>=w-4)-Number(x<2 || x>=w-2)
      // The lantern is the only storey visible above the collapsed ground.
      place('lighthouse',center-2,3)
      place('stoneSteps',center-1,5,'free')
      for(const side of [false,true]) {
        const rim = (n:number,width=1)=>side?w-n-width:n
        place('snow-wall',rim(1,2),3)
        place('snow-wall',rim(3,2),3)
        place('streetlamp',rim(4),4)
        place(side===left?'snow-pine':'crag',rim(0,side===left?1:3),2)
        place('setts',rim(4,2),6,'free')
        place('drift',rim(1,2),5,'free',side)
        place(pick({snowRock:3,fence:1}),rim(2,2),h-7,'solid',side)
        if(detail()<.7) place('drift',rim(5,2),h-5,'free')
      }
      place('floes',left?2:w-4,h-2,'free')
      region(water,'sea','water',()=> 'strand')
    },
  },
  lightRoom: {
    name:['Interior do Farol','Lighthouse interior'],version:1,benchmark:32,min:[16,13],aspect:.78,
    habitat:'interior',ground:'stone',required:['beacon','lancet','portal','winch','stoneSteps'],
    compose(plan) {
      const {columns:w,rows:h,place,shape,pick,detail}=plan
      towerShell(plan)
      const c=Math.floor(w/2)
      const east=shape()<.5
      place('beacon',c-1,5)
      place('winch',east?c+1:c-2,5,'solid',east)
      place('stoneSteps',east?3:w-5,h-5,'free')
      place('streetlamp',3,3)
      place('streetlamp',w-4,3)
      place(pick({barrel:2,crate:2,chest:1}),east?w-4:3,h-5)
      place(pick({cabinet:1,sacks:2,barrel:2}),east?w-5:4,h-5)
      if(detail()<.55) place('crate',east?2:w-3,5)
      if(detail()<.55) place('bench',c-1,h-4)
    },
  },
  sweetWorkshop: {
    name:['Oficina do Doce','Festive workshop'],version:1,benchmark:32,min:[17,13],aspect:.74,
    habitat:'interior',ground:'wood',required:['confection','kettle','pantry','firGifts','candySack'],
    compose({columns:w,rows:h,shape,detail,pick,place}) {
      const c=Math.floor(w/2)
      const west=shape()<.5
      const bench=west?4:w-6
      for(let x=0;x<w-1;x+=2) place(x===c-c%2?'portal':pick({lancet:2,rampart:3}),x,0)
      if(w%2) place('pillar',w-1,0)
      place('pantry',1,2)
      place('pantry',w-3,2)
      place('garland',west?c+2:c-3,1)
      place('yule',west?w-5:4,2)
      place('confection',bench,4)
      place('kettle',west?w-6:5,4)
      place('candySack',bench+2,4)
      place('mantle',west?w-2:1,5)
      for(const x of [1,w-4]) {
        place('firGifts',x,h-3)
        place(pick({confection:3,counter:1,crate:1}),x+1,h-3)
        if(detail()<.6) place('sacks',x+2,h-2)
      }
    },
  },
  snowStreet: {
    name: ['Rua Nevada','Snowy city street'], version:1, benchmark:32, min:[16,12], aspect:.73,
    habitat:'outdoor', ground:'frost', required:['bakery','warehouse','lodge','streetlamp','cart','snow-stall'],
    compose({columns:w,rows:h,shape,detail,pick,place,row,passage}) {
      const cross = Math.floor(w/2)
      const gap = Math.max(2,passage)
      const left = shape()<.5
      const start = left ? 0 : w-6
      const end = left ? w-6 : 0
      row(['bakery','lodge'], start,0)
      row(['warehouse',pick({bakery:2,lodge:3})], end,0)
      for (let x=6;x+3<=cross-Math.ceil(gap/2);x+=3) {
        place(pick({warehouse:1,lodge:2}),x,0)
        place(pick({warehouse:1,bakery:2}),w-x-3,0)
      }
      const trading = 1+Math.floor(shape()*3)
      const market = left ? trading : w-trading-2
      const yard = left ? w-3 : 1
      place('snow-stall',market,3+Number(shape()<.45))
      place('cart',yard,3,'solid',left)
      place('streetlamp',5,2)
      place('streetlamp',w-6,2,'solid',true)
      place(pick({barrel:2,crate:1,sacks:2}),left?w-4:3,3)
      for (const x of [0,w-2,2,w-4]) place('drift',x,2,'free',detail()<.5)
      const bend = shape()<.5
      const square = cross + (bend ? -2 : 0)
      const waterY = bend ? 4 : h-4
      place('well',square,waterY)
      place('drift',square,waterY+1,'free',bend)
      place('drift',square+(bend?2:-2),waterY,'free',!bend)
      if (bend) place('sacks',square-1,waterY)
      else place('barrel',square+2,waterY)
      // A cross street separates two shorter garden walls from the shopfronts.
      const curb = h-1
      for (const x of [0,w-4]) {
        row(x===0 && bend ? ['snow-wall'] : ['snow-wall','snow-wall'],x,curb)
        place('snow-pine',x===0?1:w-2,curb-2)
        place('drift',x+Math.floor(detail()*3),h-2,'free')
        place('streetlamp',x===0?(bend?2:4):w-5,curb,'solid',x>0)
      }
      const kiosk = left ? w-5 : 3
      place(pick({bench:2,'snow-stall':3}),kiosk,curb-2)
      place(pick({crate:1,barrel:3}),left?3:w-4,curb-2)
      if (!bend) place('cart',left?5:w-7,curb-1,'solid',!left)
      for (let side=0;side<2;side++) {
        const x = side?w-2:0
        place('drift',x,h-4,'free',!!side)
        if(detail()<.7) place('drift',side?w-4:2,h-4,'free',!!side)
      }
      for (const x of [0,w-2]) place('drift',x,4,'free',x>0)
      place('drift',cross-1,1,'free')
      if (detail()<.64) place('setts',cross-1,h-1,'free')
    },
  },
  frozenDocks: {
    name:['Porto Congelado','Frozen docks'],version:1,benchmark:32,min:[18,15],aspect:.81,
    habitat:'outdoor',water:true,ground:'planks',required:['warehouse','catch','gangway','bollard','cargo','skiff'],
    compose({columns:w,rows:h,shape,detail,pick,place,region,passage}) {
      const quay = 4
      const center = Math.floor(w/2)
      const channel = shape()<.5
      const walk = Math.max(3,passage)
      const across = Math.max(quay+2,Math.floor(h*.5)-1)
      const port = channel ? 0 : 1
      const starboard = channel ? w-5 : w-4
      const tip = h-2
      const middle = shape()<.36
      const spur = 2+Math.floor(shape()*3)
      const water = (x:number,y:number) => !(y<quay ||
        (x>=port && x<port+4 && y<tip-Number(channel)) ||
        (x>=starboard && x<starboard+4 && y<tip-Number(!channel)) ||
        (y>=across && y<across+walk && x>=port && x<starboard+4) ||
        (channel && x>=port+4 && x<port+4+spur && y>=across && y<Math.min(tip-1,across+walk+2)) ||
        (middle && x>=center-1 && x<center+2 && y<across))
      // Keep wide unloading lanes around the buildings and at both T junctions.
      place('warehouse',port,0)
      place(pick({warehouse:2,lodge:3}),starboard+1,0)
      place('streetlamp',port+3,1)
      place('streetlamp',starboard,1,'solid',true)
      place('cargo',channel?center+1:center-3,1)
      place('drift',port,2,'free')
      place('drift',starboard+2,2,'free',true)
      place('cart',channel?center-3:center+1,1,'solid',channel)
      for (const x of [port,starboard]) {
        const far = x===port
        const post = far ? x : x+3
        const end = tip-1-Number(far===channel)
        place('bollard',post,quay)
        place('gangway',far?x+3:x,quay,'free')
        place('ropeway',far?x+2:x,end)
        place(far?'catch':pick({barrel:2,crate:1}),post,end-1)
        if (detail()<.7) place(pick({barrel:1,crate:2}),post,quay+1)
      }
      place('cargo',channel?starboard+2:port,across+walk-1)
      place('ropeway',center-1,across)
      place('drift',channel?2:w-4,quay-1,'free')
      place('drift',center-1,2,'free')
      if(channel) place('bollard',port+3+spur,Math.min(tip-2,across+walk+1))
      place('skiff',center-1,h-3,'free',channel)
      if(!middle && across>=quay+3) place('floes',center-1,quay+1,'free')
      if (w>=20) place('floes',channel?w-8:6,h-2,'free',true)
      place('floes',channel?1:w-3,h-2,'free')
      region(water,'sea','water',(_x,y)=>y===quay?'ice-shelf':'wharf')
    },
  },
  sailingShip: {
    name:['Navio','Sailing ship'],version:1,benchmark:32,min:[20,14],aspect:.67,
    habitat:'outdoor',water:true,ground:'wood',required:['stern','mainmast','foremast','helm','prow','hatch','cargo','stairs','gangway'],
    compose({columns:w,rows:h,shape,detail,pick,place,region}) {
      const cy=Math.floor(h/2)
      const reach=Math.min(6,cy-3)
      const aft=shape()<.5
      const upper=cy-reach
      const lower=cy+reach
      const beam=(x:number)=>Math.min(reach,reach-2+x-1,w-1-x)
      const water=(x:number,y:number)=>x<1 || x>=w-1 || Math.abs(y-cy)>beam(x)
      const mast=Math.floor(w*.40)+Number(aft)
      const fore=w-7-Number(shape()<.5)
      place('stern',1,upper+2)
      place('mainmast',mast,upper+2)
      place('foremast',fore,upper+1)
      place('helm',2,cy)
      place('barrel',w-5,cy-2)
      place('stairs',4,upper+2,'free')
      place('prow',w-3,cy)
      place('hatch',mast+1,cy+Number(aft),'free')
      const gate=aft?mast:fore-1
      place('gangway',gate,lower-1,'free')
      place('cargo',aft?fore-1:5,lower-2)
      place(pick({barrel:2,crate:1}),3,lower-2)
      place(pick({chest:1,crate:2}),w-5,cy+2)
      if(detail()<.65) place('sacks',mast-2,upper+1)
      for(let x=3;x+1<w-1-reach;x+=2) {
        if(x!==gate && x+1!==gate) place('gunwale',x,lower)
      }
      region(water,'sea','water',()=> 'hull')
    },
  },
  woodlandCamp: {
    name:['Acampamento na floresta','Woodland campsite'],version:1,benchmark:32,min:[14,11],aspect:.72,
    habitat:'outdoor',ground:'grass',required:['tent','fire','log','oak','pine'],
    compose({columns:w,rows:h,shape,detail,pick,place}) {
      // Pitch the tents on either side of the northern approach. Leave the cross trail open.
      const west = shape()<.5
      const center = Math.floor(w/2)
      const left = center-5
      const right = center+3
      const camp = west ? left : right
      place('tent',left,2)
      place('tent',right,2,'solid',true)
      place('fire',west?center-2:center+1,4)
      place('log',camp,4,'solid',west)
      place(pick({sacks:3,crate:1,barrel:1}),west?right-1:left+2,2)
      place('oak',west?w-2:1,1)
      place('pine',west?1:w-2,1)
      place('pine',west?left+2:right-1,0,'solid',true)
      for (const x of [1,w-2]) {
        const near = (x===1)===west
        const edge = h-2-Math.floor(shape()*2)
        place('bush',x===1?0:w-1,3,'difficult',x===1)
        place(near?'oak':'pine',x,edge,'solid',x===1)
        place(pick({stump:2,boulder:3}),x===1?3:w-4,edge)
        if (detail()<.7) place('bush',x,edge+1,'difficult')
      }
    },
  },
  iceCave: {
    name:['Caverna de Gelo','Icy caverns'],version:1,benchmark:32,min:[18,14],aspect:.78,
    habitat:'underground',ground:'snow',required:['crystal','stalagmite','tarn','ledge','grotto'],
    fixtures:[
      {asset:'stalagmite',at:[1,3]}, {asset:'crystal',at:[-2,3]},
      {asset:{crystal:3,stalagmite:2},at:[-3,-4]}, {asset:'scree',at:[1,-5],role:'free',mirrored:true},
      {asset:'scree',at:[-6,3],role:'free'}, {asset:'amethyst',at:[3,-4],chance:.65},
    ],
    compose({columns:w,rows:h,shape,detail,pick,place,passage}) {
      const cy=Math.floor(h/2)
      const neck=Math.floor(w/2)-1+Math.floor(shape()*2)
      const arch=cy+Math.floor(shape()*3)-1
      const clearance=Math.max(3,passage)
      // Each slice of either chamber joins the common path. Only the throat
      // follows the displaced arch, leaving a lane around the shoulder.
      function bank(x:number,width:number,north:number,south:number) {
        const shallow=x===0 || x+width===w
        const cliffs = {glacier:3,grotto:2,serac:1}
        for(let y=0;y<north;y+=3){
          const n=Math.min(3,north-y)
          const art=x===0 && y===0?'grotto':pick(cliffs)
          place(art,x,y,'solid',detail()<.5,[width,n])
        }
        for(let y=south;y<h;y+=2) {
          const n=Math.min(2,h-y)
          const art = y===south ? 'ledge' : y===south+2 && !shallow && h-south>=4 ? 'serac' :
            pick({glacier:2,grotto:2,ledge:4})
          place(art,x,y,'solid',detail()<.5,[width,n])
        }
      }
      function chamber(from:number,to:number) {
        for(let x=from;x<to;) {
          const width=to-x===3 || to-x>=5 && shape()<.4 ? 3:2
          const shoulder=x+width===neck || x===neck+2
          const high=shoulder?4:2+Math.floor(shape()*2)
          const low=shoulder?4:1+Math.floor(shape()*3)
          bank(x,width,high,h-low)
          x+=width
        }
      }
      chamber(0,neck)
      bank(neck,2,arch-Math.floor(clearance/2),arch+Math.ceil(clearance/2))
      chamber(neck+2,w)
      place('amethyst',neck-3,h-5)
      const lake = detail()<.5 ? 2 : 3
      place('tarn',lake,cy-2,'difficult')
      place('tarn',w-6,cy-1,'difficult',true)
      place('scree',neck-2,4,'free')
    },
  },
} as const satisfies Record<string,Recipe>

export type RecipeId = keyof typeof environmentRecipes
export const recipeIds = Object.keys(environmentRecipes) as RecipeId[]
export function recipeFor(id: string): Recipe | undefined {
  return Object.hasOwn(environmentRecipes,id) ? environmentRecipes[id as RecipeId] : undefined
}
