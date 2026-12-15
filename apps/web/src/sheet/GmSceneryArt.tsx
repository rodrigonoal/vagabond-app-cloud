import { gmScenery } from '@vagabond/domain/gm-scenery'
import type { GmSceneryId } from '@vagabond/domain/gm-scenery'
import { gmMapCells as cells } from './gm-map-geometry'

export function GmSceneryArt({ id, mirrored, faded }: { id: GmSceneryId; mirrored?: boolean; faded?: boolean }) {
  const prop = gmScenery[id]
  return <>
    <span className="gm-prop-contact" aria-hidden="true" style={{ width: cells(prop.contact) }} />
    <img className="gm-prop-art" alt="" draggable={false} src={`/environment/${id}.png`}
      style={{ width: cells(prop.width), opacity: faded ? .3 : undefined,
        transform: `translate(-${prop.anchor[0] * 100}%, -${prop.anchor[1] * 100}%) scaleX(${mirrored ? -1 : 1})` }} />
  </>
}
