import type { GmEncounter,GmHero,GmEnemy } from './gm-table'
import { patchGmEnemy } from './gm-table'
import { gmActionCellDistance } from './gm-action-range'
import { gmFootprintCells } from './gm-grid'
import { equippedLight, sceneryLights } from './gm-lights'

// Extinguishing is a one-off event. Ending the aura doesn't relight torches.
export function winterDarkness(board:GmEncounter,heroes:readonly GmHero[],enemy:GmEnemy) {
  const source=board.tokens.find(t=>t.enemyId===enemy.id)
  const active=!enemy.winter?.darkness
  if(!source && active)return board
  const next=patchGmEnemy(board,enemy.id,e=>({...e,winter:{...e.winter,darkness:active}}))
  if(!active || !source)return next
  const origins=gmFootprintCells(source)
  const near=(p:{x:number;y:number})=>gmActionCellDistance(origins,p)<=30
  const lighting=next.lighting
  return {...next,
    lighting:lighting && {...lighting,points:lighting.points?.map(p=>near(p)?{...p,light:{...p.light,on:false}}:p)},
    tokens:next.tokens.map(t=>{
      if(!gmFootprintCells(t).some(near))return t
      const sources=sceneryLights(t)
      const held=heroes.find(h=>h.id===t.heroId)?.combat?.heldLights??[]
      const extra=held.filter(hand=>!sources.some(s=>s.id===hand.id && s.slot===hand.slot)).map(equippedLight)
      if(!extra.length&&!sources.some(s=>s.on))return t
      return {...t,lights:[...sources,...extra].map(s=>({...s,on:false}))}
    }),
  }
}
