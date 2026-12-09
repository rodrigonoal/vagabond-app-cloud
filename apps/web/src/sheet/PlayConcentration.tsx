import { useId, useRef, useState } from 'react'
import Button from '@mui/material/Button'
import { Plus, X } from 'lucide-react'
import { concentrationEntry, concentrationOptions, planConcentration } from '@vagabond/domain/concentration'
import { deliveries } from '@vagabond/rulebook/magic'
import { englishDeliveries, englishSpells } from '@vagabond/rulebook/magic-en'
import { trackConcentration } from '@vagabond/domain/sheet-tracking'
import { deliveryIds } from '@vagabond/domain/spell-calculator'
import type { DeliveryId } from '@vagabond/domain/spell-calculator'
import { englishPeopleText } from '@vagabond/rulebook/people-en'
import { Section, SelectField } from './controls'
import { displayName, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import { PlayDialog } from './PlayDialog'
import type { SheetProps } from './PeopleSheet'

export function PlayConcentration({ sheet, state, change }: SheetProps) {
  const t = useT()
  const language = useLanguage()
  const field = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const [selected, setSelected] = useState<string>()
  const [delivery, setDelivery] = useState<DeliveryId>()
  const active = state.tracking?.concentration ?? []
  const berserk = state.tracking?.conditions?.some(({ id }) => id === 'berserk')
  const deliveryRules = language === 'en' ? englishDeliveries : deliveries
  const candidates = concentrationOptions(sheet).filter(({ id }) => !active.includes(id))
  const available = candidates.filter(({ blocker }) => !blocker)
  if (!candidates.length && !active.length) return null

  const choice = available.find(({ id }) => id === selected)
  const plan = choice && planConcentration(sheet, active, choice.id)
  const full = !!plan && !plan.next
  const replace = plan?.replaces
  const label = (id: string) => {
    const option = concentrationEntry(id)
    return option ? displayName(language, option.entry) : id
  }
  const blocked = candidates.find(({ blocker }) => blocker)
  const unavailable = blocked && `${label(blocked.id)}: ${blocked.blocker === 'hands-occupied'
    ? t('libere as duas mãos.', 'free both hands.')
    : blocked.blocker === 'load-unknown'
      ? t('confirme os espaços ocupados e a capacidade do inventário.', 'confirm the occupied Slots and inventory capacity.')
      : t('reduza a carga para no máximo metade dos espaços do inventário.', 'reduce your load to no more than half your inventory Slots.')}`
  const deliveryName = (id: string) => deliveryRules.find((rule) => rule.id === state.tracking?.concentrationDeliveries?.[id])?.name
  const rules = choice && (choice.kind === 'spell'
    ? (language === 'en' ? englishSpells[choice.entry.id]?.duration ?? choice.entry.duration : choice.entry.duration)
    : (language === 'en' ? choice.entry.englishText ?? englishPeopleText[`${choice.entry.page}:${choice.entry.original}`] ?? choice.entry.text : choice.entry.text))
  const options = available.map(({ id, kind }) => ({
    id, name: label(id),
    hint: kind === 'spell' ? t('Feitiço', 'Spell') : kind === 'perk' ? t('Habilidade geral', 'Perk')
      : kind === 'trait' ? t('Habilidade ancestral', 'Trait') : t('Habilidade de classe', 'Class feature'),
  })).sort((a, b) => a.name.localeCompare(b.name, language))

  return <Section id="concentracao-jogo" title={t('Concentração', 'Focus')} lead={options.length > 0 &&
    <button ref={trigger} type="button" className="play-condition-add" aria-haspopup="dialog" disabled={berserk} onClick={() => {
      setSelected('')
      setDelivery(undefined)
    }}>
      <Plus size={16} aria-hidden="true" />{t('Concentrar', 'Focus')}
    </button>
  }>
    {active.length > 0 ? <ul className="play-condition-list">{active.map((id) => <li key={id} data-tone="violet">
      <span className="play-condition-label">{[label(id), deliveryName(id)].filter(Boolean).join(' · ')}</span>
      <button type="button" aria-label={t(`Encerrar concentração em ${label(id)}`, `End Focus on ${label(id)}`)} onClick={() => {
        trigger.current?.focus()
        change({ tracking: trackConcentration(state.tracking, active.filter((entry) => entry !== id)) })
      }}><X size={16} aria-hidden="true" /></button>
    </li>)}</ul> : <p className="quiet play-condition-empty">{berserk
      ? t('Em Fúria, você não pode concentrar.', 'You cannot Focus while Berserk.')
      : t('Nenhuma concentração ativa.', 'No active Focus.')}</p>}
    {unavailable && !options.length && <p className="quiet" role="status">{unavailable}</p>}
    <PlayDialog title={t('Concentrar', 'Focus')} open={selected !== undefined} onClose={() => setSelected(undefined)} footer={
      <Button variant="contained" disabled={berserk || !plan?.next} onClick={() => {
        if (berserk || !plan?.next) return
        change({ tracking: trackConcentration(state.tracking, plan.next, choice?.kind === 'spell' && delivery
          ? { spellId: choice.id, delivery } : undefined) })
        setSelected(undefined)
      }}>{replace ? t('Trocar concentração', 'Replace Focus') : t('Concentrar', 'Focus')}</Button>
    }>
      <SelectField id={field} label={t('Em que você vai concentrar?', 'What will you Focus on?')} options={options}
        value={choice?.id ?? ''} onChange={(id) => { setSelected(id); setDelivery(undefined) }} />
      {unavailable && <p className="quiet" role="status">{unavailable}</p>}
      {choice?.kind === 'spell' && <SelectField id={`${field}-delivery`} label={t('Forma de Entrega', 'Delivery')}
        blank={t('Não informada', 'Not recorded')} value={delivery ?? ''}
        options={deliveryRules.map(({ id, name }) => ({ id, name }))}
        onChange={(id) => setDelivery(deliveryIds.find((entry) => entry === id))} />}
      {rules && <p className="quiet"><MechanicalText text={rules} /></p>}
      {choice && <p className="quiet">{choice.kind === 'spell'
        ? t('Registre a concentração após resolver a conjuração e seu efeito.', 'Record Focus after resolving the cast and its effect.')
        : t('Registre a concentração após ativar a habilidade.', 'Record Focus after activating the ability.')}</p>}
      {replace && <p role="status">{t('Isso encerra a concentração anterior.', 'This ends your previous Focus.')}</p>}
      {full && <p role="status">{t('Encerre a concentração em um feitiço antes de adicionar outro.',
        'End Focus on a spell before adding another.')}</p>}
    </PlayDialog>
  </Section>
}
