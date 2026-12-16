import type { LitHands } from '@vagabond/domain/gm-lights'
import type { GmFacing } from '@vagabond/domain/gm-facing'
import { emissionFilter, lightSurface, paintMask, type HandSurface } from './light-surface'
import { nativeSize } from './miniature'
import { lazy, Suspense, memo, useLayoutEffect, useRef } from 'react'
import type { Portrait } from '@vagabond/domain/sprite'
import { fitCharacter } from './map-fit'
import { drawSample, type Sample } from './sample-fit'
import { pixels, portraitHeight } from './pixels'
import { adventurer } from './adventurer'
import './sprites.css'

const CreatureSprite = lazy(() => import('./CreatureSprite'))

export const Sprite = memo(function Sprite({
  portrait,
  handLight,
  surface,
  litHands,
  id,
  variant,
  facing,
  sample,
  east = false,
}: {
  surface?: HandSurface
  handLight?: import('@vagabond/domain/gm-lights').HandLight
  litHands?: LitHands
  portrait?: Portrait
  id?: string
  facing?: GmFacing
  variant?: number
  sample?: Sample
  east?: boolean
}) {
  if (portrait)
    return (
      <HeroSprite
        surface={surface}
        litHands={litHands}
        handLight={handLight}
        east={east}
        portrait={portrait}
        sample={sample}
      />
    )
  return (
    <Suspense fallback={<span className="pixel-sprite" aria-hidden="true" />}>
      <CreatureSprite facing={facing} east={east} variant={variant} id={id ?? ''} />
    </Suspense>
  )
})

function HeroSprite({
  portrait,
  sample,
  east,
  litHands,
  handLight,
  surface,
}: {
  surface?: HandSurface
  litHands?: LitHands
  handLight?: import('@vagabond/domain/gm-lights').HandLight
  portrait: Portrait
  sample?: Sample
  east: boolean
}) {
  const masks = useRef(new Map<number, HTMLCanvasElement>())
  const size = nativeSize(portrait)
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    if (sample) return drawSample(ctx, portrait, sample)
    const brush = pixels(ctx)
    adventurer({ ...brush, handLight, litHands }, portrait)
    const bounds = brush.finish(east)
    if (surface) {
      const image = ctx.getImageData(0, 0, size, portraitHeight)
      lightSurface(image, surface)
      ctx.putImageData(image, 0, 0)
      for (const { index } of surface.sources) {
        const mask = masks.current.get(index)?.getContext('2d')
        if (mask) paintMask(mask, image, surface.mask, index)
      }
    }
    if (ctx.canvas.closest('.gm-marker')) fitCharacter(ctx.canvas, bounds)
  }, [portrait, sample, east, litHands, handLight, size, surface])
  return (
    <>
      <canvas
        aria-hidden="true"
        ref={ref}
        width={size}
        height={portraitHeight}
        data-miniature
        data-flight={(!sample && size > 96) || undefined}
        className="pixel-sprite"
      />
      {surface?.sources.map(({ index, lantern, cold }) => (
        <canvas
          key={index}
          aria-hidden="true"
          width={size}
          height={portraitHeight}
          ref={(node) => {
            if (node) masks.current.set(index, node)
            else masks.current.delete(index)
          }}
          className="gm-hand-emission"
          data-emission={cold ? 'cold' : 'warm'}
          style={{
            filter: emissionFilter(surface.soft, cold ? '#91d5ffb0' : '#ffab38c2', lantern),
            opacity: surface.soft ? 0.82 : 1,
          }}
        />
      ))}
    </>
  )
}
