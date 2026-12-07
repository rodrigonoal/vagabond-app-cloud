import type { ReactNode } from 'react'
import { Clover, Heart, Shield, Sparkles } from 'lucide-react'
import type { Character } from '@vagabond/domain/character'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import type { SheetTracking } from '@vagabond/domain/sheet-tracking'
import { trackedStatistics } from '@vagabond/domain/tracked-statistics'
import { useT } from './language'

export function EditorSummary({ sheet, tracking, compact, children }: {
  sheet: Character; tracking?: SheetTracking; compact: boolean; children: ReactNode
}) {
  const t = useT()
  const title = t('Resumo da Ficha', 'Sheet Summary')
  const current = currentResources(sheet, tracking)
  const { armor } = trackedStatistics(sheet, tracking)
  const resources = [
    { id: 'hp', label: t('Pontos de Vida', 'Hit Points'), value: current.hp, limit: current.maxHp, Icon: Heart },
    { id: 'armor', label: t('Armadura', 'Armor'), value: armor, Icon: Shield },
    { id: 'luck', label: t('Sorte', 'Luck'), value: current.luck, limit: sheet.luck, Icon: Clover },
    ...(current.mana === null ? [] : [{ id: 'mana', label: 'Mana', value: current.mana, limit: current.maxMana, Icon: Sparkles }]),
  ]

  const contents = <div className="editor-summary-body" tabIndex={compact ? undefined : 0}
    role={compact ? undefined : 'region'} aria-label={compact ? undefined : t('Dados da ficha', 'Sheet details')}>
    <section aria-labelledby="editor-summary-resources">
      <h3 id="editor-summary-resources">{t('Recursos', 'Resources')}</h3>
      <dl className="editor-summary-metrics">
        {resources.map(({ id, label, value, limit, Icon }) => <div key={id}>
          <dt><Icon size={15} aria-hidden="true" />{label}</dt>
          <dd><strong>{value ?? '—'}</strong>{limit != null && <small> / {limit}</small>}</dd>
        </div>)}
      </dl>
    </section>
    {children}
  </div>

  return <aside className="editor-summary" aria-labelledby="editor-summary-title">
    {compact ? <details className="reference editor-summary-toggle">
      <summary id="editor-summary-title">{title}</summary>
      {contents}
    </details> : <>
      <h2 id="editor-summary-title">{title}</h2>
      {contents}
    </>}
  </aside>
}
