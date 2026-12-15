import { gmScenery } from '@vagabond/domain/gm-scenery'
import type { GmSceneryId } from '@vagabond/domain/gm-scenery'
import { gmMapCells as cells } from './gm-map-geometry'
import type { masonryLayout } from './GmMasonry'

type Props = {
  id: GmSceneryId; mirrored?: boolean; faded?: boolean
  point: { id: number; x: number; y: number; width?: number; height?: number }
  layout: ReturnType<typeof masonryLayout>
}

export function GmSceneryArt({ id, mirrored, faded, point, layout }: Props) {
  const { x, y, width = 1, height = 1 } = point
  const key = (dx: number, dy: number) => (x + dx) + ',' + (y + dy)
  const deck = (dx: number, dy: number) => layout.decks.has(key(dx, dy))
  if (id === 'deck' || ((id === 'bridge' || id === 'footbridge') &&
    (deck(-1,0) || deck(width,0) || deck(0,-1) || deck(0,height)))) {
    return <span aria-hidden="true" className="gm-deck" style={{
      backgroundImage: 'url("/environment/deck.png")', opacity: faded ? .3 : undefined,
    }} />
  }
  if (id === 'fence' || id === 'palisade') {
    const near = (dx: number, dy: number) => layout.rails.has(key(dx,dy))
    const west = near(-1,0), east = near(1,0), north = near(0,-1), south = near(0,1)
    if (west || east || north || south) return <span className="gm-rails" aria-hidden="true"
      style={{ opacity: faded ? .3 : undefined }}>
      {(north || south) && <img alt="" src="/environment/palisade.png" draggable={false}
        style={{ height: '132%', top: north && south ? '-4%' : north ? '-48%' : '15%' }} />}
      {(west || east) && <img alt="" src="/environment/fence.png" draggable={false}
        style={{ width: '122%', left: west && east ? '-1%' : west ? '-37%' : '15%' }} />}
    </span>
  }
  const prop = gmScenery[id]
  return <>
    <span className="gm-prop-contact" aria-hidden="true" style={{ width: cells(prop.contact) }} />
    <img className="gm-prop-art" alt="" draggable={false} src={`/environment/${id}.png`}
      style={{ width: cells(prop.width), opacity: faded ? .3 : undefined,
        transform: `translate(-${prop.anchor[0] * 100}%, -${prop.anchor[1] * 100}%) scaleX(${mirrored ? -1 : 1})` }} />
  </>
}
