import { useLayoutEffect } from 'react'
import './neutral-owl-surfaces.css'

export default function NeutralOwlSurfacesPreview() {
  useLayoutEffect(() => {
    const variant = new URLSearchParams(window.location.search).get('owl-surfaces')
    if (variant !== 'baseline' && variant !== 'selective' && variant !== 'expressive') return
    document.documentElement.dataset.owlSurfaces = variant
    return () => { delete document.documentElement.dataset.owlSurfaces }
  }, [])
  return null
}
