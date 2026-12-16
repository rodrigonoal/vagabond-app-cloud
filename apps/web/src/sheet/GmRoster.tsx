import { useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { Circle, CircleCheck, EyeOff } from 'lucide-react'
import { HelperText } from './HelperText'
import { useLanguage, useT } from './language'
import { statusRules } from '@vagabond/rulebook/status'
import { gmMarkerIsPublic } from '@vagabond/domain/gm-table'
import type { GmCondition, GmToken } from '@vagabond/domain/gm-table'

export function GmRosterStatus({ hp, maxHp, conditions, acted, token }: {
  hp: number | null; maxHp: number | null; conditions: GmCondition[]; acted?: boolean; token?: GmToken
}) {
  const language = useLanguage()
  const t = useT()
  const hidden = t('Oculto dos jogadores', 'Hidden from players')
  const used = t('Ação realizada', 'Action taken')
  const states = conditions.map(id => statusRules[id][language].name).join(', ')
  return <span className="gm-roster-status">
    {hp != null && maxHp != null && <b>{t('PV', 'HP')} {hp}/{maxHp}</b>}
    {states && <span title={states}>{states}</span>}
    {acted && <span title={used}><CircleCheck size={14} role="img" aria-label={used} /></span>}
    {token && !gmMarkerIsPublic(token) && <span title={hidden}><EyeOff size={14} role="img" aria-label={hidden} /></span>}
  </span>
}

export function GmActedButton({ acted, onToggle, disabled }: { acted: boolean; onToggle: () => void; disabled?: boolean }) {
  const t = useT()
  const label = t('Ação realizada', 'Action taken')
  const Symbol = acted ? CircleCheck : Circle
  return <HelperText text={label}>
    <button className="gm-button gm-action-flag" type="button" aria-label={label} aria-pressed={acted} disabled={disabled}
      onClick={onToggle}><Symbol size={15} aria-hidden="true" /></button>
  </HelperText>
}

export function GmRoster<Entry extends { id: number; group?: string }>({ items, selected, render }: {
  items: Entry[]; selected?: number; render: (item: Entry) => ReactNode
}) {
  const t = useT()
  const list = useRef<HTMLDivElement>(null)
  const groups = new Map<string, Entry[]>()
  for (const item of items) {
    const name = item.group ?? ''
    const members = groups.get(name)
    if (members) members.push(item)
    else groups.set(name, [item])
  }
  const hasGroups = [...groups.keys()].some(Boolean)

  useLayoutEffect(() => {
    if (selected === undefined) return
    const card = list.current?.querySelector(`article[data-roster-id="${selected}"]`)
    const group = card?.closest('details')
    if (group) group.open = true
  }, [selected])

  return <div className="gm-participant-list" ref={list}>
    {[...groups].map(([name, members]) => hasGroups
      ? <details className="gm-roster-group" key={name} open>
        <summary>{name || t('Sem grupo', 'Ungrouped')}</summary><div>{members.map(render)}</div>
      </details>
      : members.map(render))}
  </div>
}
