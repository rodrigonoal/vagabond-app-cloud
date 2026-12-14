import { useLayoutEffect, useRef } from 'react'
import { fitMiniature, type ArtFit } from './map-fit'
import { pixels } from './pixels'
import { creature, creatureCanvas } from './creatures'
import registrations from './creature-fit.json'

const fits: Record<string, ArtFit & { key?: string }> = registrations

export default function CreatureSprite({
  id,
  east,
  variant = 0,
}: {
  id: string
  east: boolean
  variant?: number
}) {
  const ref = useRef<HTMLCanvasElement>(null)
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
      if (map) fitMiniature(canvas, bounds, east, fit)
      canvas.dataset.art = fit.key ? 'fallback' : 'indexed'
    }
    if (!fit.key) {
      drawIndexed()
      return
    }
    const image = new Image()
    const draw = () => {
      const { naturalWidth: width, naturalHeight: height } = image
      resize(width, height)
      if (east) ctx.setTransform(-1, 0, 0, 1, width, 0)
      ctx.drawImage(image, 0, 0)
      // All lossless masters have a two-pixel safety margin.
      if (map) fitMiniature(canvas, { left: 2, top: 2, right: width - 2, bottom: height - 2 }, east, fit)
      canvas.dataset.art = fit.key
    }
    image.src = new URL('miniatures/' + fit.key + '.webp', document.baseURI).href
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
  }, [id, east, variant])
  return <canvas aria-hidden="true" ref={ref} data-miniature className="pixel-sprite" />
}
