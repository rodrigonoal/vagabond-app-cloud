import { gmCellCenter } from '@vagabond/domain/gm-grid'
import { projectedArea } from '../battlefield/area'
import type { Guides } from '../battlefield/tactical'
import type { Ground } from './GmRelief'

// Draw in the same one-cell coordinates as the WebGL tactical layer.
// The caller supplies the authorized recipients, including for a remote cast.
export function GmCastGuide({ cast, ground, hex }: {
  cast: NonNullable<Guides['cast']>; ground: Ground; hex: boolean
}) {
  const { area, marks, cubes } = cast
  const { pitch, shift } = ground
  const shape = area && projectedArea(area, ground, area.origin, 'straight')
  const cells = cubes?.map(cell => ({ x: cell.x, y: cell.y - shift(cell) })) ?? shape?.cells
  const source = area && ['cone', 'line', 'aura'].includes(area.tool) && area.origin
  if (!shape && !cells && !marks.length) return null
  return <div className="gm-cast-guide" data-cast={area?.tool ?? 'ring'} aria-hidden="true">
    <svg viewBox="0 0 1 1" stroke="#affbff" fill="#42c7ff" fillOpacity=".23" strokeWidth="2" strokeLinejoin="round">
      {cells ? cells.map(({x, y}, i) => <rect key={i} x={x} y={y * pitch} width="1" height={pitch} />)
        : shape?.points ? <polygon points={shape.points.join(' ')} />
        : shape?.round ? <ellipse cx={shape.x} cy={shape.y} rx={shape.w / 2} ry={shape.h / 2} />
        : shape?.w !== undefined && <rect x={shape.x - shape.w / 2} y={shape.y - shape.h / 2} width={shape.w} height={shape.h} />}
      {source && <ellipse cx={source.x + .5} cy={(source.y + .74 - shift(source)) * pitch} rx=".46" ry={.29 * pitch} />}
      {marks.map((token, i) => {
        const { width = 1, height = 1 } = token
        const center = gmCellCenter(token, hex)
        return <ellipse key={i} data-recipient="" stroke="#ffdf84" fill="#ffc45a"
          cx={center.x + (width - 1) / 2} cy={(center.y + (height - 1) / 2 + (hex ? 0 : .21) - ground.base(token, token)) * pitch}
          rx={width * .42} ry={height * .30 * pitch} />
      })}
    </svg>
  </div>
}
