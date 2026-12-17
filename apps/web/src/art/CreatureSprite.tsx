import type { GmFacing } from '@vagabond/domain/gm-facing'
import { monsterPlate } from './monster-render'
import { useLayoutEffect, useRef } from 'react'
import { fitCharacter, fitMiniature, keepDepartingInk, type ArtFit } from './map-fit'
import { pixels, portraitHeight } from './pixels'
import { creature, creatureCanvas } from './creatures'
import winter from './titio-fit.json'
import registrations from './creature-fit.json'

const fits: Record<string, ArtFit & { key?: string }> = { ...registrations, ...winter }

export default function CreatureSprite({
  id,
  east,
  facing,
  variant = 0,
}: {
  id: string
  facing?: GmFacing
  east: boolean
  variant?: number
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
    const fit = fits[id + '/' + variant] ?? fits[id] ?? { scale: 0.95 }
    function resize(width: number, height: number) {
      if (!canvas) return
      canvas.width = width
      canvas.height = height
      canvas.toggleAttribute('data-wide', width > height * 1.35)
    }
    const map = canvas.closest('.gm-marker')
    const drawIndexed = () => {
      const [width, height] = creatureCanvas(id)
      resize(width, height)
      const brush = pixels(ctx)
      creature(brush, id)
      const bounds = brush.finish(east)
      canvas.dataset.art = fit.key ? 'fallback' : 'indexed'
      canvas.toggleAttribute('data-flight', height === portraitHeight && width > 96)
      if (map && height === portraitHeight) fitCharacter(canvas, bounds)
      else if (map) fitMiniature(canvas, bounds, east, fit)
    }
    if (!fit.key) {
      drawIndexed()
      return
    }
    const plate = monsterPlate(id, facing) ?? fit.key
    const mirror = east && (plate === fit.key || plate.endsWith('-west'))
    const image = new Image()
    const draw = () => {
      const { naturalWidth: width, naturalHeight: height } = image
      resize(width, height)
      canvas.removeAttribute('data-flight')
      if (mirror) ctx.setTransform(-1, 0, 0, 1, width, 0)
      ctx.drawImage(image, 0, 0)
      canvas.dataset.art = plate
      // All lossless masters have a two-pixel safety margin.
      if (map) fitMiniature(canvas, { left: 2, top: 2, right: width - 2, bottom: height - 2 }, mirror, fit)
    }
    image.src = new URL('/miniatures/' + plate + '.webp', document.baseURI).href
    if (image.complete) {
      if (image.naturalWidth) draw()
      else drawIndexed()
      return
    }
    drawIndexed()
    image.onload = draw
    image.onerror = drawIndexed
    return () => {
      image.onload = image.onerror = null
    }
  }, [id, east, variant, facing])
  return <canvas aria-hidden="true" ref={ref} data-miniature className="pixel-sprite" />
}
