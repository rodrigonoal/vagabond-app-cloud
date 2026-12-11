import { createContext, useContext, useLayoutEffect, useRef, useState } from 'react'
import type { ComponentProps, DragEvent, KeyboardEvent, ReactNode } from 'react'
import type { PlayColumns, PlayPanelId } from '@vagabond/domain/play-layout'
import { useT } from './language'

type GripProps = Pick<ComponentProps<'h2'>, 'draggable' | 'tabIndex' | 'title' | 'aria-description' | 'onDragStart' | 'onDragEnd' | 'onKeyDown'>
const GripContext = createContext<{ titleId: string; props: GripProps } | undefined>(undefined)

export function usePlayPanelGrip(id: string) {
  const grip = useContext(GripContext)
  if (grip?.titleId === id) return grip.props
}

type Target = { column: number; before?: string; after?: string }

function visiblePanels(column: Element | undefined, exclude?: PlayPanelId) {
  return Array.from(column?.children ?? []).filter((panel) =>
    panel.getAttribute('data-play-panel') !== exclude && panel.getClientRects().length > 0)
}

export function PlayDesktopGrid({ columns, panels, titleIds, onChange, onReset }: {
  columns: PlayColumns; panels: Record<PlayPanelId, ReactNode>; titleIds: Record<PlayPanelId, string>
  onChange?: (columns: PlayColumns) => void; onReset?: () => void
}) {
  const t = useT()
  const root = useRef<HTMLDivElement>(null)
  const drag = useRef<{ panel: PlayPanelId; name: string } | undefined>(undefined)
  const focus = useRef<PlayPanelId | undefined>(undefined)
  const [dragging, setDragging] = useState<PlayPanelId>()
  const [target, setTarget] = useState<Target>()
  const [announcement, setAnnouncement] = useState('')
  const title = t('Arraste para mover o bloco', 'Drag to move the panel')
  const instructions = t('Use as setas para mover o bloco.', 'Use the arrow keys to move the panel.')

  useLayoutEffect(() => {
    if (!focus.current) return
    root.current?.querySelector<HTMLElement>(`[data-play-panel="${focus.current}"] h2[draggable="true"]`)?.focus()
    focus.current = undefined
  }, [columns])

  const move = (panel: PlayPanelId, name: string, { column, before }: Target, keyboard = false) => {
    if (!onChange) return
    const next = columns.map((items) => items.filter((id) => id !== panel))
    const destination = next[column]
    const index = destination.findIndex((id) => id === before)
    destination.splice(index < 0 ? destination.length : index, 0, panel)
    if (next.every((items, i) => items.join() === columns[i].join())) return
    if (keyboard) focus.current = panel
    const visible = visiblePanels(root.current?.children[column], panel)
    const visibleIndex = before ? visible.findIndex((item) => item.getAttribute('data-play-panel') === before) : visible.length
    onChange(next)
    setAnnouncement(t(`${name}: coluna ${column + 1}, posição ${visibleIndex + 1}.`,
      `${name}: column ${column + 1}, position ${visibleIndex + 1}.`))
  }
  const endDrag = () => {
    drag.current = undefined
    setDragging(undefined)
    setTarget(undefined)
  }
  const dropTarget = (event: DragEvent<HTMLDivElement>, column: number, panel: PlayPanelId): Target => {
    const items = visiblePanels(event.currentTarget, panel)
    const before = items.find((item) => {
      const { top, height } = item.getBoundingClientRect()
      return event.clientY < top + height / 2
    })
    return before ? { column, before: before.getAttribute('data-play-panel') ?? undefined }
      : { column, after: items.at(-1)?.getAttribute('data-play-panel') ?? undefined }
  }
  const moveByKey = (event: KeyboardEvent<HTMLHeadingElement>, panel: PlayPanelId, column: number) => {
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) return
    event.preventDefault()
    const elements = root.current?.children
    const items = visiblePanels(elements?.[column])
    const row = items.findIndex((item) => item.getAttribute('data-play-panel') === panel)
    if (row < 0) return
    let destination = column
    let before: Element | undefined
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      const up = event.key === 'ArrowUp'
      if (up ? row === 0 : row === items.length - 1) return
      before = items[up ? row - 1 : row + 2]
    } else {
      destination += event.key === 'ArrowLeft' ? -1 : 1
      if (destination < 0 || destination >= columns.length) return
      before = visiblePanels(elements?.[destination])[row]
    }
    move(panel, event.currentTarget.textContent ?? '', {
      column: destination, before: before?.getAttribute('data-play-panel') ?? undefined,
    }, true)
  }

  return <>
    <div className="play-desktop-columns" ref={root}>
      {columns.map((items, column) => <div className="play-column" key={column}
        data-drop-empty={target?.column === column && !target.before && !target.after || undefined}
        onDragOver={onChange && ((event) => {
          if (!drag.current) return
          event.preventDefault()
          event.dataTransfer.dropEffect = 'move'
          const next = dropTarget(event, column, drag.current.panel)
          setTarget((last) => last?.column === next.column && last.before === next.before && last.after === next.after ? last : next)
        })}
        onDrop={onChange && ((event) => {
          if (!drag.current) return
          event.preventDefault()
          const { panel, name } = drag.current
          move(panel, name, dropTarget(event, column, panel))
          endDrag()
        })}>
        {items.map((panel) => <div className="play-layout-panel" key={panel} data-play-panel={panel}
          data-dragging={dragging === panel || undefined}
          data-drop-edge={target?.before === panel ? 'before' : target?.after === panel ? 'after' : undefined}>
          <GripContext.Provider value={onChange ? { titleId: titleIds[panel], props: {
            draggable: true, tabIndex: 0, title, 'aria-description': instructions,
            onDragStart: (event) => {
              event.dataTransfer.effectAllowed = 'move'
              event.dataTransfer.setData('application/x-vagabond-play-panel', panel)
              drag.current = { panel, name: event.currentTarget.textContent ?? '' }
              setDragging(panel)
            },
            onDragEnd: endDrag,
            onKeyDown: (event) => moveByKey(event, panel, column),
          } } : undefined}>
            {panels[panel]}
          </GripContext.Provider>
        </div>)}
      </div>)}
    </div>
    {onReset && <button type="button" className="text-button play-layout-reset" onClick={() => {
      focus.current = columns.flat().find((panel) =>
        root.current?.querySelector(`[data-play-panel="${panel}"] h2[draggable="true"]`)?.getClientRects().length)
      onReset()
      setAnnouncement(t('Layout padrão restaurado.', 'Default layout restored.'))
    }}>{t('Restaurar layout padrão', 'Restore default layout')}</button>}
    {onChange && <span className="sr-only" role="status">{announcement}</span>}
  </>
}
