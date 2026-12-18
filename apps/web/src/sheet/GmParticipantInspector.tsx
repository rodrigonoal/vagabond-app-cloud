import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode, Ref } from 'react'
import { ChevronRight, Maximize2, Minimize2, ScanFace, X } from 'lucide-react'
import { useT } from './language'
import './gm-inspector-content.css'

export const gmParticipantInspectorId = 'gm-participant-inspector'
export type GmInspectorView = 'tactical' | 'profile' | 'manage'

export function GmInspectorIdentity({ avatar, name, subtitle, status, hostile }: {
  avatar: ReactNode; name: string; subtitle?: string; status: ReactNode; hostile?: boolean
}) {
  return <div className="gm-inspector-identity">
    {avatar}
    <div className="gm-inspector-name">
      <h3>{name}</h3>
      {subtitle && <p className="quiet" data-hostile={hostile || undefined}>{subtitle}</p>}
    </div>
    <div className="gm-roster-card-status">{status}</div>
  </div>
}

export function GmInspectorFacts({ items }: { items: ReadonlyArray<readonly [ReactNode, ReactNode]> }) {
  const facts = items.filter(([, value]) => value != null)
  return facts.length > 0 && <dl className="gm-inspector-facts">
    {facts.map(([label, value], index) => <div key={index}><dt>{label}</dt><dd>{value}</dd></div>)}
  </dl>
}

export function GmInspectorSection({ title, meta, children, open, className }: {
  title: string; meta?: ReactNode; children: ReactNode; open?: boolean; className?: string
}) {
  return <details className={['gm-inspector-section', className].filter(Boolean).join(' ')} open={open}>
    <summary>
      <ChevronRight size={15} aria-hidden="true" />
      <span>{title}</span>
      {meta != null && <small>{meta}</small>}
    </summary>
    <div className="gm-inspector-section-body">{children}</div>
  </details>
}

export function GmInspectorGroup({ title, children }: { title: string; children: ReactNode }) {
  return <section className="gm-inspector-group">
    <h4>{title}</h4>
    {children}
  </section>
}

export function GmTabs<T extends string>({ id, label, tabs, value, onChange }: {
  id: string; label: string; tabs: ReadonlyArray<readonly [T, string]>; value: T; onChange: (value: T) => void
}) {
  const navigate = (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    const next = event.key === 'ArrowRight' ? (index + 1) % tabs.length
      : event.key === 'ArrowLeft' ? (index - 1 + tabs.length) % tabs.length
        : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : undefined
    const tab = next === undefined ? undefined : tabs[next]?.[0]
    if (tab === undefined) return
    event.preventDefault()
    onChange(tab)
    document.getElementById(`${id}-tab-${tab}`)?.focus()
  }
  return <div className="gm-workspace-tabs" role="tablist" aria-label={label}>{tabs.map(([tab, title], index) =>
    <button id={`${id}-tab-${tab}`} key={tab} role="tab" className="gm-button" type="button" aria-selected={value === tab}
      aria-controls={`${id}-panel`} tabIndex={value === tab ? 0 : -1}
      onClick={() => onChange(tab)} onKeyDown={(event) => navigate(event, index)}>{title}</button>)}</div>
}

export function GmParticipantInspector({ open, onClose, hostRef, view, changeView, children }: {
  open: boolean; onClose: () => void; hostRef: Ref<HTMLDivElement>; children?: ReactNode
  view: GmInspectorView; changeView: (view: GmInspectorView) => void
}) {
  const t = useT()
  const section = useRef<HTMLElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const [expanded, setExpanded] = useState(false)
  useEffect(() => { if (!open) setExpanded(false) }, [open])
  useLayoutEffect(() => { if (body.current) body.current.scrollTop = 0 }, [view])
  useEffect(() => {
    const element = section.current
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.stopPropagation()
        onClose()
      }
    }
    element?.addEventListener('keydown', closeOnEscape)
    return () => element?.removeEventListener('keydown', closeOnEscape)
  }, [onClose])
  return <section ref={section} className="gm-panel gm-participant-inspector" id={gmParticipantInspectorId} hidden={!open}
    data-mobile-expanded={expanded || undefined} tabIndex={-1}
    aria-labelledby="gm-participant-inspector-heading">
    <header className="gm-inspector-heading">
      <h2 id="gm-participant-inspector-heading"><ScanFace size={17} aria-hidden="true" />{t('Participante selecionado', 'Selected participant')}</h2>
      <button type="button" className="icon-action gm-inspector-expand" aria-expanded={expanded}
        aria-controls={`${gmParticipantInspectorId}-panel`}
        aria-label={expanded ? t('Recolher inspetor', 'Collapse inspector') : t('Ampliar inspetor', 'Expand inspector')}
        onClick={() => setExpanded(!expanded)}>
        {expanded ? <Minimize2 size={18} aria-hidden="true" /> : <Maximize2 size={18} aria-hidden="true" />}
      </button>
      <button type="button" className="icon-action" aria-label={t('Fechar inspetor', 'Close inspector')} onClick={onClose}>
        <X size={18} aria-hidden="true" />
      </button>
    </header>
    <GmTabs id={gmParticipantInspectorId} label={t('Área do participante', 'Participant view')} value={view} onChange={changeView}
      tabs={[[ 'tactical', t('Tático', 'Tactical')], ['profile', t('Perfil', 'Profile')], ['manage', t('Gerenciar', 'Manage')]]} />
    <div ref={body} className="gm-inspector-body" role="tabpanel" id={`${gmParticipantInspectorId}-panel`}
      aria-labelledby={`${gmParticipantInspectorId}-tab-${view}`}>
      <div ref={hostRef} />
      {children}
    </div>
  </section>
}

function InspectorContent({ host, children }: { host: HTMLElement; children: ReactNode }) {
  useLayoutEffect(() => { if (host.parentElement) host.parentElement.scrollTop = 0 }, [host])
  return children
}

export function participantDetails(host: HTMLElement | null | undefined, content: ReactNode, identity: string) {
  return host === undefined ? content : host
    ? createPortal(<InspectorContent host={host}>{content}</InspectorContent>, host, identity) : null
}
