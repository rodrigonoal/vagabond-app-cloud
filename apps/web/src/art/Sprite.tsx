import { nativeSize } from './miniature'
import { lazy, Suspense, memo, useLayoutEffect, useRef } from 'react'
import type { Portrait } from '@vagabond/domain/sprite'
import { pixels } from './pixels'
import { adventurer } from './adventurer'
import './sprites.css'

const CreatureSprite = lazy(() => import('./CreatureSprite'))

export const Sprite = memo(function Sprite({
  portrait,
  id,
  hairOnly = false,
  east = false,
}: {
  portrait?: Portrait
  id?: string
  hairOnly?: boolean
  east?: boolean
}) {
  if (portrait) return <HeroSprite east={east} portrait={portrait} hairOnly={hairOnly} />
  return (
    <Suspense fallback={<span className="pixel-sprite" aria-hidden="true" />}>
      <CreatureSprite east={east} id={id ?? ''} />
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
    brush.finish(east)
  }, [portrait, hairOnly, east])
  return <canvas aria-hidden="true" ref={ref} width={size} height={size} data-miniature className="pixel-sprite" />
}
