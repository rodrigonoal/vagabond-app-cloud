import {harborPortrait} from './harbor-portraits'
import type {Anatomy} from './idle-frames'
import {installIdle} from './idle'
import {watchAnatomy} from './idle-frames'
import type { LitHands } from '@vagabond/domain/gm-lights'
import type { GmFacing } from '@vagabond/domain/gm-facing'
import { emissionFilter, lightSurface, paintMask, type HandSurface } from './light-surface'
import { nativeSize } from './miniature'
import { lazy, Suspense, memo, useLayoutEffect, useRef, useState } from 'react'
import type { Portrait } from '@vagabond/domain/sprite'
import { castingTips, fitCharacter } from './map-fit'
import { drawSample, type Sample } from './sample-fit'
import { pixels, portraitHeight, type Brush } from './pixels'
import { adventurer } from './adventurer'
import { paintRage } from './rage'
import { registerGesture } from './gesture'
import { paintedBounds, playerRig, players } from '../marionette/player'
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
  rage,
  handLight,
  surface,
  litHands,
  id,
  variant,
  airborne,
  facing,
  sample,
  east = false,
}: {
  carry?: 'front' | 'grapple'
  rage?: boolean
  surface?: HandSurface
  handLight?: import('@vagabond/domain/gm-lights').HandLight
  litHands?: LitHands
  portrait?: Portrait
  imbuements?: Imbuements
  id?: string
  facing?: GmFacing
  variant?: number
  airborne?: boolean
  sample?: Sample
  east?: boolean
}) {
  const flying = portrait?.ancestry === 'harpy' && portrait.airborne
  if (portrait)
    return (
      <HeroSprite
        imbuements={carry || flying ? undefined : imbuements}
        carry={carry}
        rage={rage}
        surface={carry || flying ? undefined : surface}
        litHands={carry || flying ? undefined : litHands}
        handLight={carry || flying ? undefined : handLight}
        east={east}
        portrait={portrait}
        sample={sample}
      />
    )
  return (
    <Suspense fallback={<span className="pixel-sprite" aria-hidden="true" />}>
      <CreatureSprite airborne={airborne} facing={facing} east={east} variant={variant} id={id ?? ''} />
    </Suspense>
  )
})

const citizenTextures=new Map<string,{pixels:ImageData;bounds:ReturnType<Brush['finish']>;anatomy?:Anatomy}>()
const gripProperties = ['--grip-x', '--grip-y', '--grip-width', '--grip-height']

type HeroProps = {
  carry?: 'front' | 'grapple'
  rage?: boolean
  surface?: HandSurface
  litHands?: LitHands
  handLight?: import('@vagabond/domain/gm-lights').HandLight
  portrait: Portrait
  imbuements?: Imbuements
  sample?: Sample
  east: boolean
}

export function composeHero(ctx: CanvasRenderingContext2D,
  { portrait, east, carry, rage, litHands, handLight, surface, left, right }: HeroProps & Imbuements,
  masks: Map<string | number, HTMLCanvasElement>, onBoard: boolean) {
    const size = ctx.canvas.width
    players.delete(ctx.canvas)
    delete ctx.canvas.dataset.marionette
    ctx.canvas.dataset.mirrored = String(east)
    const map = ctx.canvas.closest<HTMLElement>('.gm-marker')
    const player = !portrait.civilian && !portrait.child && !portrait.harbor
      ? playerRig(portrait, east, carry, { handLight, litHands }) : undefined
    if (player && !onBoard && !surface && !left && !right && !rage) {
      player.paint(ctx, 'Rest', 0)
      ctx.canvas.dataset.marionette = player.flight ? 'flight' : carry ?? 'player'
      return
    }
    const cacheKey=portrait.civilian && !carry && !litHands && !handLight && !rage && !left && !right
      ? JSON.stringify([portrait,east,size,!!map]) : ''
    const saved=cacheKey && citizenTextures.get(cacheKey)
    const base: Brush = { ...pixels(ctx), handLight, litHands }
    const watch=onBoard && !saved && !carry ? watchAnatomy(base,size,portraitHeight,east,portrait.ancestry==='harpy' && !!portrait.airborne) : undefined
    const brush=watch?.brush ?? base
    const eyes: number[] = []
    if (rage) brush.eye = (x, y) => eyes.push((y + brush.rise) * size + (east ? size - 1 - x - brush.inset : x + brush.inset))
    let grip: number[] | undefined
    if (!player && carry === 'front') brush.shieldSlot = (x, y, width, height) => {
      // Shield center relative to ground, in the unscaled 96-unit map frame.
      const values = [(x + width / 2 - 48) * (east ? -1 : 1), y + height / 2 - 92, width, height]
      grip = values
    }
    const staff = !portrait.civilian && !carry && onBoard && (portrait.left === 'staff' || portrait.right === 'staff')
    const trace =
      left || right || staff
        ? traceWeapons(brush, size, east, {
            left: left ?? (staff && portrait.left === 'staff' ? 'magic' : undefined),
            right: right ?? (staff && portrait.right === 'staff' ? 'magic' : undefined),
          })
        : undefined
    let raster: ImageData | undefined
    if (player) {
      if (watch || trace || rage) adventurer(trace?.brush ?? brush, portrait)
      player.paint(ctx, 'Rest', 0)
      raster = ctx.getImageData(0, 0, size, portraitHeight)
      if (trace) player.registerMaterial(raster, trace)
      players.set(ctx.canvas, player)
      ctx.canvas.dataset.marionette = player.flight ? 'flight' : carry ?? 'player'
      if (carry === 'front') {
        const { primary, secondary } = player.rest.sockets
        const values = [(Math.min(20, primary[0]) - 48) * (east ? -1 : 1),
          primary[1] - 92, secondary[0] - primary[0], Math.abs(secondary[1] - primary[1])]
        grip = values
      }
    } else if(saved)ctx.putImageData(saved.pixels,0,0)
    else if(portrait.harbor){
      harborPortrait(brush,portrait.harbor)
      if(watch)watch.anatomy.waist=brush.rise+72
    }else if (carry === 'grapple') {
      // Draw the complete holder behind the captive. Neither equipped hand sets the contact point.
      adventurer({ ...brush, bareHand: 'right', grapple: true }, { ...portrait, right: 'fist', left: undefined, both: false })
    } else adventurer(trace?.brush ?? brush, portrait)
    const bounds = raster ? paintedBounds(raster) : saved ? saved.bounds : brush.finish(east)
    const anatomy=saved?saved.anatomy:watch?.anatomy
    if(cacheKey && !saved){
      if(citizenTextures.size>=240)citizenTextures.delete(citizenTextures.keys().next().value!)
      citizenTextures.set(cacheKey,{pixels:ctx.getImageData(0,0,size,portraitHeight),bounds,anatomy})
    }
    if (onBoard) {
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
      const image = raster ?? ctx.getImageData(0, 0, size, portraitHeight)
      const illumination = player && surface ? player.registerSurface(surface, size) : surface
      if (illumination) lightSurface(image, illumination)
      if (trace) {
        const token = Number(ctx.canvas.closest<HTMLElement>('.gm-marker')?.dataset.token) || 0
        for (const hand of ['left', 'right'] as const) {
          const element = hand === 'left' ? left : right
          const mask = masks.get(hand)?.getContext('2d')
          const glint = masks.get(hand + '-glint')?.getContext('2d')
          if (!element || !mask || !glint) continue
          const delay = -((token * 1.71 + (hand === 'left' ? 1.27 : 0)) % 3.8) + 's'
          mask.canvas.style.animationDelay = glint.canvas.style.animationDelay = delay
          paintWeapon(trace, image, hand, element, mask, glint)
        }
      }
      ctx.putImageData(image, 0, 0)
      if (illumination)
        for (const { index } of illumination.sources) {
          const mask = masks.get(index)?.getContext('2d')
          if (mask) paintMask(mask, image, illumination.mask, index)
        }
    }
    if (map && grip) grip.forEach((value, index) => map.style.setProperty(gripProperties[index], String(value)))
    return { bounds, anatomy, player, eyes, grip }
}

function HeroSprite({ portrait, imbuements, carry, rage, sample, east, litHands, handLight, surface }: HeroProps) {
  const [released,setReleased]=useState<Partial<Record<WeaponHand,import('@vagabond/domain/sprite').Prop>>>({})
  const masks = useRef(new Map<number | string, HTMLCanvasElement>())
  const aura = useRef<HTMLCanvasElement>(null)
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
    if (sample) {
      players.delete(ctx.canvas)
      delete ctx.canvas.dataset.marionette
      ctx.canvas.dataset.mirrored = String(east)
      return drawSample(ctx, portrait, sample)
    }
    const map = ctx.canvas.closest<HTMLElement>('.gm-marker')
    const result = composeHero(ctx, { portrait, east, carry, rage, litHands, handLight, surface, left, right }, masks.current, !!map)
    if(import.meta.env.DEV && !map && !carry && !rage && !surface && !left && !right && !handLight && !litHands &&
      portrait.ancestry==='human' && ctx.canvas.closest('.character-portrait-display,.look-stage') &&
      new URLSearchParams(location.search).has('vest')){
      // Keep the existing portrait until the preview is ready. Palette edits,
      // dialog close and loadout changes invalidate every earlier request.
      let current=true
      void import('../marionette/portrait').then(({paintVest})=>{
        if(current)paintVest(ctx,portrait,east)
      }).catch(error=>console.warn('Vest preview unavailable',error))
      return ()=>{current=false}
    }
    if (!result) return
    const { bounds, anatomy, player, eyes } = result
    if (rage && aura.current) paintRage(aura.current, ctx, eyes)
    if (map) {
      registerGesture(ctx.canvas, carry || (portrait.ancestry === 'harpy' && portrait.airborne) ? undefined : { portrait, east, handLight, litHands })
      fitCharacter(ctx.canvas, bounds)
    }
    if(anatomy)return installIdle(ctx,portrait.ancestry??'',anatomy,0,player)
    if (carry === 'front' && map) return () => {
      for (const key of gripProperties) map.style.removeProperty(key)
    }
  }, [portrait, carry, rage, sample, east, litHands, handLight, size, surface, left, right])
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
          data-padded={size > 96 ? size : undefined}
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
        data-child={portrait.child||undefined}
        data-harbor={portrait.harbor}
        data-miniature
        data-flight={(!sample && portrait.ancestry === 'harpy' && portrait.airborne) || undefined}
        data-padded={!sample && size > 96 ? size : undefined}
        className="pixel-sprite"
      />
      {rage && <canvas ref={aura} data-padded={size > 96 ? size : undefined} className="gm-hand-emission gm-rage" aria-hidden="true" width={size} height={portraitHeight} />}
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
          data-padded={size > 96 ? size : undefined}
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
