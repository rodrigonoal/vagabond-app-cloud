import { camp, cavern, harbour, street, vessel } from './gm-landscapes'
import type { Recipe } from './gm-environment-builder'

import { settlementRecipes } from './gm-settlements'
import { trailRecipes } from './gm-trails'
import { temple } from './gm-sanctuaries'
import { laurewindRecipes } from './gm-laurewind'

type Plan = Parameters<NonNullable<Recipe['compose']>>[0]

// Keep the outer channel continuous even where the high-water mark steps inland.
function inlet({density,columns:w,rows:h,place,shape,detail,pick,region}:Plan,cave:boolean) {
  const lip=Math.floor(h*.62)
  const pinch=Math.floor(w*(.3+shape()*.4))
  const radius=2+Math.floor(shape()*3)
  const cove = pinch < w/2 ? w-6 : 5
  const depth = shape() < .5 ? 1 : 2
  const tide=Array.from({length:w},(_,x)=>lip+Number(x<3||x>=w-4)
    -Number(Math.abs(x-cove)<depth)+Number(Math.abs(x-(pinch+cove)/2)<1.6)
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
    place('crag',pinch-1,2)
    place('ledge',pinch,4)
    place('tarn',4,4,'difficult')
  } else {
    place('crag',0,3)
    place('snowRock',w-5,4)
    place('tarn',pinch<w/2?w-10:5,3,'difficult')
    place('snow-pine',w-2,3)
    place('drift',1,4,'free')
    place('snowRock',3,lip-3)
  }
  // A cut in the cliff collects meltwater. The landing has a small fishing station.
  if(cave) {
    place('slush',w-5,6)
    place('scree',4,3,'free')
    place('amethyst',w-4,2)
    place('snowRock',2,lip-2)
    place('drift',4,lip-2,'free')
  } else {
    const landing=pinch<w/2?w-5:6
    place('reel',landing,lip-3)
    place('creel',landing+1,lip-3)
    place('coil',landing,lip-2,'free')
    place('fishTub',landing+2,lip-3)
    place('slush',landing+1,lip-2)
    place('drift',w-6,2,'free')
    place('crystal',3,2,'free')
  }
  // Spur of cliff or a fishing shelf follows the changing high-water line.
  for(let x=6;x<w-5;x+=4){
    if(detail()>density)continue
    if(cave){
      place('stalagmite',x,2)
      place('scree',x,tide[x]-2,'difficult')
    }else{
      place('drift',x,2,'free')
      if(w>22)place('snowRock',x,3)
    }
  }
  place('floes',1,h-3,'free')
  place('floes',w-4,h-2,'free',true)
  // Keep the whirlpool clear of the shoreline and the wreck on dry shingle.
  if(cave && depth===2){
    const x=pinch-2
    if(tide.slice(x,x+4).every(y=>y<h-4))place('eddy',x,h-4,'free')
  }else if(!cave && depth===2){
    const x=pinch-2
    place('fallenSail',x,Math.min(...tide.slice(x,x+5))-1,'free',pinch>w/2)
  }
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
  ...settlementRecipes, ...trailRecipes, temple, ...laurewindRecipes,
  frozenCoast: {
    name:['Costa Congelada','Frozen coastline'],version:2,benchmark:32,min:[20,16],aspect:.78,
    habitat:'outdoor',ground:'snow',water:true,required:['crag','tarn','snowRock','strand','floes'],
    compose(plan) { inlet(plan,false) },
  },
  seaCave: {
    name:['Gruta Marinha','Frozen sea cavern'],version:2,benchmark:32,min:[20,16],aspect:.8,
    habitat:'underground',ground:'ice',water:true,required:['grotto','crag','crystal','strand','floes'],
    compose(plan) { inlet(plan,true) },
  },
  snowyLight: {
    name:['Farol Nevado','Snowy lighthouse'],version:2,benchmark:32,min:[18,15],aspect:.79,
    habitat:'outdoor',ground:'frost',water:true,required:['lighthouse','stoneSteps','snow-wall','streetlamp','strand'],
    compose({columns:w,rows:h,place,shape,pick,detail,region,density}) {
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
      const yard=left?2:w-4
      place('firewood',yard,4)
      place('fence',left?1:w-2,4)
      place('fence',left?1:w-2,5)
      place('slush',center-2,7)
      place('bench',left?w-4:2,4)
      place('reel',left?w-4:2,h-6)
      place('coil',left?w-5:3,h-6,'free')
      const lane=center-1
      for(let y=8;y<h-5;y+=3){
        if(detail()<density)place('snow-wall',lane-4,y)
        if(detail()<density)place('streetlamp',lane+3,y)
      }
      region((x,y)=>x>=lane&&x<=lane+1&&y>=7&&!water(x,y),'cobblestone',undefined)
      place('floes',left?2:w-4,h-2,'free')
      region(water,'sea','water',()=> 'strand')
    },
  },
  lightRoom: {
    name:['Interior do Farol','Lighthouse interior'],version:2,benchmark:32,min:[16,13],aspect:.78,
    habitat:'interior',ground:'stone',required:['beacon','lancet','portal','winch','stoneSteps'],
    compose(plan) {
      const {columns:w,rows:h,place,shape,pick,detail,density,door}=plan
      towerShell(plan)
      const c=Math.floor(w/2)
      const east=shape()<.5
      door(c-c%2,h-1,2)
      place('beacon',c-1,5)
      place('winch',east?c+1:c-2,5,'solid',east)
      // In a wide tower the steps rise inward along the flank.
      place('stoneSteps',east?3:w-5,h-5,'free',w>17&&!east,w>17?[2,1]:undefined)
      place('streetlamp',3,3)
      place('streetlamp',w-4,3)
      place(pick({barrel:2,crate:2,chest:1}),east?w-4:3,h-5)
      place(pick({cabinet:1,sacks:2,barrel:2}),east?w-5:4,h-5)
      if(detail()<.55) place('crate',east?2:w-3,5)
      if(detail()<.55) place('bench',c-1,h-4)
      const desk=east?w-7:4
      place('ledger',desk,3)
      place('chair',desk+Number(!east),4)
      place('coatStand',east?w-3:2,3)
      place(east?'tether':'screen',east?w-5:3,6)
      place('coil',east?c+2:c-3,6,'free')
      place('washstand',east?3:w-4,5)
      place('puddle',east?3:w-5,6)
      const side=east?2:w-4
      place('screen',side,h-3)
      if(detail()<density)place('belfry',side,h-6)
      if(h>=16)for(let y=8;y<h-5;y+=3){
        place('pillar',c-3,y)
        place('pillar',c+2,y)
      }
    },
  },
  sweetWorkshop: {
    name:['Oficina do Doce','Festive workshop'],version:2,benchmark:32,min:[17,13],aspect:.74,
    habitat:'interior',ground:'wood',required:['confection','kettle','pantry','firGifts','candySack'],
    compose({columns:w,rows:h,shape,detail,pick,place,density,door,wall}) {
      const c=Math.floor(w/2)
      const west=shape()<.5
      const bench=west?4:w-6
      for(let x=0;x<w-1;x+=2) place(x===c-c%2?'portal':pick({lancet:2,rampart:3}),x,0)
      if(w%2) place('pillar',w-1,0)
      const entry=c-1
      door(entry,h-1,2)
      wall(0,h-1,entry)
      wall(entry+2,h-1,w-entry-2)
      place('pantry',1,2)
      place('pantry',w-3,2)
      if(w>19){
        const x=west?w-4:3
        wall(x,h-7,1,2)
        door(x,h-5,1,2)
      }
      if(detail()<density)place('cookies',bench,1)
      place('garland',west?c+2:c-3,1)
      place('yule',west?w-5:4,2)
      place('confection',bench,4)
      place('kettle',west?w-6:5,4)
      place('candySack',bench+2,4)
      place('mantle',west?w-2:1,5)
      // A packing station returns along the side of the main bench.
      const pack=west?2:w-4
      const stove=west?w-6:5
      place('toyBench',pack,5)
      place('crate',pack+Number(!west),6)
      place('counter',pack,7)
      place('flour',stove-1,4)
      place('washstand',stove+1,4)
      place('puddle',stove,5)
      place('trolley',west?w-5:4,h-5,'solid',west)
      place(west?'letters':'linen',bench,3)
      place('ledger',c-1,h-4)
      place('chair',c-1,h-3)
      for(const x of [1,w-4]) {
        place('firGifts',x,h-3)
        place(pick({confection:1,toyHeap:1,yuleGoat:1,counter:1,crate:1}),x+1,h-3)
        if(detail()<.6) place('sacks',x+2,h-2)
      }
    },
  },
  snowStreet: {
    name: ['Rua Nevada','Snowy city street'], version:3, benchmark:32, min:[16,12], aspect:.73,
    habitat:'outdoor', ground:'frost', required:['bakery','warehouse','lodge','streetlamp','cart','snow-stall'],
    compose:street,
  },
  frozenDocks: {
    name:['Porto Congelado','Frozen docks'],version:3,benchmark:32,min:[18,15],aspect:.81,
    habitat:'outdoor',water:true,ground:'planks',required:['warehouse','catch','gangway','bollard','cargo','skiff'],
    compose:harbour,
  },
  sailingShip: {
    name:['Navio','Sailing ship'],version:3,benchmark:32,min:[20,14],aspect:.67,
    habitat:'outdoor',water:true,ground:'wood',required:['stern','mainmast','foremast','helm','prow','hatch','cargo','stairs','gangway'],
    compose:vessel,
  },
  woodlandCamp: {
    name:['Acampamento na floresta','Woodland campsite'],version:3,benchmark:32,min:[14,11],aspect:.72,
    habitat:'outdoor',ground:'grass',required:['tent','fire','log','oak','pine'],
    compose:camp,
  },
  iceCave: {
    name:['Caverna de Gelo','Icy caverns'],version:3,benchmark:32,min:[18,14],aspect:.78,
    habitat:'underground',ground:'snow',required:['crystal','stalagmite','tarn','ledge','grotto'],
    compose:cavern,
  },
} as const satisfies Record<string,Recipe>

export type RecipeId = keyof typeof environmentRecipes
export const recipeIds = Object.keys(environmentRecipes) as RecipeId[]
export type LandscapeVariant = 'snow'|'fishing'
const snowyCamp: Recipe = { ...environmentRecipes.woodlandCamp, ground:'snow',
  required:['tent','fire','log','snow-pine'],compose:plan=>camp(plan,true) }
const fishingBoat: Recipe = { ...environmentRecipes.sailingShip,
  required:['foremast','helm','prow','hatch','cargo','gangway','creel','catch'],compose:plan=>vessel(plan,true) }

export function recipeFor(id: string, variant?: LandscapeVariant): Recipe | undefined {
  if(id==='woodlandCamp' && variant==='snow')return snowyCamp
  if(id==='sailingShip' && variant==='fishing')return fishingBoat
  if(Object.hasOwn(laurewindRecipes,id))return {...laurewindRecipes[id as keyof typeof laurewindRecipes],profile:'Laurewind'}
  return Object.hasOwn(environmentRecipes,id) ? environmentRecipes[id as RecipeId] : undefined
}
