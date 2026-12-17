import type { LitHands } from '@vagabond/domain/gm-lights'
import type { GmFacing } from '@vagabond/domain/gm-facing'
import { emissionFilter, lightSurface, paintMask, type HandSurface } from './light-surface'
import { nativeSize } from './miniature'
import { lazy, Suspense, memo, useLayoutEffect, useRef, useState } from 'react'
import type { Portrait } from '@vagabond/domain/sprite'
import { carryForeground, castingTips, fitCharacter } from './map-fit'
import { drawSample, type Sample } from './sample-fit'
import { pixels, portraitHeight, type Brush, type CarryPose } from './pixels'
import { adventurer } from './adventurer'
import {
  canGlow,
  paintWeapon,
  traceWeapons,
  weaponGlow,
  type Imbuements,
  type WeaponHand,
} from './weapon-light'
import './sprites.css'

const CreatureSprite = lazy(() => import('./CreatureSprite'))

export const Sprite = memo(function Sprite({
  portrait,
  imbuements,
  carry,
  handLight,
  surface,
  litHands,
  id,
  variant,
  facing,
  sample,
  east = false,
}: {
  carry?: CarryPose
  surface?: HandSurface
  handLight?: import('@vagabond/domain/gm-lights').HandLight
  litHands?: LitHands
  portrait?: Portrait
  imbuements?: Imbuements
  id?: string
  facing?: GmFacing
  variant?: number
  sample?: Sample
  east?: boolean
}) {
  if (portrait)
    return (
      <HeroSprite
        imbuements={carry ? undefined : imbuements}
        carry={carry}
        surface={carry ? undefined : surface}
        litHands={carry ? undefined : litHands}
        handLight={carry ? undefined : handLight}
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

const gripProperties = ['--grip-x', '--grip-y', '--grip-ax', '--grip-ay', '--grip-bx', '--grip-by']

function carryLayers(brush: Brush, canvas: HTMLCanvasElement, marker: HTMLElement, pose: CarryPose, east: boolean) {
  const fists = document.createElement('canvas')
  fists.width = canvas.width
  fists.height = canvas.height
  fists.className = 'gm-carry-grip'
  fists.setAttribute('aria-hidden', 'true')
  fitCharacter(fists)
  const foreground = pixels(fists.getContext('2d')!)
  let front = false
  brush.carry = pose
  brush.layer = layer => { front = layer === 'grip' }
  const paint = brush.box
  brush.box = (...args) => {
    paint(...args)
    if (front) foreground.box(...args)
  }
  brush.grips = ([[ax, ay], [bx, by]]) => {
    const x = (n: number) => (n - 48) * (east ? -1 : 1)
    const points = [x((ax + bx) / 2), (ay + by) / 2 - 92, x(ax), ay - 92, x(bx), by - 92]
    gripProperties.forEach((name, i) => marker.style.setProperty(name, String(points[i])))
  }
  return () => {
    foreground.finish(east)
    carryForeground.set(canvas, fists)
  }
}

function HeroSprite({
  portrait,
  imbuements,
  carry,
  sample,
  east,
  litHands,
  handLight,
  surface,
}: {
  carry?: CarryPose
  surface?: HandSurface
  litHands?: LitHands
  handLight?: import('@vagabond/domain/gm-lights').HandLight
  portrait: Portrait
  imbuements?: Imbuements
  sample?: Sample
  east: boolean
}) {
  const [released,setReleased]=useState<Partial<Record<WeaponHand,import('@vagabond/domain/sprite').Prop>>>({})
  const masks = useRef(new Map<number | string, HTMLCanvasElement>())
  const size = nativeSize(portrait, !!carry)
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(()=>{
    const marker=ref.current?.closest('.gm-marker')
    if(!marker)return
    const hide=(event:Event)=>{
      const {hand,prop,duration}=(event as CustomEvent<{hand:WeaponHand;prop:import('@vagabond/domain/sprite').Prop;duration:number}>).detail
      setReleased(old=>({...old,[hand]:prop}))
      window.setTimeout(()=>setReleased(old=>({...old,[hand]:undefined})),duration)
    }
    marker.addEventListener('gm-release',hide)
    return ()=>marker.removeEventListener('gm-release',hide)
  },[])
  for(const hand of ['left','right'] as const)if(released[hand]&&released[hand]===portrait[hand]){
    portrait={...portrait,[hand]:undefined,both:false}
  }
  const left =
    !sample && imbuements?.left && canGlow(portrait.left) && !portrait.both ? imbuements.left : undefined
  const right = !sample && imbuements?.right && canGlow(portrait.right) ? imbuements.right : undefined
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    ctx.canvas.dataset.mirrored = String(east)
    if (sample) return drawSample(ctx, portrait, sample)
    const map = ctx.canvas.closest<HTMLElement>('.gm-marker')
    const brush: Brush = { ...pixels(ctx), handLight, litHands }
    const finishCarry = carry && map ? carryLayers(brush, ctx.canvas, map, carry, east) : undefined
    const staff = !carry && map && (portrait.left === 'staff' || portrait.right === 'staff')
    const trace =
      left || right || staff
        ? traceWeapons(brush, size, east, {
            left: left ?? (staff && portrait.left === 'staff' ? 'magic' : undefined),
            right: right ?? (staff && portrait.right === 'staff' ? 'magic' : undefined),
          })
        : undefined
    adventurer(trace?.brush ?? brush, portrait)
    const bounds = brush.finish(east)
    if (map) {
      castingTips.delete(ctx.canvas)
      if (trace)
        castingTips.set(
          ctx.canvas,
          (['right', 'left'] as const).flatMap((hand) => {
            const staff = portrait[hand] === 'staff'
            const code = hand === 'right' ? 2 : 1,
              first = trace.owner.indexOf(code)
            if (first < 0) return []
            const end = staff ? trace.owner.length : Math.min(trace.owner.length, (Math.floor(first / size) + 4) * size)
            let x = 0,
              y = 0,
              n = 0
            for (let i = first; i < end; i++)
              if (trace.owner[i] === code) {
                x += (i % size) + 0.5
                y += Math.floor(i / size) + 0.5
                n++
              }
            return [{ x: x / n, y: y / n, staff, element: hand === 'right' ? right : left }]
          }),
        )
    }
    if (surface || left || right) {
      const image = ctx.getImageData(0, 0, size, portraitHeight)
      if (surface) lightSurface(image, surface)
      if (trace) {
        const token = Number(ctx.canvas.closest<HTMLElement>('.gm-marker')?.dataset.token) || 0
        for (const hand of ['left', 'right'] as const) {
          const element = hand === 'left' ? left : right
          const mask = masks.current.get(hand)?.getContext('2d')
          const glint = masks.current.get(hand + '-glint')?.getContext('2d')
          if (!element || !mask || !glint) continue
          const delay = -((token * 1.71 + (hand === 'left' ? 1.27 : 0)) % 3.8) + 's'
          mask.canvas.style.animationDelay = glint.canvas.style.animationDelay = delay
          paintWeapon(trace, image, hand, element, mask, glint)
        }
      }
      ctx.putImageData(image, 0, 0)
      if (surface)
        for (const { index } of surface.sources) {
          const mask = masks.current.get(index)?.getContext('2d')
          if (mask) paintMask(mask, image, surface.mask, index)
        }
    }
    finishCarry?.()
    if (map) fitCharacter(ctx.canvas, bounds)
    if (carry && map) return () => {
      carryForeground.delete(ctx.canvas)
      for (const key of gripProperties) map.style.removeProperty(key)
    }
  }, [portrait, carry, sample, east, litHands, handLight, size, surface, left, right])
  const weapon = (hand: WeaponHand, element: Imbuements[WeaponHand]) =>
    element &&
    [false, true].map((spark) => {
      const key = hand + (spark ? '-glint' : '')
      return (
        <canvas
          key={key}
          aria-hidden="true"
          width={size}
          height={portraitHeight}
          ref={(node) => {
            if (node) masks.current.set(key, node)
            else masks.current.delete(key)
          }}
          className="gm-hand-emission gm-weapon-light"
          data-imbued-hand={spark ? undefined : hand}
          data-weapon-glint={spark ? hand : undefined}
          data-element={element}
          style={{
            filter: emissionFilter(!!surface?.soft, weaponGlow(element) + (spark ? 'e6' : 'bd'), spark),
          }}
        />
      )
    })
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
      {weapon('left', left)}
      {weapon('right', right)}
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
