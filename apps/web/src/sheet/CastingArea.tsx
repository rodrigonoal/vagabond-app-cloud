import { useId } from 'react'
import { gmAreaBounds } from '@vagabond/domain/gm-area-geometry'
import type { DeliveryId } from '@vagabond/domain/spell-calculator'
import { DeliveryDiagram } from './DeliveryDiagram'

/** One SVG unit is one square on the desk. Off the map there are no target positions. */
export function CastingArea({ delivery, steps, widthSteps, heightSteps }: {
  delivery: DeliveryId; steps: number; widthSteps: number; heightSteps: number
}) {
  const pattern = useId()
  if (delivery === 'touch' || delivery === 'remote' || delivery === 'imbue' || delivery === 'glyph') {
    return <DeliveryDiagram delivery={delivery} />
  }
  const bounds = gmAreaBounds({ tool: delivery, steps, widthSteps, heightSteps, origin: { x: 0, y: 0 }, end: { x: 1, y: 0 } })
  if (!bounds) return <DeliveryDiagram delivery={delivery} />
  const { width, height, cubes, forward } = bounds
  const x = forward !== undefined ? .5 + forward : cubes ? 0 : .5 - width / 2
  const y = cubes ? 0 : .5 - height / 2
  const centerX = x + width / 2 - (forward ? .5 : 0)
  const centerY = y + height / 2
  const span = Math.max(5, height + 1, (width + 3) / 2)
  const viewBox = [centerX - span, centerY - span / 2, span * 2, span].join(' ')
  return <svg viewBox={viewBox} className="casting-preview" aria-hidden="true">
    <defs>
      <pattern id={pattern} patternUnits="userSpaceOnUse" width="1" height="1">
        <path d="M1 0H0V1" stroke="#719894" strokeWidth=".025" fill="none" />
      </pattern>
    </defs>
    <rect x={centerX - span} y={centerY - span / 2} width={span*2} height={span} fill={`url(#${pattern})`} />
    <g fill="#4dd6c2" fillOpacity=".42" stroke="#a2ffe5" strokeWidth=".045">
      {delivery === 'cone' ? <polygon points={`${x},0.5 ${x+width},${y} ${x+width},${y+height}`} />
        : cubes ? Array.from({ length: cubes }, (_, i) => <rect key={i} x={i % width} y={Math.floor(i / width)} width={1} height={1} />)
          : delivery === 'line' ? <rect x={x} y={y} width={width} height={height} />
            : <ellipse cx={centerX} cy={centerY} rx={width/2} ry={height/2} />}
    </g>
    {!cubes && <circle cx=".5" cy=".5" r=".28" fill="#b22f25" stroke="#fff4db" strokeWidth=".06" />}
  </svg>
}
