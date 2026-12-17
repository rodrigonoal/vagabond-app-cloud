import { lazy, memo, Suspense, useLayoutEffect, useRef } from 'react'
import type { Portrait } from '@vagabond/domain/sprite'
import { flightWidth, portraitHeight } from './pixels'
import './sprites.css'

declare const __STARTING_PORTRAIT__: {
  width: number; height: number; palette: string[]; runs: string
}[] | null

const Sprite = lazy(async () => {
  // A first visit through the reference can lose connectivity before the sheet
  // is opened. Installed tables can still fetch the compositor from the worker.
  if (!navigator.onLine && !navigator.serviceWorker?.controller) {
    await new Promise<void>(resolve => window.addEventListener('online', () => resolve(), { once: true }))
  }
  const { Sprite } = await import('./Sprite')
  return { default: Sprite }
})
// Pick once per document. The preview never becomes a character choice or a saved portrait.
const defaults = typeof __STARTING_PORTRAIT__ === 'undefined' ? null : __STARTING_PORTRAIT__

const start = defaults?.[Math.floor(Math.random() * defaults.length)]

const StartingPortrait = memo(function StartingPortrait() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx || !start) return
    const data = atob(start.runs)
    let pixel = 0
    for (let i = 0; i < data.length; i += 2) {
      const count = data.charCodeAt(i), index = data.charCodeAt(i + 1)
      if (index) {
        ctx.fillStyle = start.palette[index]
        ctx.fillRect(pixel % start.width, Math.floor(pixel / start.width), count, 1)
      }
      pixel += count
    }
  }, [])
  return <canvas aria-hidden="true" ref={canvas} width={start?.width} height={start?.height} data-miniature data-flight={start?.width === flightWidth || undefined} className="pixel-sprite" />
})

export function SheetSprite({ portrait, imbuements, blank, form, rage }: { portrait: Portrait; form?: string; rage?: boolean; blank?: boolean; imbuements?: import('@vagabond/domain/weapon-magic').HandMagic }) {
  if (blank && start) return <StartingPortrait />
  return <Suspense fallback={<span aria-hidden="true" className="pixel-sprite" style={{ aspectRatio: '96 / ' + portraitHeight }} />}>
    {form ? <Sprite id={form} /> : <Sprite rage={rage} imbuements={imbuements} portrait={portrait} />}
  </Suspense>
}
