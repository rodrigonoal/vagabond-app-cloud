import type { LitHands } from '@vagabond/domain/gm-lights'
import type { GmFacing } from '@vagabond/domain/gm-facing'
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
  litHands,
  id,
  variant,
  facing,
  sample,
  east = false,
}: {
  handLight?: import('@vagabond/domain/gm-lights').HandLight
  litHands?: LitHands
  portrait?: Portrait
  id?: string
  facing?: GmFacing
  variant?: number
  sample?: Sample
  east?: boolean
}) {
  if (portrait) return <HeroSprite litHands={litHands} handLight={handLight} east={east} portrait={portrait} sample={sample} />
  return (
    <Suspense fallback={<span className="pixel-sprite" aria-hidden="true" />}>
      <CreatureSprite facing={facing} east={east} variant={variant} id={id ?? ''} />
    </Suspense>
  )
})

function HeroSprite({ portrait, sample, east, litHands, handLight }: { litHands?: LitHands; handLight?: import('@vagabond/domain/gm-lights').HandLight; portrait: Portrait; sample?: Sample; east: boolean }) {
  const size = nativeSize(portrait)
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    if (sample) return drawSample(ctx, portrait, sample)
    const brush = pixels(ctx)
    adventurer({ ...brush, handLight, litHands }, portrait)
    const bounds = brush.finish(east)
    if (ctx.canvas.closest('.gm-marker')) fitCharacter(ctx.canvas, bounds)
  }, [portrait, sample, east, litHands, handLight])
  return (
    <canvas
      aria-hidden="true"
      ref={ref}
      width={size}
      height={portraitHeight}
      data-miniature
      data-flight={(!sample && size > 96) || undefined}
      className="pixel-sprite"
    />
  )
}
