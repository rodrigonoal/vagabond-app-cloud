import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import './form-change.css'

// Hold only the previous illustration until the third cel covers the swap.
// Combat, targeting and header controls always use the current game state.
export function FormChange({ form, children }: { form?: string; children: ReactNode }) {
  const last = useRef({ form, children })
  const [smoke, setSmoke] = useState<{ from: ReactNode; covered: boolean }>()
  useLayoutEffect(() => {
    if (last.current.form === form) return
    const from = last.current.children
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setSmoke(undefined)
      return
    }
    setSmoke({ from, covered: false })
    const swap = setTimeout(() => setSmoke({ from: null, covered: true }), 220)
    const end = setTimeout(() => setSmoke(undefined), 500)
    return () => { clearTimeout(swap); clearTimeout(end) }
  }, [form])
  const displayed = smoke && !smoke.covered ? smoke.from : children
  useLayoutEffect(() => { last.current = { form, children: displayed } })
  return <>
    {displayed}
    {smoke && <span key={form ?? 'original'} aria-hidden="true" className="form-smoke" />}
  </>
}
