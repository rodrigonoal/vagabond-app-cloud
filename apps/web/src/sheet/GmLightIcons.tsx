import { lightTiles } from '../art/hand-light'
import { useLayoutEffect, useRef } from 'react'
import { lightPosition } from './gm-light-model'
import type { LightCarrier, LightField, HandLight } from '@vagabond/domain/gm-lights'
import { sceneDepth } from './gm-environment'
import { gmMapCells as cells } from './gm-map-geometry'
import type { Ground } from './GmRelief'
import { plate, fixed } from '../art/miniature'
import kit from '../art/atlas/harpy-poses.json'

const portable = lightTiles(plate(kit.lights))
function Portable({ lantern, cold }: { lantern: boolean; cold: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const tile = portable[cold ? 'cold' : 'warm'][lantern ? 1 : 0]
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    tile.forEach((row, y) =>
      row.forEach((v, x) => {
        if (v === 255) return
        ctx.fillStyle = fixed[v]
        ctx.fillRect(x, y, 1, 1)
      }),
    )
  }, [tile])
  return <canvas ref={ref} width={tile[0].length} height={tile.length} />
}

export function GmLightIcons({
  actors,
  hands,
  field,
  ground,
}: {
  actors: readonly LightCarrier[]
  hands: ReadonlyMap<number, HandLight>
  field: LightField
  ground: Ground
}) {
  return (
    <>
      {field.emitters.map((emitter, i) => {
        const { source, carrier } = emitter
        const actor = actors.find((a) => a.id === carrier)!
        const { handheld, style, x, y } = lightPosition(actor, emitter)
        if (!style || style === 'none') return null
        if (handheld && Object.values(hands.get(carrier) ?? {}).some((tone) => tone !== 'off')) return null
        const fixed = actor.kind === 'light'
        const cold = source.id === 'torch-frigidflame'
        const color = source.color ?? (cold ? '#87dfff' : '#ffb138')
        const lift = ground.base(actor, actor)
        return (
          <span
            key={i}
            data-light-icon={style}
            data-carrier={carrier}
            aria-hidden="true"
            style={{
              left: cells(x),
              top: cells((y - lift) * ground.pitch),
              color,
              zIndex: Math.round(sceneDepth(actor.y - lift, actor.height ?? 1, 'hero')) + 1,
              transform: 'translate(-50%,-50%) translateY(' + cells(fixed ? -0.14 : handheld ? -0.32 : -0.74) + ')',
            }}
          >
            {handheld ? <Portable lantern={handheld === 'lantern'} cold={cold} /> : <i />}
          </span>
        )
      })}
    </>
  )
}
