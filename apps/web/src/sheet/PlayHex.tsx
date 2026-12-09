import { useId, useState } from 'react'
import Button from '@mui/material/Button'
import { Plus, X } from 'lucide-react'
import { spellById } from '@vagabond/domain/abilities'
import { hexLimit, hexTargetMaxLength, planHex } from '@vagabond/domain/hex'
import { deliveries } from '@vagabond/rulebook/magic'
import { englishDeliveries } from '@vagabond/rulebook/magic-en'
import { Section, SelectField } from './controls'
import { displayName, useLanguage, useT } from './language'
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

export function PlayHex({ sheet, state, change }: SheetProps) {
  const t = useT()
  const language = useLanguage()
  const field = useId()
  const [draft, setDraft] = useState<{ spellId: string; target: string }>()
  if (sheet.heroClass?.id !== 'witch') return null
  const active = state.tracking?.hex
  const limit = hexLimit(sheet.level)
  const deliveryRules = language === 'en' ? englishDeliveries : deliveries
  const plan = draft && planHex(sheet, active, draft.target, { spellId: draft.spellId })
  return <Section id="maleficio-jogo" title={t('Maldição', 'Hex')} lead={sheet.spells.length > 0 &&
    <button className="play-condition-add" type="button" aria-haspopup="dialog"
      onClick={() => setDraft({ spellId: '', target: active?.target ?? '' })}>
      <Plus size={16} aria-hidden="true" />{t('Registrar', 'Record')}
    </button>
  }>
    <p className="quiet">{t('Efeitos contínuos sem Concentração', 'Continual effects without Focus')} · {active?.effects.length ?? 0}/{limit}</p>
    {active ? <>
      <p>{t('Inimigo', 'Enemy')} · <strong>{active.target}</strong></p>
      <ul className="play-condition-list">{active.effects.map(({ spellId, delivery }) => {
        const spell = spellById.get(spellId)
        const name = spell ? displayName(language, spell) : spellId
        const form = deliveryRules.find(({ id }) => id === delivery)?.name
        return <li key={spellId} data-tone="violet">
          <span className="play-condition-label">{name}{form && ` · ${form}`}</span>
          <button type="button" aria-label={t(`Encerrar Maldição: ${name}`, `End Hex: ${name}`)} onClick={() => {
            const effects = active.effects.filter((entry) => entry.spellId !== spellId)
            change({ tracking: { ...state.tracking, hex: effects.length ? { ...active, effects } : undefined } })
          }}><X size={16} aria-hidden="true" /></button>
        </li>
      })}</ul>
    </> : <p className="quiet play-condition-empty">{t('Nenhum alvo amaldiçoado.', 'No hexed target.')}</p>}
    {draft && <PlayDialog title={t('Registrar Maldição', 'Record Hex')} open onClose={() => setDraft(undefined)} footer={
      <Button variant="contained" disabled={!plan?.hex} onClick={() => {
        if (!plan?.hex) return
        change({ tracking: { ...state.tracking, hex: plan.hex } })
        setDraft(undefined)
      }}>{t('Registrar Maldição', 'Record Hex')}</Button>
    }>
      <p className="quiet">{t('Registre apenas um efeito de feitiço que atingiu o inimigo.', 'Only record a spell effect that affected the enemy.')}</p>
      <HexTarget target={draft.target} onChange={(target) => setDraft({ ...draft, target })} plan={plan} transfers={sheet.level >= 4} />
      <SelectField id={`${field}-spell`} label={t('Feitiço', 'Spell')} value={draft.spellId}
        options={sheet.spells.map(({ entry }) => ({ id: entry.id, name: displayName(language, entry) }))}
        onChange={(spellId) => setDraft({ ...draft, spellId })} />
    </PlayDialog>}
  </Section>
}
