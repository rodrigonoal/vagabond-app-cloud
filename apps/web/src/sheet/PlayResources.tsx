import { useState } from 'react'
import { statusRules } from '@vagabond/rulebook/status'
import Button from '@mui/material/Button'
import { BookOpen, Clover, Heart, Minus, PencilLine, Plus, Shield, Sparkles, Weight } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { currentResources, luckAfterRest, modifierTotal, planSheetRecovery } from '@vagabond/domain/sheet-tracking'
import type { CreatureProfile } from '@vagabond/rulebook/creature-profiles'
import type { SheetTracking } from '@vagabond/domain/sheet-tracking'
import { trackedStatistics } from '@vagabond/domain/tracked-statistics'
import { QuantityField, Section } from './controls'
import { HelperText } from './HelperText'
import { useT } from './language'
import { PlayDialog } from './PlayDialog'
import type { SheetProps } from './PeopleSheet'

type ResourceId = 'hp' | 'mana' | 'fatigue' | 'luck' | 'study'
type Amount = { value: number | null; limit?: number | null }
type Metric = Amount & { id: ResourceId | 'armor'; label: string; title?: string; icon: LucideIcon }

export function PlayResources({ sheet, state, change, confirmSteps, showLuckRest, recoveryActions, shape }: Omit<SheetProps, 'change'> & {
  change?: SheetProps['change']; confirmSteps?: boolean; showLuckRest?: boolean; recoveryActions?: boolean
  shape?: CreatureProfile
}) {
  const t = useT()
  const fatigueHelp = t(statusRules.fatigued.pt.text, statusRules.fatigued.en.text)
  const tracking = state.tracking
  const current = currentResources(sheet, tracking)
  const restingLuck = showLuckRest ? luckAfterRest(sheet) : null
  const { armor } = trackedStatistics(sheet, tracking)
  const beastArmor = Number.parseInt(shape?.stats.Armor ?? '', 10)
  const [picked, setPicked] = useState<ResourceId>()
  const [recovery, setRecovery] = useState<'breather' | 'rest'>()
  const recoveryPlan = recovery && planSheetRecovery(sheet, tracking, recovery)
  const recoveryTitle = recovery === 'rest' ? t('Descanso', 'Rest') : t('Pausa', 'Breather')
  const metrics: Metric[] = [
    { id: 'hp', label: t('PV', 'HP'), title: t('Pontos de Vida', 'Hit Points'), icon: Heart, value: current.hp, limit: current.maxHp },
    ...(current.mana === null ? [] : [{ id: 'mana' as const, label: 'Mana', icon: Sparkles, value: current.mana, limit: current.maxMana }]),
    { id: 'armor', label: t('Armadura', 'Armor'), icon: Shield, value: shape
      ? Number.isFinite(beastArmor) ? Math.max(0, beastArmor + modifierTotal(tracking, 'armor')) : null
      : armor },
    { id: 'luck', label: t('Sorte', 'Luck'), icon: Clover, value: current.luck, limit: showLuckRest ? undefined : sheet.luck },
    { id: 'fatigue', label: t('Fadiga', 'Fatigue'), icon: Weight, value: current.fatigue, limit: 5 },
    { id: 'study', label: t('Dados de Estudo', 'Studied Dice'), icon: BookOpen, value: tracking?.counters?.study ?? 0 },
  ]
  const selected = metrics.find(({ id }) => id === picked)
  const close = () => setPicked(undefined)
  const save = (id: ResourceId, value: number) => {
    const updated: SheetTracking = id === 'study'
      ? { counters: { ...tracking?.counters, study: value } }
      : id === 'fatigue' && (value >= 5 || current.fatigue >= 5) ? { fatigue: value, hp: 0 }
        : { [id]: value }
    change?.({ tracking: { ...tracking, ...updated } })
  }

  return <Section id="recursos-jogo" title={t('Recursos', 'Resources')} lead={change && recoveryActions &&
    <span className="play-recovery-actions">
      <button type="button" className="play-calculator-button" aria-haspopup="dialog" onClick={() => setRecovery('breather')}>{t('Pausa', 'Breather')}</button>
      <button type="button" className="play-calculator-button" aria-haspopup="dialog" onClick={() => setRecovery('rest')}>{t('Descanso', 'Rest')}</button>
    </span>
  }>
    <dl className="play-metrics">
      {metrics.map(({ id, label, title, icon: Icon, value, limit }) => {
        const editable = !!change && id !== 'armor' && value !== null
        const valueId = `play-${id}-value`
        const accessibleName = title ?? label
        return <div key={id} className={`play-metric metric-${id}`} data-editable={editable && confirmSteps || undefined}>
          <dt><Icon size={16} aria-hidden="true" />{id === 'fatigue' && !confirmSteps
            ? <HelperText text={fatigueHelp} toggle><button type="button" className="play-metric-help">{label}</button></HelperText>
            : id === 'armor' && tracking?.localSpellEffects?.ward?.target === 'self'
              ? <HelperText text={t('Escudo Arcano · +1 de Armadura', 'Ward · +1 Armor')} toggle>
                <button type="button" className="play-metric-help">{label}</button>
              </HelperText> : label}</dt>
          <dd>
            <span id={valueId} aria-live={editable && !confirmSteps ? 'polite' : undefined}>{value ?? '—'}{limit != null && <> <span className="resource-cap">/ {limit}</span></>}</span>
            {editable && confirmSteps && <button type="button" className="play-metric-edit" aria-haspopup="dialog" aria-describedby={valueId}
              aria-label={t(`Ajustar ${accessibleName}`, `Adjust ${accessibleName}`)} onClick={() => setPicked(id)}>
              <PencilLine size={14} aria-hidden="true" />
            </button>}
            {editable && !confirmSteps && <div className="play-metric-steps">
              <button type="button" aria-label={t(`Diminuir · ${accessibleName}`, `Decrease · ${accessibleName}`)}
                aria-describedby={valueId} disabled={value <= 0} onClick={() => save(id, value - 1)}>
                <Minus size={15} aria-hidden="true" />
              </button>
              <button type="button" aria-label={t(`Aumentar · ${accessibleName}`, `Increase · ${accessibleName}`)}
                aria-describedby={valueId} disabled={value >= (limit ?? Number.MAX_SAFE_INTEGER)} onClick={() => save(id, value + 1)}>
                <Plus size={15} aria-hidden="true" />
              </button>
            </div>}
          </dd>
        </div>
      })}
    </dl>
    {current.fatigue >= 5 && <p className="warning">{t('Fadiga 5: os PV atuais e máximos ficam em 0.', 'Fatigue 5: current and maximum HP are 0.')}</p>}
    {!!tracking?.castingHpSpent && <p className="quiet">{t(
      `Drenagem Vital · −${tracking.castingHpSpent} PV máximos até o Descanso.`,
      `Tap · −${tracking.castingHpSpent} max HP until you Rest.`,
    )}</p>}
    {recovery && <PlayDialog title={recoveryTitle} open onClose={() => setRecovery(undefined)} footer={
      <Button variant="contained" disabled={!recoveryPlan} onClick={() => {
        if (!recoveryPlan) return
        change?.({ tracking: recoveryPlan })
        setRecovery(undefined)
      }}>{recovery === 'rest' ? t('Confirmar Descanso', 'Confirm Rest') : t('Confirmar Pausa', 'Confirm Breather')}</Button>
    }>
      <p>{recovery === 'rest'
        ? t('Confirme que se alimentou e descansou por uma Jornada. Recupere PV e Mana e reponha a Sorte. Se os PV já estavam completos, remova 1 Fadiga.',
          'Confirm you ate and rested for a Shift. Restore HP and Mana and reset Luck. If HP was already full, remove 1 Fatigue.')
        : t('Confirme que comeu e bebeu água nesta Cena. Uma vez por Jornada, a Pausa recupera PV iguais à sua Força, até seu máximo atual.',
          'Confirm you ate and drank water this Scene. Once per Shift, a Breather restores HP equal to your Might, up to your current maximum.')}</p>
      {recovery === 'rest' && sheet.ancestry?.id === 'halfling' && recoveryPlan?.luck != null && <p className="quiet">{t(
        `Sortudo: você ganha 1 ponto adicional de Sorte ao Descansar. Sorte após o Descanso: ${recoveryPlan.luck}.`,
        `Tricksy: you gain 1 extra Luck when you Rest. Luck after Rest: ${recoveryPlan.luck}.`,
      )}</p>}
      {recovery === 'rest' && !!tracking?.castingHpSpent && <p className="quiet">{t(
        'O Descanso também devolve os PV máximos gastos em Drenagem Vital.',
        'Rest also restores the max HP spent with Tap.',
      )}</p>}
      {!recoveryPlan && <p className="warning" role="status">{current.fatigue >= 5
        ? t('Não é possível recuperar PV com 5 de Fadiga.', 'You cannot recover HP at 5 Fatigue.')
        : t('O personagem não pode fazer uma Pausa agora.', 'This character cannot take a Breather now.')}</p>}
    </PlayDialog>}
    {picked && selected && selected.value !== null && <ResourceEditor key={picked} title={selected.title ?? selected.label}
      initial={selected.value} limit={selected.limit ?? undefined} confirmSteps={confirmSteps}
      hint={picked === 'fatigue' ? fatigueHelp
        : picked === 'luck' && restingLuck !== null ? t('Após um Descanso', 'After a Rest') + ' · ' + restingLuck : undefined}
      onClose={close} onSave={(value) => save(picked, value)} />}
  </Section>
}

export function ResourceEditor({ title, initial, limit, hint, onClose, onSave, confirmSteps, inline }: {
  title: string; initial: number; limit?: number; hint?: string; confirmSteps?: boolean; inline?: boolean; onClose: () => void; onSave: (value: number) => void
}) {
  const t = useT()
  const [value, setValue] = useState(String(initial))
  const amount = Number(value)
  // An existing pool above its usual limit can be spent down without losing the excess in a single edit.
  const maximum = limit ?? Number.MAX_SAFE_INTEGER
  const valid = (next: number) => Number.isSafeInteger(next) && next >= 0 && next <= Math.max(initial, maximum)
  const canSave = value !== '' && valid(amount) && amount !== initial
  const form = <form className="play-resource-form" noValidate onSubmit={(event) => {
      event.preventDefault()
      if (canSave) {
        onSave(amount)
        onClose()
      }
    }}>
      <QuantityField label={t('Valor', 'Amount')} min={0} max={maximum} value={value} onChange={setValue}
        onStep={(next) => {
          if (!valid(next)) return
          setValue(String(next))
          if (!confirmSteps && next !== initial) onSave(next)
        }} />
      {limit !== undefined && <p className="quiet">{t('Limite', 'Limit')} · {limit}</p>}
      {hint && <p className="quiet">{hint}</p>}
      <Button type="submit" variant="contained" disabled={!canSave}>{t('Salvar', 'Save')}</Button>
    </form>
  return inline ? form : <PlayDialog title={title} open onClose={onClose}>{form}</PlayDialog>
}
