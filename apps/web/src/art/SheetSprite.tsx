import { lazy, memo, Suspense, useLayoutEffect, useRef } from 'react'
import type { Portrait } from '@vagabond/domain/sprite'
import { portraitHeight } from './pixels'
import './sprites.css'

declare const __STARTING_PORTRAIT__: {
  width: number; height: number; portrait: Portrait; palette: string[]; indices: string
} | null

const Sprite = lazy(async () => {
  // A first visit through the reference can lose connectivity before the sheet
  // is opened. Installed tables can still fetch the compositor from the worker.
  if (!navigator.onLine && !navigator.serviceWorker?.controller) {
    await new Promise<void>(resolve => window.addEventListener('online', () => resolve(), { once: true }))
  }
  const { Sprite } = await import('./Sprite')
  return { default: Sprite }
})
const start = typeof __STARTING_PORTRAIT__ === 'undefined' ? null : __STARTING_PORTRAIT__

const StartingPortrait = memo(function StartingPortrait() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx || !start) return
    const data = atob(start.indices)
    for (let i = 0; i < data.length; i++) {
      const index = data.charCodeAt(i)
      if (index === 0) continue
      ctx.fillStyle = start.palette[index]
      ctx.fillRect(i % start.width, Math.floor(i / start.width), 1, 1)
    }
  }, [])
  return <canvas aria-hidden="true" ref={canvas} width={start?.width} height={start?.height} data-miniature className="pixel-sprite" />
})

export function SheetSprite({ portrait, imbuements }: { portrait: Portrait; imbuements?: import('@vagabond/domain/weapon-magic').HandMagic }) {
  if (!imbuements && start && JSON.stringify(portrait) === JSON.stringify(start.portrait)) return <StartingPortrait />
  return <Suspense fallback={<span aria-hidden="true" className="pixel-sprite" style={{ aspectRatio: '96 / ' + portraitHeight }} />}>
    <Sprite imbuements={imbuements} portrait={portrait} />
  </Suspense>
}
