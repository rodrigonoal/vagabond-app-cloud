import { createContext, useContext, useEffect, useEffectEvent, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react'
import './toast.css'

const icons = { success: CircleCheck, info: Info, warning: TriangleAlert, error: CircleAlert }
const Host = createContext<HTMLElement | null>(null)

// Keep dialog notifications in the dialog's accessible tree, outside its scrolling content.
export function ToastRegion({ children }: { children: ReactNode }) {
  const [host, setHost] = useState<HTMLDivElement | null>(null)
  return <Host.Provider value={host}>
    {children}
    <div className="toast-stack" ref={setHost} />
  </Host.Provider>
}

type Props = {
  children: string
  severity?: keyof typeof icons
  action?: ReactNode
  onDismiss?: () => void
  role?: 'alert' | 'status'
}

// A changed message starts its own timer, independent of unrelated renders.
export function Toast(props: Props) {
  return props.children ? <TimedToast key={props.severity + ':' + props.children} {...props} /> : null
}

function TimedToast({ children, severity = 'info', action, onDismiss, role }: Props) {
  const host = useContext(Host)
  const [expired, setExpired] = useState(false)
  const dismiss = useEffectEvent(() => {
    setExpired(true)
    onDismiss?.()
  })
  const urgent = severity === 'error' || severity === 'warning'
  const duration = urgent ? 6000 : action ? 5000 : 3500
  useEffect(() => {
    const timer = window.setTimeout(dismiss, duration)
    return () => window.clearTimeout(timer)
  }, [duration])

  const Icon = icons[severity]
  return host && !expired ? createPortal(
    <div className="app-toast" data-severity={severity} role={role ?? (urgent ? 'alert' : 'status')} aria-atomic="true">
      <Icon aria-hidden="true" size={19} /><span>{children}</span>
      {action}
    </div>, host,
  ) : null
}
