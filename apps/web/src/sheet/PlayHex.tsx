import { useId, useState } from 'react'
import type { ReactNode } from 'react'
import Button from '@mui/material/Button'
import { ArrowRightLeft, Skull, X } from 'lucide-react'
import { spellById } from '@vagabond/domain/abilities'
import { hexLimit, hexTargetMaxLength, planHex } from '@vagabond/domain/hex'
import { deliveries } from '@vagabond/rulebook/magic'
import { englishDeliveries } from '@vagabond/rulebook/magic-en'
import { Section, SelectField } from './controls'
import { displayName, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import type { SheetProps } from './PeopleSheet'
import { PlayDialog } from './PlayDialog'

export function HexTarget({ target, onChange, plan, transfers }: {
  target: string; onChange: (target: string) => void; plan?: ReturnType<typeof planHex>; transfers: boolean
}) {
  const t = useT()
  return <>
    <label className="field">
      <span>{t('Inimigo', 'Enemy')}</span>
      <input type="text" value={target} maxLength={hexTargetMaxLength} onChange={(event) => onChange(event.target.value)} />
    </label>
    {plan?.error === 'full' && <p className="warning" role="status">{t(
      'Limite de efeitos atingido. Encerre um efeito da Maldição antes de registrar outro.',
      'Effect limit reached. End a Hex effect before recording another.',
    )}</p>}
    {plan?.changesTarget && <p className="quiet" role="status">{transfers
      ? t('Os efeitos anteriores são transferidos para o novo alvo.', 'Previous effects transfer to the new target.')
      : t('O efeito anterior termina ao trocar de alvo.', 'The previous effect ends when you change targets.')}</p>}
  </>
}

export function PlayHex({ sheet, state, change, children }: SheetProps & {
  children: (action: ReactNode, panel: ReactNode) => ReactNode
}) {
  const t = useT()
  const language = useLanguage()
  const field = useId()
  const [draft, setDraft] = useState<{ spellId: string; target: string; transfer?: true }>()
  const active = state.tracking?.hex
  const rancor = sheet.features.find(({ id }) => id === 'witch-grudge-bearer')
  const widdershins = sheet.features.find(({ id }) => id === 'witch-widdershins')
  const soulLink = sheet.features.find(({ id }) => id === 'witch-soul-link')
  const miseryBusiness = sheet.features.find(({ id }) => id === 'witch-misery-business')
  const hexBonus = widdershins ? 1 + Math.floor((widdershins.level - 2) / 4) : 0
  const limit = hexLimit(sheet.level)
  const deliveryRules = language === 'en' ? englishDeliveries : deliveries
  const plan = draft && planHex(sheet, active, draft.target, { spellId: draft.spellId })
  const sameTarget = draft?.transfer && plan?.hex && !plan.changesTarget
  const nextHex = !draft?.transfer || (rancor && active && plan?.changesTarget) ? plan?.hex : undefined
  const dialogTitle = draft?.transfer ? t('Transferir Maldição', 'Transfer Hex') : t('Registrar Maldição', 'Record Hex')
  const action = sheet.spells.length > 0 &&
    <button className="play-calculator-button play-hex-button" type="button" aria-haspopup="dialog"
      onClick={() => setDraft({ spellId: '', target: active?.target ?? '' })}>
      <Skull size={16} aria-hidden="true" />{t('Amaldiçoar', 'Hex')}
    </button>
  const activeSpells = active?.effects.map(({ spellId, delivery }) => {
    const spell = spellById.get(spellId)
    return { spellId, name: spell ? displayName(language, spell) : spellId, form: deliveryRules.find(({ id }) => id === delivery)?.name }
  }) ?? []
  const endHex = t('Encerrar Maldição', 'End Hex')
  const panel = active && <Section id="maleficio-jogo" title={t('Maldição', 'Hex')} icon={<Skull size={20} aria-hidden="true" />} active
    lead={<span className="play-heading-actions play-hex-actions">
    {rancor && sheet.spells.length > 0 && <button className="play-condition-add" type="button" aria-haspopup="dialog"
      onClick={() => setDraft({ spellId: '', target: '', transfer: true })}>
      <ArrowRightLeft size={16} aria-hidden="true" />{t('Transferir Maldição', 'Transfer Hex')}
    </button>}
    <button className="icon-action" type="button" title={endHex} aria-label={endHex}
      onClick={() => change({ tracking: { ...state.tracking, hex: undefined } })}>
      <X size={18} aria-hidden="true" />
    </button>
  </span>}>
    <p className="play-effect-target">
      <span className="quiet">{t('Alvo amaldiçoado', 'Hexed target')}</span>
      <strong>{active.target}</strong>
    </p>
    <p className="play-hex-active quiet">{activeSpells.map(({ name }) => name).join(' - ')}</p>
    <details className="play-effect-rules">
      <summary>{t('Efeitos da Maldição', 'Hex effects')}</summary>
      {activeSpells.filter(({ form }) => form).map(({ spellId, name, form }) => <p key={spellId}>{name} · {form}</p>)}
      {activeSpells.length > 1 && <div className="play-heading-actions">{activeSpells.map(({ spellId, name }) =>
        <button key={spellId} className="text-button" type="button" onClick={() => {
          const effects = active.effects.filter((entry) => entry.spellId !== spellId)
          change({ tracking: { ...state.tracking, hex: { ...active, effects } } })
        }}>{t(`Encerrar efeito: ${name}`, `End effect: ${name}`)}</button>)}</div>}
      <ul className="mechanics-list">
        <li><MechanicalText text={rancor
          ? t('Os efeitos ficam contínuos, sem Concentração. Terminam se você morrer ou os encerrar.',
            'Effects are continual without Focus. They end if you die or dismiss them.')
          : t('O efeito fica contínuo, sem Concentração. Termina se você trocar de alvo, morrer ou o encerrar.',
            'The effect is continual without Focus. It ends if you change targets, die, or dismiss it.')} /></li>
        {widdershins && <li><strong>{displayName(language, widdershins)}</strong>{' · '}
          <MechanicalText text={t(`Contra o alvo, +${hexBonus} no dano dos efeitos de Feitiços e no nível efetivo para esses efeitos.`,
            `Against the target, +${hexBonus} to Spell effect damage and to your effective level for those effects.`)} /></li>}
        {rancor && <li><strong>{displayName(language, rancor)}</strong>{' · '}
          <MechanicalText text={t(`Até ${limit} Feitiços contínuos. Ao trocar de alvo, transfira os Feitiços anteriores.`,
            `Up to ${limit} continual Spells. When you change targets, transfer the previous Spells.`)} /></li>}
        {soulLink && <li><strong>{displayName(language, soulLink)}</strong>{' · '}
          <MechanicalText text={t('Uma vez por Ação, o alvo também sofre o dano que você causar a um inimigo a alcance Distante dele.',
            'Once per Action, the target also takes damage you deal to an Enemy within Far of it.')} /></li>}
        {miseryBusiness && <li><strong>{displayName(language, miseryBusiness)}</strong>{' · '}
          <MechanicalText text={t('O alvo tem Fraqueza ao dano que você causar a ele.',
            'The target is Weak to damage you deal to it.')} /></li>}
      </ul>
    </details>
  </Section>
  return <>
    {children(action, panel)}
    {draft && <PlayDialog title={dialogTitle} mechanic="hex" open onClose={() => setDraft(undefined)} footer={
      <Button variant="contained" disabled={!nextHex} onClick={() => {
        if (!nextHex) return
        change({ tracking: { ...state.tracking, hex: nextHex } })
        setDraft(undefined)
      }}>{dialogTitle}</Button>
    }>
      <p className="quiet">{draft.transfer
        ? t('Registre o feitiço que atingiu o novo alvo. Rancor transfere para ele os efeitos anteriores.',
          'Record the spell that affected the new target. Grudge Bearer carries the previous effects over.')
        : t('Registre o Feitiço que atingiu o inimigo. O efeito não ocupa Concentração.',
          'Record the Spell that affected the enemy. Its effect does not take up Focus.')}</p>
      <HexTarget target={draft.target} onChange={(target) => setDraft({ ...draft, target })} plan={plan} transfers={!!rancor} />
      {sameTarget && <p className="warning" role="status">{t('Escolha um alvo diferente do atual.', 'Choose a target other than the current one.')}</p>}
      <SelectField id={`${field}-spell`} label={t('Feitiço', 'Spell')} value={draft.spellId}
        options={sheet.spells.map(({ entry }) => ({ id: entry.id, name: displayName(language, entry) }))}
        onChange={(spellId) => setDraft({ ...draft, spellId })} />
    </PlayDialog>}
  </>
}
