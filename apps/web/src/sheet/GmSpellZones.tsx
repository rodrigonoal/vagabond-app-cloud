import { memo, useMemo } from 'react'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmMapCells } from './gm-map-geometry'
import { fieldInk } from './gm-field-ink'
import './gm-spell-zones.css'

type Projection={pitch:number;shift:(p:GmPoint)=>number}
export const FieldMist=memo(function FieldMist({cells,kind,pitch,shift}:Projection & {
  cells:GmPoint[];kind:'gas'|'shade'|'fog'|'erupt'|'goop' | 'sprout' | 'adhere'|'water'|'preview'
}) {
  const shape=useMemo(()=>{
    if(!cells.length)return
    const {mask,left,top,width,height}=fieldInk(cells,{pitch,shift},kind==='gas' || kind==='shade' || kind==='fog' ? .34 : 0)
    return {left:gmMapCells(left),top:gmMapCells(top),width:gmMapCells(width),height:gmMapCells(height),
      maskImage:'url('+mask.toDataURL()+')',maskSize:'100% 100%'}
  },[cells,pitch,shift,kind])
  if(!shape)return null
  return <div className={kind==='preview'?'gm-public-action-area':'gm-zone'} data-zone={kind} aria-hidden="true"
    data-cells={cells.length} style={shape}><i/></div>
})

// The mist has a soft edge. A thin ground outline shows exactly which squares
// affect a moving miniature, including gaps and steps between terraces.
function CloudEdge({ cells, pitch, shift, kind }: Projection & { cells: GmPoint[]; kind: 'gas' | 'shade' | 'fog' | 'erupt' | 'goop' | 'sprout' | 'adhere' }) {
  const shape = useMemo(() => {
    const at = (x: number, y: number) => x + ',' + y
    const heights = new Map(cells.map(cell => [at(cell.x, cell.y), shift(cell)]))
    const path = cells.map(({ x, y }) => {
      const h = heights.get(at(x, y))!
      const top = (y - h) * pitch
      return (heights.get(at(x, y - 1)) !== h ? `M${x} ${top}h1` : '') +
        (heights.get(at(x, y + 1)) !== h ? `M${x} ${top + pitch}h1` : '') +
        (heights.get(at(x - 1, y)) !== h ? `M${x} ${top}v${pitch}` : '') +
        (heights.get(at(x + 1, y)) !== h ? `M${x + 1} ${top}v${pitch}` : '')
    }).join('')
    return <svg className="gm-cloud-edge" data-cloud={kind} viewBox="0 0 1 1"
      style={{width:gmMapCells(1),height:gmMapCells(1)}}>
      <path d={path} vectorEffect="non-scaling-stroke" />
    </svg>
  }, [cells, pitch, shift, kind])
  return shape
}

type Zone = NonNullable<import('@vagabond/domain/gm-presentation').GmPublicScene['spellZones']>[number]
export function groundSpells(zones?: readonly Zone[], concealed?: readonly GmPoint[]): import('../battlefield/tactical').Guides['surfaces'] {
  if (!zones?.length) return
  const hidden = new Set(concealed?.map(p => p.x + ',' + p.y))
  return zones.flatMap(({ kind, cells, side }) => {
    if (kind !== 'portal' && kind !== 'shade' && kind !== 'adhere' && kind !== 'sprout' && kind !== 'goop' && kind !== 'erupt') return []
    const visible = cells.filter(p => !hidden.has(p.x + ',' + p.y))
    return visible.length ? [{ kind, cells: visible, side }] : []
  })
}

export function GmSpellZones({ zones,pitch,shift,concealed,native }: Projection & {
  native?: boolean
  concealed?: readonly GmPoint[]
  zones?: readonly { kind: 'gas' | 'shade' | 'fog' | 'erupt' | 'goop' | 'sprout' | 'adhere' | 'water' | 'portal'; cells: GmPoint[]; side?:number }[]
}) {
  const visible = useMemo(() => {
    if (!concealed?.length || !zones?.length) return zones
    const hidden = new Set(concealed.map(p => p.x + ',' + p.y))
    return zones.map(zone => {
      const cells = zone.cells.filter(p => !hidden.has(p.x + ',' + p.y))
      return cells.length === zone.cells.length ? zone : { ...zone, cells }
    })
  }, [zones, concealed])
  const overlays = native ? visible?.filter(({kind}) => kind === 'water' || kind === 'gas' || kind === 'fog') : visible
  if (!overlays?.length) return null
  return <div className="gm-spell-zones" aria-hidden="true">
    {overlays.map(({kind,cells,side=1},index)=>kind==='portal' ? cells.map((cell,end)=>
      <div key={`${index}-${end}`} className="gm-zone" data-zone="portal" style={{left:gmMapCells(cell.x),
        top:gmMapCells((cell.y-shift(cell))*pitch),width:gmMapCells(side),height:gmMapCells(side*pitch)}}/>) :
      <FieldMist kind={kind} key={index} cells={cells} pitch={pitch} shift={shift}/>)}
    {overlays.map(({kind,cells},index) => (kind !== 'water' && kind !== 'portal') &&
      <CloudEdge key={index} cells={cells} kind={kind} pitch={pitch} shift={shift} />)}
  </div>
}
