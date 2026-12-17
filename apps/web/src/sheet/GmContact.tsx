import { useLayoutEffect, useRef } from 'react'
import type { Contact } from './gm-contact'
import './gm-contact.css'

// Copy only short, intermittent scanlines from the existing rendered ink.
// An image load or a new facing invalidates the reflection, never a timer.
export function GmContact({ contact }: { contact: Contact }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const canvas = ref.current
    const marker = canvas?.parentElement?.parentElement
    if (!canvas || !marker || !contact.reflection) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const paint = () => {
      const ink = marker.querySelector<HTMLCanvasElement>('canvas.pixel-sprite')
      if (!ink || !ink.width || !ink.height) return
      const margin = parseFloat(marker.style.getPropertyValue('--ink-margin')) || 0
      const bottom = Math.round(ink.height * (1 - margin / 100))
      ctx.clearRect(0, 0, 64, 16)
      ctx.imageSmoothingEnabled = false
      const ice = contact.material === 'ice'
      for (let j = 0; j < 16; j++) {
        if (j === 3 || j === 9 || j === 12) continue
        const src = bottom - Math.round(ink.height * (contact.depth * 0.68 + 0.021 * j)) - 1
        ctx.globalAlpha = (1 - j / 16) * (j % 3 === 0 ? 0.52 : 1)
        ctx.drawImage(ink, 0, src, ink.width, 2, ice ? 0 : (j % 4) - 2, j, 64, 1)
      }
      for (const blade of marker.querySelectorAll<HTMLCanvasElement>('canvas[data-imbued-hand]')) {
        if (!blade.width) continue
        ctx.globalAlpha = 0.83
        for (let j = 2; j < 16; j += 2)
          ctx.drawImage(
            blade,
            0,
            Math.floor(blade.height * (1 - j / 16)),
            blade.width,
            Math.ceil(blade.height / 10),
            (j % 3) - 1,
            j,
            64,
            1,
          )
      }
    }
    marker.addEventListener('gm-ink', paint)
    paint()
    return () => marker.removeEventListener('gm-ink', paint)
  }, [contact.depth, contact.material, contact.reflection])
  if (!contact.depth && !contact.reflection) return null
  return (
    <span className="gm-contact" aria-hidden="true">
      {contact.reflection > 0 && <canvas ref={ref} width={64} height={16} />}
    </span>
  )
}
