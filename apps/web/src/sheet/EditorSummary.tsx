import type { ReactNode } from 'react'
import { Check, Clover, Heart, Shield, Sparkles } from 'lucide-react'
import type { Character } from '@vagabond/domain/character'
import type { Issue } from '@vagabond/domain/choices'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import type { SheetTracking } from '@vagabond/domain/sheet-tracking'
import { trackedStatistics } from '@vagabond/domain/tracked-statistics'
import { FieldIssues } from './controls'
import { useT } from './language'

export function EditorSummary({ sheet, tracking, compact, progress, issues, children }: {
  sheet: Character; tracking?: SheetTracking; compact: boolean; progress: string; issues: Issue[]; children: ReactNode
}) {
  const t = useT()
  const title = t('Resumo da Ficha', 'Sheet Summary')
  const current = currentResources(sheet, tracking)
  const { armor } = trackedStatistics(sheet, tracking)
  const resources = [
    { id: 'hp', label: t('PV', 'HP'), value: current.hp, limit: current.maxHp, Icon: Heart },
    { id: 'armor', label: t('Armadura', 'Armor'), value: armor, Icon: Shield },
    { id: 'luck', label: t('Sorte', 'Luck'), value: current.luck, limit: sheet.luck, Icon: Clover },
    ...(current.mana === null ? [] : [{ id: 'mana', label: 'Mana', value: current.mana, limit: current.maxMana, Icon: Sparkles }]),
  ]

  const singlePending = issues.length === 1 && issues[0].severity === 'pending' ? issues[0] : undefined
  const freeAncestryTraining = sheet.ancestry?.trainingsChoice === true
  const progressReport = <div className="creation-progress">
    <p id="creation-status" className={singlePending ? 'sr-only' : `status ${sheet.ready ? 'ready' : issues[0]?.severity === 'error' ? 'has-errors' : ''}`} role="status">
      {sheet.ready && <Check size={16} aria-hidden="true" />}{singlePending?.text ?? progress}
    </p>
    <FieldIssues issues={issues.slice(0, 1)} freeAncestryTraining={freeAncestryTraining} />
    {issues.length > 1 && <details className="creation-more-issues">
      <summary>{t('Outras pendências', 'Other remaining choices')}</summary>
      <FieldIssues issues={issues.slice(1)} freeAncestryTraining={freeAncestryTraining} />
    </details>}
  </div>
  const contents = <div className="editor-summary-body" tabIndex={compact ? undefined : 0}
    role={compact ? undefined : 'region'} aria-label={compact ? undefined : t('Dados da ficha', 'Sheet details')}>
    {!compact && progressReport}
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
    {compact ? <>
      <details className="reference editor-summary-toggle">
        <summary id="editor-summary-title">{title}</summary>
        {contents}
      </details>
      {progressReport}
    </> : <>
      <h2 id="editor-summary-title">{title}</h2>
      {contents}
    </>}
  </aside>
}
