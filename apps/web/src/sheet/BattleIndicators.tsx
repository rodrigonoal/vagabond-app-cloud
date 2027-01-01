import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { GmCondition } from '@vagabond/domain/gm-table'
import { statusRules } from '@vagabond/rulebook/status'
import { visibleInk } from '../art/map-fit'
import { actorBounds, type ActorBox } from '../battlefield/scene'
import { StatusPixel } from './StatusPixel'
import './battle-indicators.css'

// At small scales the usual four-pixel gap from one figure can put a
// condition button directly over another. Include its CSS tap margin.
function badgeLeft(actors: Map<number, ActorBox>, actor: ActorBox, cell: number, boardWidth: number,
  width: number, height: number, bottom: number) {
  const ink = actor.ink ?? actor
  const right = (ink.x + ink.width) * cell + 4
  const left = ink.x * cell - width - 4
  if (right + width > boardWidth) return Math.max(0, left)
  if (left < 0) return right
  function overlap(x: number) {
    let area = 0
    for (const other of actors.values()) {
      if (other === actor) continue
      const box = other.ink ?? other
      const w = Math.min(x + width + 4, (box.x + box.width) * cell) - Math.max(x - 4, box.x * cell)
      const h = Math.min(bottom + 4, (box.y + box.height) * cell) - Math.max(bottom - height - 4, box.y * cell)
      if (w > 0 && h > 0) area += w * h
    }
    return area
  }
  const covered = overlap(right)
  return covered && overlap(left) < covered ? left : right
}

type Props = { conditions: readonly GmCondition[]; hexed?: boolean; language: 'pt' | 'en' }

export function BattleIndicators({ conditions, hexed, language }: Props) {
  const ref = useRef<HTMLSpanElement>(null)
  const tip = useRef<HTMLDivElement>(null)
  const [open, show] = useState(false)
  const [fading, fade] = useState(false)
  const previous = useRef(hexed)
  const active = conditions.length > 0
  useLayoutEffect(() => {
    const exit = previous.current && !hexed && !matchMedia('(prefers-reduced-motion: reduce)').matches
    previous.current = hexed
    if (!exit) return
    fade(true)
    const timer = setTimeout(() => fade(false), 180)
    return () => { clearTimeout(timer); fade(false) }
  }, [hexed])

  useLayoutEffect(() => {
    const row = ref.current
    const marker = row?.parentElement
    if (!row || !marker) return
    const board = marker.closest<HTMLElement>('.gm-grid')
    const position = () => {
      const actors = board && actorBounds.get(board)
      const actor = actors?.get(Number(marker.dataset.token))
      const cell = board && parseFloat(board.style.getPropertyValue('--gm-cell'))
      if (board && actors && actor && cell && active) {
        const ink = actor.ink ?? actor
        const width = row.offsetWidth
        const height = ink.height * cell
        const bottom = ink.y * cell + Math.max(row.offsetHeight, height * .36)
        const left = badgeLeft(actors, actor, cell, board.clientWidth, width, row.offsetHeight, bottom)
        const x = left + width / 2 - marker.offsetLeft - marker.clientLeft
        const y = bottom - marker.offsetTop - marker.clientTop
        row.style.left = x + 'px'
        row.style.top = y + 'px'
        row.style.setProperty('--skull', Math.round(Math.max(12, Math.min(26, height * .23))) + 'px')
        row.style.setProperty('--head-side', '0px')
        return
      }
      const sprite = marker.querySelector<HTMLCanvasElement>('canvas.pixel-sprite')
      const box = marker.getBoundingClientRect()
      const rect = sprite?.getBoundingClientRect() ?? box
      const ink = sprite && visibleInk.get(sprite)
      const unit = sprite ? rect.height / sprite.height : 1
      const top = rect.top + (ink?.top ?? 0) * unit
      const height = ink ? (ink.bottom - ink.top) * unit : rect.height
      const center = ink ? rect.left + (ink.left + ink.right) * unit / 2 : rect.left + rect.width / 2
      const x = center - box.x - marker.clientLeft
      let y = top - 3
      for (const label of marker.querySelectorAll('.gm-public-marker-label,.gm-marker-caption,.gm-marker-health')) {
        const r = label.getBoundingClientRect()
        if (r.height && r.bottom > y - 18 && r.top < y) y = r.top - 2
      }
      const topOffset = y - box.top - marker.clientTop
      row.style.left = x + 'px'
      row.style.top = topOffset + 'px'
      row.style.setProperty('--skull', Math.round(Math.max(12, Math.min(26, height * .23))) + 'px')
      row.style.setProperty('--head-side', Math.round(Math.min(height * .32, box.width * .42)) + 'px')
    }
    const observer = new ResizeObserver(position)
    observer.observe(marker)
    observer.observe(row)
    const ready = () => {
      const sprite = marker.querySelector('canvas.pixel-sprite')
      if (sprite) observer.observe(sprite)
      position()
    }
    ready()
    marker.addEventListener('gm-ink', ready)
    // Actor bindings can finish mid-commit. Coalesce them with the existing
    // initial layout pass so we don't force layout inside the scene build.
    let frame = 0
    const refresh = () => {
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; position() })
    }
    board?.addEventListener('battlefield-actors', refresh)
    refresh()
    return () => {
      observer.disconnect()
      marker.removeEventListener('gm-ink', ready)
      board?.removeEventListener('battlefield-actors', refresh)
      cancelAnimationFrame(frame)
    }
  }, [active, hexed, fading])

  useLayoutEffect(() => {
    if (!open || !ref.current || !tip.current) return
    const r = ref.current.getBoundingClientRect(), panel = tip.current, p = panel.getBoundingClientRect()
    panel.style.left = Math.max(6, Math.min(innerWidth - p.width - 6, r.left + (r.width - p.width) / 2)) + 'px'
    panel.style.top = Math.max(6, r.bottom + p.height < innerHeight ? r.bottom : r.top - p.height) + 'px'
    const outside = (e: Event) => {
      if (!panel.contains(e.target as Node) && !ref.current?.contains(e.target as Node)) show(false)
    }
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') show(false) }
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('keydown', escape)
    }
  }, [open, conditions])
  if (!active && !hexed && !fading) return null
  return <span className="gm-indicators" ref={ref}>
    {active && <span className="gm-map-conditions" role="button" tabIndex={0} aria-expanded={open}
      aria-label={conditions.map(id => statusRules[id][language].name).join(', ')}
      onPointerEnter={e => { if (e.pointerType === 'mouse') show(true) }}
      onPointerLeave={e => { if (e.pointerType === 'mouse' && !(e.relatedTarget instanceof Node && tip.current?.contains(e.relatedTarget))) show(false) }}
      onPointerDown={e => e.stopPropagation()} onPointerUp={e => e.stopPropagation()}
      onClick={e => { e.stopPropagation(); show(true) }}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); e.preventDefault(); show(!open) } }}>
      {conditions.slice(0, 3).map(id => <StatusPixel key={id} id={id} />)}
      {conditions.length > 3 && <span>+{conditions.length - 3}</span>}
    </span>}
    {(hexed || fading) && <span className="gm-hex" data-fading={!hexed || undefined}><StatusPixel id="hex" /></span>}
    {active && open && createPortal(<div className="gm-condition-tip" role="tooltip" ref={tip}
      onPointerLeave={e => { if (e.pointerType === 'mouse') show(false) }}
      onClick={e => e.stopPropagation()} onPointerDown={e => e.stopPropagation()}>
      {conditions.map(id => <div key={id}><StatusPixel id={id} /><div>
        <strong>{statusRules[id][language].name}</strong> {statusRules[id][language].text}
      </div></div>)}
    </div>, document.body)}
  </span>
}
