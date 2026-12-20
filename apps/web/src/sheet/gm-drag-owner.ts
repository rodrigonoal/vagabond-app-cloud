export type Sample = { clientX: number; clientY: number; timeStamp: number }

// Keep ordered path samples in the caller. Only the free preview is replaceable.
export function gesture(pointer: number, handle: HTMLElement, render: (sample: Sample) => void, cleanup: () => void) {
  let pending: Sample | undefined
  let frame: number | undefined
  let finished = false
  const events = new AbortController()
  const { innerWidth, innerHeight, devicePixelRatio } = window
  function finish(id: number) {
    if (finished || id !== pointer) return false
    // A pointerup can arrive after layout changes but before the browser dispatches resize.
    const sameView = window.innerWidth === innerWidth && window.innerHeight === innerHeight &&
      window.devicePixelRatio === devicePixelRatio
    finished = true
    events.abort()
    if (frame !== undefined) cancelAnimationFrame(frame)
    pending = undefined
    try {
      cleanup()
    } finally {
      if (handle.hasPointerCapture(pointer)) handle.releasePointerCapture(pointer)
    }
    return sameView
  }
  const cancel = () => finish(pointer)
  const listen = { signal: events.signal, capture: true }
  window.addEventListener('blur', cancel, { signal: events.signal })
  window.addEventListener('pagehide', cancel, listen)
  window.addEventListener('resize', cancel, listen)
  window.addEventListener('wheel', cancel, listen)
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancel() }, listen)
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      cancel()
    }
  }, listen)
  document.addEventListener('focusin', event => {
    if (event.target instanceof Element && event.target.closest('dialog,[role=dialog]')) cancel()
  }, listen)
  window.addEventListener('pointerdown', event => {
    if (event.pointerId !== pointer) cancel()
  }, listen)
  handle.closest('.gm-grid')?.addEventListener('battlefield-cancel', cancel, listen)
  return {
    cancel, finish,
    sample(next: Sample) {
      if (finished) return
      pending = next
      frame ??= requestAnimationFrame(() => {
        frame = undefined
        if (!pending || finished) return
        const point = pending
        pending = undefined
        try { render(point) } catch (error) { cancel(); throw error }
      })
    },
  }
}
