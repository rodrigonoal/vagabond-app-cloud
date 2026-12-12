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
    ...(current.mana === null ? [] : [{ id: 'mana', label: 'Mana', value: current.mana, limit: current.maxMana, Icon: Sparkles }]),
    { id: 'armor', label: t('Armadura', 'Armor'), value: armor, Icon: Shield },
    { id: 'luck', label: t('Sorte', 'Luck'), value: current.luck, limit: sheet.luck, Icon: Clover },
  ]

  // Only the next outstanding decision is shown; genuine errors take precedence over ordinary pending choices.
  const next = issues.find(({ severity }) => severity === 'error') ?? issues[0]
  const freeAncestryTraining = sheet.ancestry?.trainingsChoice === true
  const progressReport = <div className="creation-progress" data-state={sheet.ready ? 'ready' : next?.severity ?? 'pending'}>
    {sheet.ready || !next
      ? <p id="creation-status" className="status ready" role="status"><Check size={16} aria-hidden="true" />{t('Ficha completa', 'Sheet complete')}</p>
      : <>
        <p id="creation-status" className="creation-next-label" role="status">
          {next.severity === 'error' ? t('Corrija', 'Fix') : t('Próxima escolha', 'Next choice')}
          <span className="sr-only"> · {progress}</span>
        </p>
        <div id="creation-next"><FieldIssues issues={[next]} freeAncestryTraining={freeAncestryTraining} /></div>
      </>}
  </div>
  const contents = <div className="editor-summary-body" tabIndex={compact ? undefined : 0}
    role={compact ? undefined : 'region'} aria-label={compact ? undefined : t('Dados da ficha', 'Sheet details')}>
    {!compact && progressReport}
    <section aria-labelledby="editor-summary-resources">
      <h3 id="editor-summary-resources">{t('Recursos', 'Resources')}</h3>
      <dl className="editor-summary-metrics">
        {resources.map(({ id, label, value, limit, Icon }) => <div key={id} data-resource={id}>
          <dt><Icon size={15} aria-hidden="true" />{label}</dt>
          <dd><strong>{value ?? '—'}</strong>{limit != null && <small> / {limit}</small>}</dd>
        </div>)}
      </dl>
    </section>
    {children}
  </div>

  return <aside className="editor-summary" aria-labelledby="editor-summary-title">
    {compact ? <>
      {progressReport}
      <details className="reference editor-summary-toggle">
        <summary><h2 id="editor-summary-title">{title}</h2></summary>
        {contents}
      </details>
    </> : <>
      <h2 id="editor-summary-title">{title}</h2>
      {contents}
    </>}
  </aside>
}
