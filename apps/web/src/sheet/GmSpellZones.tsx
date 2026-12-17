import { memo, useMemo } from 'react'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmMapCells } from './gm-map-geometry'
import { fieldInk } from './gm-field-ink'
import './gm-spell-zones.css'

type Projection={pitch:number;shift:(p:GmPoint)=>number}
export const FieldMist=memo(function FieldMist({cells,kind,pitch,shift}:Projection & {
  cells:GmPoint[];kind:'gas'|'water'|'preview'
}) {
  const shape=useMemo(()=>{
    if(!cells.length)return
    const {mask,left,top,width,height}=fieldInk(cells,{pitch,shift},kind==='gas'?.34:0)
    return {left:gmMapCells(left),top:gmMapCells(top),width:gmMapCells(width),height:gmMapCells(height),
      maskImage:'url('+mask.toDataURL()+')',maskSize:'100% 100%'}
  },[cells,pitch,shift,kind])
  if(!shape)return null
  return <div className={kind==='preview'?'gm-public-action-area':'gm-zone'} data-zone={kind} aria-hidden="true"
    data-cells={cells.length} style={shape}><i/></div>
})

export function GmSpellZones({ zones,pitch,shift }: Projection & {
  zones?: readonly { kind: 'gas' | 'water'; cells: GmPoint[] }[]
}) {
  if (!zones?.length) return null
  return <div className="gm-spell-zones" aria-hidden="true">
    {zones.map(({kind,cells},i)=><FieldMist kind={kind} key={i} cells={cells} pitch={pitch} shift={shift}/>)}
  </div>
}
