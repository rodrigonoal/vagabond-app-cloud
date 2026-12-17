import { memo, useLayoutEffect, useRef } from 'react'
import { remainsPlates, type RemainsPlate } from '@vagabond/domain/gm-remains'
import source from '../assets/remains.png'
import './gm-remains.css'
import { holdDepartingInk } from '../art/map-fit'

let atlas: HTMLImageElement | undefined
export const GmRemains = memo(function GmRemains({ plate }: { plate: RemainsPlate }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const marker = canvas.closest<HTMLElement>('[data-token]')
    const pose = marker && holdDepartingInk(marker)
    const expires = performance.now() + (pose ? 68 : 0)
    const image = atlas ??= new Image()
    let timer: number | undefined
    const draw = () => {
      pose?.remove()
      const ctx = canvas.getContext('2d')
      ctx?.clearRect(0, 0, 80, 48)
      const slot = remainsPlates.indexOf(plate)
      ctx?.drawImage(image, (slot % 16) * 80, Math.floor(slot / 16) * 48, 80, 48, 0, 0, 80, 48)
    }
    if (!image.src) image.src = source
    const ready = () => {
      // Scene patches and effects arrive in separate browser tasks.
      const impact = marker?.closest('.gm-grid')?.querySelector<HTMLElement>(
        '.gm-impact[data-target="' + marker.dataset.token + '"]')
      const delay = (Number(impact?.dataset.ends) || expires) - performance.now()
      if (delay > 0) timer = window.setTimeout(impact ? draw : ready, delay)
      else draw()
    }
    if (image.complete && image.naturalWidth) ready()
    else image.addEventListener('load', ready)
    return () => { pose?.remove(); window.clearTimeout(timer); image.removeEventListener('load', ready) }
  }, [plate])
  return <canvas aria-hidden="true" ref={ref} data-remains={plate} className="pixel-sprite" width={80} height={48} />
})
