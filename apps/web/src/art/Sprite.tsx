import { nativeSize } from './miniature'
import { lazy, Suspense, memo, useLayoutEffect, useRef } from 'react'
import type { Portrait } from '@vagabond/domain/sprite'
import { fitMiniature } from './map-fit'
import { pixels } from './pixels'
import { adventurer } from './adventurer'
import './sprites.css'

const CreatureSprite = lazy(() => import('./CreatureSprite'))

export const Sprite = memo(function Sprite({
  portrait,
  id,
  variant,
  hairOnly = false,
  east = false,
}: {
  portrait?: Portrait
  id?: string
  variant?: number
  hairOnly?: boolean
  east?: boolean
}) {
  if (portrait) return <HeroSprite east={east} portrait={portrait} hairOnly={hairOnly} />
  return (
    <Suspense fallback={<span className="pixel-sprite" aria-hidden="true" />}>
      <CreatureSprite east={east} variant={variant} id={id ?? ''} />
    </Suspense>
  )
})

function HeroSprite({ portrait, hairOnly, east }: { portrait: Portrait; hairOnly: boolean; east: boolean }) {
  const size = nativeSize(portrait)
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    const brush = pixels(ctx)
    adventurer(brush, portrait, false, hairOnly)
    const bounds = brush.finish(east)
    if (ctx.canvas.closest('.gm-marker')) fitMiniature(ctx.canvas, bounds, east, { scale: 0.95 })
  }, [portrait, hairOnly, east])
  return (
    <canvas aria-hidden="true" ref={ref} width={size} height={size} data-miniature className="pixel-sprite" />
  )
}
