
import type { GmUnderlay } from '@vagabond/domain/gm-table'
import { gmMapCells } from './gm-map-geometry'

export function GmMapImage({ image, className = 'gm-map-underlay' }: { image: GmUnderlay; className?: string }) {
  return <img className={className} src={image.src} alt="" draggable={false} style={{
    left: gmMapCells(image.x), top: gmMapCells(image.y), width: gmMapCells(image.width * image.scale / 100),
    height: gmMapCells(image.height * image.scale / 100),
  }} />
}
