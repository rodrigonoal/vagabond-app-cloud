import { memo } from 'react'
import type {Ground} from './GmRelief'
import { gmAreaBounds, gmAreaStyle, gmAreaCoverage, gmMapCells } from './gm-map-geometry'
import type { GmArea } from './gm-map-geometry'
import type { GmOverlay } from '@vagabond/domain/gm-table'
import './gm-map-area.css'

export const GmMapArea = memo(function GmMapArea({ area, color, opacity, variant, ground, liftAt }: {
  ground?:Ground; liftAt?: GmArea['origin']
  area: GmArea; color?: GmOverlay['color']; opacity?: number; variant: 'preview' | 'saved' | 'public'
}) {
  const bounds = gmAreaBounds(area)
  if (!bounds) return null
  const prefix = variant === 'public' ? 'gm-public-shape' : 'gm-shape'
  const shift=ground?.shift(liftAt ?? area.origin)??0
  const contains=ground?.relief?.length&&ground.pitch!==1?gmAreaCoverage(area):undefined
  return <><span className={`gm-map-area ${prefix} ${prefix}-${area.tool} ${variant === 'saved' ? 'gm-saved-shape' : ''}`}
    data-tool={area.tool} data-cast={area.tool+','+area.origin.x+','+area.origin.y} data-color={color} data-variant={variant} aria-hidden="true"
    style={{ ...gmAreaStyle({...bounds,y:bounds.y-shift}), opacity }}>
    {bounds.cubes !== undefined && Array.from({ length: bounds.cubes }, (_, index) =>
      <span className="gm-map-area-cube" key={index} />)}
  </span>
  {contains&&ground?.relief?.filter(contains).map(p=><span className={`gm-map-area ${prefix} gm-area-elevated`} aria-hidden="true" key={p.y*64+p.x}
     data-cast={area.tool+','+area.origin.x+','+area.origin.y} data-color={color} style={{opacity,left:gmMapCells(p.x),top:gmMapCells(p.y-ground.shift(p)),width:gmMapCells(1),height:gmMapCells(1)}}/>)}
  </>
})
