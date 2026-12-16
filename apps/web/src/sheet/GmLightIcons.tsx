import { lightTiles } from '../art/hand-light'
import { useLayoutEffect, useRef } from 'react'
import { emissionFilter, paintMask } from '../art/light-surface'
import { iconRise, lightPosition, portableWidth } from './gm-light-model'
import type { LightCarrier, LightField } from '@vagabond/domain/gm-lights'
import { sceneDepth } from './gm-environment'
import { gmMapCells as cells } from './gm-map-geometry'
import type { Ground } from './GmRelief'
import { plate, fixed } from '../art/miniature'
import kit from '../art/atlas/harpy-poses.json'

const portable = lightTiles(plate(kit.lights))
function Portable({ lantern, cold, soft }: { lantern: boolean; cold: boolean; soft: boolean }) {
  const emission = useRef<HTMLCanvasElement>(null)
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
    const cutout = emission.current?.getContext('2d')
    if (cutout) {
      const mask = Uint8Array.from(portable.mask[lantern ? 1 : 0].flatMap((row) => [...row]))
      paintMask(cutout, ctx.getImageData(0, 0, tile[0].length, tile.length), mask, 0)
    }
  }, [tile, lantern])
  return (
    <>
      <canvas ref={ref} width={tile[0].length} height={tile.length} />
      <canvas
        ref={emission}
        width={tile[0].length}
        height={tile.length}
        data-emission={cold ? 'cold' : 'warm'}
        style={{ filter: emissionFilter(soft, cold ? '#91d5ffb0' : '#ffab38c2', lantern), opacity: soft ? 0.82 : 1 }}
      />
    </>
  )
}

export function GmLightIcons({
  actors,
  attached,
  soft,
  field,
  ground,
}: {
  actors: readonly LightCarrier[]
  attached: ReadonlySet<number>
  soft: boolean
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
        if (attached.has(i)) return null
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
              width: handheld ? cells(portableWidth) : undefined,
              zIndex: Math.round(sceneDepth(actor.y - lift, actor.height ?? 1, 'hero')) + 1,
              transform: 'translate(-50%,-50%) translateY(' + cells(-iconRise(fixed, !!handheld)) + ')',
            }}
          >
            {handheld ? <Portable soft={soft} lantern={handheld === 'lantern'} cold={cold} /> : <i />}
          </span>
        )
      })}
    </>
  )
}
