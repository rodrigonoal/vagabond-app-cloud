import { memo, useLayoutEffect, useRef } from 'react'
import { remainsPlates, type RemainsPlate } from '@vagabond/domain/gm-remains'
import source from '../assets/remains.png'
import './gm-remains.css'

let atlas: HTMLImageElement | undefined
export const GmRemains = memo(function GmRemains({ plate }: { plate: RemainsPlate }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const image = atlas ??= new Image()
    const draw = () => {
      const ctx = canvas.getContext('2d')
      ctx?.clearRect(0, 0, 80, 48)
      ctx?.drawImage(image, 0, remainsPlates.indexOf(plate) * 48, 80, 48, 0, 0, 80, 48)
    }
    if (!image.src) image.src = source
    if (image.complete && image.naturalWidth) draw()
    else image.addEventListener('load', draw)
    return () => image.removeEventListener('load', draw)
  }, [plate])
  return <canvas aria-hidden="true" ref={ref} data-remains={plate} className="pixel-sprite" width={80} height={48} />
})
