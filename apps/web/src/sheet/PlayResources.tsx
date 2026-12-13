import { useState } from 'react'
import { statusRules } from '@vagabond/rulebook/status'
import { perkTitles } from '@vagabond/rulebook/editorial-names'
import Button from '@mui/material/Button'
import { BookOpen, Clover, Heart, Minus, PencilLine, Plus, Shield, Sparkles, Weight } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { currentResources, luckAfterRest, modifierTotal, planSheetRecovery } from '@vagabond/domain/sheet-tracking'
import type { CreatureProfile } from '@vagabond/rulebook/creature-profiles'
import type { SheetTracking } from '@vagabond/domain/sheet-tracking'
import { trackedStatistics } from '@vagabond/domain/tracked-statistics'
import { spellById } from '@vagabond/domain/abilities'
import { QuantityField, Section } from './controls'
import { HelperText } from './HelperText'
import { displayName, useLanguage, useT } from './language'
import { PlayDialog } from './PlayDialog'
import type { SheetProps } from './PeopleSheet'
import { PlayCapabilityNotes } from './PlayCapabilityNotes'

type ResourceId = 'hp' | 'mana' | 'fatigue' | 'luck' | 'study'
type Amount = { value: number | null; limit?: number | null }
type Metric = Amount & { id: ResourceId | 'armor'; label: string; title?: string; icon: LucideIcon }

function RecoveryChanges({ sheet, before, after, breather }: {
  sheet: SheetProps['sheet']; before?: SheetTracking; after: SheetTracking; breather: boolean
}) {
  const t = useT()
  const language = useLanguage()
  const prior = currentResources(sheet, before)
  const next = currentResources(sheet, after)
  const study = (state?: SheetTracking) => state?.counters?.study ?? 0
  const feature = sheet.features.find(({ id }) => ['rogue-knack', 'merchant-line-goes-up', 'jester-lucky-streak'].includes(id))
  const amounts = [
    { label: t('PV', 'HP'), from: prior.hp, to: next.hp, source: breather ? t('Força', 'Might') : undefined },
    { label: t('PV máximos', 'Maximum HP'), from: prior.maxHp, to: next.maxHp },
    { label: 'Mana', from: prior.mana, to: next.mana },
    { label: t('Mana máxima', 'Maximum Mana'), from: prior.maxMana, to: next.maxMana },
    { label: t('Sorte', 'Luck'), from: prior.luck, to: next.luck,
      source: feature && displayName(language, feature) },
    { label: t('Fadiga', 'Fatigue'), from: prior.fatigue, to: next.fatigue },
    { label: t('Dados de Estudo', 'Studied Dice'), from: study(before), to: study(after) },
  ].filter(({ from, to }) => from !== to)
  const formerSpells = [...before?.temporarySpells ?? [], ...Object.keys(before?.localSpellEffects ?? {})]
  const laterSpells = new Set([...after.temporarySpells ?? [], ...Object.keys(after.localSpellEffects ?? {})])
  const expired = [...new Set(formerSpells)].filter((id) => !laterSpells.has(id))
    .map((id) => spellById.get(id)).flatMap((spell) => spell ? [displayName(language, spell)] : [])
  const changes = [
    ...expired,
    ...(before?.virtuoso && !after.virtuoso ? ['Virtuoso'] : []),
    ...(before?.polymorphEffect && !after.polymorphEffect ? [t('Metamorfose', 'Polymorph')] : []),
    ...(before?.weaponOils?.some(({ oil }) => !oil.startsWith('poison-')) && before.weaponOils.length !== after.weaponOils?.length
      ? [t('Óleos temporários', 'Temporary oils')] : []),
    ...(before?.oilRitual?.coated && !after.oilRitual?.coated ? [t('Óleo do ritual aplicado', 'Applied ritual oil')] : []),
  ]
  return <>
    {amounts.length > 0 && <dl className="play-resource-changes">{amounts.map(({ label, from, to, source }) =>
      <div key={label}><dt>{label}{source && <small> · {source}</small>}</dt><dd>{from ?? '—'} → {to ?? '—'}</dd></div>)}</dl>}
    {changes.length > 0 && <p>{t('Efeitos encerrados', 'Effects ended')} · {changes.join(', ')}</p>}
    {before?.manaPotionLocked && !after.manaPotionLocked && <p>{t('Poção de Mana disponível novamente.', 'Mana potion available again.')}</p>}
    {!amounts.length && !changes.length && before?.manaPotionLocked === after.manaPotionLocked &&
      <p className="quiet">{t('Nenhuma alteração de recursos ou efeitos.', 'No change to resources or effects.')}</p>}
  </>
}

export function PlayResources({ sheet, state, change, confirmSteps, showLuckRest, recoveryActions, shape }: Omit<SheetProps, 'change'> & {
  change?: SheetProps['change']; confirmSteps?: boolean; showLuckRest?: boolean; recoveryActions?: boolean
  shape?: CreatureProfile
}) {
  const t = useT()
  const language = useLanguage()
  const fatigueHelp = t(statusRules.fatigued.pt.text, statusRules.fatigued.en.text)
  const tracking = state.tracking
  const current = currentResources(sheet, tracking)
  const restingLuck = showLuckRest ? luckAfterRest(sheet) : null
  const { armor } = trackedStatistics(sheet, tracking)
  const beastArmor = Number.parseInt(shape?.stats.Armor ?? '', 10)
  const [picked, setPicked] = useState<ResourceId>()
  const [recovery, setRecovery] = useState<'breather' | 'rest'>()
  const [confirmFatigue, setConfirmFatigue] = useState(false)
  const [fatigueUndo, setFatigueUndo] = useState<{
    base: typeof state.base; fatigue: SheetTracking['fatigue']; hp: SheetTracking['hp']
  }>()
  const fatigueResult = currentResources(sheet, { ...tracking, fatigue: 5, hp: 0 })
  const canUndoFatigue = fatigueUndo && fatigueUndo.base === state.base && tracking?.fatigue === 5 && tracking.hp === 0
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
  const help = {
    hp: <><p>{t('Registre dano e cura após resolver o efeito na mesa.', 'Record damage and healing after resolving the effect at the table.')}</p>
      <p>{t('PV da ficha', 'Sheet HP')} · {sheet.hp ?? '—'} · {t('Força', 'Might')} {sheet.attributes.might ?? '—'} · {t('Nível', 'Level')} {sheet.level}</p>
      {sheet.hpParts.ability !== null && <p>{t('Base por Força e nível', 'Base from Might and level')} · {sheet.hpParts.ability}
        {!!sheet.hpParts.tough && <> · {t(perkTitles.tough, 'Tough')} +{sheet.hpParts.tough}</>}</p>}
      {sheet.gear.relicMinHp > 0 && <p>{t('Mínimo por relíquia', 'Relic minimum')} · {sheet.gear.relicMinHp}</p>}
      {sheet.hp !== current.maxHp && <p>{t('Máximo atual', 'Current maximum')} · {current.maxHp ?? '—'}</p>}</>,
    mana: <><p>{t('Abra Conjurar para conferir o custo antes de registrar a Conjuração.', 'Open Cast to check the cost before recording a cast.')}</p>
      <p>{t('Reserva da ficha', 'Sheet pool')} · {sheet.mana ?? '—'}{current.maxMana !== sheet.mana && ` → ${current.maxMana ?? '—'}`}</p>
      {sheet.countPerk('secret-of-mana') > 0 && <p>{t('Segredo da Mana', 'Secret of Mana')} ×{sheet.countPerk('secret-of-mana')}</p>}</>,
    armor: <><p>{t('Use a Armadura para reduzir dano quando a regra se aplicar.', 'Use Armor to reduce damage when the rule applies.')}</p>
      <p>{shape ? t('Armadura da forma', 'Form Armor') : t('Armadura da ficha', 'Sheet Armor')} · {shape ? shape.stats.Armor : sheet.gear.armorRating}
        {!shape && sheet.gear.wornArmor && <> · {displayName(language, sheet.gear.wornArmor.item)}</>}</p>
      {!shape && (sheet.gear.armorParts.curse > 0
        ? <p>{t('Maldição', 'Curse')} · −{sheet.gear.armorParts.curse}</p>
        : <p>{t('Equipamento', 'Equipment')} {sheet.gear.armorParts.equipped}
          {!!sheet.gear.armorParts.metal && <> · {t('Metal', 'Metal')} +{sheet.gear.armorParts.metal}</>}
          {!!sheet.gear.armorParts.ancestry && sheet.ancestry && <> · {displayName(language, sheet.ancestry)} +{sheet.gear.armorParts.ancestry}</>}
          {!!sheet.gear.armorParts.relic && <> · {t('Relíquia', 'Relic')} +{sheet.gear.armorParts.relic}</>}</p>)}
      {!!modifierTotal(tracking, 'armor') && <p>{t('Modificadores ativos', 'Active modifiers')} · {modifierTotal(tracking, 'armor')}</p>}
      {tracking?.localSpellEffects?.ward?.target === 'self' && <p>{t('Escudo Arcano', 'Ward')}</p>}</>,
    luck: <><p>{t('Gaste 1 ponto para dar Vantagem a um d20 ou repetir um dado seu ainda não resolvido.',
      'Spend 1 Luck for Favor on a d20 or to reroll one of your unresolved dice.')}</p>
      <p>{t('Atributo Sorte', 'Luck Stat')} · {sheet.luck ?? '—'} · {t('Após Descanso', 'After Rest')} {luckAfterRest(sheet) ?? '—'}</p>
      {sheet.features.filter(({ id }) => ['rogue-knack', 'merchant-line-goes-up', 'jester-lucky-streak'].includes(id))
        .map((feature) => <p key={feature.id}>{displayName(language, feature)} · {t('Consulte a Pausa para ver a mudança aplicável.',
          'Check Breather for the applicable change.')}</p>)}</>,
    study: <><p>{t('Estude por uma Jornada para ganhar um d6. Gaste-o para dar Vantagem a um d20 nas próximas quatro Jornadas.',
      'Study for one Shift to gain a d6. Spend it to Favor a d20 within the next Day.')}</p>
      {sheet.heroClass?.id === 'wizard' && <p>{t('Mestre dos Grimórios: escolha Estudar feitiço em Feitiços.',
        'Page Master: choose Study a spell in Spells.')}</p>}
      {sheet.features.some(({ id }) => id === 'wizard-extracurricular') && <p>{t('Disciplina Extracurricular: veja a opção ao revisar uma Conjuração.',
        'Extracurricular: see the option when reviewing a cast.')}</p>}</>,
    fatigue: fatigueHelp,
  }
  const close = () => setPicked(undefined)
  const save = (id: ResourceId, value: number) => {
    if (id === 'fatigue' && value === 5 && current.fatigue < 5) {
      setConfirmFatigue(true)
      return
    }
    if (id === 'fatigue' || id === 'hp') setFatigueUndo(undefined)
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
          <dt><Icon size={16} aria-hidden="true" /><HelperText text={help[id]} toggle>
            <button type="button" className="play-metric-help" aria-describedby={valueId}>{label}</button>
          </HelperText></dt>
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
    {current.fatigue >= 5 && <p className="warning">{t('Fadiga 5: os PV atuais e máximos ficam em 0.', 'Fatigue 5: current and maximum HP are 0.')}
      {canUndoFatigue && <>{' '}<button type="button" className="text-button" onClick={() => {
        change?.({ tracking: { ...tracking, fatigue: fatigueUndo.fatigue, hp: fatigueUndo.hp } })
        setFatigueUndo(undefined)
      }}>{t('Desfazer Fadiga 5', 'Undo Fatigue 5')}</button></>}
    </p>}
    {confirmFatigue && <PlayDialog title={t('Atingir 5 de Fadiga', 'Reach Fatigue 5')} critical open
      onClose={() => setConfirmFatigue(false)} footer={<>
        <Button onClick={() => setConfirmFatigue(false)}>{t('Cancelar', 'Cancel')}</Button>
        <Button variant="contained" disabled={current.fatigue >= 5} onClick={() => {
          setFatigueUndo({ base: state.base, fatigue: tracking?.fatigue, hp: tracking?.hp })
          change?.({ tracking: { ...tracking, fatigue: 5, hp: 0 } })
          setConfirmFatigue(false)
        }}>{t('Confirmar Fadiga 5', 'Confirm Fatigue 5')}</Button>
      </>}>
      <p>{t('Fadiga', 'Fatigue')} · {current.fatigue} → {fatigueResult.fatigue}</p>
      <p>{t('PV atuais / máximos', 'Current / maximum HP')} · {current.hp ?? '—'}/{current.maxHp ?? '—'} → {fatigueResult.hp ?? '—'}/{fatigueResult.maxHp ?? '—'}</p>
    </PlayDialog>}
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
        ? t('Confirme que se alimentou e descansou por uma Jornada.', 'Confirm you ate and rested for a Shift.')
        : t('Uma vez por Jornada. Confirme que comeu e bebeu água nesta Cena.',
          'Once per Shift. Confirm you ate and drank water this Scene.')}</p>
      {recoveryPlan && <RecoveryChanges sheet={sheet} before={tracking} after={recoveryPlan} breather={recovery === 'breather'} />}
      <PlayCapabilityNotes sheet={sheet} surface="recovery" />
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
