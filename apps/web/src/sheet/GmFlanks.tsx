import { useEffect, useMemo, useRef } from 'react'
import { gmBattleFlanks } from '@vagabond/domain/gm-size'
import type { GmToken, GmEncounter, GmHero } from '@vagabond/domain/gm-table'
import type { PublicToken } from '@vagabond/domain/gm-presentation'
import type { Ground } from './GmRelief'
import { useT } from './language'
import './gm-flanks.css'

type Position = Pick<GmToken, 'id' | 'x' | 'y' | 'height' | 'width' | 'movementMode'>
type Threat = { tentative?: boolean; target: Position; by: Position[]; change?: 'gain' | 'break' | 'self' }
type Preview = { x: number; y: number; id: number }

export function FlankNote({
  names,
  protected: guard,
  brief,
}: {
  names: string[]
  protected?: boolean
  brief?: boolean
}) {
  const t = useT()
  if (!names.length) return null
  const consequence = guard
    ? t('Sem Vulnerável · +2 de dano por ataque', 'No Vulnerable · +2 damage per attack')
    : t('Vulnerável · +2 de dano por ataque', 'Vulnerable · +2 damage per attack')
  return (
    <small className="gm-flank-note" title={consequence + ' · ' + names.join(', ')}>
      <strong>{t('Flanqueado', 'Flanked')}</strong> · {consequence}
      {!brief && ' · ' + names.join(', ')}
    </small>
  )
}

export function publicThreats(tokens: PublicToken[]) {
  const index = new Map(tokens.map((t) => [t.id, t]))
  return tokens.flatMap((target) => {
    const by = target.flank?.by.flatMap((id) => index.get(id) ?? [])
    return by && by.length >= 2 ? [{ target, by }] : []
  })
}

export function useFlankPreview(board: GmEncounter, heroes: readonly GmHero[], preview?: Preview[]) {
  const base = useMemo(
    () => (board.tacticalOff ? new Map<number, GmToken[]>() : gmBattleFlanks(board, heroes)),
    [board, heroes],
  )
  return useMemo(() => {
    const moves = new Map(preview?.map((p) => [p.id, p]))
    const tokens = moves.size ? board.tokens.map((t) => ({ ...t, ...moves.get(t.id) })) : board.tokens
    const next = moves.size && !board.tacticalOff ? gmBattleFlanks({ ...board, tokens }, heroes) : base
    const threats: Threat[] = []
    for (const target of tokens) {
      const old = base.get(target.id),
        by = next.get(target.id)
      if (!old && !by) continue
      const change = !by
        ? 'break'
        : moves.has(target.id)
          ? 'self'
          : !old || by.some((p) => !old.some((o) => o.id === p.id))
            ? 'gain'
            : undefined
      threats.push({ target, by: by ?? old!, change, tentative: !old })
    }
    return { threats, base }
  }, [board, heroes, base, preview])
}

const cell = (n: number) => 'calc(var(--gm-cell) * ' + n + ')'
function foot(p: Position, ground: Ground) {
  const h = p.height ?? 1
  return {
    x: p.x + (p.width ?? 1) / 2,
    y: (p.y + h * (ground.pitch === 1 ? 0.5 : 0.84) - ground.base(p, p)) * ground.pitch,
  }
}
function Chevrons({ entry, ground }: { entry: Threat; ground: Ground }) {
  const { target, by, change } = entry
  const center = foot(target, ground)
  const sides = new Set<number>()
  return (
    <span
      data-flank={target.id}
      data-preview={change}
      data-proposed={entry.tentative || undefined}
      style={{ left: cell(center.x), top: cell(center.y) }}
    >
      {by.map((p) => {
        const dx = p.x + (p.width ?? 1) / 2 - center.x,
          dy = p.y + ((p.height ?? 1) - (target.height ?? 1)) / 2 - target.y
        const angle = Math.atan2(dy, dx)
        const sector = Math.round((angle * 8) / Math.PI)
        if (sides.has(sector)) return null
        sides.add(sector)
        const w = (target.width ?? 1) * 0.52,
          h = (target.height ?? 1) * (ground.pitch === 1 ? 0.49 : 0.243)
        const scale = 1 / Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle)))
        return (
          <i
            key={p.id}
            style={{
              left: cell(Math.cos(angle) * w * scale),
              top: cell(Math.sin(angle) * h * scale),
              rotate: angle + 'rad',
            }}
          >
            <svg viewBox="0 0 16 16" fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 3 6 8 11 13" stroke="#351f22" strokeWidth="5.6" />
              <path d="M11 3 6 8 11 13" stroke="currentColor" strokeWidth="2.65" />
            </svg>
          </i>
        )
      })}
    </span>
  )
}

export function FlankLayer({ threats, ground, selected, controlsOnly }: { controlsOnly?:boolean; threats: Threat[]; ground: Ground; selected?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  // Keep pointer feedback local, without a render of the whole battlefield.
  useEffect(() => {
    const parent = ref.current?.parentElement
    if (!parent || !threats.length) return
    const focus = (id?: number) => {
      const active = threats.find((t) => t.target.id === id) ?? threats.find((t) => t.target.id === selected)
      const ids = new Set(active?.by.map((p) => p.id))
      for (const m of parent.querySelectorAll<HTMLElement>('[data-token]'))
        m.toggleAttribute('data-threatening', ids.has(Number(m.dataset.token)))
      if(controlsOnly)parent.dispatchEvent(new Event('battlefield-flank'))
    }
    const enter = (e: Event) => focus(Number((e.target as Element).closest<HTMLElement>('[data-token]')?.dataset.token))
    const leave = () => focus()
    const clear = () =>
      parent.querySelectorAll('[data-threatening]').forEach((n) => n.removeAttribute('data-threatening'))
    focus(Number(parent.querySelector<HTMLElement>('[data-token]:hover')?.dataset.token))
    parent.addEventListener('pointerover', enter)
    parent.addEventListener('focusin', enter)
    parent.addEventListener('pointerleave', leave)
    parent.addEventListener('focusout', leave)
    return () => {
      clear()
      if(controlsOnly)parent.dispatchEvent(new Event('battlefield-flank'))
      parent.removeEventListener('pointerover', enter)
      parent.removeEventListener('focusin', enter)
      parent.removeEventListener('pointerleave', leave)
      parent.removeEventListener('focusout', leave)
    }
  }, [threats, selected, controlsOnly])
  if (!threats.length) return null
  return (
    <span className="gm-flanks" ref={ref} aria-hidden="true">
      {!controlsOnly&&threats.map((entry) => (
        <Chevrons key={entry.target.id} entry={entry} ground={ground} />
      ))}
    </span>
  )
}

export function PreviewNote({ entries, label }: { entries: Threat[]; label: (id: number) => string }) {
  const t = useT()
  const changes = entries.filter((a) => a.change)
  return changes.length ? (
    <small className="gm-flank-note" role="status">
      {changes
        .map(
          ({ target, change }) =>
            (change === 'break'
              ? t('Desfaz o flanqueamento de ', 'Breaks flank on ')
              : change === 'self'
                ? t('Fica flanqueado · ', 'Will be flanked · ')
                : t('Flanqueia ', 'Flanks ')) + label(target.id),
        )
        .join(' · ')}
    </small>
  ) : null
}
