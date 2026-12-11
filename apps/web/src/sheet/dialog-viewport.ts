import { useLayoutEffect, useState } from 'react'
import type { CSSProperties } from 'react'

/** Match the visible viewport when an on-screen keyboard reduces it without resizing the layout viewport. */
export function useDialogViewport(active: boolean): CSSProperties | undefined {
  const [viewportBounds, setViewportBounds] = useState<{ height: number; top: number }>()

  useLayoutEffect(() => {
    const viewport = window.visualViewport
    if (!active || !viewport) return

    const measure = () => {
      const height = Math.floor(viewport.height)
      const top = Math.round(viewport.offsetTop)
      const reduced = viewport.scale === 1 && height < window.innerHeight - 1
      setViewportBounds((current) => !reduced ? undefined
        : current?.height === height && current.top === top ? current : { height, top })
    }
    measure()
    viewport.addEventListener('resize', measure)
    viewport.addEventListener('scroll', measure)
    return () => {
      viewport.removeEventListener('resize', measure)
      viewport.removeEventListener('scroll', measure)
    }
  }, [active])

  return active && viewportBounds ? {
    insetBlockStart: viewportBounds.top,
    insetBlockEnd: 'auto',
    blockSize: viewportBounds.height,
  } : undefined
}
