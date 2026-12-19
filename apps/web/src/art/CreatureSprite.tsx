import {installIdle} from './idle'
import {physicalWings} from './idle-profile'
import {watchAnatomy,type Anatomy} from './idle-frames'
import { gmProfileSize } from '@vagabond/domain/gm-size'
import { finishCreature } from './creature-materials'
import type { GmFacing } from '@vagabond/domain/gm-facing'
import { monsterPlate } from './monster-render'
import { memo, useLayoutEffect, useRef } from 'react'
import { fitCharacter, fitMiniature, keepDepartingInk, sourcePlate, type ArtFit } from './map-fit'
import { pixels, portraitHeight } from './pixels'
import { creature, creatureCanvas } from './creatures'
import winter from './titio-fit.json'
import registrations from './creature-fit.json'

export const fits: Record<string, ArtFit & { key?: string }> = { ...registrations, ...winter }

function CreatureSprite({
  id,
  east,
  facing,
  airborne = false,
  variant = 0,
}: {
  id: string
  facing?: GmFacing
  east: boolean
  variant?: number
  airborne?: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const ink = ref.current
    if (ink) return () => keepDepartingInk(ink)
  }, [])
  useLayoutEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const map = canvas.closest('.gm-marker')
    const registration = fits[id + '/' + variant] ?? fits[id] ?? { scale: 0.95 }
    // Small and Medium both occupy one cell. Scale only the painted bounds,
    // keeping the same selection area, movement footprint and portrait.
    const small = map && gmProfileSize({ profileId: id, variant }) === 'small'
    const fit = small ? { ...registration, scale: registration.scale * .62 } : registration
    function resize(width: number, height: number) {
      if (!canvas) return
      canvas.width = width
      canvas.height = height
      canvas.toggleAttribute('data-wide', width > height * 1.35)
    }
    let cleanup: (() => void) | undefined
    function finish(mirror: boolean,anatomy?:Anatomy,pad=0) {
      if (!ctx) return
      ctx.canvas.dataset.profile = id
      if (!map) return
      ctx.canvas.dataset.mirrored = String(mirror)
      const finish=finishCreature(ctx,id)
      const stop=installIdle(ctx,id,anatomy,pad)
      cleanup=()=>{stop?.();finish?.()}
    }
    const drawIndexed = () => {
      cleanup?.()
      sourcePlate.delete(canvas)
      const [width, height] = creatureCanvas(id, airborne)
      resize(width, height)
      const brush = pixels(ctx)
      const watch=map && height===portraitHeight ? watchAnatomy(brush,width,height,east,id==='harpy' && airborne) : undefined
      creature(watch?.brush??brush, id, airborne)
      const bounds = brush.finish(east)
      canvas.dataset.art = fit.key ? 'fallback' : 'indexed'
      canvas.toggleAttribute('data-flight', id === 'harpy' && airborne && height === portraitHeight)
      finish(east,watch?.anatomy)
      if (map && !small && height === portraitHeight) fitCharacter(canvas, bounds)
      else if (map) fitMiniature(canvas, bounds, east, fit)
    }
    if (!fit.key) {
      drawIndexed()
      return cleanup
    }
    const plate = monsterPlate(id, facing) ?? fit.key
    const mirror = east && (plate === fit.key || plate.endsWith('-west'))
    const image = new Image()
    const draw = () => {
      const { naturalWidth: width, naturalHeight: height } = image
      cleanup?.()
      const pad=map && airborne && physicalWings(id) ? Math.ceil(Math.max(width,height)*.12) : 0
      resize(width+2*pad,height+2*pad)
      canvas.removeAttribute('data-flight')
      if (mirror) ctx.setTransform(-1, 0, 0, 1, width+2*pad, 0)
      ctx.drawImage(image,pad,pad)
      if (map && !pad) sourcePlate.set(canvas, image)
      else sourcePlate.delete(canvas)
      canvas.dataset.art = plate
      finish(mirror,undefined,pad)
      // All lossless masters have a two-pixel safety margin.
      if (map) fitMiniature(canvas, { left: pad+2, top: pad+2, right: width+pad-2, bottom: height+pad-2 }, mirror, fit)
    }
    image.src = new URL('/miniatures/' + plate + '.webp', document.baseURI).href
    if (image.complete) {
      if (image.naturalWidth) draw()
      else drawIndexed()
      return cleanup
    }
    drawIndexed()
    image.onload = draw
    image.onerror = drawIndexed
    return () => {
      cleanup?.()
      image.onload = image.onerror = null
    }
  }, [id, east, variant, facing, airborne])
  return <canvas aria-hidden="true" ref={ref} data-miniature className="pixel-sprite" />
}

export default memo(CreatureSprite)
