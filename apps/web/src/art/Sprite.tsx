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
}: {
  portrait?: Portrait
  id?: string
  hairOnly?: boolean
}) {
  if (portrait) return <HeroSprite portrait={portrait} hairOnly={hairOnly} />
  return (
    <Suspense fallback={<span className="pixel-sprite" aria-hidden="true" />}>
      <CreatureSprite id={id ?? ''} />
    </Suspense>
  )
})

function HeroSprite({ portrait, hairOnly }: { portrait: Portrait; hairOnly: boolean }) {
  const size = nativeSize(portrait)
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    const brush = pixels(ctx)
    adventurer(brush, portrait, false, hairOnly)
    brush.finish()
  }, [portrait, hairOnly])
  return <canvas aria-hidden="true" ref={ref} width={size} height={size} data-miniature className="pixel-sprite" />
}
