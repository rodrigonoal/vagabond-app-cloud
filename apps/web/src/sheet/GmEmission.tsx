import { useLayoutEffect, useRef } from 'react'
import type { CSSProperties } from 'react'
import { emissionFilter } from '../art/light-surface'
import { maskPixels, masks, type Emission } from './gm-emission'

// Sample the bundled local plate only once per combination of lit panes.
// Draw above its shaded counterpart at exactly the same scale and depth.
const cache = new Map<string, ImageData>()
export function GmEmission({
  name,
  emission,
  style,
  obscures,
}: {
  name: string
  emission?: Emission
  style?: CSSProperties
  obscures?: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const fixture = name === 'sconce' || name === 'lantern'
  const modes = emission && (fixture ? [emission.lamp] : emission.panes)
  const key = name + '-' + modes?.join('-')
  useLayoutEffect(() => {
    const canvas = ref.current
    const base = canvas?.previousElementSibling
    if (!canvas || !(base instanceof HTMLImageElement) || !modes) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const paint = () => {
      if (!base.naturalWidth) return
      canvas.width = base.naturalWidth
      canvas.height = base.naturalHeight
      let image = cache.get(key)
      if (!image) {
        ctx.drawImage(base, 0, 0)
        const original = ctx.getImageData(0, 0, canvas.width, canvas.height)
        image = new ImageData(maskPixels(name, modes, canvas.width, original.data), canvas.width, canvas.height)
        cache.set(key, image)
      }
      ctx.putImageData(image, 0, 0)
    }
    if (base.complete) paint()
    else base.addEventListener('load', paint)
    return () => base.removeEventListener('load', paint)
  }, [key])
  if (!modes?.length || !masks[name]) return null
  const on = modes.some((m) => m !== 'closed')
  const color = modes.includes('warm') ? '#ffab38c2' : modes.includes('magic') ? '#91d5ff78' : '#95dfff60'
  return (
    <canvas
      aria-hidden="true"
      ref={ref}
      data-mask={name}
      data-emission={modes.join(' ')}
      data-obscures={obscures}
      className={'gm-light-mask ' + (on ? 'gm-prop-emission' : 'gm-unlit')}
      style={{
        ...style,
        filter: on
          ? emissionFilter(!!emission?.soft, color, ['pierLamp', 'streetlamp', 'lantern', 'sconce'].includes(name))
          : 'none',
        opacity: (Number(style?.opacity) || (obscures ? 0.31 : 1)) * (on && emission?.soft ? 0.82 : 1),
      }}
    />
  )
}
