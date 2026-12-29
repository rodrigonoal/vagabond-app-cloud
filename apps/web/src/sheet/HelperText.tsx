import { cloneElement, createContext, useContext, useMemo, useRef, useState } from 'react'
import type { FocusEventHandler, KeyboardEventHandler, MouseEventHandler, PointerEventHandler, ReactElement, ReactNode } from 'react'
import ClickAwayListener from '@mui/material/ClickAwayListener'
import Tooltip from '@mui/material/Tooltip'

const ClickOnlyContext = createContext(false)
const tooltipSlotProps = { tooltip: { className: 'helper-text' } }

/** Within the Play sheet, help opens only when its trigger is activated, never on hover or focus. Dialogs opt back out. */
export function ClickOnlyHelp({ children, enabled = true }: { children: ReactNode; enabled?: boolean }) {
  return <ClickOnlyContext.Provider value={enabled}>{children}</ClickOnlyContext.Provider>
}

const nativelyActivated = 'button, a[href], input, select, textarea, summary'

export function HelperText({ text, children, toggle: requestedToggle = false, interactive = true, focusVisibleOnly = false, keepOnFocus = false, hoverDelay = 0 }: {
  text: ReactNode
  children: ReactElement<{
    onClick?: MouseEventHandler<HTMLElement>
    onKeyDown?: KeyboardEventHandler<HTMLElement>
    onBlur?: FocusEventHandler<HTMLElement>
    onFocus?: FocusEventHandler<HTMLElement>
    onPointerLeave?: PointerEventHandler<HTMLElement>
  }>
  toggle?: boolean
  interactive?: boolean
  focusVisibleOnly?: boolean
  keepOnFocus?: boolean
  hoverDelay?: number
}) {
  const clickOnly = useContext(ClickOnlyContext)
  const toggle = requestedToggle || clickOnly
  const [active, setActive] = useState(false)
  const [pinned, setPinned] = useState(false)
  const dismissed = useRef(false)
  const focused = useRef(false)
  const close = () => { setActive(false); setPinned(false) }
  const dismiss = () => { dismissed.current = true; close() }
  const flip = () => {
    if (pinned) dismiss()
    else { dismissed.current = false; setPinned(true) }
  }
  const trigger = cloneElement(children, {
    onClick: (event: Parameters<MouseEventHandler<HTMLElement>>[0]) => {
      children.props.onClick?.(event)
      if (toggle) flip()
    },
    onKeyDown: (event: Parameters<KeyboardEventHandler<HTMLElement>>[0]) => {
      if (event.key === 'Escape' && (active || pinned)) {
        event.stopPropagation()
        dismiss()
      } else if (clickOnly && (event.key === 'Enter' || event.key === ' ') && !event.currentTarget.matches(nativelyActivated)) {
        event.preventDefault()
        flip()
      } else children.props.onKeyDown?.(event)
    },
    onBlur: (event: Parameters<FocusEventHandler<HTMLElement>>[0]) => {
      focused.current = false
      close()
      children.props.onBlur?.(event)
    },
    onFocus: (event: Parameters<FocusEventHandler<HTMLElement>>[0]) => {
      focused.current = true
      if (!clickOnly && (!focusVisibleOnly || event.target.matches(':focus-visible'))) {
        dismissed.current = false
        setActive(true)
      }
      children.props.onFocus?.(event)
    },
    onPointerLeave: (event: Parameters<PointerEventHandler<HTMLElement>>[0]) => {
      dismissed.current = false
      children.props.onPointerLeave?.(event)
    },
  })

  const title = useMemo(() => (text ? <div className="helper-text-content">{text}</div> : ''), [text])
  const help = <Tooltip describeChild title={title}
    open={Boolean(text) && (active || pinned)} onOpen={() => { if (!dismissed.current) setActive(true) }}
    onClose={(event) => {
      if ('key' in event && event.key === 'Escape') dismiss()
      else if (!keepOnFocus || !focused.current) setActive(false)
    }}
    disableInteractive={!interactive} enterDelay={hoverDelay} enterNextDelay={hoverDelay} enterTouchDelay={350} placement="bottom"
    disableHoverListener={clickOnly} disableFocusListener={clickOnly} disableTouchListener={clickOnly}
    slotProps={tooltipSlotProps}>
    {trigger}
  </Tooltip>
  return toggle ? <ClickAwayListener onClickAway={close}>{help}</ClickAwayListener> : help
}
